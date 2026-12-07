## What's New in v1.0.10

Download the installer for your platform from the assets below.

### Fixes

- **Plugin vision models work again.** WorkBuddy CN vision models such as
  **Hy4** and **DeepSeek-V4.1-Flash** were rejected before the provider call
  with `vision capability unavailable for plugin model`, so image requests
  failed no matter which model was selected. The run engine now receives the
  plugin registry and resolves plugin vision models correctly.

- **Stale failed image placeholders are cleared.** Earlier failed recognitions
  could leave `[Image not analyzed: ...]` text cached in the database, which
  stayed there even after the vision fix. A new migration removes those old
  placeholders so affected messages can be recognized again.

- **Checkpoint histories with regrouped tool rounds no longer crash.** When the
  stored history split a tool round into several messages but Cursor sent it
  back as one, aligning the two histories used the wrong side's index. That
  crashed the Run, or silently dropped the new turn when both sides happened
  to have the same length. Each side now computes its own cut point.

### Compatibility

- **`agent_v1.proto` synced with Cursor 3.31.15.** Adds the approval-flow
  `oneof`, session metadata (title, model, workspace, running/queued turn IDs),
  `message_id`, `all_workspaces`, and the `GetSessionBlobs` / `ListWorkspaces`
  RPCs. This is preparation for upgrading Cursor — no change is needed if you
  are staying on 3.30.14.

### Notes

- The migration-version test now derives its expected count from the actual
  migration list, so adding future migrations will not break it.
- `package-lock.json` corrected a stale `combined-stream` version left by an
  earlier release bump.

---

## v1.0.10 更新说明

从下方的 Assets 中下载对应你系统的安装包。

### 修复

- **插件视觉模型恢复可用。** WorkBuddy CN 的 Hy4、DeepSeek-V4.1-Flash 等视觉模型此前会在调用前被
  `vision capability unavailable for plugin model` 拦下，导致图片请求怎么切模型都失败。
  现在运行引擎会拿到插件注册表，能正确解析插件视觉模型。

- **清理失效的图片识别占位。** 早期识别失败会在数据库里留下 `[Image not analyzed: ...]` 文本，
  即使视觉修好后仍会一直存在。新迁移会清除这些旧占位，让受影响的消息重新识别。

- **工具轮被重新分组的对话不再崩溃。** 存储里把一个工具轮拆成多条、Cursor 发回来合并成一条时，
  历史对齐用错了下标，导致 Run 崩溃，或在两边条数相同时静默丢失新消息。
  现在两侧各自计算对齐位置。

### 兼容性

- **`agent_v1.proto` 同步到 Cursor 3.31.15。** 新增审批流 oneof、会话元数据（标题、模型、
  工作区、运行中/排队轮次 ID）、`message_id`、`all_workspaces` 以及 `GetSessionBlobs` /
  `ListWorkspaces` 两个 RPC。这是为升级 Cursor 做的准备；继续使用 3.30.14 无需任何操作。
