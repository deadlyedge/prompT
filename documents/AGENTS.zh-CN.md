# AGENTS.md

本文件供 AI 编码代理阅读。动手前先读完。

[English AGENTS.md](../AGENTS.md)

## 项目目标

一个微型本地图片元数据查看器（Tauri v2 + React + TypeScript），支持标准 EXIF 和 ComfyUI PNG 元数据。

核心功能：

1. 拖入图片文件，显示预览图和选定的元数据字段。
2. 用方向键或鼠标滚轮，按文件名顺序在同一文件夹内的图片间翻页。
3. 元数据字段可勾选定制，选择持久化到本地。
4. 点击元数据字段、文件名或目录路径可复制其值。

## 非目标（不要做）

- 不做 EXIF 编辑/写入。
- 不做缩略图网格、图库、缩放、旋转、幻灯片。
- 不做 RAW/视频支持。
- 不引入路由、状态管理库、UI 组件库。
- 不做云同步、遥测、自动更新。
- 不在没有被要求时增加功能。

## 技术栈

- Tauri v2（Rust 侧保持精简，主要做插件注册和拖入目录作用域扩展）
- React 19 / TypeScript / Vite
- 包管理与脚本：bun
- 标准 EXIF 解析：`exifr`（前端，不依赖 exiftool）
- ComfyUI PNG 元数据解析：自实现（`src/lib/comfy.ts`）
- 文件访问：`@tauri-apps/plugin-fs`
- 剪贴板：`@tauri-apps/plugin-clipboard-manager`
- 拖拽：`getCurrentWebview().onDragDropEvent`（`@tauri-apps/api/webview`）
- 样式：纯 CSS（单个 `App.css`）
- 配置持久化：`localStorage`

## 目录结构

```
src/
  main.tsx
  App.tsx
  App.css
  lib/
    files.ts      同级目录列表、扩展名过滤、自然排序
    exif.ts       标准 EXIF 字段定义与 exifr 封装
    comfy.ts      ComfyUI PNG 元数据解析
    metadata.ts   EXIF 与 ComfyUI 元数据整合
    fields.ts     字段选择 localStorage 持久化
    clipboard.ts  剪贴板写入封装
  components/
    DropZone.tsx
    Preview.tsx
    ExifPanel.tsx
src-tauri/
  src/lib.rs
  capabilities/default.json
  tauri.conf.json
```

## 关键设计

### 拖拽与路径

- 使用 Tauri 的 `onDragDropEvent`（事件类型 `drop`，payload 含 `paths: string[]`）。
- 不使用 HTML5 `drop` 事件，因为拿不到文件路径，无法翻页。
- `tauri.conf.json` 中窗口的 `dragDropEnabled` 保持默认 `true`。
- 只取 `paths[0]`；若不是支持的图片扩展名则忽略。

### 同级文件翻页

- 取 `dirname(path)`，用 `readDir` 列出文件。
- 过滤扩展名：`jpg jpeg png webp heic avif tif tiff`（不区分大小写）。
- 排序使用 `localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })`，使 `img2` 排在 `img10` 前。
- 保存 `files: string[]` 和 `index: number`。
- 键盘：`ArrowLeft/ArrowUp` 上一张、`ArrowRight/ArrowDown` 下一张；到头时不循环，保持不动。
- 图片区域和底部页码区域鼠标滚轮也可翻页。
- 只在 `window` 上监听一次 `keydown`，卸载时移除。
- 同时兼容 `\` 和 `/` 的路径处理（Windows/macOS/Linux）。

### 预览

- `readFile(path)` 得到 `Uint8Array`，创建 `Blob` 后用 `URL.createObjectURL` 显示。
- 切换图片时 `URL.revokeObjectURL` 释放上一张。
- 用 `object-fit: contain` 适应窗口。
- 同一份字节交给元数据解析器，避免重复读盘。

### 元数据

- 标准 EXIF 字段定义集中在 `lib/exif.ts`。
- ComfyUI 字段与解析逻辑集中在 `lib/comfy.ts`，同时支持 PNG `tEXt` 与未压缩 `iTXt` 文本块。
- `lib/metadata.ts` 统一整合 EXIF 与 ComfyUI 元数据。
- 没有该字段则显示 `—`。
- 勾选状态以 `string[]` 存入 `localStorage`，key 为 `exif-viewer:fields`。
- 格式化：`ExposureTime` 显示为 `1/250`，`FNumber` 显示为 `f/2.8`，`FocalLength` 加 `mm`。
- 解析失败时显示 `No metadata`，预览仍然正常显示。
- 测试文件在 `data/` 中。
- 点击元数据字段、文件名或目录路径可复制其值；EXIF 面板右上角显示 `Copied` / `Failed` 悬浮 badge。

### 权限（Tauri v2 capabilities）

- 启用 `core:default`、`core:window:allow-set-title`、`clipboard-manager:allow-write-text`、`fs:allow-read-file`、`fs:allow-read-dir`。
- fs 静态作用域保持收窄；拖入文件时在 Rust 侧将文件所在目录以非递归方式动态加入作用域。
- 不开启 shell、http、写文件权限。

## 开发命令

```bash
bun install
bun run tauri dev      # 启动前端 + Tauri 开发窗口
bun run tauri build    # 构建 release 单文件可执行程序
bun run dev            # 仅启动前端开发服务器
bun run build          # 仅构建前端
bunx tsc --noEmit      # TypeScript 类型检查
bunx biome check src   # 代码检查
```

## 代码约定

- TypeScript `strict: true`，不用 `any`。
- 函数组件 + hooks，单文件不要太长。
- 保持结构清晰，功能模块化方便扩充和优化。
- 不新增依赖，除非必须；新增时在说明里写明理由与体积影响。
- 注释只写“为什么”，不写“做什么”。
- 错误处理：文件读取失败时在界面显示一行简短提示，不弹窗。
- 界面和提示统一使用英文。
- 依赖操作一律用 `bun add` / `bun remove`。

## 验收标准

- [ ] 拖入 JPG，显示预览和已勾选字段。
- [ ] 拖入 ComfyUI PNG，显示 Prompt、Steps、Sampler、CFG Scale、Seed、Size 等字段。
- [ ] 在含多张图的文件夹里，方向键和鼠标滚轮按自然文件名顺序切换，首尾不越界。
- [ ] 勾选/取消字段立即生效，重启后保持。
- [ ] 点击元数据字段、文件名或目录路径可复制。
- [ ] 无元数据的 PNG 不崩溃，显示 `No metadata`。
- [ ] 文件名含中文、空格时正常。
- [ ] Windows 可 `bun run tauri build`，release 包体积在 10MB 以内。

## Rust 侧发布优化（`src-tauri/Cargo.toml`）

```toml
[profile.release]
opt-level = "s"
lto = true
codegen-units = 1
panic = "abort"
strip = true
```
