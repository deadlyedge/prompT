# 开发计划 PLAN.md

配合 `AGENTS.md` 和 `README.md` 使用。冲突时以 AGENTS.md 为准。
每个阶段完成后停下，等待人工验收再进入下一阶段。
阶段 0–4（初版开发）已归档到 `PLAN-HISTORY.md`。

## 阶段总览

| 阶段 | 目标 | 产出 |
|---|---|---|
| 5 | 拖入不支持文件的反馈 | 窗口顶部居中 5 秒 badge，不扫描该目录 |
| 6 | 空状态布局、Settings 与 Always on top | 常驻右侧面板、置顶开关、localStorage 持久化 |
| 7 | 复制 workflow + parameters 提示词 | Path 下方复制行，注入纯文本 Note 后复制到剪贴板 |

---

## 阶段 5：拖入不支持文件的反馈

任务：
1. **统一反馈 badge**
   - 新增 `FeedbackBadge` 组件：显示在窗口中部靠上（水平居中、顶部附近），5 秒后自动消失。
   - 支持 success / error 两种样式（如 `Copied` 为 success，错误提示为 error）；新消息覆盖旧消息并重置计时；`pointer-events: none`；使用 `role="status"` / `role="alert"`。
   - 把 `ExifPanel` 右上角的 `Copied` / `Failed` 角标移入这套机制；复制成功/失败继续复用。
   - `Failed to read file: ...` 保持现有面板内联显示，**不改为** badge。
2. **拖入处理**（`App.tsx`）
   - 拖入不支持扩展名的文件或目录时，显示错误 badge（英文，如 `Unsupported file type: .txt`）。
   - 不调用 `selectDroppedFile` / `listImages`，不切换当前文件夹与 `watch`，不改变当前预览、面板内容和页码。
   - 空状态拖入不支持文件时，保持空状态布局与 Settings 不变。
   - Rust 侧现有拖入目录作用域逻辑保持不变。

验收：
- [ ] 拖入 `.txt` 或文件夹：顶部居中显示错误 badge，5 秒后消失；当前图片/目录/watch 不变。
- [ ] 空状态拖入不支持文件：只出现 badge，空状态布局不变。
- [ ] 点击复制显示顶部居中 `Copied`，失败显示 `Failed`。
- [ ] 文件读取失败仍显示面板内联错误，不出现 5 秒 badge。
- [ ] `bunx tsc --noEmit`、`bunx biome check src` 通过。

---

## 阶段 6：空状态布局、Settings 与 Always on top

任务：
1. **空状态布局**
   - `ExifPanel` 改为常驻渲染（不再依赖 `showPanel` 条件）。
   - 左侧空状态（`DropZone.tsx`）：显示程序图标（`design/logo-pt-128.png`，引入到 `src/assets/`）、名称 `promp-t`、一行英文功能说明。
   - 右侧空状态只显示拖入说明（`Drop an image here` + 支持格式）与 Settings；隐藏 `Metadata` 标题、`No metadata`、保存节点提示、Filename/Path、workflow 复制行和底部页码。
   - 窄屏（≤639px）空状态保持右侧半透明浮层，与有图状态一致。
2. **Settings**
   - 折叠区标题 `Fields` 改为 `Settings`（仅改 UI 标题；`lib/fields.ts` 与 `localStorage` key `promp-t:fields` 保持不变）。
   - 空状态默认展开，拖入图片后默认折叠（用户仍可手动切换）。
   - 分组与分割线：`Always on top` 下方是 `Fields` 标题；字段按 `Parameter`（ComfyUI 参数）、`Workflow`（`Workflow Parse`）、`General`（EXIF 字段）分组，Always on top 与 General 前各有分割线（`Always on top | Fields: Parameter / Workflow | General`）。
   - 新增 `lib/settings.ts`：Always on top 存 `localStorage['promp-t:always-on-top']`。
3. **Always on top**
   - 勾选后调用 `getCurrentWindow().setAlwaysOnTop(true/false)`；应用启动时按存储值恢复。
   - 切换失败时回退复选框状态并显示统一错误 badge。
   - `src-tauri/capabilities/default.json` 增加 `core:window:allow-set-always-on-top`。
   - 不实现配置文件（不写 `%USERPROFILE%/.config/prompT`），不新增文件写入权限。

验收：
- [ ] 未拖入图片时：左侧显示图标、`promp-t` 与一行说明；右侧只显示拖入说明和展开的 Settings。
- [ ] Settings 分组与分割线符合 `Always on top | Fields: Parameter / Workflow | General`；拖入图片后默认折叠。
- [ ] 拖入图片后布局与原有状态一致；窄屏空状态仍为右侧浮层。
- [ ] 勾选 Always on top 窗口置顶，取消后取消置顶；重启应用后保持（dev 与 release 分别验证）。
- [ ] Settings 中切换字段即时生效并持久化。
- [ ] 权限仅新增 `core:window:allow-set-always-on-top`；`cargo check`、`tsc` 通过。

---

## 阶段 7：复制 workflow + parameters 提示词

任务：
1. **解析层**
   - `lib/comfy.ts` 导出不影响字段勾选的读取接口（PNG 文本块读取与 `parseComfyParameters`）。
   - 新增 `lib/workflowCopy.ts`，提供 `buildWorkflowCopy(bytes)` 一类的构建函数：
     - 只读取 `workflow` chunk（UI 图）；不使用 API 格式 `prompt` chunk 构造工作流。
     - 从 `parameters` 只解析 `Prompt` / `Negative Prompt`（不读取 workflow 内的 `Prompt`、`System Prompt` 等节点）。
     - 没有 `workflow` chunk、或不是含 `nodes` 数组的合法 JSON：返回"无 workflow"结果。
     - `parameters` 没有正向/负向提示词：原样返回 `workflow` 字符串，不添加节点。
     - 有提示词：解析并深拷贝 workflow JSON，新增纯文本说明节点：`type: "Note"`、`title: "Prompt"`、`widgets_values: [纯文本]`。纯文本内容先放正向提示词；有负向提示词时追加负向小节：

       ```text
       Prompt:
       ...

       Negative Prompt:
       ...
       ```

     - 新节点 `id = max(last_node_id, 根节点最大数字 id) + 1` 并更新 `last_node_id`；位置放在根节点包围盒右侧或下方并留间距；原节点、连线、`groups`、`definitions.subgraphs`、`extra` 等保持不变。
   - 不修改 PNG 字节或磁盘文件。
2. **界面**
   - 在 `ExifPanel` 的 Path 下方新增可点击行 `Workflow + Prompt`（复用 `exif-row exif-row-copyable`）。
   - 点击时按当前图片 `imageBytes` 即时构建并 `copyText`：成功 `Copied`，异常 `Failed`，无 workflow 时 `No Comfy workflow data`（全部使用阶段 5 的统一 badge，5 秒）。
   - 空状态下不显示该行。

验收：
- [ ] 对 `data/` 中带 `workflow` + `parameters` 的 PNG 点击复制：剪贴板为合法 JSON；粘贴到 ComfyUI 画布可加载，并多出一个含提示词的 Note 节点；原节点、连线、subgraph 不变。
- [ ] 没有 `parameters` 提示词的 PNG：复制内容与原 `workflow` 字段完全一致。
- [ ] 没有 `workflow` 的图片（JPG、只有 `prompt` chunk、损坏 JSON）：显示 `No Comfy workflow data` badge，5 秒后消失。
- [ ] 点击复制后立即切换图片，复制内容属于点击时的图片。
- [ ] `bunx tsc --noEmit`、`bunx biome check src` 通过。

---

## 全量回归验收

完成阶段 5–7 后，确认 `AGENTS.md` 中的全部验收项仍然成立，并检查中英文 README 与实际行为一致。

## 给 AI 的执行规则

- 一次只做当前阶段，完成后列出改动文件与验收项自查结果，然后停止。
- 不要新增 AGENTS.md 未列出的依赖；确需新增时先说明理由与体积影响。
- 遇到文档里未规定的决策，选最简单的做法并在回复中说明。
- 每个阶段结束前运行 `bunx tsc --noEmit`、`bunx biome check src`；涉及 Rust 时运行 `cargo check`。
- 不重构、不加测试框架、不加 lint 配置，除非被明确要求。
- 行为与文档不一致时，同步更新 `AGENTS.md`、`documents/AGENTS.zh-CN.md`、`README.md`、`documents/README.zh-CN.md`。
