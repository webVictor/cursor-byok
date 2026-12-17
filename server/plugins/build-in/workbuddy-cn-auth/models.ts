//! WorkBuddy CN 模型同步：以本机客户端的完整模型表为骨架，
//! 从模型网关 GET /v2/enterprises/personal/models 拉取到的模型覆盖/追加，保证始终展示完整列表。
import type { JsonValue, PluginContext } from "cursor-byok:plugin";
import type { ModelDefinition, ModelSupport } from "cursor-byok:model";
import { authorizedGatewayHeaders } from "./headers.ts";
import { accountData, isTokenExpired, refreshAccessToken } from "./resources.ts";

const DEFAULT_MAX_OUTPUT_TOKENS = 131_072;
const NON_CHAT_MODEL_TAGS = new Set([
  "text-to-image",
  "image-to-image",
  "text-to-video",
  "image-to-video",
]);

/**
 * 接口里存在两条 displayName 完全相同的 Hy4 flash（标准版 + 免费车道）。
 * 列表里用更明确的名称区分，避免看起来像重复项。
 */
const DISPLAY_NAME_OVERRIDES: Record<string, string> = {
  "hy4flash-free": "Hy4 flash（免费车道）",
};

/**
 * 静态表里的旧 ID 与接口新 ID 指向同一模型。历史配置（含已保存的凭证/模型选择）
 * 仍使用旧 ID，调用时映射到接口新 ID；列表只展示接口模型，避免同模型出现两次。
 */
const LEGACY_MODEL_IDS: Record<string, string> = {
  "hy4": "hy4std",
  "hy4-flash": "hy4flash",
  "kimi-k3": "kimi-k3-1",
};

/** 把历史配置中的旧模型 ID 映射为网关当前接受的 ID。 */
export function resolveModelId(id: string): string {
  return LEGACY_MODEL_IDS[id] ?? id;
}

type RawModel = {
  id: string;
  displayName: string;
  images: boolean;
  maxOutputTokens?: number;
  description?: string;
};

/**
 * WorkBuddy CN 官方内置模型目录（2026-12-15 / 5.0 版），顺序与客户端模型选择器一致。
 * id 为 /v2/chat/completions 接受的值；images 按官方文档标注的原生多模态能力设置。
 * 该表仅作网关发现失败时的兜底：正常同步走 /v2/enterprises/personal/models，
 * 官方上下线模型会自动反映，无需手工维护本表。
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
    maxOutputTokens: model.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS,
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
  return `${gatewayBase.replace(/\/+$/, "")}/v2/enterprises/personal/models`;
}

function fallbackModelsUrl(gatewayBase: string): string {
  return `${gatewayBase.replace(/\/+$/, "")}/console/enterprises/personal/models`;
}

export function chatUrl(gatewayBase: string): string {
  return `${gatewayBase.replace(/\/+$/, "")}/v2/chat/completions`;
}

function isNonChatModel(raw: Record<string, unknown>): boolean {
  if (raw.disabled === true) return true;
  if (!Array.isArray(raw.tags)) return false;
  return raw.tags.some((tag) => typeof tag === "string" && NON_CHAT_MODEL_TAGS.has(tag));
}

/** 把网关响应解析为 ModelDefinition 列表。 */
export function parseModelsResponse(body: unknown): ModelDefinition[] {
  const root = record(body);
  const nestedData = record(root?.data);
  const source = Array.isArray(body)
    ? body
    : Array.isArray(root?.models)
    ? root.models
    : Array.isArray(root?.data)
    ? root.data
    : Array.isArray(nestedData?.models)
    ? nestedData.models
    : null;
  if (!source) throw new Error("WorkBuddy 模型发现响应不包含模型列表");
  const seen = new Set<string>();
  const models: ModelDefinition[] = [];
  for (const item of source) {
    const raw = typeof item === "string" ? { id: item } : record(item);
    if (!raw || isNonChatModel(raw)) continue;
    const id = text(raw.id ?? raw.model ?? raw.slug ?? raw.name);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const capabilities = record(raw.capabilities);
    const images = raw.supportsImages === true || raw.supports_images === true ||
      raw.supports_vision === true || raw.supportsVision === true ||
      capabilities?.images === true;
    const description = text(raw.descriptionZh ?? raw.description);
    models.push({
      id,
      displayName: DISPLAY_NAME_OVERRIDES[id] ??
        text(raw.display_name ?? raw.displayName ?? raw.name ?? raw.title) ?? id,
      ...(description ? { description } : {}),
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

async function fetchRemoteModels(
  accessToken: string,
  gatewayBase: string,
  openId: string | null,
  context: PluginContext,
): Promise<{ status: number; models: ModelDefinition[] | null }> {
  for (const url of [modelsUrl(gatewayBase), fallbackModelsUrl(gatewayBase)]) {
    const response = await context.network.fetch(url, {
      method: "GET",
      headers: authorizedGatewayHeaders(accessToken, gatewayBase, "application/json", openId),
    });
    if (response.status === 401 || response.status === 403) {
      return { status: response.status, models: null };
    }
    if (response.status < 200 || response.status >= 300) continue;
    try {
      const body = JSON.parse(response.body) as JsonValue;
      const remote = parseModelsResponse(body);
      if (remote.length > 0) return { status: response.status, models: remote };
    } catch {
      continue;
    }
  }
  return { status: 0, models: null };
}

export const workbuddyModels: ModelSupport = {
  list: async ({ resource }, context: PluginContext): Promise<ModelDefinition[]> => {
    if (!resource) throw new Error("请先添加 WorkBuddy CN 凭证后再同步模型");
    const data = accountData(resource);
    const baseline = fallbackModels();
    let accessToken = data.accessToken;
    try {
      if (data.refreshToken && isTokenExpired(data)) {
        const refreshed = await refreshAccessToken(data, context.network);
        if (refreshed) accessToken = refreshed.accessToken;
      }
      let result = await fetchRemoteModels(accessToken, data.gatewayBase, data.openId, context);
      if ((result.status === 401 || result.status === 403) && data.refreshToken) {
        const refreshed = await refreshAccessToken(data, context.network);
        if (refreshed) {
          result = await fetchRemoteModels(
            refreshed.accessToken,
            data.gatewayBase,
            data.openId,
            context,
          );
        }
      }
      // 接口返回的目录已覆盖官方全部模型；同步成功时直接采用，避免与静态兜底表
      // 里的旧 ID（hy4 / hy4-flash / kimi-k3）产生同显示名的重复项。
      return result.models && result.models.length > 0
        ? result.models
        : baseline;
    } catch {
      // 网络异常同样回落完整静态表。
      return baseline;
    }
  },
};
