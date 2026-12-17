## What's New in v1.0.13

Download the installer for your platform from the assets below.

### Fixes

- **WorkBuddy CN model list no longer shows duplicates.** The model picker
  previously listed the same model twice because the built-in fallback catalog
  used legacy IDs (`hy4`, `hy4-flash`, `kimi-k3`) alongside the current gateway
  IDs (`hy4std`, `hy4flash`, `kimi-k3-1`). A successful sync now uses the
  gateway catalog directly, and the built-in catalog is only a fallback when
  the gateway is unreachable. The two "Hy4 flash" entries are now labelled
  "Hy4 flash" and "Hy4 flash (free tier)" so they are distinguishable. Saved
  selections using legacy IDs are still forwarded correctly via an ID mapping.

- **Real WorkBuddy model discovery and automatic token refresh.** The plugin
  now reads the official model catalog from
  `/v2/enterprises/personal/models` (35 chat models, non-chat media models
  filtered out) instead of a stale snapshot. Access tokens are proactively
  refreshed before expiry and retried once on HTTP 401/403, so model sync,
  chat, image recognition and commit messages keep working after token expiry.

- **Structured errors and more reliable requests.** Provider refusals and
  timeouts are now surfaced to Cursor as structured error details instead of
  generic failures. Prewarmed requests are routed locally instead of being
  rejected, the RunSSE first-frame wait was raised from 5s to 15s, and
  `auto_disable_unused_models` is forced off so enabled models stay enabled.

### Notes

- This release covers the changes from commits `81a0e3e`, `8073cd1` and `d3da5a0`.
- macOS arm64 packages are built on an Intel runner via cross-compilation.

---

## v1.0.13 更新说明

从下方的 Assets 中下载对应你系统的安装包。

### 修复

- **WorkBuddy CN 模型列表不再重复。** 此前内置兜底表使用旧 ID（`hy4`、`hy4-flash`、
  `kimi-k3`），与网关当前 ID（`hy4std`、`hy4flash`、`kimi-k3-1`）同时出现，导致同一模型
  在列表中显示两次。现在同步成功时直接使用网关目录，内置目录仅在网关不可用时兜底；
  两条 "Hy4 flash" 分别标注为 "Hy4 flash" 与 "Hy4 flash（免费车道）" 以便区分。
  已保存的旧 ID 模型选择通过映射表仍可正常调用。

- **真实的 WorkBuddy 模型发现与自动刷新 token。** 插件从官方接口
  `/v2/enterprises/personal/models` 读取模型目录（35 个对话模型，已过滤文生图/视频），
  不再依赖过期快照。access token 会在过期前主动刷新，遇到 HTTP 401/403 自动重试一次，
  模型同步、对话、识图和 commit message 在 token 过期后仍可继续工作。

- **结构化错误与更稳定的请求。** 模型供应商拒绝和超时现在以结构化错误信息返回给
  Cursor，而不是笼统失败；预热请求改为本地路由而不再被拒绝；RunSSE 首帧等待从 5 秒
  提高到 15 秒；强制关闭 `auto_disable_unused_models`，避免已启用模型被自动禁用。

### 说明

- 本版本包含提交 `81a0e3e`、`8073cd1`、`d3da5a0` 的改动。
- macOS arm64 安装包在 Intel runner 上交叉编译产出。
