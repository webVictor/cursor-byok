## What's New in v1.0.11

Download the installer for your platform from the assets below.

### Fixes

- **Read-image thumbnails survive restarts and compaction.** Images read by tools
  were only stored in BYOK's own database, so Cursor's UI could not resolve the
  `DataBlobId` from its own KV and the thumbnails disappeared after a restart or
  history compaction. Read images are now synced to Cursor's KV before the tool
  call completes, linked as blob edges so startup GC keeps them, and excluded
  from pruning while still referenced by live messages. Completed images are no
  longer left flagged as over the size limit.

- **Generated images display correctly.** When a generated image had a file path,
  the inline base64 field was replaced with a placeholder string that Cursor's
  front end tried (and failed) to decode as an image. The inline data is now
  cleared in that case so the UI loads the image from its file path instead.

### Compatibility

- **Cursor 3.32–3.34+ prepared.** Agent WebSocket upgrades to `/agent/v1/run`
  and `/ws-reachability-probe` now return `426 Upgrade Required`, which makes
  newer Cursor clients fall back to HTTP/1.1 `RunSSE` + `BidiAppend` and keep
  using local BYOK models. Statsig bootstrap disables the WebSocket agent
  gates, `cursor.general.disableHttp1SSE` is locked to `false`, and the MITM
  proxy refuses those paths as a backstop. If you are staying on 3.30.14 no
  action is needed — these paths are not triggered by the current client.

### Notes

- 204/204 library tests pass, including the new regressions for image blob
  edges, prune protection, generated-image display and the 426 routes.

---

## v1.0.11 更新说明

从下方的 Assets 中下载对应你系统的安装包。

### 修复

- **Read 图片缩略图在重启/历史压缩后不再丢失。** 工具读取的图片此前只写入 BYOK 自己的数据库，
  Cursor UI 无法从自身 KV 解析 `DataBlobId`，重启或历史压缩后缩略图就消失了。
  现在 Read 图片会在工具调用完成前同步到 Cursor KV，并带上 blob 边界引用防止启动 GC 误删，
  prune 时也会保留仍被当前消息引用的图片。已完整持久化的图片不再被标记为超出大小限制。

- **生成的图片能正常显示了。** 生成图片已有落盘路径时，内联 base64 曾被替换成占位文本，
  Cursor 前端会把它当图片数据解码并失败。现在这种情况直接清空内联数据，
  让 UI 改从文件路径加载图片。

### 兼容性

- **为 Cursor 3.32–3.34+ 做好准备。** `/agent/v1/run` 与 `/ws-reachability-probe` 的 WebSocket 升级
  现在返回 `426 Upgrade Required`，让新版 Cursor 回退到 HTTP/1.1 `RunSSE` + `BidiAppend`，
  继续使用本地 BYOK 模型。同时 Statsig bootstrap 关闭 WebSocket agent gates、
  锁定 `cursor.general.disableHttp1SSE=false`，MITM 代理层也兜底拒绝这些路径。
  继续使用 3.30.14 无需任何操作——当前客户端不会触发这些路径。
