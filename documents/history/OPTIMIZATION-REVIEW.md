# 代码审查与优化建议（2026-12-29）

> **状态：已实施（2026-12-29）**。高/中优先级（#1–#13）全部完成；低优先级 #14、#15、#17 已实施，#15 的字号与键盘导航两项经确认按现状保留；#16 按产品意图确认为“整组无值则隐藏”。逐项结果见文末「实施状态」。本文档已归档至 `documents/history/`。

- 审查基线：`main` @ `eda52ac`（add windows explorer follow feature and window bounds management）
- 审查范围：`src/`、`src-tauri/src/`、`scripts/`、`tests/`、`src-tauri/{Cargo.toml,tauri.conf.json,capabilities}`、`.github/workflows/release.yml`、`documents/`
- 验证方式：通读代码 + 本地执行 `bun run check`（Biome lint、`tsc --noEmit`、`bun test` 83 个用例全部通过）
- 本次只做审查与建议，**未改动业务代码**。

> 说明：`documents/history/CODE-REVIEW.md` 里的大部分条目在本轮已经落地（hooks 拆分、元数据按字节缓存、PNG chunk 缓存、滚轮节流、严格 CSP、目录拖入校验、测试与 CI `check`、字号/对比度修复等）。本文只针对**当前代码**重新审查，不重复已解决的问题。

## 总体评价

做得好的地方：

- 前端逻辑分层清晰：解析（`comfy.ts` / `comfyWorkflow.ts` / `modelInfo.ts` / `workflowCopy.ts`）、状态（hooks）、展示（components）边界明确，纯函数基本都有测试。
- 缓存策略到位：`WeakMap<Uint8Array, …>` 让元数据/PNG 文本块只在同一份字节上解析一次，`imageCache` 做了 LRU + 预取 + 元数据预热。
- Rust 侧克制：只有事件/命令/轮询，没有多余依赖或后台进程；`SelectionWatch` 把 Arke 与 Explorer 的轮询逻辑收敛到一处。
- 错误处理有约定：文件读取错误内联、其他反馈走顶部 badge。

本轮发现的问题集中在两类：**Rust follow 轮询的生命周期与失败反馈**、**重复解析/阻塞主线程/内存上界**；其余是结构清理、可访问性与文档同步。

## 优先级总览

| 级别 | # | 问题 | 位置 | 收益 | 成本 |
| --- | --- | --- | --- | --- | --- |
| 高 | 1 | Follow 轮询线程启动失败后永远无法恢复 | `src-tauri/src/follow.rs` | 稳定性（跟随不再"假死到重启"） | 小 |
| 高 | 2 | 再次 "Open with" 同一文件会被去重吞掉 | `src/hooks/useOpenWith.ts` | 修复可感知的行为 bug | 极小 |
| 高 | 3 | Workflow JSON 每张图被解析 3~4 次，复制时还整树深拷贝 | `comfy.ts` / `comfyWorkflow.ts` / `workflowCopy.ts` / `MetadataPanel.tsx` | 大 workflow 下 CPU/内存明显下降 | 中 |
| 高 | 4 | `path_is_file` 是同步 command，慢速路径会卡主线程 | `src-tauri/src/lib.rs` | 网络盘/断开的映射盘上不冻结窗口 | 极小 |
| 高 | 5 | CI 只检查前端，没有 Rust 的 fmt/clippy/test | `.github/workflows/release.yml` | 防止 Rust 侧回归 | 小 |
| 中 | 6 | Follow 开启失败对用户不可见，复选框不回滚 | `src/hooks/useFollowSelection.ts` | 可诊断性，与 Always on top 一致 | 小 |
| 中 | 7 | 文件夹监听/聚焦刷新：当前文件被改写不刷新、每次聚焦全量列目录 | `src/hooks/useFolderListing.ts` | 行为正确性 + 大目录延迟 | 中 |
| 中 | 8 | 大图缓存上界不可控（3 份整图字节 + Blob 副本） | `src/lib/imageCache.ts` / `constants.ts` | 峰值内存可控 | 小 |
| 中 | 9 | `isRecord` / `toNumber` 在多处重复且语义不完全一致 | `comfyWorkflow.ts` / `workflowCopy.ts` / `modelInfo.ts` / `windowBounds.ts` / `format.ts` | 可维护性 | 极小 |
| 中 | 10 | 渲染期重复计算 + 20 个 props 的透传 | `App.tsx` / `MetadataPanel.tsx` / `FieldSettings.tsx` | 可读性、减少改签名的连锁修改 | 小 |
| 中 | 11 | `constants.ts` 混多类常量，提示文案与扩展名列表手写同步 | `src/constants.ts` | 防止文案漂移 | 小 |
| 中 | 12 | 设置持久化 4 组同构 load/save 样板 | `src/lib/settings.ts` | 少 30 行重复代码 | 极小 |
| 中 | 13 | 文档与 TODO 未同步 | `AGENTS.md` / `documents/TODOs.md` | 文档可信度 | 极小 |
| 低 | 14 | Rust 细节：非 UTF-8 参数被丢弃、`to_str` 早退、scope 只增不减、未用 feature、原子顺序 | `src-tauri/src/*.rs` / `Cargo.toml` | 健壮性/编译时间 | 小 |
| 低 | 15 | UX/可访问性：8px 标签、缺 `aria-label`、错误文案误导、窗口恢复跳动、首次最大化保存 | `App.css` / `components/**` / `dropValidation.ts` / `useWindowBounds.ts` | 体验与无障碍 | 小 |
| 低 | 16 | 规范与实现不一致：缺失字段是整组隐藏还是显示 `—` | `AGENTS.md` / `src/lib/metadata.ts` / `tests/metadata.test.ts` | 文档/测试一致性 | 小 |
| 低 | 17 | PNG 同名文本块"先空后有"、脚本版本收集逻辑重复 | `src/lib/comfy.ts` / `scripts/*` | 边界健壮性 | 小 |

---

## 高优先级

### 1. Follow 轮询线程启动失败后永远无法恢复

相关位置：`src-tauri/src/follow.rs:37-72`

现状：`set_enabled(true)` 用 `started.swap(true)` 保证只起一个线程；线程入口是：

```rust
fn run<R: Runtime>(self: Arc<Self>, app: AppHandle<R>, open: fn() -> Option<Poller>) {
    let Some(mut poll) = open() else {
        return;
    };
    loop { /* sleep / poll */ }
}
```

如果 `open()` 返回 `None`（Explorer 的 `CoInitializeEx` / `CoCreateInstance(ShellWindows)` 偶发失败，或 Arke 侧创建消息窗口失败、2 秒内没收到句柄、线程创建失败），线程直接退出，但 `started` 仍为 `true`。此后在设置里反复开关 `Follow Arke` / `Follow Windows Explorer`，`started.swap(true)` 永远返回 `true`，不会再次启动线程——跟随功能本次进程内彻底失效，只能重启应用。

建议（二选一，推荐第一种）：打开失败时不要退出线程，而是按退避重试，让 COM/通道的瞬时失败自愈：

```rust
fn run<R: Runtime>(self: Arc<Self>, app: AppHandle<R>, open: fn() -> Option<Poller>) {
    let mut poll = match open() {
        Some(poll) => poll,
        None => {
            // 保持线程存活，按 1s -> 2s -> ... -> 30s 退避重试；
            // 开关关闭后退出并把 started 复位，下次开启可重新拉起
            self.wait_and_retry(&app, open);
            return;
        }
    };
    loop {
        std::thread::sleep(POLL_INTERVAL);
        if !self.enabled.load(Ordering::Acquire) {
            continue;
        }
        let selected = poll();
        self.handle_selection(&app, selected);
    }
}
```

`wait_and_retry` 的逻辑：在 `enabled` 为真时循环 `sleep(backoff)` 并尝试 `open()`，成功则转入正常轮询；否则退避加倍到 30s 上限；`enabled` 变假时退出循环，并在退出前执行 `self.started.store(false, Ordering::Release)`。

最小改动的兜底版本（至少保证下次开启能重试）：

```rust
let Some(mut poll) = open() else {
    *lock(&self.last_path) = None;
    self.started.store(false, Ordering::Release);
    return;
};
```

另外两点顺带说明：

- 轮询线程在开关关闭后仍然每 500ms 醒一次（只 sleep 不 poll），开销可忽略；想更省可用 `Condvar`/`park_timeout` 在关闭时真正休眠，属于锦上添花。
- `enabled` 用 `Ordering::Relaxed` 在功能上可用，但语义上建议 `Release`/`Acquire`，与 `last_path` 的 `Mutex` 配合更直观。

### 2. 再次 "Open with" 同一文件会被去重逻辑吞掉

相关位置：`src/hooks/useOpenWith.ts:9-21`

现状：

```ts
const handledPathRef = useRef<string | null>(null)

const handlePath = (path: string) => {
    if (handledPathRef.current === path) return
    handledPathRef.current = path
    void openPath(path)
}
```

这个去重是为了 `StrictMode` 二次挂载和"启动参数 + 事件"的重复投递，但会误伤正常操作：

1. 用 A.png 启动或 Open with，`handledPathRef = A.png`；
2. 用方向键切到 B.png；
3. 在文件管理器里再次对 A.png 执行 Open with（或 Arke 快捷键），第二个实例把 `A.png` 发给已有窗口；
4. `handlePath(A.png)` 命中 `handledPathRef.current === A.png` 直接 return，界面停在 B.png。

建议：把"重复"的定义从"和上次处理过的路径相同"改为"和当前正在显示的路径相同"：

```ts
export function useOpenWith(openPath: OpenPath, currentPath: string | undefined): void {
    const handledPathRef = useRef<string | null>(null)
    const currentPathRef = useRef(currentPath)
    currentPathRef.current = currentPath

    const handlePath = (path: string) => {
        // StrictMode 的双挂载和启动状态的重复投递都发生在"当前显示的就是它"时
        if (handledPathRef.current === path && currentPathRef.current === path) return
        handledPathRef.current = path
        void openPath(path)
    }
    // ...
}
```

备选：记录 `handledAtRef` 时间戳，只在一个很短的时间窗（如 300ms）内去重同一路径。建议把判定抽成纯函数（如 `shouldHandleOpenPath(lastHandled, currentPath, nextPath)`）并补测试。

### 3. Workflow JSON 每张图被解析 3~4 次，复制时还整树深拷贝

相关位置：

- `src/lib/comfy.ts:226-240`（`readComfyMetadata` → `extractWorkflowTextFields`）
- `src/lib/comfyWorkflow.ts:266-279`（`parseJson(workflow)`，无字段时再 `parseJson(prompt)`）
- `src/components/MetadataPanel.tsx:187-190`（`hasCopyableWorkflow`，每次换图都会跑）
- `src/lib/workflowCopy.ts:125-132, 134-151`（`hasCopyableWorkflow` 再 parse 一次；点击时 `buildWorkflowCopy` 又 parse 一次，然后 `JSON.parse(JSON.stringify(root))` 整树深拷贝再序列化）

对一张带 `workflow` chunk 的 ComfyUI PNG，加载与复制的 JSON 解析次数：

| 时机 | 调用 | 解析内容 |
| --- | --- | --- |
| 加载（选中 Workflow Parse 时） | `extractWorkflowTextFields` | `workflow` 全量 JSON（无文本字段时再解析 `prompt`） |
| 加载（每次换图） | `hasCopyableWorkflow` | `workflow` 全量 JSON |
| 点击 `Workflow + Prompt` | `buildWorkflowCopy` | `workflow` 全量 JSON + `JSON.parse(JSON.stringify(root))` 再解析一次 |

ComfyUI 的 UI workflow 常见几百 KB 到数 MB（带 `definitions.subgraphs` 时更大），这是主线程上最容易卡顿的地方。同时 `parseComfyParameters` 在加载（`readComfyMetadata`）和复制（`buildWorkflowCopy`）时各跑一次，也没有缓存。

建议：

1. 和 `readPngTextChunks` 一样，以字节对象为 key 缓存解析后的 workflow 根对象，供三处共用：

```ts
// src/lib/comfy.ts
const workflowRootCache = new WeakMap<Uint8Array, Record<string, unknown> | null>()

// 返回 null 表示"不是合法 UI workflow"（无 chunk、JSON 无效、没有 nodes 数组）
export function readWorkflowRoot(bytes: Uint8Array): Record<string, unknown> | null {
    const cached = workflowRootCache.get(bytes)
    if (cached !== undefined) return cached
    const chunks = readPngTextChunks(bytes)
    const root = chunks?.workflow != null ? parseWorkflow(chunks.workflow) : null
    workflowRootCache.set(bytes, root)
    return root
}
```

`hasCopyableWorkflow(bytes)` 退化成 `readWorkflowRoot(bytes) !== null`；`extractWorkflowTextFields` 接受已解析的 root（或直接接收 bytes）；`buildWorkflowCopy` 基于同一个 root 工作。

2. `buildWorkflowCopy` 不需要深拷贝：`root` 是本次解析出来的独立对象，`JSON.parse(workflowText)` 每次都会新建，修改后直接 `JSON.stringify(root)` 即可。若确实想和解析缓存隔离，用 `structuredClone(root)`（原生单次实现，比 stringify+parse 省一半内存和一次解析）。

3. 把 `parseComfyParameters` 的结果也按字节缓存（例如 `WeakMap<Uint8Array, Record<string,string>>`），加载和复制共用。

4. （可选）在元数据阶段把"是否有可复制 workflow"一并算进缓存结果，`MetadataPanel` 的 `workflowAvailable` 就不用再做解析了。

### 4. `path_is_file` 是同步 Tauri command，慢速文件系统上会卡住主线程

相关位置：`src-tauri/src/lib.rs:24-27`

```rust
#[tauri::command]
fn path_is_file(path: String) -> bool {
    Path::new(&path).is_file()
}
```

前端每次拖入 / Open with / Follow 选中都会调用它（`useOpenPath` → `validateDroppedPath`）。Tauri v2 的**同步 command 运行在主线程**，而拖入/跟随的路径完全可能来自 SMB 共享、已断开的映射盘或睡眠中的外置磁盘——`is_file()` 在这类路径上可能阻塞数秒，期间窗口消息循环被卡住，整个界面无响应；跟随功能每选中一个文件都会触发一次。

建议改为异步 command（在线程池里做一次系统调用，代价可忽略）：

```rust
#[tauri::command(async)]
fn path_is_file(path: String) -> bool {
    Path::new(&path).is_file()
}
```

验证方式：在 `\\server\share\...` 或已断开的网络映射盘上拖文件 / 在 Explorer 里选文件。

### 5. CI 未运行 Rust 测试 / clippy / fmt

相关位置：`.github/workflows/release.yml` 的 `check` job（只执行 `bun run check`）、`package.json` 的 `check` 脚本

现状：`bun run check` = Biome + `tsc --noEmit` + `bun test`。Rust 侧的单元测试（`lib.rs` 的 `first_file_argument`、`arke.rs` 的 `active_selection_path`、`windows_explorer.rs` 的窗口类判断）、`cargo fmt`、`clippy` 都没有进 CI。最近两个版本 Rust 侧改动不小（`follow.rs`、`arke.rs`、`windows_explorer.rs`），缺少这道闸门。

建议在 `check` job 里追加（或拆一个 `rust-check` job，Windows runner 才能覆盖 `cfg(windows)` 的测试）：

```yaml
      - name: Setup Rust
        uses: dtolnay/rust-toolchain@stable
        with:
          components: rustfmt, clippy

      - name: Check Rust formatting
        run: cargo fmt --manifest-path src-tauri/Cargo.toml --check

      - name: Lint Rust
        run: cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings

      - name: Test Rust
        run: cargo test --manifest-path src-tauri/Cargo.toml --lib
```

注意：

- `windows_explorer::tests::reads_the_selected_file_from_explorer` 已标 `#[ignore]`，`cargo test --lib` 默认跳过，CI 不依赖前台 Explorer。
- 首次接入 clippy 可能报几条（`unsafe` 块、`as` 转换、`needless_borrow` 等），建议一次性修掉。
- 本地可顺手加 `bun run rust:check` 脚本方便提交前自检。

---

## 中优先级

### 6. Follow 开启失败对用户完全不可见，复选框不回滚

相关位置：`src/hooks/useFollowSelection.ts:39-64`

现状：开启时 `await listen(...)` 后 `await invoke(command, { enabled: true })`，失败只 `console.error(errorMessage, error)`；复选框仍是勾选状态。叠加第 1 条 Rust 侧线程退出后不再重启，用户会看到"设置是开着的，但什么都不跟随"，也没有任何提示。

建议对齐 `useAlwaysOnTop` 的做法：

1. Rust 的 `set_arke_watch` / `set_windows_explorer_watch` 返回结果（例如 `Result<(), String>` 或 `bool`），`open()` 失败时返回错误（与第 1 条的退避重试可以并存：即使重试，也让首次失败可被前端感知）；
2. `useFollowSelection` 的 `setup()` 失败时 `setEnabled(false)`、`save(false)`，并调用 `showFeedback(FEEDBACK_KIND_ERROR, errorMessage)`（需要把 `showFeedback` 传入，与 `useAlwaysOnTop` 一致）；
3. 在 `constants.ts` 增加对应的英文错误文案常量（如 `FEEDBACK_FOLLOW_FAILED = 'Failed to follow file manager selection'`），不要硬编码在 hook 里。

### 7. 文件夹监听/聚焦刷新：当前文件被改写不刷新、每次聚焦全量列目录

相关位置：`src/hooks/useFolderListing.ts:47-60, 97-104, 123-150`

**(a) 当前文件被原地覆盖时不刷新。** watch 回调里 `clearImageCache()` 后调用 `refreshListing(folder)`，`reconcileListing` 会保留同一个 `currentPath`，因此 `useImageLoader` 的 effect 不会重跑——如果 ComfyUI 重新保存了同名 PNG，或用户在外部覆盖了当前图，预览和元数据仍是旧的，必须切到别的图再切回来。建议 `useFolderListing` 暴露 `reloadToken`（watch 触发且 reconciled 后当前路径没变时自增），`useImageLoader` 把它加入依赖：

```ts
// useFolderListing
const [reloadToken, setReloadToken] = useState(0)
// applyListing 之后：若当前文件仍在列表中，setReloadToken((n) => n + 1)

// useImageLoader(currentPath, reloadToken)
// useEffect 依赖 [currentPath, reloadToken, applyLoadedImage, clearPreview]
```

这会带来一次重新读盘 + 重新解码，需要权衡是否只在"当前文件确实被修改"时触发（对比 mtime，或仅在事件路径等于当前路径时触发）。至少要在文档里明确当前行为。

**(b) 每次窗口获得焦点都全量刷新。** `onFocusChanged` 里只要 `folderRef.current !== null` 就 `listImages`（`readDir` + 过滤 + `localeCompare` 排序 + `joinPath`），在 1 万+ 文件的目录里 alt-tab 会明显卡一下，drop 之后立刻聚焦也会重复列。建议加最小刷新间隔（如 500~1000ms 节流），或让 `listImages` 在列表内容未变时返回同一数组引用（React 也能跳过 `setFiles`/`setIndex` 的更新）。

### 8. 大图缓存上界不可控

相关位置：`src/lib/imageCache.ts:26-57`、`src/constants.ts:18`（`IMAGE_CACHE_LIMIT = 3`）

现状：缓存以"个数"限制（3），但每项是整份文件字节（`Uint8Array`），当前图还会在 `useImageLoader.ts:56-58` 里 `new Blob([bytes], …)` 复制一份。一张 50MB 的 TIFF 最多同时占 ~200MB（3 份缓存 + 1 份 Blob），预取还会主动去读前后两张。

建议给 `createImageCache` 增加体积维度：

- 选项注入 `maxBytes`（例如 64MB）或 `shouldCache(bytes) => bytes.byteLength <= 16MB`；超过阈值的条目不写进 LRU（只返回一次 Promise，读到的字节由调用方决定是否保留）；
- 保留现有 `limit` 作为兜底；
- `createImageCache` 已经是依赖注入的纯逻辑，在 `tests/imageCache.test.ts` 补一个"超限不缓存 / 按字节预算淘汰"的用例即可。

### 9. `isRecord` / `toNumber` 在多处重复且语义不完全一致

相关位置：

- `isRecord`：`src/lib/comfyWorkflow.ts:41`、`src/lib/workflowCopy.ts:27`、`src/lib/modelInfo.ts:14`、`src/lib/windowBounds.ts:18`（这一份没有排除数组）
- `toNumber`：`src/lib/format.ts:21-28`、`src/lib/workflowCopy.ts:31-38`（实现几乎相同）

建议新增 `src/lib/guards.ts`，统一导出：

```ts
export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function toFiniteNumber(value: unknown): number | null {
    // format.ts 与 workflowCopy.ts 现有的实现合并到这里
}
```

调用方改成 import。收益不大，但能避免以后一份改了另一份没改（例如 `windowBounds.isRecord` 目前会把 `[]` 当对象，只是后续字段检查兜住了）。

### 10. 渲染期重复计算 + 20 个 props 的透传

相关位置：`src/App.tsx:62`、`src/components/MetadataPanel.tsx:109-155, 193`、`src/components/FieldSettings.tsx:28-43`

- `displayFields = metadata ? getDisplayFields(metadata, selectedKeys) : []` 每次 `App` 重渲染都会算一遍（切图、反馈 badge 出现/消失、任何设置变更都会触发），`MetadataPanel` 里又 `groupDisplayFields(fields)` 再分组一次。成本不高，但用 `useMemo` 包一下 `[metadata, selectedKeys]` 就能省掉，并保证传给子组件的数组引用稳定。
- `MetadataPanel` 现在有约 20 个 props，其中 `alwaysOnTop` / `followArke` / `followWindowsExplorer` / `rememberWindowBounds` 及其 `onToggle*` 只是原样透传给 `FieldSettings`；`FieldSettings` 又是 14 个 props。建议把 4 组设置合并成一个对象：

```ts
interface SettingsProps {
    alwaysOnTop: boolean
    onToggleAlwaysOnTop: (checked: boolean) => void
    followArke: boolean
    onToggleFollowArke: (checked: boolean) => void
    followWindowsExplorer: boolean
    onToggleFollowWindowsExplorer: (checked: boolean) => void
    rememberWindowBounds: boolean
    onToggleRememberWindowBounds: (checked: boolean) => void
}
// MetadataPanel: settings: SettingsProps；FieldSettings: settings: SettingsProps
```

  或者更彻底：让 `FieldSettings` 自己调用这些设置 hooks（它们本来就是自包含的），`App` 只管渲染层数据。二选一即可。
- `MetadataPanel` 的 `loading` prop 实际传的是 `loading || metadataLoading`（`App.tsx:99`），建议改名为 `busy` 或 `showLoading`，避免和 `useImageLoader` 里的 `loading` 语义混淆。

### 11. `constants.ts` 混多类常量，提示文案与扩展名列表手写同步

相关位置：`src/constants.ts:45-54`（`SUPPORTED_EXTENSIONS`）、`src/constants.ts:415-416`（`PANEL_DROP_TITLE` / `PANEL_DROP_HINT`）

- `PANEL_DROP_HINT = 'Supports JPG / PNG / WebP / HEIC / AVIF / TIFF'` 是手写的，和 `SUPPORTED_EXTENSIONS` 各自独立。新增一种格式（例如 `gif`）时要同时改两处，否则提示与实际支持不一致。建议用常量派生（把 `jpeg` 归并到 `JPG`、`tif`/`tiff` 归并到 `TIFF` 的显示名映射），或至少加注释说明修改时要同步。
- `constants.ts` 已经 450 行，混着字段 schema、PNG 解析常量、workflow 解析表、UI 文案、持久化 key、错误文案。建议按域拆成 `src/constants/fields.ts`、`src/constants/png.ts`、`src/constants/workflow.ts`、`src/constants/ui.ts`，再由 `src/constants/index.ts` re-export，现有 import 路径不用改。属于可选重构，优先级低于前面的功能项。

### 12. 设置持久化 4 组同构 load/save 样板

相关位置：`src/lib/settings.ts:28-58`

`loadAlwaysOnTop/saveAlwaysOnTop`、`loadFollowArke/saveFollowArke`、`loadFollowWindowsExplorer/saveFollowWindowsExplorer`、`loadRememberWindowBounds/saveRememberWindowBounds` 四组实现完全同构，只有 key 不同。可以用工厂收敛：

```ts
export interface BooleanSetting {
    load: () => boolean
    save: (enabled: boolean) => void
}

function booleanSetting(key: string): BooleanSetting {
    return { load: () => loadFlag(key), save: (enabled) => saveFlag(key, enabled) }
}

export const alwaysOnTopSetting = booleanSetting(ALWAYS_ON_TOP_STORAGE_KEY)
export const followArkeSetting = booleanSetting(FOLLOW_ARKE_STORAGE_KEY)
// ...
```

hooks 里改成 `alwaysOnTopSetting.load()` / `alwaysOnTopSetting.save(checked)`，`tests/settings.test.ts` 相应改调用即可。

### 13. 文档与 TODO 未同步

- `AGENTS.md` 的目录结构里 `src/lib/` 没有列出 `version.ts`（日历版本计算与 SemVer 归一化）和 `release.ts`（GitHub 远端/标签解析），而 `scripts/release.ts`、`scripts/next-version.ts` 都依赖它们；`documents/` 目录（`README.zh-CN.md`、`TODOs.md`、本文件；计划/审查文档现归档于 `documents/history/`）也未在结构中体现。
- `documents/TODOs.md:3` 的 "添加设置：退出时保存窗口位置和size" 已由 `useWindowBounds` + `Remember window position and size` 实现，建议标记完成或移除，避免误导。
- `AGENTS.md` 的 Windows Explorer follow 一节可以顺便核对与当前实现一致（例如 `open()` 失败时的行为）。

---

## 低优先级 / 细节

### 14. Rust 细节

- **非 UTF-8 参数被丢弃**：`src-tauri/src/lib.rs:110-113` 用 `std::env::args_os().skip(1).filter_map(|arg| arg.into_string().ok())`，非 UTF-8 的路径会被静默跳过（Windows 上少见，跨平台发布时可能遇到）。可以直接用 `PathBuf::from(OsString)` 参与 `is_file` 判断，只在最后转字符串时处理编码。
- **`store_open_path` 编码失败直接 return**：`lib.rs:74-76` 里 `path.to_str()` 为 `None` 时路径不会存入 state（`allow_parent_directory` 已先执行，但前端拿不到路径）。可用 `to_string_lossy().into_owned()` 兜底，与前端字符串路径保持一致。
- **fs scope 只增不减**：`allow_parent_directory`（`lib.rs:66-70`）每次打开/跟随新目录都会 `allow_directory`，长期使用后 scope 会积累很多目录。这是设计取舍（Tauri scope 撤销能力有限），如果在意，可以在切换目录时只保留当前目录 + 预取邻图目录。
- **原子顺序**：`SelectionWatch.enabled` 用 `Ordering::Relaxed`（`follow.rs:43, 66`），功能上没问题；与 `last_path` 的 `Mutex` 配合时建议至少 `Release` store / `Acquire` load。
- **Cargo feature 清理**：`src-tauri/Cargo.toml` 的 `windows-sys` 打开了 `Win32_Graphics_Gdi`，`src-tauri/src/*.rs` 里没有直接用 Gdi API，可以移除该 feature 减少一点编译量（`windows` crate 的 `Win32_System_Ole` 可能被 Shell 接口间接需要，移除前先 `cargo check` 确认）。
- **轮询间隔固定 500ms**：符合当前设计（`POLL_INTERVAL`）；如果未来觉得延迟高，可做自适应（比如窗口失焦时降频）。

### 15. UX / 可访问性

- **字号过小**：`App.css:245`（`.metadata-row-label`）和 `App.css:302`（`.param-badge-label`）都是 `font-size: 8px`，`App.css:262`（`.metadata-line-break-mark`）是 9px。实际 96dpi 下几乎不可读，建议标签提到 10~11px、换行标记提到 10px。
- **按钮缺少 `aria-label`**：`MetadataRow`（`MetadataPanel.tsx:96-104`）、`param-badge`、`FileInfoRows` 的复制按钮、`FieldSettings` 里的版本行/链接按钮只有 `title`，屏幕阅读器会把标签和值混读。建议补 `aria-label`（例如 `Copy Prompt`、`Open Arke repository`）。
- **错误文案误导**：`src/lib/dropValidation.ts:18-19` 在扩展名合法但 `is_file` 为假（路径不存在、是目录、无权限）时返回 `Unsupported file type`，建议区分为 `File not found`（仍然走顶部 badge、不扫描目录，保持规范里"不扫描文件夹"的要求）。
- **窗口恢复有跳动**：`useWindowBounds` 在窗口显示后才 `setSize`/`setPosition`，启动时能看到窗口从小尺寸跳回保存尺寸。若在意，可在 `tauri.conf.json` 给主窗口加 `"visible": false`，在 `restoreWindowBounds` 完成后 `show()`；代价是启动首屏要等恢复 IPC 完成，且要保证任何失败路径都会 `show()`。
- **首次最大化时保存了最大化矩形**：`useWindowBounds.ts:87-104` 在 `maximized && previous === null` 时会把当前（最大化）的 `outerPosition`/`innerSize` 当作普通尺寸保存；下次启动还原并取消最大化，会得到一个最大化大小的"普通窗口"。可考虑 `previous === null && maximized` 时只记 `maximized: true` 不存几何，或用显示器 `workArea` 近似默认普通尺寸。
- **键盘导航抢占**：`useKeyboardNavigation` 对方向键全局 `preventDefault()`，Settings 面板展开且内容超长时方向键无法滚动面板（PageUp/PageDown/Home/End 仍可用）。可接受，但可以再加一条"焦点在可滚动容器内时让位"的判断。

### 16. 规范与实现需要确认：缺失字段是"整组隐藏"还是"显示 `—`"

相关位置：`AGENTS.md`（Metadata 一节）、`src/lib/metadata.ts:29-43, 79-90`、`tests/metadata.test.ts:75`

`AGENTS.md` 写的是：

> Missing selected EXIF / Prompt / Workflow fields display `—`; missing generation parameters are omitted.

当前实现：

- `getDisplayFields` 在所选 Prompt 字段**一个都没有值**时整组返回空数组（`hasPrompt ? selectedPromptFields : []`），EXIF 同理（`hasExif`）；
- `getWorkflowFields` 只返回 `hasFieldValue` 的字段，缺失的 Workflow 字段不会出现；
- 测试（`metadata.test.ts:75`：`expect(getDisplayFields(record, [EXIF_KEYS.make])).toEqual([])`）固定了"整组缺失就隐藏"的行为。

两者必有一个要改：如果产品意图是"整组都没有就隐藏"（与 `No metadata` 提示逻辑一致），更新 `AGENTS.md` 的表述；如果意图是"逐字段显示 `—`"（用户能明确看到勾了但图片没有），则要改 `getDisplayFields` 与测试。明确后保持文档、实现、测试一致。

### 17. 解析与脚本的边界细节

- **PNG 同名文本块"先空后有"**：`src/lib/comfy.ts:124-129` 的 `if (chunks[keyword] === null)` 意味着第一个同名 chunk 一旦存在（哪怕是空字符串）就会占位，后续有效的同名 chunk 会被忽略。可改为"当前值为 null 或空字符串时才覆盖"，或优先 `iTXt`。属于极边界情况，低成本加固。
- **脚本版本收集逻辑重复**：`scripts/release.ts` 用 GitHub REST 拉 `releases`，`scripts/next-version.ts` 用 `gh release list --json tagName`，两处都在收集"已有版本号"。可统一到 `src/lib/release.ts` / `version.ts` 中的一份实现（`next-version.ts` 在 CI 里有 `GH_TOKEN`，需保留网络 / `gh` 缺失时的降级行为）。

---

## 建议实施顺序

1. **#1 + #6**：Follow 轮询生命周期与失败反馈——稳定性最高风险，改动集中在 `follow.rs` 和 `useFollowSelection.ts`。
2. **#2**：Open with 去重 bug——改动极小，用户可感知。
3. **#3**：Workflow 解析缓存与复制去重深拷贝——ComfyUI 大 workflow 的收益最明显，且和现有 `WeakMap` 缓存模式一致。
4. **#4 + #5**：`path_is_file` 异步化 + CI 加 Rust 检查。
5. **#7 + #8**：文件夹刷新策略（当前文件改写刷新、聚焦节流）与缓存字节上限。
6. **#9 ~ #13**：`guards.ts`、props 合并、常量拆分、设置工厂、文档与 TODO 同步。
7. **#14 ~ #17**：Rust 细节、可访问性、规范化确认。

## 快速收益清单（半天内可完成）

- #2 `useOpenWith` 去重条件改为"路径相同且当前显示的就是它"
- #4 `#[tauri::command(async)]`
- #5 CI 追加 `cargo fmt --check` / `clippy` / `test`
- #10 `displayFields` 加 `useMemo`
- #12 `settings.ts` 收敛为 `booleanSetting()` 工厂
- #13 更新 `AGENTS.md` 目录结构、清理 `documents/TODOs.md` 已完成项
- #15 `.metadata-row-label` / `.param-badge-label` 字号从 8px 提到 10~11px

---

## 附：本次验证记录

```text
bun run check
- Biome lint: 通过
- tsc --noEmit: 通过
- bun test: 83 pass, 0 fail（15 个测试文件，241 个 expect）
```

---

## 实施状态（2026-12-29）

| 项 | 状态 | 说明 |
| --- | --- | --- |
| #1–#13（高/中） | 已实施 | 全部落地：follow 轮询自愈 + `follow-error` 失败回滚、Open with 去重、workflow/parameters 缓存与 `structuredClone`、异步 `path_is_file`、CI Rust 检查、文件夹重载/聚焦节流、缓存字节上限、`guards.ts`、props 合并、常量拆分与派生、设置工厂、文档同步 |
| #14 Rust 细节 | 已实施 | 参数改用 `OsString`（不再丢弃非 UTF-8 路径）、`to_string_lossy` 存路径、`Ordering` 改用 Release/Acquire、移除未用 Cargo feature（`Win32_Graphics_Gdi`、`Win32_System_Ole`）。动态 fs scope 保持只增不减：曾尝试用 `forbid_directory` 回收旧目录，但该 forbid 永久生效且优先于 allow，导致来回切换文件夹后报 `forbidden path`，已回退（见下方修复记录）。「固定 500ms 轮询」保留：跟随运行时应用窗口本就失焦，按焦点降频会削弱功能 |
| #15 UX / 可访问性 | 已实施（两项按确认保留） | 已加 `aria-label`（元数据行、badge、文件名/路径/workflow 行、About 行、Arke 链接）、`File not found` 文案、主窗口 `visible: false` + 恢复后 `show()`（Rust 3 秒兜底）、首次最大化保存改用主屏 workArea 居中默认尺寸。**8px 字号与键盘导航抢占为有意设计，不改** |
| #16 规范与实现 | 已确认：整组隐藏 | 产品意图为“所选组全部无值则隐藏”；更新 `AGENTS.md` 表述并补测试锁定行为，不修改 `getDisplayFields` |
| #17 边界细节 | 已实施 | 空文本块不再占位后续非空同名块（并补测试）；版本号收集统一到 `scripts/releaseVersions.ts`，`release.ts` 与 `next-version.ts` 共用（支持 `GITHUB_TOKEN`/`GH_TOKEN` 与离线回退） |

**修复记录（2026-12-29）**：`allow_parent_directory` 曾用 `forbid_directory` 撤销旧目录以限制动态 scope，但 Tauri scope 的 forbidden pattern 永久生效且优先于 allow（无解除 API），导致在 Arke 与 Windows Explorer 之间、或 Explorer 不同文件夹之间来回切换后再次访问旧目录时 `readFile` 报 `Failed to read file: forbidden path`。已移除 forbid 逻辑，恢复为仅 `allow_directory`（`AGENTS.md` 同步注明不要 forbid 已访问目录）。




