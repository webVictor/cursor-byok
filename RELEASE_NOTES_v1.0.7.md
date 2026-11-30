## What's New in v1.0.7

Download the installer for your platform from the assets below.

### Image Recognition Delegation

Text-only models can now handle image inputs. When you attach a screenshot in Cursor and your configured model does not support images natively, cursor-byok automatically converts the image into a text description before sending it to the model, so the conversation continues instead of failing.

- Two image readers: **Cursor native** (uses your Cursor session's built-in image recognition) and **a designated vision model** (routes through your own BYOK provider).
- Recognized descriptions are cached per image, so repeated retries and follow-up turns do not reprocess the same image.
- Add a **"Natively supports images"** toggle in model settings so you can tell cursor-byok which of your models can see images. By default all models are marked as image-capable; **uncheck it for text-only models** to enable delegation for them.

### Other Changes

- Updated the in-app **Usage Guide** link and all README download links to point to this repository.
- Maintenance: release channel and documentation now live under this repository.

---

## v1.0.7 更新说明

从下方的 Assets 中下载对应你系统的安装包。

### 图片识别委派

纯文本模型现在也能"看懂"图片了。当你在 Cursor 里贴了截图、而你配置的模型本身不支持图片时，cursor-byok 会先把图片转成文字描述再发给模型，对话得以继续，不再报错中断。

- 两种识图方式：**Cursor 原生识图**（复用你的 Cursor 会话）和**指定视觉模型**（走你自己的 BYOK 通道）。
- 识别结果按图片缓存，重试和多轮对话不会重复识别同一张图。
- 模型配置里新增了**「原生支持图片」**勾选框，用来告诉系统哪些模型能看图。默认所有模型都视为支持；**请给纯文本模型取消勾选**，这样图片识别委派才会对它生效。

### 其他改动

- 软件内的「使用教程」入口以及 README 里的下载链接，已全部指向本仓库。
