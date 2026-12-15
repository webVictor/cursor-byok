//! WorkBuddy CN 模型同步：以本机客户端的完整模型表为骨架，
//! 从模型网关 GET /v1/models 拉取到的模型覆盖/追加，保证始终展示完整列表。
import type { JsonValue, PluginContext } from "cursor-byok:plugin";
import type { ModelDefinition, ModelSupport } from "cursor-byok:model";
import { authorizedGatewayHeaders } from "./headers.ts";
import { accountData } from "./resources.ts";

const DEFAULT_MAX_OUTPUT_TOKENS = 131_072;

type RawModel = {
  id: string;
  displayName: string;
  images: boolean;
  description?: string;
};

/**
 * WorkBuddy CN 官方内置模型目录（2026-12-15 / 5.0 版），顺序与客户端模型选择器一致。
 * id 为 /v2/chat/completions 接受的值；images 按官方文档标注的原生多模态能力设置。
 * 网关 /v1/models 返回 404，目录不会自动刷新，官方上下线模型时需同步维护本表。
 */
const FALLBACK_MODELS: RawModel[] = [
  { id: "hy4", displayName: "Hy4", images: true, description: "最新旗舰模型，Agent 与多模专长" },
  {
    id: "hy4-flash",
    displayName: "Hy4 flash",
    images: true,
    description: "更轻量高效的日常主力模型（限时免费车道至 12/31，0.00x 倍率）",
  },
  { id: "step-5", displayName: "Step-5", images: false, description: "阶跃星辰新一代旗舰模型" },
  { id: "space-bunny", displayName: "Space-Bunny", images: true, description: "推理速度极快，支持原生多模态输入" },
  { id: "minimax-m4", displayName: "MiniMax-M4", images: false, description: "MiniMax 全新旗舰模型，办公场景王者" },
  {
    id: "deepseek-v4.1-flash",
    displayName: "Deepseek-V4.1-Flash",
    images: true,
    description: "1M 上下文窗口，原生多模态",
  },
  { id: "deepseek-v4-pro", displayName: "Deepseek-V4-Pro", images: false, description: "DeepSeek 旗舰模型，1M 上下文窗口" },
  { id: "glm-5.4", displayName: "GLM-5.4", images: true, description: "原生多模态，擅长视觉理解与专业任务" },
  { id: "glm-5.3", displayName: "GLM-5.3", images: false, description: "旗舰模型，擅长复杂软件工程与长程 Agent" },
  { id: "glm-5.3-flash", displayName: "GLM-5.3-Flash", images: true, description: "原生多模态，擅长视觉理解与专业任务" },
  { id: "glm-5.2", displayName: "GLM-5.2", images: false, description: "1M 上下文，擅长长程任务" },
  { id: "kimi-k3.1-pro", displayName: "Kimi-K3.1-Pro", images: false, description: "Kimi 全新旗舰模型，3 万亿级参数" },
  { id: "kimi-k3", displayName: "Kimi-K3", images: false, description: "擅长复杂长程自主任务与前端开发" },
  { id: "kimi-k2.8-preview", displayName: "Kimi-K2.8-Preview", images: false, description: "擅长复杂长程自主任务与科研推理" },
  { id: "minimax-m3.1-flash", displayName: "MiniMax-M3.1-Flash", images: true, description: "原生多模态，擅长 office / agentic / 编程" },
  { id: "mimo-v2.6-pro", displayName: "Xiaomi MiMo-V2.6-Pro", images: false, description: "旗舰推理模型，面向专业长程复杂工作流" },
];

function toDefinition(model: RawModel): ModelDefinition {
  return {
    id: model.id,
    displayName: model.displayName,
    ...(model.description ? { description: model.description } : {}),
    maxOutputTokens: DEFAULT_MAX_OUTPUT_TOKENS,
    capabilities: { images: model.images },
  };
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function positiveInteger(value: unknown): number | null {
  const parsed = typeof value === "number"
    ? value
    : typeof value === "string"
    ? Number(value)
    : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

export function modelsUrl(gatewayBase: string): string {
  return `${gatewayBase.replace(/\/+$/, "")}/v1/models`;
}

export function chatUrl(gatewayBase: string): string {
  return `${gatewayBase.replace(/\/+$/, "")}/v2/chat/completions`;
}

/** 把网关响应解析为 ModelDefinition 列表。 */
export function parseModelsResponse(body: unknown): ModelDefinition[] {
  const root = record(body);
  const source = Array.isArray(body)
    ? body
    : Array.isArray(root?.data)
    ? root.data
    : Array.isArray(root?.models)
    ? root.models
    : null;
  if (!source) throw new Error("WorkBuddy 模型发现响应不包含模型列表");
  const seen = new Set<string>();
  const models: ModelDefinition[] = [];
  for (const item of source) {
    const raw = typeof item === "string" ? { id: item } : record(item);
    if (!raw) continue;
    const id = text(raw.id ?? raw.model ?? raw.slug ?? raw.name);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const capabilities = record(raw.capabilities);
    const images = raw.supports_vision === true || raw.supportsVision === true ||
      capabilities?.images === true;
    models.push({
      id,
      displayName: text(raw.display_name ?? raw.displayName ?? raw.name ?? raw.title) ?? id,
      ...(text(raw.description) ? { description: text(raw.description)! } : {}),
      maxOutputTokens: positiveInteger(
        raw.max_output_tokens ?? raw.maxOutputTokens ?? raw.max_completion_tokens,
      ) ?? DEFAULT_MAX_OUTPUT_TOKENS,
      capabilities: { images },
    });
  }
  return models;
}

/**
 * 合并策略：以完整静态表为骨架，API 返回的同 id 模型覆盖其展示字段，
 * API 独有的模型追加到列表。这样无论网关返回多少模型，用户都能看到完整目录。
 */
export function mergeModels(
  remote: ModelDefinition[],
  fallback: ModelDefinition[],
): ModelDefinition[] {
  const byId = new Map<string, ModelDefinition>();
  for (const model of fallback) byId.set(model.id, { ...model });
  for (const model of remote) {
    const base = byId.get(model.id);
    byId.set(model.id, {
      id: model.id,
      displayName: base?.displayName ?? model.displayName,
      ...(model.description ?? base?.description
        ? { description: model.description ?? base!.description }
        : {}),
      maxOutputTokens: model.maxOutputTokens ?? base?.maxOutputTokens ??
        DEFAULT_MAX_OUTPUT_TOKENS,
      capabilities: {
        images: model.capabilities?.images ?? base?.capabilities?.images ?? false,
      },
    });
  }
  return [...byId.values()];
}

export function fallbackModels(): ModelDefinition[] {
  return FALLBACK_MODELS.map(toDefinition);
}

export const workbuddyModels: ModelSupport = {
  list: async ({ resource }, context: PluginContext): Promise<ModelDefinition[]> => {
    if (!resource) throw new Error("请先添加 WorkBuddy CN 凭证后再同步模型");
    const data = accountData(resource);
    const baseline = fallbackModels();
    try {
      const response = await context.network.fetch(modelsUrl(data.gatewayBase), {
        method: "GET",
        headers: authorizedGatewayHeaders(data.accessToken, data.gatewayBase),
      });
      if (response.status === 401 || response.status === 403) {
        // 凭证被拒时仍返回完整静态表，避免模型目录被清空；调用时会有明确的鉴权错误。
        return baseline;
      }
      if (response.status < 200 || response.status >= 300) return baseline;
      let body: unknown;
      try {
        body = JSON.parse(response.body) as JsonValue;
      } catch {
        return baseline;
      }
      const remote = parseModelsResponse(body);
      return remote.length > 0 ? mergeModels(remote, baseline) : baseline;
    } catch {
      // 网络异常同样回落完整静态表。
      return baseline;
    }
  },
};
