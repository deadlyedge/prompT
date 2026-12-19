# 历史开发计划（已归档）PLAN-HISTORY.md

> 本文档记录 promp-t 阶段 0–4 的初版开发计划，已归档供追溯，不再维护。
> 当前开发计划见 `PLAN.md`；冲突时以 `AGENTS.md` 为准。

配合 `AGENTS.md` 和 `README.md` 使用。冲突时以 AGENTS.md 为准。
每个阶段完成后停下,等待人工验收再进入下一阶段。

## 阶段总览

| 阶段 | 目标 | 产出 |
|---|---|---|
| 0 | 项目脚手架 | 能运行的空白 Tauri+React 窗口 |
| 1 | 拖入显示预览 + EXIF(**第一阶段重点**) | 核心功能可用 |
| 2 | 同级文件夹翻页 | ←(or up)/→(or down) 切换 |
| 3 | 字段定制与持久化 | 勾选并保存 |
| 4 | 打包与 CI | 三平台构建 |

---

## 阶段 0:脚手架

任务:
1. `bun create tauri-app`,选 React + TypeScript,包管理选 bun,项目名 `promp-t`。
2. 安装依赖:`bun add exifr @tauri-apps/plugin-fs`。
3. 在 `src-tauri` 中添加 fs 插件(`cargo add tauri-plugin-fs`),并在 `lib.rs` 中注册 `tauri_plugin_fs::init()`。
4. 删除模板里的示例代码(greet 命令、logo、示例 CSS)。
5. 建立 AGENTS.md 中规定的目录结构,文件先放空壳。
6. 配置 `capabilities/default.json`:`core:default`、`fs:allow-read-file`、`fs:allow-read-dir`。
7. 在 `Cargo.toml` 加入 release 优化配置。
8. 检查 `tauri.conf.json` 的 `beforeDevCommand` / `beforeBuildCommand` 是否为 bun 命令;若模板生成的是 npm/pnpm,改成 `bun run dev` / `bun run build`。

验收:
- [ ] `bun tauri dev` 打开一个空白窗口,无报错。
- [ ] `bunx tsc --noEmit` 通过。

---

## 阶段 1:拖入显示预览和 EXIF(本次开发范围)

任务:
1. **拖拽**(`App.tsx`)
   - 在 `useEffect` 中用 `getCurrentWebview().onDragDropEvent` 监听。
   - 只处理 `type === 'drop'`,取 `payload.paths[0]`。
   - 扩展名不在支持列表内则忽略。
   - 卸载时调用返回的 unlisten 函数。
2. **读取文件**
   - `readFile(path)` 得到 `Uint8Array`。
   - 生成 Blob → `URL.createObjectURL`,切换时 revoke 旧 URL。
   - MIME 按扩展名映射(jpg/png/webp/heic/avif/tiff)。
3. **EXIF 解析**(`lib/exif.ts`)
   - 定义 `EXIF_FIELDS: { key: string; label: string }[]`,内容见 AGENTS.md。
   - 本阶段先使用硬编码的默认字段:Make, Model, LensModel, FocalLength, FNumber, ExposureTime, ISO, DateTimeOriginal。
   - `readExif(bytes, keys)` 封装 `exifr.parse(bytes, { pick: keys })`,失败返回 `null`。
   - `formatValue(key, value)`:ExposureTime → `1/250`,FNumber → `f/2.8`,FocalLength → `35mm`,Date → 本地时间字符串,空值 → `—`。
4. **界面**
   - `DropZone`:无图片时显示"拖入图片到此处"。
   - `Preview`:`<img>`,`object-fit: contain`,占满主区域。
   - `ExifPanel`:字段名/值列表,无 EXIF 时显示"无 EXIF 数据"。
   - 布局:左侧预览,右侧固定宽度(约 280px)面板;深浅色跟随系统(`prefers-color-scheme`)。
   - 窗口标题显示当前文件名。
5. **错误处理**
   - 读取失败时在面板顶部显示一行红色文字,不弹窗。

不要做:翻页、字段勾选、持久化、打包配置。

验收:
- [ ] 拖入带 EXIF 的 JPG,显示预览与 8 个默认字段。
- [ ] 拖入无 EXIF 的 PNG,显示预览与"无 EXIF 数据",不崩溃。
- [ ] 拖入非图片文件,无反应、无报错。
- [ ] 文件名含中文、空格时正常。
- [ ] 连续拖入多张图,旧预览被替换,无明显内存增长。
- [ ] `bunx tsc --noEmit` 通过。

阶段 1 风险点(遇到时在回复里说明,不要硬绕):
- 拖入文件触发 fs 权限拒绝 → 报告具体错误,让人决定作用域配置。
- HEIC 在系统 WebView 中无法预览 → 保留 EXIF 显示,预览区显示"此格式无法预览"。

---

## 阶段 2:同级文件夹翻页

任务:
1. `lib/files.ts`:
   - `dirname(path)`、`basename(path)`,兼容 `/` 与 `\`。
   - `listImages(dir)`:`readDir` → 过滤扩展名 → `localeCompare(..., { numeric: true, sensitivity: 'base' })` 排序 → 返回完整路径数组。
2. `App.tsx`:
   - 状态 `files: string[]`、`index: number`。
   - 拖入时列目录并定位当前文件的 index。
   - `window` 上监听 `keydown`:`ArrowLeft`/`ArrowRight` 改变 index,首尾不越界。
   - index 变化时重新读取并显示。
3. 在面板底部显示 `3 / 27` 之类的位置提示。

验收:
- [ ] 目录内 `img2.jpg`、`img10.jpg` 的顺序正确。
- [ ] 首张按 ← 与末张按 → 无反应。
- [ ] 目录里夹杂非图片文件时被跳过。
- [ ] 快速连按方向键不出现错位或旧图覆盖新图(需丢弃过期的异步结果)。

---

## 阶段 3:字段定制与持久化

任务:
1. 面板上加"字段"折叠区,列出 `PROMPT_FIELDS` 全部项并带 checkbox。
2. 勾选状态存入 `localStorage['prompt-viewer:fields']`(`string[]`)。
3. 首次启动使用默认字段;读取到非法数据时回退默认。
4. 变更勾选时对当前图片立即重新解析(缓存已读取的字节,避免重复读盘)。

验收:
- [ ] 勾选/取消即时生效。
- [ ] 重启应用后保持。
- [ ] localStorage 被清空时回到默认。

---

## 阶段 4:打包与 CI

任务:
1. 检查 `tauri.conf.json`:应用名、标识符、图标、窗口默认尺寸与最小尺寸。
2. 添加 `.github/workflows/release.yml`,使用 `tauri-apps/tauri-action`,
   矩阵包含 `windows-latest`、`macos-latest`、`ubuntu-22.04`,
   推送 `v*` 标签时构建并上传到 GitHub Release 草稿。
3. 记录各平台产物体积。

验收:
- [ ] ~~三个平台均构建成功~~。
- [ ] Windows release 包体积在 10MB 以内。

---

## 给 AI 的执行规则

- 一次只做当前阶段,完成后列出改动文件与验收项的自查结果,然后停止。
- 不要新增 AGENTS.md 未列出的依赖;确需新增时先说明理由。
- 遇到文档里没规定的决策,选最简单的做法并在回复中说明。
- 每个阶段结束前运行 `bunx tsc --noEmit`,Rust 侧运行 `cargo check`。
- 不要重构、不要加测试框架、不要加 lint 配置,除非被明确要求。