# 开发计划 PLAN.md

> **已归档（2026-12-29）**：阶段 8–10 均已完成，本文档已移至 `documents/history/` 仅作追溯。当前待办见 `documents/TODOs.md`，行为规范见 `AGENTS.md`。

配合 `AGENTS.md` 和 `README.md` 使用。冲突时以 AGENTS.md 为准。
每个阶段完成后停下，等待人工验收再进入下一阶段。
阶段 0–7 已完成，简要历史见 `PLAN-HISTORY.md`；本计划根据 `documents/TODOs.md` 整理。

## 阶段总览

| 阶段 | 目标 | 产出 |
|---|---|---|
| 8 | 隐藏无 workflow 的复制行；About 链接用浏览器打开 | 条件显示 `Workflow + Prompt`；GitHub/Release 行打开外部浏览器 |
| 9 | 从 prompt 读取模型信息并统一生成参数选项 | 单一 `Generation Parameters` 开关、Model/CLIP/VAE/LoRA 字段与旧设置迁移 |
| 10 | 生成参数改为 mini badge 展示 | Steps/Sampler/Seed 等可换行紧凑 badge，Model/CLIP/VAE/LoRA 保持普通行并分行展示 |

---

## 阶段 8：隐藏无 workflow 复制行与 About 链接

任务：
1. **无 UI workflow 时隐藏复制行**
   - 在 `lib/workflowCopy.ts` 导出只读判断函数（如 `hasCopyableWorkflow(bytes)`）：与 `buildWorkflowCopy` 判定一致，PNG 存在 `workflow` 文本块且为含 `nodes` 数组的合法 JSON 时才返回 `true`。
   - `MetadataPanel` / `FileInfoRows` 仅在当前 `imageBytes` 满足上述条件时渲染 `Workflow + Prompt` 行；空状态、加载中、无 `workflow` 的图片（JPG、只有 `prompt` chunk、损坏 JSON）都不显示该行。
   - 保留点击处理中的 `No Comfy workflow data` 分支作为防御性回退；`Path` 行下方位置与现有样式不变。
   - 补充测试：含合法 workflow、无 workflow、无效 JSON、非 PNG。
2. **About 链接改用浏览器打开**
   - 新增依赖：前端 `bun add @tauri-apps/plugin-opener`，Rust 侧 `cargo add tauri-plugin-opener`，并在 `src-tauri/src/lib.rs` 注册 `tauri_plugin_opener::init()`（官方小插件，体积影响很小）。
   - `src-tauri/capabilities/default.json` 只新增一条带 URL 白名单的 `opener:allow-open-url` 权限，白名单严格限定为 `APP_REPO_URL` 与 `APP_RELEASES_URL`；不启用 `opener:default`、`open-path` 或其它多余权限。
   - 封装打开链接的调用（如 `lib/opener.ts` 的 `openExternalUrl`）；`FieldSettings` 中 `GitHub` 与 `Latest release` 行点击改为打开对应 URL，提示文案改为英文 `Open in browser`（新增常量），失败时用统一顶部 badge 显示错误（如 `Failed to open link`）。
   - `Version` 行不是链接，保持点击复制版本号，继续使用 `Copied` / `Failed`。
   - 保持 `button.metadata-row` 的键盘可访问性与现有 `focus-visible` 样式。

验收：
- [ ] JPG 或只有 `prompt` chunk 的 PNG：不显示 `Workflow + Prompt` 行；含合法 UI `workflow` 的 PNG 仍显示且点击可复制。
- [ ] 点击 About 的 GitHub / Latest release 在系统默认浏览器打开对应地址；点击 Version 仍复制版本号。
- [ ] 打开链接失败时显示顶部居中错误 badge，5 秒后消失。
- [ ] capabilities 仅新增受限的 `opener:allow-open-url`；`cargo check`（在 `src-tauri` 下）与 `bun run check` 通过。

---

## 阶段 9：从 prompt 读取模型信息并统一生成参数选项

任务：
1. **模型信息解析**（新增 `lib/modelInfo.ts`）
   - 只读取 PNG `prompt` chunk（API 图 JSON：`{ "<id>": { class_type, inputs } }`）；不改变现有 workflow 解析与复制逻辑。
   - 遍历各节点 `inputs` 中的字符串值，按输入名归类，去重并保持首次出现顺序：
     - `Model`：`ckpt_name`、`unet_name`、`gguf_name`
     - `CLIP`：`clip_name`、`clip_name1`、`clip_name2`、`clip_name3`
     - `VAE`：`vae_name`
     - `LoRA`：`lora_name`；`loras` 若为 JSON 数组字符串，取各元素 `name`
   - 同类的多个值以 `, ` 连接；无 `prompt` chunk、非法 JSON 或无可识别字段时返回空/`null`，静默忽略，不影响其余元数据。
   - 在 `lib/comfy.ts` 的 `readComfyMetadata` 中合并模型信息；PNG 文本块继续复用缓存。
2. **字段与设置**（`constants.ts`、`lib/metadata.ts`、`FieldSettings`）
   - `COMFY_KEYS` 新增模型字段（`ComfyModel`、`ComfyClip`、`ComfyVae`、`ComfyLora`）与唯一生成参数开关 `ComfyGenerationParams`（UI 标签 `Generation Parameters`）。
   - Settings 的 `Parameter` 分组改为仅 `Prompt`、`Negative Prompt`、`Generation Parameters`；原来的 `Steps`、`Sampler`、`Schedule Type`、`CFG Scale`、`Seed`、`Size` 以及新模型字段不再作为独立复选框出现，全部由 `Generation Parameters` 控制。`Workflow` 与 `General` 分组保持不变。
   - `getDisplayFields`：勾选 `Generation Parameters` 时展开当前图片实际存在的生成参数字段，顺序固定为 `Steps`、`Sampler`、`Schedule Type`、`CFG Scale`、`Seed`、`Size`、`Model`、`CLIP`、`VAE`、`LoRA`；缺失的生成参数字段不渲染 `—` 占位（避免整列空值）；`Prompt`、`Negative Prompt`、EXIF、Workflow Parse 的既有显示规则不变。
   - `shouldSuggestSaveNode` 不能把仅来自 `prompt` chunk 的模型信息当成 `parameters`：判断“是否有参数”时只统计 `parameters` 解析出的提示词/生成参数，保证缺少 `parameters` 时保存节点提示仍会出现。
   - 本阶段生成参数仍按普通文本行显示；mini badge 展示在阶段 10 完成。
3. **持久化与迁移**（`lib/fields.ts`）
   - 默认选中项包含 `Generation Parameters`，同时保留默认 EXIF、`Prompt`、`Negative Prompt`、`Workflow Parse`。
   - 读取旧 `promp-t:fields` 时：若包含任一旧生成参数 key（`ComfySteps`、`ComfySampler`、`ComfySchedule`、`ComfyCfg`、`ComfySeed`、`ComfySize`），转换为 `ComfyGenerationParams` 并移除旧 key；保留其它已选字段（Prompt、Negative Prompt、Workflow Parse、EXIF）。
   - 使用独立 migration flag（如 `promp-t:fields-generation-params`）确保只迁移一次；保留现有 Workflow Parse 迁移；非法/空数据继续回退默认值。
4. **测试**
   - 新增模型信息测试：单/多模型、多个 CLIP、`lora_name` 与 `loras` JSON、去重与顺序、非法/非 PNG 数据。
   - 更新 `tests/metadata.test.ts`：`Generation Parameters` 展开/隐藏、与 `Prompt` 独立、缺失生成参数不显示占位、`shouldSuggestSaveNode` 在仅模型信息时仍为 `true`。
   - 新增 `tests/fields.test.ts`：旧 key 迁移、只迁移一次、非法数据回退默认、其它已选字段不丢失。
5. **命名消歧义（变量名统一）**
   - 只把标准 EXIF 专用解析对象/函数/字段命名为 `exif` / `EXIF`：`lib/exif.ts`、`readExif`、`EXIF_KEYS`、`EXIF_FIELDS`、`parseMetadata` 内的 `exifRecord` 等。
   - 所有与标准 EXIF 无关或合并后的元数据变量统一使用 `metadata` 命名，不使用 `exif`：
     - `useImageLoader` 的 `exif` / `setExif` 改为 `metadata` / `setMetadata`；
     - `MetadataPanel` 的 prop `exif` 改为 `metadata`（组件内引用同步）；
     - `App.tsx` 中对应解构、`getDisplayFields`、`shouldSuggestSaveNode` 与传参改为 `metadata`；
     - 本阶段新增的模型信息、生成参数字段等变量也统一使用 `metadata` 语义命名。
   - 非标准 EXIF 的组件名、CSS 类名与相关文件名也统一使用 `metadata`：`components/MetadataPanel.tsx`（`MetadataPanel`）、CSS `.metadata-*`（如 `.metadata-panel`、`.metadata-row`）；`lib/exif.ts` 只保留标准 EXIF 解析，通用值格式化移至 `lib/format.ts`。

验收：
- [ ] `data/` 中两张 ComfyUI PNG 勾选 `Generation Parameters` 后显示 Steps/Sampler/Schedule Type/CFG Scale/Seed/Size，以及从 `prompt` chunk 读到的 Model/CLIP/VAE/LoRA（如 H3 示例的 `minimax_h3_image_pruned_int8_convrot.safetensors`、多个 CLIP、VAE 与 LoRA 名称），重复值不重复出现。
- [ ] Settings → Fields → Parameter 仅保留 `Prompt`、`Negative Prompt`、`Generation Parameters` 三个选项，勾选/取消即时生效。
- [ ] 旧版 localStorage（含 `ComfySteps` 等 key）升级后自动选中 `Generation Parameters`，刷新/重启不重复迁移，其它已选字段保留。
- [ ] 无 `prompt` chunk 或模型信息缺失时，不影响已有 `parameters` 解析、保存节点提示与 `Workflow + Prompt` 复制。
- [ ] 组合/非标准 EXIF 的元数据变量统一为 `metadata` 命名（如 `useImageLoader`、`MetadataPanel` prop、`App.tsx` 中不再有代表合并元数据的 `exif` 变量）；标准 EXIF 解析仍保留 `exif` 命名。
- [ ] `bun run check` 通过。

---

## 阶段 10：生成参数改为 mini badge 展示

任务：
1. **展示结构**
   - 为显示字段增加变体标记（例如 `MetadataField` 增加可选 `variant?: 'badge'`，或定义 `DisplayField`）；`getDisplayFields` 将 Steps、Sampler、Schedule Type、CFG Scale、Seed、Size 标记为 badge，Model、CLIP、VAE、LoRA 保持普通行（不设 variant）。
   - `MetadataPanel` 将连续的 badge 字段渲染到一个 `.param-badges` 容器中（自动换行），位于 `Prompt` / `Negative Prompt` 文本行之后；Model/CLIP/VAE/LoRA 以普通 `metadata-row` 行显示，多个 CLIP/LoRA/Model 值以换行分隔（不使用 badge）。
   - 每个 badge 使用 `<button type="button">`，显示 `Label` 与 `Value`（如 `Steps 6`、`Seed 55324353247312`），`title` 沿用 `Click to copy`；缺失值不渲染 badge。
   - 点击 badge 复用现有复制流程，只复制 value，并继续通过统一顶部 badge 显示 `Copied` / `Failed`；`Prompt`、`Negative Prompt`、EXIF、Workflow Parse 仍保持普通 `metadata-row`。
2. **样式**（`App.css`）
   - 新增 `.param-badges`（flex wrap、间距）与 `.param-badge`（圆角胶囊、边框/背景使用现有 CSS 变量，适配深色模式）。
   - 长模型/CLIP/LoRA 文件名允许换行显示，不做省略截断；保证 280px 面板与 ≤639px 浮层下不溢出、不遮挡其它控件。
   - 为 `.param-badge:focus-visible` 增加清晰焦点样式，保持键盘可访问性。
3. **测试**
   - 更新 `tests/metadata.test.ts`：生成参数字段带 badge 变体且顺序固定；`Prompt`、`Negative Prompt`、EXIF、Workflow Parse 不是 badge。
   - 保持现有复制与显示测试通过。

验收：
- [ ] Steps/Sampler/Schedule Type/CFG Scale/Seed/Size 以紧凑的迷你 badge 自动换行显示；Model/CLIP/VAE/LoRA 与 Prompt/Negative Prompt/EXIF/Workflow Parse 为普通文本行，多个 CLIP/LoRA 模型值分行显示。
- [ ] 点击任意 badge 复制对应 value（不含 label），顶部居中显示 5 秒 `Copied`；失败显示 `Failed`。
- [ ] 关闭 Settings 中的 `Generation Parameters` 后所有生成参数 badge 消失，重新开启后恢复。
- [ ] 深色模式与窄屏（≤639px）下 badge 可读且不溢出。
- [ ] `bun run check` 通过。

---

## 全量回归验收

完成阶段 8–10 后，确认 `AGENTS.md` 中的验收项仍然成立（并按新行为更新对应条目），同时检查以下文档与实际行为一致：
- `AGENTS.md`：功能描述、Settings/About、workflow 复制行显示条件、模型信息与生成参数 badge、技术栈与权限（新增受限 opener 权限）。
- `README.md`、`documents/README.zh-CN.md`：功能说明、字段表、About 点击行为、workflow 行显示条件、模型信息字段。
- 文档中不再引用不存在的 `documents/AGENTS.zh-CN.md`（仓库当前只有 `AGENTS.md`、`README.md`、`documents/README.zh-CN.md`）。

## 命名消歧义（全阶段适用）

- `exif` / `EXIF` 仅用于标准 EXIF 专用的解析逻辑与数据（`lib/exif.ts`、`readExif`、`EXIF_KEYS`、`EXIF_FIELDS`、`parseMetadata` 内部的 `exifRecord` 等）。
- 其余所有元数据（EXIF + ComfyUI/PNG 的合并记录、模型信息、显示字段、生成参数等）的变量/属性/状态名统一使用 `metadata`，不使用 `exif`。
- 新增代码直接遵循该约定；阶段 9 负责把现有 `useImageLoader`、`MetadataPanel`、`App.tsx` 中代表合并记录的 `exif` 变量改名为 `metadata`。
- 组件名（`MetadataPanel`）、CSS 类名（`.metadata-*`）与相关文件名统一使用 `metadata`；通用值格式化位于 `lib/format.ts`，不得新增 `exif` 命名的通用元数据标识或类名。

## 给 AI 的执行规则

- 一次只做当前阶段，完成后列出改动文件与验收项自查结果，然后停止。
- 除阶段 8 明确列出的 `@tauri-apps/plugin-opener` / `tauri-plugin-opener` 外，不新增依赖；确需新增时先说明理由与体积影响。
- 遇到文档里未规定的决策，选最简单的做法并在回复中说明。
- 每个阶段结束前运行 `bun run check`（Biome + tsc + bun test）；涉及 Rust 时在 `src-tauri` 下运行 `cargo check`。
- 不重构、不加测试框架、不加 lint 配置，除非被明确要求。
- 行为与文档不一致时，同步更新 `AGENTS.md`、`README.md`、`documents/README.zh-CN.md`。
- 变量命名遵循上文“命名消歧义”：非标准 EXIF 元数据统一使用 `metadata`。
- 不修改 `data/` 中的示例图片与磁盘上的任何图片文件。
