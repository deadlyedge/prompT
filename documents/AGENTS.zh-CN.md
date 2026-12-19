# AGENTS.md

本文件供 AI 编码代理阅读。动手前先读完。

[English AGENTS.md](../AGENTS.md)

## 项目目标

一个微型本地图片元数据查看器（Tauri v2 + React + TypeScript），支持标准 EXIF 和 ComfyUI PNG 元数据。

核心功能：

1. 拖入图片文件，显示预览图和选定的元数据字段。拖入不支持的文件时显示窗口顶部居中错误 badge，不扫描该文件夹。
2. 用方向键或鼠标滚轮，按文件名顺序在同一文件夹内的图片间翻页。
3. 在常驻的 Settings 面板中勾选要显示的元数据字段，并可切换 Always on top；设置持久化到本地。
4. 点击元数据字段、文件名或目录路径可复制其值，也可用 `Workflow + Prompt` 复制注入了提示词的工作流。

## 非目标（不要做）

- 不做 EXIF 编辑/写入。
- 不做缩略图网格、图库、缩放、旋转、幻灯片。
- 不做 RAW/视频支持。
- 不引入路由、状态管理库、UI 组件库。
- 不做云同步、遥测、自动更新。
- 不写磁盘配置文件；所有设置保存在 `localStorage`。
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
- 窗口控制：`getCurrentWindow().setAlwaysOnTop`（`@tauri-apps/api/window`）
- 样式：纯 CSS（单个 `App.css`）
- 配置持久化：`localStorage`

## 目录结构

```
src/
  main.tsx
  App.tsx
  App.css
  constants.ts  共享常量（应用、格式、解析、字段与 UI 文案）
  assets/
    logo-pt-128.png     空状态显示的程序图标
  lib/
    files.ts      同级目录列表、扩展名过滤、自然排序
    exif.ts       标准 EXIF 解析与值格式化
    comfy.ts      ComfyUI PNG 元数据解析
    comfyWorkflow.ts  workflow / prompt 图文本输入提取
    workflowCopy.ts   工作流复制内容构建（注入 Note 节点）
    metadata.ts   EXIF 与 ComfyUI 元数据整合
    fields.ts     字段选择 localStorage 持久化
    settings.ts   Always on top 设置 localStorage 持久化
    clipboard.ts  剪贴板写入封装
  components/
    DropZone.tsx  空状态品牌区（图标、名称、说明）
    Preview.tsx
    ExifPanel.tsx 常驻面板：拖入说明、元数据、Settings、文件信息
    FeedbackBadge.tsx 顶部居中 5 秒反馈 badge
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
- 只取 `paths[0]`；若不是支持的图片扩展名或是目录，显示错误反馈 badge，不列出也不监听该文件夹。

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

- 标准 EXIF 与 ComfyUI 字段定义集中在 `src/constants.ts`。
- ComfyUI 解析逻辑集中在 `lib/comfy.ts`，同时支持 PNG `tEXt` 与未压缩 `iTXt` 文本块。
- `lib/metadata.ts` 统一整合 EXIF 与 ComfyUI 元数据。
- 没有该字段则显示 `—`。
- 勾选状态以 `string[]` 存入 `localStorage`，key 为 `promp-t:fields`。
- 格式化：`ExposureTime` 显示为 `1/250`，`FNumber` 显示为 `f/2.8`，`FocalLength` 加 `mm`。
- 解析失败时显示 `No metadata`，预览仍然正常显示。
- 测试文件在 `data/` 中。
- 点击元数据字段、文件名或目录路径可复制其值；`Copied` / `Failed` 反馈使用统一的顶部居中 badge。

### 反馈 badge

- 所有临时反馈统一显示在窗口中部靠上（水平居中、顶部附近）的 badge 中，5 秒后自动消失。
- 覆盖拖入不支持文件、复制成功/失败（`Copied` / `Failed`）、`No Comfy workflow data`、Always on top 失败。新消息覆盖旧消息并重置计时。
- 文件读取失败仍在面板内联显示 `Failed to read file: ...`，不走 badge。

### 布局、Settings 与 Always on top

- 拖入前与拖入后使用同一套两栏布局。
- 空状态预览区：程序图标（`src/assets/logo-pt-128.png`）、`promp-t`、一行英文功能说明。
- 右侧面板改为常驻。空状态只显示拖入说明（`Drop an image here` + 支持格式）和默认展开的 Settings；隐藏 Metadata 标题、保存节点提示、Filename/Path、workflow 复制行和底部页码。
- 宽度小于 640px 时，空状态与有图状态一样保持右侧半透明浮层。
- 折叠区 `Fields` 改名为 `Settings`（仅 UI 标题）。空状态默认展开，拖入图片后默认折叠，用户仍可手动展开/折叠。
- Settings 内 `Always on top` 下方是 `Fields` 标题；字段按 `Parameter`（ComfyUI 参数）、`Workflow`（`Workflow Parse`）、`General`（EXIF 字段）分组，并用分割线分隔（`Always on top | Fields: Parameter / Workflow | General`）。
- Always on top 调用 `getCurrentWindow().setAlwaysOnTop`，存入 `localStorage['promp-t:always-on-top']`，启动时恢复；失败时回退复选框并显示错误 badge。
- 字段选择继续使用 `fields.ts` 和 `localStorage` key `promp-t:fields`。不写磁盘配置文件。

### 复制 workflow + 提示词

- 在文件信息区 Path 下方添加可点击的 `Workflow + Prompt` 行（空状态隐藏）。
- 点击时按当前图片字节即时构建剪贴板内容，不依赖字段勾选状态。
- 只读取 PNG `workflow` chunk（UI 图）；不读取 API 格式 `prompt` chunk 构造工作流。
- 只从 `parameters` 读取 `Prompt` / `Negative Prompt`。
- `parameters` 没有提示词时，原样复制 `workflow` 字符串。
- 否则解析并深拷贝 workflow JSON，追加纯文本说明节点：`type: "Note"`、`title: "Prompt"`、`widgets_values: [纯文本]`。纯文本先放正向提示词，有负向提示词时追加 `Negative Prompt:` 小节。
- 新节点 `id = max(last_node_id, 根节点最大数字 id) + 1` 并更新 `last_node_id`；位置放在根节点包围盒右侧或下方且不重叠；保留原有节点、连线、groups、`definitions.subgraphs`、`extra`。
- PNG 没有合法 UI workflow JSON 时，顶部 badge 显示 `No Comfy workflow data`。
- 不修改 PNG 或磁盘文件。

### 权限（Tauri v2 capabilities）

- 启用 `core:default`、`core:window:allow-set-title`、`core:window:allow-set-always-on-top`、`clipboard-manager:allow-write-text`、`fs:allow-read-file`、`fs:allow-read-dir`、`fs:allow-watch`。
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
- 错误处理：文件读取失败仍在面板内联显示简短提示；其他反馈使用顶部居中 5 秒 badge；不弹窗。
- 界面和提示统一使用英文。
- 依赖操作一律用 `bun add` / `bun remove`。

## 验收标准

- [ ] 拖入 JPG，显示预览和已勾选字段。
- [ ] 拖入 ComfyUI PNG，显示 Prompt、Steps、Sampler、CFG Scale、Seed、Size 等字段。
- [ ] 在含多张图的文件夹里，方向键和鼠标滚轮按自然文件名顺序切换，首尾不越界。
- [ ] 勾选/取消字段立即生效，重启后保持。
- [ ] 点击元数据字段、文件名或目录路径可复制。
- [ ] 拖入不支持的文件显示顶部居中错误 badge 5 秒，且不扫描、不切换文件夹。
- [ ] 未拖入图片时，左侧显示图标 + 名称 + 一行说明，右侧显示拖入说明和展开的 Settings。
- [ ] Always on top 可切换窗口置顶，重启后保持。
- [ ] `Workflow + Prompt` 复制含纯文本 Note 节点的工作流（提示词取自 `parameters`）；无提示词的 PNG 原样复制 workflow；无 workflow 的图片显示 `No Comfy workflow data`。
- [ ] 文件读取失败仍在面板内联显示，不走 badge。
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
