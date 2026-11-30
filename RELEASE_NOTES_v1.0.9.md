## What's New in v1.0.9

Download the installer for your platform from the assets below.

### Reliability

- **Cursor cloud requests now retry automatically.** Backend calls to `api2.cursor.sh` (commit message generation, plugin lists, conversation metadata, etc.) previously surfaced a red `unavailable` error as soon as a single connection failed or timed out. They are now retried up to 3 times with a short backoff, so a flaky proxy node no longer breaks the UI.
- **Fail fast instead of hanging 30 seconds.** Cursor backend calls now have a dedicated 15-second timeout, so a stalled connection fails quickly and the retry takes over. HTTP error responses (4xx/5xx) are returned as-is and never retried.

---

## v1.0.9 更新说明

从下方的 Assets 中下载对应你系统的安装包。

### 可靠性

- **Cursor 云服务请求现在会自动重试。** 之前对 `api2.cursor.sh` 的后端请求（生成 commit message、插件列表、会话元数据等）只要一次连接失败或超时就直接弹红色 `unavailable` 错误。现在最多重试 3 次并带短间隔退避，代理节点偶发抖动不再导致功能报错。
- **快速失败，不再干等 30 秒。** 对 Cursor 后端请求单独设了 15 秒超时，卡住的连接会快速失败并触发重试；HTTP 错误响应（4xx/5xx）视为正常结果，不做重试。
