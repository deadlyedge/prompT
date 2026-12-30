<p align="center">
  <img src="../design/logo-pt-128.png" width="96" height="96" alt="promp-t —— 本地 ComfyUI 提示词、PNG 元数据与 EXIF 查看器 logo" />
</p>

<h1 align="center">promp-t</h1>

<p align="center">
  <strong>极简、本地、离线的图片元数据查看器：查看 ComfyUI 提示词、PNG 元数据与相机 EXIF。</strong><br />
  拖入图片即可查看预览与提示词、生成参数，按节点名称列出 ComfyUI 工作流中的所有文本输入框，用方向键浏览同目录图片，并点击任意字段复制。
</p>

<p align="center">
  <a href="https://github.com/deadlyedge/prompT/releases/latest"><img src="https://img.shields.io/badge/download-latest%20release-brightgreen" alt="下载最新版本" /></a>
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT 许可证" />
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-informational" alt="支持 Windows、macOS 与 Linux" />
  <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri&logoColor=white" alt="基于 Tauri v2" />
  <img src="https://img.shields.io/badge/offline-100%25%20local-success" alt="完全本地离线运行" />
</p>

[English README](../README.md)

<p align="center">
  <img src="../data/screen2026-12-19.jpg" width="600" alt="promp-t 界面截图 —— 本地 ComfyUI PNG 元数据与提示词查看器，展示 Prompt、采样参数与 Workflow Parse 文本输入" />
</p>

## 可选集成（Arke 与 Windows 资源管理器）

promp-t 可以完全独立使用：拖入图片查看、用命令行参数打开图片、用键盘浏览同目录图片、点击复制任意字段，都不依赖任何文件管理器。下面的跟随与打开方式只是给文件管理器用户的附加功能，不安装或不开着 Arke 也能完整使用 promp-t。

### 跟随 Arke

在 **Settings** 中（**Always on top** 下方）勾选 **Follow Arke** 后，在 [Arke](https://github.com/Koimsurai/Arke)（一款快捷、面向键盘操作的 Windows 文件管理器）里选中图片时 promp-t 会实时更新预览。搭配 **Always on top** 可以把元数据面板固定显示在 Arke 旁边。选中的非图片文件会被忽略。Arke 刻意不提供插件系统，而是对外提供一个文档化的本地 JSON 接口 —— [Arke Integration API](https://github.com/Koimsurai/Arke/blob/main/docs/integration.md) —— promp-t 的跟随功能正是基于它实现的。

### 跟随 Windows 资源管理器

在 **Settings** 中勾选 **Follow Windows Explorer** 后，在前台资源管理器窗口中选中图片时 promp-t 会更新预览，多标签窗口会跟随当前活动标签页（仅 Windows）。

### Open with（打开方式）

以图片路径启动 promp-t（例如来自 Arke 等文件管理器的自定义命令）即可直接打开该图片；应用已在运行时再次启动，会把路径交给已有窗口，而不是再开一个窗口。

### 在 Arke 中设置

1. 在 Arke 中打开 **设置 › 右键菜单 › 自定义命令**，添加命令：
   - 名称：`promp-t`
   - 命令行：`promp-t.exe {file}` —— `promp-t.exe` 不在 `PATH` 中时写完整路径；路径引号由 Arke 自动添加，且该命令仅在选中单个文件时显示。
2. 在 **设置 › 键盘快捷键** 最下方，为 `promp-t` 自定义命令绑定快捷键。
3. 在 Arke 中选中图片后按快捷键，promp-t 会在已有窗口中打开它；在 promp-t 的 **Settings** 中勾选 **Follow Arke**（并可按需开启 **Always on top**），即可不按快捷键也自动跟随选中项。

### 不给 Arke 写插件，也能扩展它

如果你想为 Arke 做另一个伴随工具 —— 预览器、转换器、提示词工具、启动器或脚本 —— 这正是 promp-t 使用的模式，而且完全不需要改动 Arke 本身：

- **不启动辅助进程。** promp-t 用 `WM_COPYDATA` 把 Arke 的 `state` 请求发到 Arke 窗口（Arke 为热键和对话框跳转准备的快速通道），并在一个隐藏的 message-only 窗口接收回复。若可以接受每次查询启动一个进程，Arke 的命令行通道（`arke --api`）返回同样的 JSON。
- **不依赖配置或 PATH。** Arke 的窗口通过 `ArkeWindow` 窗口类查找，安装版与便携版都能在运行时被找到。
- **自定义命令与快捷键就是集成点。** `{file}`、`{sources}`、`{dir}` 与 `{list}` 覆盖单选与多选，任何自定义命令都能在 设置 › 键盘快捷键 中绑定快捷键。
- **单实例转发让它更顺手。** 后续启动会把参数交给第一个窗口，按快捷键就像刷新同一个视图，而不是不断弹出新窗口。

读取 `state`、响应 `selection`、注册自定义命令与快捷键、复用同一个窗口 —— 整套做法就这些。promp-t 自身的实现在 [`src-tauri/src/arke.rs`](../src-tauri/src/arke.rs) 和 [`src/hooks/useArkeFollow.ts`](../src/hooks/useArkeFollow.ts)，接口文档见 [Arke 集成指南](https://github.com/Koimsurai/Arke/blob/main/docs/integration.md)。

## 下载

在 [GitHub Releases](https://github.com/deadlyedge/prompT/releases/latest) 获取单文件可执行程序：

| 平台 | 发布产物 |
|---|---|
| Windows | `promp-t-<version>-windows-x64.exe` |
| macOS | `promp-t-<version>-macos-<arch>` |
| Linux | `promp-t-<version>-linux-x64` |

无需安装、无需账号。下载后直接启动，把图片拖进窗口即可。最终用户不需要 Bun、Node.js、Rust、Python、exiftool，也不需要联网 —— promp-t 完全离线运行，不会上传你的文件。

## 为什么做这个工具

在使用 ComfyUI 或其他 AI 图片生成工具时，经常会使用 LLM 或 prompt enhance 等节点优化提示词，而这些优化后的提示词常常不会保存在最终作品中，导致提示词与生成结果不一致。

我平时使用 ComfyUI 的 `basic_data_handling/save_IMAGE_to_file` 节点保存图片，让最终提示词和采样参数完整写入 PNG。但 QuickLook 和大多数图片查看器对这类 PNG 元数据的支持有限，查看仍然不方便，因此做了这个专注的小工具。

promp-t 适合这些场景：

- **ComfyUI 提示词查看器** —— 读取保存的 `Prompt`、`Negative Prompt`、`Steps`、`Sampler`、`Schedule Type`、`CFG Scale`、`Seed`、`Size`，并在存在 API `prompt` 图时显示 `Model`、`CLIP`、`VAE`、`LoRA` 模型信息。
- **工作流文本检查器** —— 解析 PNG 的 `workflow` / `prompt` 块，按节点名称列出所有文本输入框。
- **PNG 元数据查看器** —— 在本地查看 ComfyUI 的 `parameters`、`workflow`、`prompt` 元数据。
- **EXIF 查看器** —— 查看相机、镜头、曝光、拍摄时间、GPS、软件等字段。
- **提示词复制助手** —— 点击任意元数据字段、文件名或目录路径即可复制。
- **工作流复制助手** —— 复制保存的 workflow，并把 `parameters` 中的提示词注入为纯文本 Note 节点，可直接粘贴回 ComfyUI（仅对带 UI workflow 的 PNG 显示）。
- **打开方式（Open with）** —— 支持通过文件路径参数打开图片，再次启动时复用已有窗口，不依赖任何文件管理器。
- **可选的跟随集成** —— 可选跟随 [Arke](https://github.com/Koimsurai/Arke)（一款快捷、适合键盘操作的 Windows 文件管理器）或前台 Windows 资源管理器窗口中选中的图片，多标签窗口会跟随当前活动标签页（仅 Windows）。
- **设置、窗口置顶、系统托盘与窗口位置记忆** —— 勾选要显示的字段、启用窗口置顶、关闭窗口时隐藏到系统托盘、开机启动、用全局快捷键激活/隐藏窗口、可选开启 Arke 或资源管理器跟随，并在退出时保存窗口位置和尺寸；所有设置保存在本地。

## 功能

### ComfyUI 元数据

- 从 PNG `tEXt` 和未压缩 `iTXt` 块读取 A1111 风格的 ComfyUI `parameters`：`Prompt`、`Negative Prompt`、`Steps`、`Sampler`、`Schedule Type`、`CFG Scale`、`Seed`、`Size`。
- 从 PNG `prompt` 块（API 图）读取模型信息：`Model`（`ckpt_name` / `unet_name` / `gguf_name`）、`CLIP`（`clip_name*`）、`VAE`（`vae_name`）与 `LoRA`（`lora_name` 及 `loras` JSON 中的名称），按首次出现顺序去重并分行显示。
- **Workflow Parse** 字段（默认开启）：从 `workflow`（UI 图）或 `prompt`（API 图）块提取文本输入框，按节点名称逐条列出，例如 `Prompt #34`、`System Prompt #35`、`StringFormat #36`。
  - 支持 `widgets_values_named`、旧版位置式 `widgets_values`，以及 subgraph 定义中的节点。
  - 跳过 muted/bypassed 节点、已被连线覆盖的旧 widget 值、Markdown 说明节点和 JSON 风格的配置字符串。
  - 使用 UTF-8 解码（非法 UTF-8 时回退 Latin-1），正常显示中文及其他非 ASCII 提示词。
- 如果 PNG 只有 workflow 数据、没有保存 `parameters`，面板会显示提示，建议使用 ComfyUI 的 `basic_data_handling/save_IMAGE_to_file` 节点，而不是显示一排空值。
- Steps、Sampler、Schedule Type、CFG Scale、Seed、Size 以紧凑可换行的迷你 badge 显示在提示词下方，点击任意 badge 可复制其 value；`Model`、`CLIP`、`VAE`、`LoRA` 保持普通行显示，多个 CLIP 或 LoRA 值分行排列。
- **Settings** 区域包含 `Always on top` 开关、带简短说明的 `Stay in system tray` 勾选项、带简短说明的 `Launch at login` 勾选项、带简短说明与可点击快捷键按钮的 `Toggle window shortcut` 勾选项（点击按钮可录制新的快捷键）、带简短说明与 Arke 仓库链接的 `Follow Arke` 勾选项、`Follow Windows Explorer` 勾选项、`Remember window position and size` 勾选项（后两者各带简短说明），以及按 `Parameter`（`Prompt`、`Negative Prompt`、`Generation Parameters`）、`Workflow`、`General` 分组并带分割线的字段勾选列表；`Generation Parameters` 统一控制 Steps、Sampler、Schedule Type、CFG Scale、Seed、Size、Model、CLIP、VAE、LoRA，旧的逐项勾选会自动迁移。空状态默认展开，拖入图片后默认折叠。设置自动保存到 `localStorage`。
- Settings 底部的 **About** 区域显示应用版本、GitHub 仓库地址与最新 Release 地址；点击版本号可复制，点击 GitHub 与最新 Release 会在默认浏览器中打开链接。

### 空状态、反馈与设置

- 拖入前与拖入后共用同一套两栏布局：空状态预览区显示程序图标、`promp-t` 与一行功能说明，右侧面板只显示拖入说明和展开的 **Settings**。
- 窗口宽度小于 640px 时，空状态与有图状态一样保持右侧半透明浮层。
- 临时反馈统一显示在窗口顶部居中的 badge 中，5 秒后消失：拖入不支持的文件（不扫描、不切换文件夹）、复制成功/失败（`Copied` / `Failed`）、Always on top、系统托盘、开机启动与快捷键失败、打开链接失败（`Failed to open link`）。
- 文件读取失败仍在面板内联显示（`Failed to read file: ...`）。
- **Always on top** 控制窗口是否置顶，启动时从 `localStorage` 恢复。
- **Stay in system tray** 开启系统托盘图标与 `Show / Hide`、`Quit` 菜单（Windows 上双击托盘图标同样切换窗口，macOS 上单击）。之后关闭窗口会清空当前显示的图片并隐藏到托盘而不是退出应用，下次显示时回到空状态；最小化、托盘切换和全局快捷键只隐藏窗口、保留当前图片。启动时从 `localStorage` 恢复。
- **Launch at login** 把 promp-t 加入系统启动项（Windows 写当前用户的 Run 键，macOS 使用 LaunchAgent）；同时开启 **Stay in system tray** 时开机会静默启动到托盘。启动时会读取系统启动项校正勾选状态，手动删除启动项或移动可执行文件后会自动变为关闭。
- **Toggle window shortcut** 注册全局快捷键（默认 `Win+Ctrl+Numpad .`，保存在 `localStorage`），在任意位置激活或隐藏窗口：窗口在其它窗口后面、已最小化或已隐藏时会显示并聚焦，窗口已聚焦时则隐藏。在 **Settings** 中点击快捷键按钮后按下新的组合即可修改；组合需要 Ctrl、Alt、Shift 或 Win 加一个按键，按 Esc 取消录制。被其他程序占用的组合会被拒绝，原有快捷键保持生效。
- **Follow Arke** 会在 Arke 中切换选中文件时更新显示图片，启动时从 `localStorage` 恢复，选项下方的链接可打开 Arke 仓库。
- **Follow Windows Explorer** 会在前台资源管理器窗口中切换选中文件时更新显示图片，多标签窗口跟随当前活动标签页（仅 Windows），启动时从 `localStorage` 恢复。
- **Remember window position and size** 在关闭窗口时保存窗口位置与尺寸，下次启动时恢复；保存位置所在的显示器已断开时忽略该位置。窗口数据保存在 `localStorage`。

### 复制 workflow + 提示词

- 点击 Path 下方的 `Workflow + Prompt`，可复制可粘贴回 ComfyUI 的工作流 JSON。该行仅在图片包含合法 UI `workflow` 块（JSON 含 `nodes` 数组）时显示。
- 正向与负向提示词只从 PNG `parameters` 块读取；存在时以纯文本 `Note` 节点加入原有 `workflow`（UI 图）中现有节点旁边，其他节点、连线与 subgraph 保持不变。
- `parameters` 没有提示词时，原样复制 `workflow` 块内容。
- 没有合法 UI `workflow` 块的图片（包括只有 API `prompt` 块的图片）不显示 `Workflow + Prompt` 行。
- 复制内容基于 PNG 元数据在内存中构建，不会修改图片或写入磁盘。

### 图片浏览与预览

- 把图片拖入窗口即可显示自适应预览和同一文件的元数据。
- 按自然文件名排序（`img2` 排在 `img10` 之前）浏览同目录图片：
  - `←` / `↑` 切换上一张，`→` / `↓` 切换下一张（首尾不循环）。
  - 在图片区域或底部页码区域滚动鼠标滚轮也可翻页（按手势节流并归一化 `deltaMode`）。
  - 后台预读前后相邻图片到小型 LRU 缓存（图片字节 + 元数据预热），切换时通常无需再显示 loading。
- 文件夹监听：当前目录新增、删除或重命名图片时会自动刷新列表。当前图片仍在时保持选中；被删除时自动选中下一位（末尾则回退到前一位）。
- 窄屏适配：窗口宽度小于 640px 时，元数据面板以半透明浮层显示在右侧，预览图片撑满窗口并居左显示。

### 复制、格式与隐私

- 点击任意元数据字段（包括生成参数 badge）、文件名或目录路径即可复制，窗口顶部居中显示 5 秒的 `Copied` / `Failed` badge。
- 支持格式：JPG、PNG、WebP、HEIC、AVIF、TIFF（能否预览和读取元数据取决于文件本身及系统解码支持）。
- 不支持 RAW 和视频。
- 全部通过 Tauri 原生文件系统、剪贴板与 opener 接口在本地完成，无遥测、无网络请求、无云同步；GitHub、Release 与 Arke 链接会在系统默认浏览器中打开。
- 单文件可执行程序体积小，Windows 版本约 4 MiB。

## 元数据字段

### ComfyUI 字段

| 字段 | 来源 |
|---|---|
| Prompt、Negative Prompt | ComfyUI `parameters` 文本 |
| Steps、Sampler、Schedule Type、CFG Scale、Seed、Size | ComfyUI `parameters` 文本（`Generation Parameters`） |
| Model、CLIP、VAE、LoRA | ComfyUI `prompt` API 图中的模型加载节点（`Generation Parameters`） |
| Workflow Parse | 从 `workflow` / `prompt` PNG 块提取的文本输入框，按节点名称列出 |

### EXIF 字段

`Make`、`Model`、`Lens Model`、`Focal Length`（mm）、`F Number`（f/）、`Exposure Time`（1/250）、`ISO`、`Date Taken`、`Exposure Compensation`、`Flash`、`White Balance`、`Image Width`、`Exif Image Width`、`Exif Image Height`、`GPS Latitude`、`GPS Longitude`、`Software`。

缺失的已选 EXIF / Prompt / Workflow 字段显示 `—`；缺失的生成参数不显示。没有可读元数据的 PNG 显示 `No metadata`，不影响预览。

## 使用

1. 启动 promp-t。
2. 把一张图片拖进窗口。
3. 在右侧面板查看元数据；使用 **Settings**（拖入图片前默认展开，拖入图片后默认折叠）增减字段、启用 **Always on top**、开启系统托盘驻留、开机启动、开启 **Follow Arke** 或 **Follow Windows Explorer**，或开启窗口位置与尺寸记忆。
4. 使用方向键或在图片区域 / 页码区域滚动鼠标滚轮切换同文件夹内的图片。
5. 点击元数据字段、文件名或目录路径即可复制对应内容，或点击 **Workflow + Prompt** 复制可直接粘贴回 ComfyUI 的工作流（仅当图片包含 UI workflow 时显示）。

| 操作 | 快捷键 / 手势 |
|---|---|
| 上一张图片 | `←` / `↑` 或向上滚动滚轮 |
| 下一张图片 | `→` / `↓` 或向下滚动滚轮 |
| 激活 / 隐藏窗口 | 已启用的快捷键（默认 `Win+Ctrl+Numpad .`） |

## 运行依赖

发布产物是内嵌前端与 Rust 代码的单文件可执行程序。

| 平台 | 运行依赖 |
|---|---|
| Windows | Windows 10/11 x64；Microsoft Edge WebView2 Runtime（Windows 11 通常自带，Windows 10 一般随 Edge 安装；缺失时需手动安装） |
| macOS | 系统自带 WebKit（`WKWebView`），无需额外运行时 |
| Linux | WebKitGTK 4.1、GTK 3、librsvg2，以及可用的 X11 或 Wayland 会话；Debian/Ubuntu 可安装 `libwebkit2gtk-4.1-0 libgtk-3-0 librsvg2-2` |

补充说明：

- 剪贴板使用操作系统自带剪贴板；图片通过 Tauri 原生文件接口读取，不需要额外服务或命令行工具。
- Linux 各发行版包名可能不同，例如 Fedora 对应 `webkit2gtk4.1`、`gtk3`、`librsvg2`。
- HEIC / AVIF 能否预览取决于系统 WebView 的解码支持。

## 常见问题

**怎么查看 ComfyUI PNG 的提示词？**
把 PNG 拖进 promp-t。如果图片保存了 `parameters` 元数据，Prompt 字段会直接显示；否则请在 **Settings** 中确认 **Workflow Parse** 已开启，它会按节点名称列出保存在 workflow 块中的文本输入框。

**为什么有些 ComfyUI PNG 没有 Prompt 或 parameters？**
ComfyUI 默认的保存节点不会写入 A1111 风格的 `parameters`。使用 ComfyUI 的 `basic_data_handling/save_IMAGE_to_file` 节点保存图片，可以把优化后的提示词、采样器、种子和尺寸写入 PNG。缺少参数元数据时 promp-t 会给出相应提示。

**为什么 Workflow Parse 显示的提示词可能与最终成图不同？**
Workflow Parse 列出的是 PNG 中实际保存的文本输入框内容。由 LLM 节点在运行时生成、且从未写回文本输入框的提示词无法从工作流图中还原。

**怎样复制带提示词的 workflow 到 ComfyUI？**
点击 Path 行下方的 **Workflow + Prompt**。promp-t 会复制图片保存的 `workflow` JSON，并在 `parameters` 块包含 `Prompt` / `Negative Prompt` 时把它们作为纯文本 `Note` 节点加入工作流。在 ComfyUI 画布中粘贴（`Ctrl+V` / `Cmd+V`）即可加载。没有合法 UI `workflow` 块的 JPEG 或 PNG 不显示 **Workflow + Prompt** 行。

**怎样让 promp-t 跟随 Arke 中选中的图片？**
在 **Settings** 中勾选 **Follow Arke** 并保持 Arke 运行，在 Arke 中选中图片时 promp-t 会更新预览（仅 Windows）。Arke 中的设置方法见 [在 Arke 中设置](#在-arke-中设置)，其他伴随工具的开发思路见 [不给 Arke 写插件，也能扩展它](#不给-arke-写插件也能扩展它)。

**可以跟随 Windows 资源管理器里选中的图片吗？**
可以（仅 Windows）。在 **Settings** 中勾选 **Follow Windows Explorer**，然后在资源管理器窗口中选中图片即可。多标签窗口会跟随当前活动标签页；虚拟文件夹（此电脑、回收站、主文件夹）、压缩包内的项以及非图片文件会被跳过。

**promp-t 可以离线使用吗？会上传文件吗？**
可以。promp-t 完全离线运行，只通过 Tauri 原生文件接口读取你拖入的文件；没有遥测、网络请求或云同步。

**可以编辑 EXIF 或转换图片格式吗？**
不可以。promp-t 刻意保持只读和专注：不支持 EXIF 写入、图库、RAW/视频、缩放或旋转。

## 开发环境

- [Bun](https://bun.sh) 1.4.x（使用 Bun 1.4.4 验证；包管理与脚本运行均使用 Bun，不需要 Node.js / npm / yarn / pnpm）
- Rust stable（项目使用 Rust 2024 edition，需要 Rust 1.85+；使用 1.100.1 验证）
- 各平台 Tauri v2 构建依赖，见 [Tauri 官方前置条件](https://v2.tauri.app/start/prerequisites/)：
  - Windows：MSVC C++ Build Tools、Windows SDK、WebView2 Runtime
  - macOS：Xcode Command Line Tools
  - Linux（Debian / Ubuntu）：

    ```bash
    sudo apt update
    sudo apt install -y \
      libwebkit2gtk-4.1-dev \
      build-essential \
      curl \
      wget \
      file \
      libxdo-dev \
      libssl-dev \
      libayatana-appindicator3-dev \
      librsvg2-dev \
      patchelf \
      xdg-utils
    ```

### 快速开始

```bash
bun install
bun run tauri dev
```

仅做前端检查或构建：

```bash
bun run check   # Biome + TypeScript + Bun 测试
bun run build
```

## 构建

```bash
bun run tauri build
```

- Windows：单文件可执行程序 `src-tauri/target/release/promp-t.exe`
- macOS：应用包与 DMG 安装包 `src-tauri/target/release/bundle/dmg/promp-t_<version>_<arch>.dmg`（由 `src-tauri/tauri.macos.conf.json` 配置）

### 发布

在本地执行发布：

```bash
bun run release --dry-run   # 预览版本号与执行步骤
bun run release             # 同步版本文件、提交并推送 main 和发布 tag
```

`scripts/release.ts` 要求当前位于 `main` 分支、工作区干净，且本地不落后于 `origin/main`。脚本会读取远程 tag（`git ls-remote --tags origin`）、GitHub Release 和当前 `package.json` 版本，按当前 UTC 月份计算下一个 `YY.MM.N` 版本号，同步更新 `package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`，提交 `chore: release v<version>`，推送 `main` 并推送 `v<version>` tag。推送 tag 会触发 `.github/workflows/release.yml`，执行检查并构建 Windows 可执行文件与 macOS DMG，随后上传到 GitHub Release 草稿。可用 `--version 26.12.5` 手动指定版本号。

也可以手动触发发布：在 **Actions → Release → Run workflow** 中运行，或直接推送 `v*` tag。暂不构建 Linux 版本。

#### 下载后的系统警告（macOS / Windows）

GitHub Actions 产物未使用付费代码签名证书，因此从 GitHub 下载的文件首次运行时会触发系统警告；本地编译的产物没有下载来源标记，不会弹窗。

- **macOS**：DMG 使用 ad-hoc 签名但未公证，Gatekeeper 可能提示“promp-t 已损坏，无法打开”或“无法打开 promp-t，因为无法验证开发者”。请右键 `promp-t.app` 选择 **打开**（或在 **系统设置 → 隐私与安全性 → 仍要打开** 中放行），也可以移除隔离属性：

  ```bash
  xattr -dr com.apple.quarantine /Applications/promp-t.app
  ```

- **Windows**：`.exe` 未签名，SmartScreen 可能提示“Windows 已保护你的电脑”。点击 **更多信息 → 仍要运行**。

彻底消除这些警告需要 Apple Developer ID 证书与公证（macOS）以及 Authenticode 代码签名证书（Windows），本项目暂未配置。

产物体积记录（Windows release）：

| 平台 | 产物 | 大小 |
|---|---|---|
| Windows | `promp-t.exe` | 3.98 MiB（4,177,920 字节） |
| macOS | DMG（待 GitHub Actions 构建后记录） | — |

## 项目结构

```
src/
  App.tsx              组合功能 hooks 与双栏布局
  App.css
  constants/           共享应用元数据、格式、解析、字段与 UI 文案（按域拆分，由 index.ts 重新导出）
  assets/
    logo-pt-128.png    空状态图标
  components/
    DropZone.tsx       空状态品牌区（图标、名称、说明）
    Preview.tsx        图片预览
    MetadataPanel.tsx  常驻面板：拖入说明、元数据、Settings、文件信息、workflow 复制
    FieldSettings.tsx  可折叠 Settings / Fields 勾选分组、Follow Arke 说明与 About 信息
    FileInfoRows.tsx   Filename、Path 与 Workflow + Prompt 复制行
    FeedbackBadge.tsx  顶部居中 5 秒反馈 badge
    LoadingIndicator.tsx  图片或元数据加载时的 spinner
  hooks/
    useFeedback.ts     临时反馈 badge 状态与计时器
    useSelectedFields.ts  字段选择状态与 localStorage 持久化
    useAlwaysOnTop.ts  Always on top 状态、Tauri 同步与持久化
    useStayInTray.ts   系统托盘驻留设置、托盘命令同步与持久化
    useLaunchAtLogin.ts  开机启动设置、系统启动项同步与持久化
    useToggleShortcut.ts  快捷键设置、Rust 注册与持久化
    useFolderListing.ts  同级列表、翻页、文件夹监听与焦点刷新
    useImageLoader.ts  图片字节、预览 URL 与元数据加载
    useImagePrefetch.ts  预读前后相邻图片
    useDragDrop.ts     拖放注册与路径校验
    useKeyboardNavigation.ts  全局方向键翻页
    useOpenPath.ts     外部路径的共用校验与选中逻辑
    useOpenWith.ts     命令行路径（启动与二次启动转发）
    useArkeFollow.ts   Follow Arke 设置、选中事件与持久化
  lib/
    files.ts           同级目录列表、路径/扩展名匹配、自然排序与列表协调
    exif.ts            标准 EXIF 解析
    format.ts          通用元数据值格式化
    comfy.ts           ComfyUI PNG 文本块读取与 parameters 解析
    modelInfo.ts       ComfyUI prompt 图模型信息解析
    comfyWorkflow.ts   workflow / prompt 图文本输入提取
    workflowCopy.ts    工作流复制内容构建（注入纯文本 Note 节点）
    metadata.ts        EXIF 与 ComfyUI 元数据整合及显示字段
    fields.ts          字段选择 localStorage 持久化
    settings.ts        localStorage 设置持久化（Always on top、系统托盘、开机启动、快捷键、跟随、窗口位置尺寸）
    shortcut.ts        快捷键的加速器解析、校验与显示格式化
    clipboard.ts       剪贴板写入封装
    imageCache.ts      相邻图片字节预读 / LRU 缓存与元数据预热
    opener.ts          外部链接打开封装
    dropValidation.ts  拖入路径校验（扩展名 + 真实文件检查）
    wheelNavigation.ts 滚轮手势节流与 deltaMode 归一化
    version.ts         日历版本号计算与 SemVer 规范化
    release.ts         发布脚本使用的 GitHub 远程地址与发布 tag 解析
tests/
  *.test.ts            解析、元数据缓存、workflow 复制、路径、设置与拖入校验的 Bun 测试
src-tauri/
  src/lib.rs           Tauri 插件注册、打开路径与单实例转发、文件系统作用域扩展
  src/arke.rs          Arke 集成：状态轮询与选中项解析
  src/tray.rs          系统托盘图标、菜单与共用的窗口显示/隐藏切换
  capabilities/default.json
  tauri.conf.json
  tauri.macos.conf.json  macOS 应用包 + DMG 打包目标
```

## 设计取舍

- EXIF / ComfyUI 解析都放在前端（`exifr` + 自实现 PNG / workflow 解析），不打包 exiftool 或后端服务。
- 拖拽与文件读取使用 Tauri 原生 API 获取真实路径，以支持同文件夹翻页；预览使用 Blob URL，无需配置 asset 协议。
- 字段选择与设置（Always on top、系统托盘、开机启动、快捷键、跟随选项、窗口位置尺寸）存在 `localStorage`，不写配置文件，保持单文件应用并避免申请写文件权限。
- 剪贴板使用官方 Tauri 插件，保证各平台 WebView 行为一致。
- GitHub、Release 与 Arke 外部链接通过官方 opener 插件在默认浏览器中打开，并使用仅包含目标地址的 URL 白名单。
- Arke 没有插件系统，因此 Follow Arke 开启时每 500 ms 通过 `WM_COPYDATA`（Arke 的快速通道）向 Arke 窗口查询一次 `state`，不启动任何辅助进程（任务栏与鼠标不会闪忙碌状态），也无需配置路径或 PATH；单实例插件把后续启动交给已有窗口。
- workflow 复制在内存中基于 PNG 块构建，只注入纯文本 `Note` 节点，不修改图片文件。
- 加载状态使用不确定进度的 spinner 动画：`readFile` 一次性读入整个文件，没有进度回调，因此不显示百分比。
- 目录变化使用 Tauri watch，窗口聚焦时兜底刷新；不支持的文件拖入使用临时 badge，文件读取失败则在面板内联显示。
- 刻意不做编辑、图库、RAW / 视频和联网功能，保持小而快。

## 已知限制

- 大图（几十 MB）会整文件读入内存。
- HEIC / AVIF 能否预览取决于系统 WebView 的解码支持。
- ComfyUI 压缩的 `iTXt` / `zTXt` 文本块暂不支持解析。
- Workflow Parse 只列出 PNG 中实际保存的文本输入框；由 LLM 节点动态生成且未写回 widget 的提示词无法还原。
- 模型信息依赖 PNG 的 API `prompt` 块；缺少该块的图片不会显示 Model / CLIP / VAE / LoRA 值。
- `Workflow + Prompt` 依赖 PNG 的 UI `workflow` 块；只有 API `prompt` 块的图片不显示复制行。
- Always on top 取决于系统窗口管理器，部分 Wayland 合成器可能忽略该设置。
- 系统托盘：Linux 不触发托盘图标的鼠标事件（右键菜单仍可用）；发布版本仅构建 Windows 与 macOS。
- 开机启动登记的是当前可执行文件路径；移动可执行文件后系统启动项会失效，下次启动时该设置会自动变为关闭。
- 激活/隐藏快捷键需要 Ctrl、Alt、Shift 或 Win 加一个按键：被其他程序占用的组合会被拒绝（原有快捷键保持生效），部分 Wayland 合成器不允许全局快捷键。
- Follow Arke 仅支持 Windows，且需要 Arke 正在运行；选中的非图片文件会被忽略。Windows 不允许非管理员进程向以管理员身份运行的 Arke 发送 `WM_COPYDATA`，因此 Arke 以管理员身份运行时跟随会保持空闲。
- 有些平台或应用会在分享/压缩时抹掉元数据，此时面板显示 `No metadata`。
- GitHub Release 下载的产物未签名（macOS 为 ad-hoc 签名且未公证），首次运行会有 Gatekeeper / SmartScreen 警告；放行方法见[下载后的系统警告](#下载后的系统警告macos--windows)。

## 许可证

MIT

如果这个小工具帮到了你，欢迎在 GitHub 点个 ⭐，让更多 ComfyUI 和 AI 绘画用户发现它。
