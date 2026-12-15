## What's New in v1.0.12

Download the installer for your platform from the assets below.

### Fixes

- **WorkBuddy CN model catalog matches the official 5.0 list.** The built-in
  catalog was a snapshot from the older CodeBuddy client and still listed
  retired model IDs such as `hy4-preview` (now returns `11102 service info not
  found`) alongside missing current ones. It now contains the 16 official
  models in the same order as the client picker — including `hy4`,
  `hy4-flash`, `step-5`, `minimax-m4`, `glm-5.4`, `kimi-k3.1-pro` and `kimi-k3` —
  with image capability flags taken from the official documentation. The
  retired IDs no longer appear in the model list, so they cannot be selected
  by mistake.

### Notes

- The gateway does not currently expose a working model-list endpoint, so the
  "Sync models" action falls back to this built-in catalog. Keeping the
  catalog aligned with the official list is what makes the list accurate.
- The macOS arm64 release is now built on an Intel runner via cross-compilation,
  avoiding the hosted arm64 runner capacity problems that blocked v1.0.11.

---

## v1.0.12 更新说明

从下方的 Assets 中下载对应你系统的安装包。

### 修复

- **WorkBuddy CN 模型目录与官方 5.0 内置清单对齐。** 此前内置目录是旧版 CodeBuddy
  客户端的快照，既保留了已下架的 `hy4-preview`（现在返回 `11102 service info not found`），
  又缺少当前在售的型号。现在目录与客户端选择器一致，包含官方 16 个模型：
  `hy4`、`hy4-flash`、`step-5`、`minimax-m4`、`glm-5.4`、`kimi-k3.1-pro`、`kimi-k3` 等，
  识图能力标记按官方文档设置。已下架的旧 ID 不再出现在列表里，不会误选。

### 说明

- 网关目前没有可用的模型列表接口，「同步模型」会回落到内置目录，因此内置目录与官方
  清单保持一致就是列表准确的前提。
- macOS arm64 安装包改为在 Intel runner 上交叉编译产出，绕开了此前阻塞 v1.0.11 的
  arm64 runner 容量问题。
