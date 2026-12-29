> **已归档（2026-12-29）**：本文档是历史审查记录，所提问题已在后续迭代处理；最新的审查与实施记录见同目录 `OPTIMIZATION-REVIEW.md`。已移至 `documents/history/` 仅作追溯。

基于当前工作区（包含刚提取的 `src/constants.ts`）做了一次完整审查，本轮没有修改代码。整体来看：Tauri 侧足够克制，解析逻辑拆得比较清楚，错误处理和权限也考虑得比较细；目前最值得优化的是**图片状态的一致性、元数据重复解析、目录拖入判断、测试与 CI、以及少量安全/可访问性细节**。

## 高优先级

### 1. 切换字段会重复解析整张图片的元数据
相关位置：
- `src/App.tsx:225-241`
- `src/lib/metadata.ts:75-91`
- `src/lib/comfyWorkflow.ts:270-283`
- `src/lib/comfy.ts:82-128`

现状：`readMetadata(imageBytes, selectedKeys)` 的 effect 依赖 `[imageBytes, selectedKeys]`。用户每勾选/取消一个字段，就会重新执行：

- `exifr.parse(...)`
- PNG chunk 读取
- `parseComfyParameters(...)`
- 如果选中了 `Workflow Parse`，还会重新 `JSON.parse` workflow/prompt 并提取文本字段

对于 4MB 图片和 64KB 级 workflow，频繁切换字段会产生明显不必要的工作，而且解析结果本身并不随勾选状态变化。

建议：
- 每张图片只解析一次完整元数据，缓存为 `byPath`/`byBytes` 或当前记录。
- `selectedKeys` 只负责在 `getDisplayFields` 阶段过滤显示，不参与像素/字节解析。
- `shouldSuggestSaveNode` 改为基于完整图片元数据计算，避免依赖当前勾选字段（顺带让提示语义更合理）。
- `readMetadata` 中 `await readExif` 后再解析 ComfyUI 可以改为并行或先做同步部分，减少等待。
- 还可以缓存 `readPngTextChunks` 结果，点击 `Workflow + Prompt` 时复用，避免重复扫描 PNG 文本块。

---

### 2. 切换图片时 UI 状态不是原子的，加载失败/加载中会出现“新页码 + 旧图片/旧元数据”
相关位置：
- `src/App.tsx:157-183`：`loadImage`
- `src/App.tsx:220-223`：`currentPath` effect
- `src/App.tsx:380-388`：`navigate`
- `src/App.tsx:421-423`：`position`

现状：`navigate()` 会立刻更新 `index`，但 `loadImage()` 要等 `readFile(path)` 成功后才设置 `filePath`、`previewUrl`、`imageBytes`。

因此：
- 切到新图但文件读取较慢时：页码已经是 `2 / 5`，预览和面板仍是上一张图。
- 新文件读取失败时：`setError(...)` 了，但 `filePath`、预览、`imageBytes`、`exif` 都保留旧值，面板会显示旧文件名 + 旧元数据 + 新文件错误。
- 加载期间点击复制或 `Workflow + Prompt`，复制的仍是上一张图片的内容。

建议：
- 增加 `loading` / `loadingPath` 状态，明确区分“正在加载新图”和“当前展示旧图”。
- 加载中禁用复制相关按钮，或面板显示 loading 状态。
- 读取失败时决定统一策略：要么保留旧图但明确标记目标路径失败，要么清空旧预览/元数据并显示错误，避免数据错位。
- 更彻底一点可以把 `{ filePath, previewUrl, imageBytes, exif, error }` 收敛成一次状态更新，避免多个 `setState` 交错。

---

### 3. 拖入目录的判断不完整，带图片扩展名的目录会被当作图片处理
相关位置：
- `src/App.tsx:296-311`
- `src/App.tsx:185-215`
- `src/lib/files.ts:47-49`

现状：`isSupportedImage(path)` 只看扩展名。因此：

- 普通目录通常因为没有图片扩展名会被正确拒绝；
- 但名为 `foo.png` / `album.jpg` 的目录会通过检查；
- 之后 `selectDroppedFile` 会调用 `dirname(path)`、`listImages(...)` 并设置 `folder`，进而启动 `watch`，最后 `readFile` 读取目录失败，只显示面板内联错误，而不是顶部 badge。

这和 `AGENTS.md` 中“拖入目录时显示错误 badge 且不扫描/不 watch 该目录”的验收项不一致。

建议：
- 在调用 `selectDroppedFile` 前用 `stat()` 或等价接口判断 `isFile`，不是文件就直接显示 `Unsupported file type` badge。
- 如果使用 `@tauri-apps/plugin-fs` 的 `stat`，需要同步增加 `fs:allow-stat` capability；也可以在 Rust 侧提供只读判断或在拖放事件中过滤目录，避免扩大前端权限。
- 补一条目录拖入回归用例（普通目录 + 名字带 `.png` 的目录）。

---

### 4. Rust 侧为所有拖入路径扩大文件系统 scope，但前端只使用第一个路径
相关位置：
- `src-tauri/src/lib.rs:10-18`
- `src/App.tsx:297-300`

现状：Rust 侧收到多个 `paths` 时会循环所有路径，对每个文件都执行 `scope.allow_directory(parent, false)`；但前端只取 `paths[0]`。多文件拖入时，其他未使用的目录也被加入了可读 scope，权限范围比实际需要更宽。

建议：
- Rust 侧只处理 `paths.first()`，和前端“只用 `paths[0]`”的行为保持一致。
- 如果希望在 Rust 侧进一步收窄，可以在扩展 scope 前检查图片扩展名，但这会和前端扩展名列表重复，需权衡；至少先限制到第一个路径。
- 这是安全边界优化，不影响正常单文件拖入体验。

---

### 5. 缺少自动化测试和 CI 质量门禁
相关位置：
- `package.json:6-11`
- `.github/workflows/release.yml:54-105`

现状：
- 没有 `test` / `lint` / `typecheck` 脚本；
- release 流程只执行 `bun run tauri build`，没有在 PR/push 上跑 `biome check`、类型检查或测试；
- 解析逻辑（`comfy.ts`、`comfyWorkflow.ts`、`files.ts`、`workflowCopy.ts`、`exif.ts`）都是纯函数，非常适合测试，却没有任何测试。

建议：
- 使用 Bun 自带的 `bun test`，不需要新增测试框架依赖。
- 优先补这些测试：
  - `parseComfyParameters`：CRLF、`Steps:` 行、`Negative prompt:`、大小写、逗号分隔参数；
  - `readPngTextChunks`：合成最小 PNG chunk，覆盖 `tEXt`、`iTXt`、关键字过滤、截断 chunk、非 PNG 数据；
  - `formatValue`：曝光时间、F 值、焦距、日期、布尔值、数组、空值；
  - `files.ts`：`basename`/`dirname`（Windows drive/UNC/混合分隔符）、自然排序、`reconcileListing`；
  - `workflowCopy`：无 workflow、无 parameters、注入 Note 节点、id 计算、位置不重叠、原字段保留；
  - 筛选字段切换后不重复解析（如果实施缓存优化，可加测试保证解析次数）。
- CI 增加 `bunx tsc --noEmit`、`bunx biome check src`、`bun test`，release 前也跑一遍。

---

## 中优先级

### 6. 滚轮翻页在触控板/高精度滚轮上可能连续触发多次
相关位置：
- `src/App.tsx:429-436`
- `src/components/ExifPanel.tsx:104-109`

现状：任意 `deltaY !== 0` 的 wheel 事件都会立即 `navigate(±1)`。触控板惯性滚动会短时间内产生很多 wheel 事件，可能导致连续加载多张图片。

建议：
- 使用简单节流（例如 100~150ms 内只响应一次），或累计 `deltaY` 达到阈值后才切换。
- 考虑 `event.deltaMode` 做归一化。
- 和上面的加载状态优化配合，避免快速滚轮触发大量 `readFile`。

---

### 7. `csp: null` 可以进一步收紧
相关位置：
- `src-tauri/tauri.conf.json:22-24`

现状：生产环境完全关闭 CSP。虽然应用不加载远程内容、React 会转义文本，但配置严格 CSP 仍是低成本的纵深防御。

建议：
- 评估为生产环境增加严格 CSP，例如 `default-src 'self'`，并只放开 `blob:`/`data:` 图片以及 Tauri v2 IPC 所需的 `connect-src`。
- 开发环境可用 `devCsp` 单独放宽，避免影响 Vite HMR。
- 配置后需要实际验证预览、Blob 图片、Tauri API 调用和剪贴板均正常。

---

### 8. `App.tsx` 状态和副作用较多，适合拆成 custom hooks
相关位置：
- `src/App.tsx` 约 468 行
- `src/components/ExifPanel.tsx` 约 262 行

现状：`App.tsx` 同时管理：
- 文件列表/翻页
- 图片读取与预览 URL
- 元数据解析
- 字段选择持久化
- Always on top
- 文件夹 watch / focus refresh
- 拖放事件
- 键盘/滚轮导航
- 反馈 badge 计时

多个 `requestIdRef`、`dropTokenRef`、`listTokenRef`、`foldRef` 互相配合，未来加功能或改并发行为时容易出错。

建议（不需要一次大重构）：
- 抽 `useAlwaysOnTop()`
- 抽 `useFolderListing()`（列表、watch、focus refresh）
- 抽 `useDragDrop()`（注册、清理、路径过滤）
- 抽 `useImageLoader()` 或使用 `useReducer` 统一图片状态，减少 ref/状态错位
- `ExifPanel` 可拆出 `FieldSettings`、`FileInfoRows`，保持组件短小。

---

### 9. 常量和类型可以再收紧一些
相关位置：
- `src/constants.ts:17-37`
- `src/constants.ts:47-57`
- `src/constants.ts:79-165`
- `tsconfig.json`

建议：
- `SUPPORTED_EXTENSIONS` 用 `as const` 生成联合类型，再让 `MIME_BY_EXTENSION` 使用 `satisfies Record<SupportedExtension, string>` / `Record<SupportedExtension, string>`，防止扩展名列表和 MIME 表不同步：
  ```ts
  export const SUPPORTED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const
  export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number]
  export const MIME_BY_EXTENSION: Record<SupportedExtension, string> = { ... }
  ```
- `ExifField` 现在同时被 EXIF 和 ComfyUI 使用，命名改成 `MetadataField` 或 `FieldDefinition` 更准确。
- `EXIF_FIELDS`、`COMFY_FIELDS`、`FIELD_GROUPS`、`KNOWN_TEXT_WIDGETS` 等导出常量可改成 `readonly` 类型，减少运行期被误修改的可能。
- `tsconfig.json` 可考虑开启 `noUncheckedIndexedAccess`，这样 `bytes[offset + i]`、`nodes[0]` 等解析代码中的越界风险会在类型层面暴露；需要同步处理一些索引访问。
- `constants.ts` 目前 321 行，暂时可以接受；如果后续继续增加 Workflow/UI 配置，建议按 `field schema / parser config / UI copy` 拆成几个常量模块，再从 `constants.ts` re-export，避免继续膨胀。

---

### 10. 大小写不敏感匹配在 Linux 下可能选错同名不同大小写文件
相关位置：
- `src/App.tsx:194-197`
- `src/lib/files.ts:78-82`

现状：拖入文件和 `reconcileListing` 都先用精确匹配，找不到后 fallback 到 `toLowerCase()` 匹配。Windows/macOS 默认文件系统通常大小写不敏感，问题不大；Linux 可能存在 `A.png` 与 `a.png` 同时存在，fallback 可能选中非目标文件。

建议：
- 优先精确匹配；只有平台确认大小写不敏感时才使用 lowercase fallback，或至少增加注释说明该 fallback 是 Windows/macOS 兼容策略。

---

### 11. 静默 catch 会掩盖关键初始化失败
相关位置：
- `src/App.tsx:120`：设置窗口标题失败
- `src/App.tsx:176`：设置标题失败
- `src/App.tsx:320`：`onDragDropEvent` 注册失败
- `src/App.tsx:346`：`watch` 注册失败
- `src/App.tsx:372`：`onFocusChanged` 注册失败

其中标题设置失败可以忽略，但拖放和文件夹监听注册失败会让核心功能静默失效，用户完全不知道发生了什么。

建议：
- 对关键监听注册失败至少在开发环境 `console.error`，或通过 `showFeedback` 给出一次错误提示。
- 后续如果加错误边界，可以捕获渲染层异常并显示错误界面，避免白屏。

---

### 12. 可访问性和可读性细节
相关位置：
- `src/App.css:13`、`src/App.css:26`、`src/App.css:126-129`
- `src/App.css:31-34`
- `src/App.css:238`、`src/App.css:303-305`

现状与建议：
- 成功 badge 使用 `#29b166` + 白色文字，对比度大约 2.8:1，低于 WCAG AA 对普通小字 4.5:1 的要求；可以加深绿色或改用深色文字。
- `.exif-row-label` 使用 `8px`，`.settings-group-title` 使用 `9px`，实际阅读偏小，建议提升到至少 10~11px。
- `* { user-select: none; }` 会禁止所有文本选择，包括错误消息、路径和元数据；如果保留“点击整行复制”的设计，建议允许 `.exif-error`、`.exif-row-value`、`.exif-hint` 被选中。
- 可补充 `:focus-visible` 样式，确保键盘 Tab 到复制按钮和设置项时有清晰焦点反馈。
- 全局监听方向键时，如果事件目标是 `input`/`textarea`/`select` 等交互控件，可以考虑不抢占翻页，避免未来加入输入框后出现按键冲突。

---

## 低优先级/微优化

### 13. 开发与发布工具链
- `.github/workflows/release.yml:71` 使用 `bun-version: latest`，建议固定 Bun 版本或使用项目配置文件，避免未来构建行为漂移。
- `package.json` 可增加 `lint`、`format`、`typecheck`、`test` 脚本，方便本地和 CI 复用。
- `vite.config.ts:3-5` 使用 `// @ts-expect-error` 引入 `node:process`；可以加 `@types/node` devDependency 或使用 Vite 的 env 方案去掉这个 suppressions。
- `vite.config.ts` 当前使用双引号和分号，而 `src` 遵循 Biome 的单引号/无分号风格；可以把根配置也纳入统一格式检查。

### 14. Rust 依赖清理
相关位置：`src-tauri/Cargo.toml:22-23`

`serde` 和 `serde_json` 当前在 Rust 代码中没有直接引用，如果后续没有计划中的 Tauri command/数据序列化，可以移除，减少直接依赖和编译时间。

### 15. 轻微重复
- `basename` 和 `dirname` 内部都重复了路径去尾和分隔符查找逻辑，可以抽一个 `splitPath` 辅助函数。
- `index.html`、`tauri.conf.json` 和 `APP_NAME` 都各自写死 `promp-t`，如果改名需要多处同步；当前项目很小，可以暂时不改。

---

## 建议实施顺序

1. **先修状态一致性和目录判断**：`loadImage` 加载/失败状态 + 文件类型判断，这是用户可感知的 bug 风险最高项。
2. **做元数据解析缓存**：避免字段勾选触发重复解析，同时顺手减少 `Workflow Parse` 重复 JSON.parse。
3. **补纯函数测试和 CI 检查**：优先覆盖 PNG/ComfyUI 解析与 workflow 复制，防止后续优化引入回归。
4. **收紧 Rust scope + CSP**：security hardening，改动范围小。
5. **最后做结构重构和可访问性/Hooks 拆分**：`App.tsx` 拆分、CSS 字号与对比度、滚轮节流等。

总体上，这个项目的代码基础不错，最值得投入的不是继续增加抽象，而是把**图片状态机、解析缓存、测试覆盖**这三件事做扎实；其余大多是锦上添花的优化。