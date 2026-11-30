## What's New in v1.0.8

Download the installer for your platform from the assets below.

### Stability

- **Old conversations resume again.** A background checkpoint cleanup could delete the local checkpoint a conversation pointed at without clearing the reference, causing `FOREIGN KEY constraint failed` when reopening older threads. Cleanup now clears dangling references, and conversation recovery self-heals if a checkpoint is missing. Your Cursor-side chat history was never affected.
- **Startup no longer blocks on database maintenance.** Pruning now runs 15 seconds after the service is ready. Databases over 512 MB skip automatic full-file VACUUM (SQLite reuses freed pages on its own), and VACUUM decisions use real reclaimable space instead of total file size.

### Subagents

- Subagent contexts now diff against stored history when no wire checkpoint is present, so unchanged MCP directory listings are not repeated on every turn.
- Background subagent completions are settled back into the conversation with status, timing, reason and output path.
- The `Task` tool resolves its `model` parameter by display name, provider model ID, or the trailing segment of either, and reports ambiguous names instead of guessing.

### Performance & Compatibility

- Context compilation reads rules, skills, subagents and MCP definitions directly by Blob ID, falling back to a refresh only when a Blob is missing. Blob GET/SET timeouts reduced from 10/30 minutes to 2 minutes.
- RunSSE waits at most 5 seconds for the first BidiAppend and returns 504 instead of hanging indefinitely.
- Cached HTTP clients are rebuilt automatically when the system proxy configuration changes, so switching proxy tools takes effect immediately.
- Context usage statistics are now tracked per model, excluding vision calls and zero-usage records.
- Image recognition no longer caches failed descriptions, and reasoning effort defaults are applied only when reasoning is actually enabled.

---

## v1.0.8 更新说明

从下方的 Assets 中下载对应你系统的安装包。

### 稳定性

- **老对话可以正常恢复了。** 后台 checkpoint 清理之前会删掉会话指向的本地 checkpoint，却没清空引用，重新打开老对话时报 `FOREIGN KEY constraint failed`。现在清理时会同步清空悬空引用，且会话恢复时发现 checkpoint 缺失会自动重建。Cursor 侧的聊天记录一直不受影响。
- **启动不再被数据库维护阻塞。** 清理改为服务就绪后 15 秒后台执行；超过 512 MB 的数据库跳过自动全库 VACUUM（SQLite 本身会复用空闲页）；VACUUM 判断改用真实可回收空间，而不是整个文件大小。

### 子代理

- 没有 wire checkpoint 时，子代理上下文改为按存储历史做 diff，未变化的 MCP 目录列表不会每轮重复追加。
- 后台子代理的完成态现在会结算回会话，包含状态、耗时、原因与输出路径。
- `Task` 工具的 `model` 参数支持按显示名、服务商模型 ID 或两者尾段解析；遇到重名会明确报错，不再随机匹配。

### 性能与兼容性

- 上下文编译改为按 Blob ID 直接读取 rules / skills / subagents / MCP 定义，仅在 Blob 缺失时才刷新；Blob 读写超时从 10/30 分钟降到 2 分钟。
- RunSSE 等待首个 BidiAppend 最多 5 秒，超时返回 504，不会一直挂起。
- 系统代理配置变化时自动重建缓存的 HTTP 客户端，切换代理工具能立即生效。
- 上下文用量统计按模型区分，并排除视觉调用与零用量记录。
- 图片识别失败不再写入缓存；reasoning effort 默认值只在真正开启 reasoning 时才补上。
