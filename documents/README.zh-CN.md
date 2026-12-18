# promp-t

一个极简的本地图片 EXIF / ComfyUI 元数据查看器。拖入图片后显示预览和选定的元数据字段，并可按文件名顺序在同一文件夹内翻页。

[English README](../README.md)

## 为什么做这个工具

在使用 ComfyUI 或其他图片生成工具时，经常会使用 prompt enhance 等大语言模型优化提示词的工具，而这些优化后的提示词往往不会保存在最终作品中，导致提示词与生成结果不一致。

我平时使用 ComfyUI 中的 `basic_data_handling/save_IMAGE_to_file` 节点保存图片，以完整保留最终提示词；但这类 PNG 在 QuickLook 等工具中的支持有限，查看起来仍然比较麻烦。

希望这个小工具也能帮到你。

- 技术栈：Tauri v2 + React + TypeScript + exifr
- 完全本地运行，不上传任何文件
- 不依赖 exiftool，使用系统 WebView 渲染，单文件可执行程序体积小

## 功能

- 拖入图片 → 显示预览 + 选定的 EXIF / ComfyUI 元数据字段
- 读取 ComfyUI 写入 PNG 元数据的 `Prompt`、`Negative Prompt`、`Steps`、`Sampler`、`Schedule Type`、`CFG Scale`、`Seed`、`Size`
- 使用 `←` / `↑` 切换上一张，`→` / `↓` 切换下一张（自然文件名排序，首尾不循环）
- 在图片区域或底部页码区域滚动鼠标滚轮也可翻页
- 面板底部 `Fields` 折叠区可勾选要显示的字段，选择自动保存到 `localStorage`
- 点击元数据字段、文件名或目录路径即可复制，EXIF 面板右上角显示绿色 `Copied` / 红色 `Failed` badge
- 显示完整文件名与所在目录路径
- 支持格式：JPG、PNG、WebP、HEIC、AVIF、TIFF（能否读到元数据取决于文件本身）
- 不支持 RAW 和视频

## 运行依赖

构建产物为单文件可执行程序，已内嵌前端资源和 Rust 代码。最终用户不需要安装 Bun、Node.js、Rust、Python 或 exiftool，也不需要联网。

| 平台 | 运行依赖 |
|---|---|
| Windows | Windows 10/11 x64；Microsoft Edge WebView2 Runtime（Windows 11 通常自带，Windows 10 一般随 Edge 安装；缺失时需手动安装） |
| macOS | 系统自带 WebKit（WKWebView），无需额外运行时 |
| Linux | WebKitGTK 4.1、GTK 3、librsvg2，以及可用的 X11 或 Wayland 会话；Debian/Ubuntu 可安装 `libwebkit2gtk-4.1-0 libgtk-3-0 librsvg2-2` |

补充说明：

- 剪贴板使用操作系统自带剪贴板；图片通过 Tauri 原生文件接口读取，不需要额外服务或命令行工具。
- Linux 各发行版包名可能不同，例如 Fedora 对应 `webkit2gtk4.1`、`gtk3`、`librsvg2`。
- HEIC / AVIF 能否预览取决于系统 WebView 的解码支持。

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

## 开始

```bash
bun install
bun run tauri dev
```

仅检查 TypeScript 或只构建前端：

```bash
bunx tsc --noEmit
bun run build
```

## 构建

```bash
bun run tauri build
```

当前配置不生成安装程序，只输出单文件可执行程序：

- Windows：`src-tauri/target/release/promp-t.exe`
- macOS / Linux：`src-tauri/target/release/promp-t`

### 发布

推送 `v*` 标签（如 `v0.1.0`）会触发 `.github/workflows/release.yml`，在 Windows / macOS / Ubuntu 上构建单文件可执行程序并上传到 GitHub Release 草稿。

产物体积记录（v0.1.0，Windows release）：

| 平台 | 产物 | 大小 |
|---|---|---|
| Windows | `promp-t.exe` | 3.65 MiB（3,827,712 字节） |
| macOS | 待 GitHub Actions 构建后记录 | — |
| Linux | 待 GitHub Actions 构建后记录 | — |

## 使用

1. 启动应用，把一张图片拖进窗口。
2. 右侧面板显示已勾选字段；在面板底部 `Fields` 中可增减字段。
3. 使用方向键，或在图片区域 / 页码区域滚动鼠标滚轮切换同文件夹内的图片。
4. 点击元数据字段、文件名或路径可复制对应内容。

## 项目结构

```
src/
  App.tsx              状态、拖拽、键盘、滚轮与字段持久化
  App.css
  components/
    DropZone.tsx       空状态提示
    Preview.tsx        图片预览
    ExifPanel.tsx      元数据显示、复制与字段勾选
  lib/
    files.ts           同级目录列表、扩展名过滤、自然排序
    exif.ts            标准 EXIF 字段定义与 exifr 封装
    comfy.ts           ComfyUI PNG 元数据解析
    metadata.ts        EXIF 与 ComfyUI 元数据整合
    fields.ts          字段选择 localStorage 持久化
    clipboard.ts       剪贴板写入封装
src-tauri/
  src/lib.rs           Tauri 插件注册与拖入目录作用域扩展
  capabilities/default.json
  tauri.conf.json
```

## 设计取舍

- 用 exifr 在前端解析标准 EXIF，避免打包 exiftool，省去各平台二进制的维护。
- ComfyUI PNG 的 `parameters` 文本块自行解析，支持 `tEXt` 和未压缩 `iTXt`。
- 拖拽使用 Tauri 的原生拖放事件以获取文件路径，这是实现“同文件夹翻页”的前提。
- 预览用 `readFile` 生成 Blob URL，无需配置 asset 协议。
- 使用官方 `@tauri-apps/plugin-clipboard-manager` 保证各平台 WebView 下剪贴板行为一致。
- 刻意不做编辑、图库、RAW 支持，保持小而快。

## 已知限制

- 大图（几十 MB）会整文件读入内存。
- HEIC / AVIF 能否在预览中显示取决于系统 WebView 的解码支持。
- ComfyUI 压缩的 `iTXt` / `zTXt` 文本块暂不支持解析。
- 有些平台或应用会在分享/压缩时抹掉元数据，此时只能显示 `No metadata`。

## 许可证

MIT
