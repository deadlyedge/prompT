# AGENTS.md

本文件供 AI 编码代理阅读。动手前先读完。

## 项目目标

一个微型本地图片 EXIF 查看器(Tauri v2 + React + TypeScript)。

只做三件事:
1. 拖入图片文件,显示预览图和选定的 EXIF 字段。
2. 用方向键,按文件名顺序在同一文件夹内的图片间翻页。
3. EXIF 字段可勾选定制,选择持久化到本地。

## 非目标(不要做)

- 不做 EXIF 编辑/写入。
- 不做缩略图网格、图库、缩放、旋转、幻灯片。
- 不做 RAW/视频支持。
- 不引入路由、状态管理库、UI 组件库。
- 不做云同步、遥测、自动更新。
- 不在没有被要求时增加功能。

## 技术栈

- Tauri v2(Rust 侧保持几乎为空,只做插件注册)
- React 18+ / TypeScript / Vite
- 包管理:bun
- EXIF 解析:`exifr`(前端,不依赖 exiftool)
- 文件访问:`@tauri-apps/plugin-fs`
- 拖拽:`getCurrentWebview().onDragDropEvent`(`@tauri-apps/api/webview`)
- 样式:纯 CSS(单个 `App.css`)
- 配置持久化:`localStorage`

## 目录结构
```
src/
main.tsx
App.tsx # 状态与键盘事件
App.css
lib/
files.ts # 列同级目录、过滤图片、自然排序
exif.ts # exifr 封装、字段定义
components/
DropZone.tsx # 空状态提示
Preview.tsx
ExifPanel.tsx # 字段显示 + 勾选
src-tauri/
src/lib.rs # 仅注册插件
capabilities/default.json
tauri.conf.json
```


## 关键设计

### 拖拽与路径
- 必须使用 Tauri 的 `onDragDropEvent`(事件类型 `drop`,payload 含 `paths: string[]`)。
- 不要用 HTML5 `drop` 事件,因为拿不到文件路径,无法翻页。
- `tauri.conf.json` 中窗口的 `dragDropEnabled` 保持默认 `true`。
- 只取 `paths[0]`;若不是支持的图片扩展名则忽略。

### 同级文件翻页
- 取 `dirname(path)`,用 `readDir` 列出文件。
- 过滤扩展名:`jpg jpeg png webp heic avif tif tiff`(不区分大小写)。
- 排序使用 `localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })`,使 `img2` 排在 `img10` 前。
- 保存 `files: string[]` 和 `index: number`。
- 键盘:`ArrowLeft/ArrowUp` 上一张、`ArrowRight/ArrowDown` 下一张;到头时不循环,保持不动。
- 只在 `window` 上监听一次 `keydown`,卸载时移除。
- 用 `\` 和 `/` 都兼容的方式取目录与拼接路径(Windows/macOS/Linux)。

### 预览
- `readFile(path)` 得到 `Uint8Array`,创建 `Blob` 后用 `URL.createObjectURL` 显示。
- 切换图片时 `URL.revokeObjectURL` 释放上一张。
- 用 `object-fit: contain` 适应窗口。
- 同一份字节同时交给 `exifr`,避免重复读盘。

### EXIF
- 字段定义集中在 `lib/exif.ts`:
  `{ key, label }[]`,默认包含:
  Make, Model, LensModel, FocalLength, FNumber, ExposureTime, ISO,
  DateTimeOriginal, ExposureCompensation, Flash, WhiteBalance,
  ImageWidth/ExifImageWidth, ExifImageHeight, GPSLatitude, GPSLongitude, Software。
- 调用 `exifr.parse(bytes, { pick: selectedKeys })`,只解析需要的字段。
- 没有该字段则显示 `—`,不要报错。
- 勾选状态以 `string[]` 存入 `localStorage`,key 为 `exif-viewer:fields`。
- 格式化:ExposureTime 显示为 `1/250`,FNumber 显示为 `f/2.8`,FocalLength 加 `mm`。
- 解析失败时显示"无 EXIF 数据",预览仍然正常显示。
- 测试文件在data/中。

### 权限(Tauri v2 capabilities)
- 仅启用 `core:default`、`fs:allow-read-file`、`fs:allow-read-dir`。
- fs 作用域尽量收窄。如果拖入文件或其同级目录不在作用域内会被拒绝,
  实测后再决定是配置作用域,还是在 Rust 侧动态扩展。
- 不开启 shell、http、写文件权限。

## 开发命令

```bash
bun run tauri:dev # Start development server (frontend + Tauri app)
bun run tauri:build # Build production Tauri app
bun run dev # Start frontend-only development server
bun run build # Build frontend only
bun run check # Run TypeScript type checking
bun run format # Format code with Prettier
```

## 代码约定

- TypeScript `strict: true`,不用 `any`。
- 函数组件 + hooks,单文件不要太长。
- 保持结构清晰，功能模块化方便扩充和优化。
- 不新增依赖,除非必须;新增时在 PR/说明里写明理由与体积影响。
- 注释只写"为什么",不写"做什么"。
- 错误处理:文件读取失败时在界面显示一行简短提示,不弹窗。
- 依赖操作一律用 `bun add` / `bun remove`。

## 验收标准

- [ ] 拖入 JPG,显示预览和已勾选字段。
- [ ] 在含多张图的文件夹里,←/→ 按自然文件名顺序切换,首尾不越界。
- [ ] 勾选/取消字段立即生效,重启后保持。
- [ ] 无 EXIF 的 PNG 不崩溃,显示"无 EXIF 数据"。
- [ ] 文件名含中文、空格时正常。
- [ ] Windows~~/macOS/Linux~~ 均可 `bun run tauri:build`。
- [ ] 发布包体积在 10MB 以内(Windows,release)。

## Rust 侧发布优化(`src-tauri/Cargo.toml`)

```toml
[profile.release]
opt-level = "s"
lto = true
codegen-units = 1
panic = "abort"
strip = true
```