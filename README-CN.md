<div align="center">

# cursor-byok

运行在本机的 Cursor 后端：用你自己的模型 API，保留 Agent 工具、Skills 和 MCP。

[English README](./README.md) · [下载](https://github.com/webVictor/cursor-byok/releases/latest) · [Telegram](https://t.me/cursor_byok)

[![Release](https://img.shields.io/github/v/release/webVictor/cursor-byok?style=flat-square)](https://github.com/webVictor/cursor-byok/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/webVictor/cursor-byok/total?style=flat-square)](https://github.com/webVictor/cursor-byok/releases)
[![License](https://img.shields.io/github/license/webVictor/cursor-byok?style=flat-square)](./LICENSE)
[![Platforms](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey?style=flat-square)](https://github.com/webVictor/cursor-byok/releases/latest)

</div>

![将 cursor-byok 连接到多种模型 API](./images/en-brand-1.png)

![cursor-byok 控制面板](./images/en-home-1.png)

## 这是什么

**cursor-byok** 在你的电脑上充当 Cursor 的本地后端。Cursor 把 Agent 请求发给本服务，本服务再转发到你配置的 OpenAI / Anthropic 兼容接口。

API Key 和设置只存在本机。模型流量仍会发往你选择的上游。本项目是独立项目，与 Cursor 官方没有关联。

当前维护和发版仓库是 [webVictor/cursor-byok](https://github.com/webVictor/cursor-byok)。与已归档上游的关系见 [本仓库与上游](#本仓库与上游)。

## 功能

- **自定义模型通道：** 每个模型独立配置地址、凭据、模型 ID、Header 和额外参数。
- **多种协议：** OpenAI Responses、OpenAI Chat Completions、Anthropic Messages。
- **内置供应商插件：** 含 ZCode（智谱 Coding Plan），复刻官方客户端身份。
- **Agent 循环：** 工具调用、Skills、MCP、子代理、多轮对话。
- **本地存储：** SQLite 检查点、启动时清理死血统、单文件设备迁移导出。
- **管理界面：** 模型编辑、连接测试、用量与缓存、插件与系统设置。
- **桌面应用：** macOS / Windows / Linux，更新通道指向本仓库的 GitHub Releases。

## 快速开始

1. 从 [GitHub Releases](https://github.com/webVictor/cursor-byok/releases/latest) 下载对应系统的安装包。
2. 打开 cursor-byok → **Cursor 配置**，按提示初始化本地 CA。
3. 在模型设置中添加模型（服务地址、API Key、模型名称），保存并运行 **测试**。
4. 保持 cursor-byok 运行。
5. **首次安装或升级 Cursor 后，完全退出并重新启动 Cursor，再新开一个对话**，在模型列表里选你配置的模型，不要选 **Auto**。

配置完成前已经打开的对话不会接到本地后端。

## 模型配置

每个保存的模型就是一条独立的上游通道。

![模型设置页面](./images/en-model-1.png)

| 模型系列 | 模型类型 | 请求协议 |
| --- | --- | --- |
| Claude 系列 | **Anthropic** | Messages API |
| GPT / OpenAI 系列 | **OpenAI** | **Responses API**（优先；Chat Completions 容易丢掉提示词缓存） |
| 其他模型 | **OpenAI** | **Chat Completions API** |

常用字段：模型类型、请求协议、服务器地址（基础地址或完整 URL）、API Key、上游模型标识、Cursor 里显示的名称、上下文 / 最大输出 Token、推理强度、JSON Header、额外 JSON 参数。只填写服务商文档里有的字段。

ZCode 可通过插件导入凭证；插件启用后，手动模型也可以打开「伪造 ZCode 环境」。

## TAB 补全

Cursor 的 Tab 补全走独立 TAB 服务，不经过对话模型通道。在 **系统设置 → TAB 设置** 中选择：

- **公益服务（默认）：** 项目提供的公共服务，无需额外配置。
- **直连：** 使用当前登录 Cursor 账号对应的官方 TAB 服务。
- **自定义：** 自建 TAB 服务。最后一版源码在已归档上游：[`cursor-tab-server`](https://github.com/leookun/cursor-byok/tree/archive/v0.0.49/cursor-tab-server)。

改 TAB 模式后请重启 Cursor 并新开对话。

## 与官方账号并存

- 用自己的 Cursor 账号登录。若还停在旧版生成的假账号上，先退出再登录自己的账号。
- 账号有官方额度时，官方模型与本地模型可以混用。
- **Auto 只走官方模型。** 没有官方额度时，请手动选本地模型。
- 插件、代码库索引等 IDE 功能可继续使用。

## 数据流转

```text
Cursor 客户端
    │  Agent 请求、工具结果、KV blob
    ▼
cursor-byok（本机本应用）
    │  OpenAI / Anthropic 兼容 HTTP
    ▼
你配置的模型 API
```

密钥只作为请求头发往该 API，不会上传到本项目的服务器。

## 项目结构

```text
cursor-byok/
├── apps/desktop/          桌面 UI（React）与 Tauri 壳
├── server/                本地 Cursor 后端、存储、插件、管理 API
├── crates/semble-core/    本地代码索引 / 搜索
├── protocols/cursor/      捕获的 Cursor protobuf（唯一来源）
├── support/               协议提取、抓包、基准测试
├── .agents/skills/        各区域贡献规则
└── .github/workflows/     CI 与桌面 GitHub Release
```

## 本地开发

需要 Rust、Node.js / npm，以及 Tauri 2 的系统依赖。

```bash
npm --prefix apps/desktop install
make dev-web          # 后端 + Vite
make dev-desktop      # Tauri
make check            # fmt、clippy、测试、前端检查，与 CI 相同
```

改代码前请读 [AGENTS.md](./AGENTS.md) 和 [`.agents/skills/`](.agents/skills/)。

## 本仓库与上游

cursor-byok 由 [leookun](https://github.com/leookun) 在 [leookun/cursor-byok](https://github.com/leookun/cursor-byok) 创建。该仓库已于 **2026 年 10 月归档**。

**本仓库是后续维护点：** 修复、ZCode、存储与瘦身、更新签名、GitHub Release 都在 [webVictor/cursor-byok](https://github.com/webVictor/cursor-byok) 发布。安装包和 `latest.json` / `update.json` 指向这里。

原仓库的 MIT 代码仍是基础。致谢原作者和上游贡献者；本仓库在那棵提交树上继续维护。

## 社区

- [Telegram](https://t.me/cursor_byok)
- QQ 群：`1095916242`、`1094411438`、`1095918002`、`1094419321`

反馈问题时请带上操作系统、cursor-byok 版本、模型类型、协议、已脱敏的服务地址、错误信息和复现步骤。不要粘贴 API Key。

## 许可证

[MIT License](./LICENSE)。Copyright (c) 2026 leookun, zkldwxz。

原仓库贡献者：

<a href="https://github.com/leookun/cursor-byok/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=leookun/cursor-byok" alt="leookun/cursor-byok 贡献者" />
</a>
