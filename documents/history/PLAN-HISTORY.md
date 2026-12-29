# 历史开发计划（已归档）PLAN-HISTORY.md

> 本文档简要记录 promp-t 已完成阶段 0–7 的计划与结果，已归档供追溯，不再维护。
> 阶段 8–10 的计划见同目录 `PLAN.md`，阶段 11–15 见同目录 `PLAN-11-15.md`（均已归档）；行为规范以 `AGENTS.md` 为准。

## 阶段总览

| 阶段 | 目标 | 主要产出 |
|---|---|---|
| 0 | 项目脚手架 | 可运行的 Tauri v2 + React + TypeScript 窗口，bun 脚本与 fs 插件 |
| 1 | 拖入预览 + EXIF | 图片预览、EXIF 解析与两栏面板 |
| 2 | 同级文件夹翻页 | 自然排序、方向键/滚轮导航与页码 |
| 3 | 字段定制与持久化 | localStorage 字段勾选与即时刷新 |
| 4 | 打包与 CI | Windows 可执行文件 + macOS DMG 发布流程 |
| 5 | 不支持文件反馈 | 顶部居中 5 秒 FeedbackBadge，不扫描该目录 |
| 6 | 空状态、Settings 与 Always on top | 常驻面板、空状态品牌区、置顶开关 |
| 7 | 复制 Workflow + Prompt | Path 下方复制行，注入提示词 Note 节点 |

## 阶段 0：脚手架

- 使用 `bun create tauri-app` 创建 React + TypeScript + bun 的 Tauri v2 项目，加入 `exifr` 与 `@tauri-apps/plugin-fs`，在 Rust 侧注册 fs 插件并配置 release 体积优化。
- 配置 `capabilities/default.json` 的读文件/读目录权限，清理模板示例代码，建立约定目录结构。
- 验收：`bun tauri dev` 启动空白窗口；`tsc --noEmit` 通过。

## 阶段 1：拖入预览与 EXIF

- 使用 `getCurrentWebview().onDragDropEvent` 监听拖入并只取 `paths[0]`；`readFile` 读取字节，生成 Blob URL 预览并在切换时 revoke。
- `lib/exif.ts` 用 exifr 解析默认 EXIF 字段，格式化曝光时间、光圈、焦距与日期；无 EXIF 显示占位文本，读取失败在面板内联提示。
- 建立左预览、右侧固定宽度面板布局，深浅色跟随系统。
- 验收：JPG 预览 + EXIF、无 EXIF 的 PNG 不崩溃、中文/空格文件名正常、连续拖入不残留旧图。

## 阶段 2：同级文件夹翻页

- `lib/files.ts` 提供跨平台 `dirname`/`basename`、扩展名过滤与自然排序（`img2` 先于 `img10`）。
- 维护同级列表与索引，方向键切换图片且首尾不循环；异步加载丢弃过期请求；面板底部显示 `当前 / 总数`。
- 文件夹 watch、窗口聚焦刷新、鼠标滚轮翻页与 `deltaMode` 归一化/手势节流在后续整理中补充。

## 阶段 3：字段定制与持久化

- 面板增加字段勾选，勾选状态存入 `localStorage`；非法数据回退默认值。
- 字段变更即时生效，解析结果按图片字节缓存，避免重复读盘。

## 阶段 4：打包与 CI

- 配置应用图标、窗口与 bundle；GitHub Actions 发布流程只构建 Windows 单文件与 macOS DMG（原计划的三平台构建与 Linux 未采用）。
- 后续补充日历版本号 `YY.MM.N`、本地 `bun run release` 脚本（同步版本文件并推送 `main` 与 `v*` tag）以及 Windows/macOS 未签名下载提示。

## 阶段 5：拖入不支持文件的反馈

- 新增顶部居中 5 秒的 `FeedbackBadge`，区分 success/error 样式；新消息覆盖旧消息并重置计时，替换原面板角标。
- 拖入不支持的扩展名或目录时显示错误 badge，不列出或监听该目录、不改变当前图片；目录（含带图片扩展名的目录）由 `dropValidation` 与 Rust `path_is_file` 校验。
- 文件读取失败继续在面板内联显示，不改为 badge。

## 阶段 6：空状态、Settings 与 Always on top

- `MetadataPanel` 常驻渲染；空状态左侧显示 logo、`promp-t` 与一行说明，右侧只显示拖入说明和展开的 `Settings`；窄屏保持右侧半透明浮层。
- `Fields` 折叠区改名 `Settings`，字段按 `Parameter` / `Workflow` / `General` 分组并带分割线；空状态展开、拖入图片后默认折叠；`About` 展示版本、GitHub 与最新 Release。
- 新增 `Always on top` 开关与 `localStorage` 持久化，启动时恢复；权限新增 `core:window:allow-set-always-on-top`，不写配置文件。

## 阶段 7：复制 Workflow + Prompt

- `lib/comfy.ts` 缓存 PNG 文本块；新增 `lib/workflowCopy.ts`，只读取 `workflow`（UI 图）chunk，并从 `parameters` 提取正向/负向提示词。
- 有提示词时深拷贝 workflow 并追加纯文本 `Note` 节点（计算新 id、放在根节点包围盒外），保留原节点、连线、groups、subgraphs 与 extra；无提示词时原样复制；没有合法 UI workflow 时返回 `no-workflow` 并显示 `No Comfy workflow data`。
- `MetadataPanel` 增加 `Workflow + Prompt` 复制行；全流程不修改图片或磁盘文件。

## 后续整理（代码审查与维护）

- 依据代码审查把 `App.tsx` 拆分为 hooks（反馈、字段、置顶、列表、图片加载、拖放、键盘导航），集中常量到 `src/constants.ts`，补充 Bun 测试与 `bun run check`（Biome + tsc + bun test）。
- 修复元数据重复解析、加载状态一致性、拖入目录校验、滚轮节流等审查问题，并同步中英文 README 与 `AGENTS.md`。
