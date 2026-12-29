# 开发计划 PLAN.md（阶段 11–15）

> 依据 `documents/TODOs.md` 中尚未完成的条目整理，配合 `AGENTS.md`、`README.md`、`documents/README.zh-CN.md` 使用；冲突时以 `AGENTS.md` 为准。
> 每个阶段完成后停下，等待人工验收再进入下一阶段。
> 阶段 0–7 的计划见 `documents/history/PLAN-HISTORY.md`，阶段 8–10 见 `documents/history/PLAN.md`（均已归档）。

## 阶段总览

| 阶段 | 目标 | 产出 |
|---|---|---|
| 11 | README 定位消歧义 | 文档明确 promp-t 是独立可用的元数据查看器；Arke / Explorer 跟随降级为可选集成 |
| 12 | Loading 动画 | 加载状态改为不确定进度 spinner（无百分比），并支持 `prefers-reduced-motion` |
| 13 | 系统托盘常驻 | Settings 新增 `Stay in system tray`；关闭窗口隐藏到托盘；托盘菜单 `Show / Hide`、`Quit` |
| 14 | 开机启动 | Settings 新增 `Launch at login`；常驻 + 开机启动时以 `--hidden` 静默启动到托盘 |
| 15 | 全局快捷键激活/隐藏 | 默认 `Win+Ctrl+Numpad .`；Rust 侧注册全局快捷键切换窗口显示/隐藏 |

## 跨阶段设计约定与依赖

- 新增 Rust 依赖（均不新增前端 npm 包：托盘、开机启动、快捷键全部通过 Rust 命令暴露，因此不需要新增 JS 侧 capabilities 权限项）：
  - `tauri-plugin-autostart`（阶段 14）：官方小插件，只写系统启动项（Windows 当前用户 Run 键 / macOS LaunchAgent），不写应用设置文件。
  - `tauri-plugin-global-shortcut`（阶段 15）：官方小插件，内部使用 `global-hotkey`；只注册一个快捷键。
  - 托盘（阶段 13）使用 Tauri 内置 `tray-icon` feature；对应的 `tray-icon` crate 已随 tauri 出现在 `Cargo.lock` 中，不引入新的外部 crate。
- 所有新设置仍保存在 `localStorage`（常量加在 `src/constants/persistence.ts`，读取/保存走 `src/lib/settings.ts` 的 `BooleanSetting`），不写配置文件。autostart 的系统注册项属于系统状态，不算应用配置文件。
- 新增的英文 UI 文案与错误信息统一放 `src/constants/ui.ts`；失败反馈走现有顶部居中 badge（`showFeedback(FEEDBACK_KIND_ERROR, ...)`），不回滚以外的弹窗。
- 关闭拦截与窗口 bounds 保存都在前端 `onCloseRequested` 中完成：Tauri 的 JS 监听器在处理器返回后若未调用 `preventDefault()` 会执行 `window.destroy()`，`destroy` 会绕过 Rust 的 `prevent_close()`，所以不能只在 Rust 侧拦截关闭。
- 窗口显示/隐藏的切换规则统一在一个 Rust 函数 `toggle_main_window(app)` 中（托盘点击、托盘菜单、全局快捷键共用）：窗口可见且已聚焦 → `hide()`；否则 `unminimize()` + `show()` + `set_focus()`。
- 平台：Windows / macOS 为主要目标；Linux 不触发托盘鼠标事件（仅右键菜单），且 release 不构建 Linux，文档中按已知限制说明。
- 不纳入本计划：`TODOs.md` 的 Thoughts「考虑添加选择自定义 workflow 字段的成本」继续留在 TODOs；未完成的快捷键“录制/自定义”UI 不做，默认快捷键固定为 `Win+Ctrl+Numpad .`（这是最简单做法；如需要自定义再单开阶段）。

---

## 阶段 11：README 定位消歧义（纯文档）

任务：
1. 英文 `README.md`
   - 顶部简介与 `## Arke integration` 段落重写：先说明 promp-t 是一个独立可用的本地元数据查看器 —— 拖入图片、命令行参数打开、同目录翻页、复制字段都不依赖任何文件管理器；Arke 与 Windows Explorer 跟随只是可选集成。
   - 把 `## Arke integration` 改为 `## Optional integrations`，其下分 `### Follow Arke`、`### Follow Windows Explorer`、`### Setup in Arke`、`### Extending Arke without plugins`，避免读者以为项目依赖 Arke。
   - 删除类似“promp-t is built to pair with Arke”的表述；`Features`、`FAQ`、`Design trade-offs` 中相关句子改为“可选”。
   - 同步更新指向 `#arke-integration` 的内部锚点（FAQ「How do I follow my selection in Arke?」等处）。
2. 中文 `documents/README.zh-CN.md`
   - `## Arke 集成` 改为 `## 可选集成（Arke 与 Windows 资源管理器）`，开头改为“promp-t 可以完全独立使用……如果你使用 Arke，还可以……”。
   - 删除“promp-t 专为搭配 Arke 而设计”等表述；功能列表与 FAQ 同步；把 `#arke-集成` 锚点改为新标题的锚点。
3. `AGENTS.md`
   - 在 `## Project goal` 中补一句：Follow Arke / Follow Windows Explorer 是可选的跟随集成，应用必须在两者都不可用（非 Windows、未安装 Arke）时完整工作。
   - 其余行为描述不变。

验收：
- [ ] 两份 README 不再出现“专为搭配 Arke / built to pair with Arke”类表述，开篇即可看出项目独立可用。
- [ ] 所有内部锚点链接跳到正确小节（英文、中文各查一遍）。
- [ ] 只改文档，无代码改动；`bun run check` 通过。

---

## 阶段 12：Loading 动画

任务：
1. 进度可行性结论（写进文档，避免后续重复评估）
   - 图片读取使用 `@tauri-apps/plugin-fs` 的 `readFile`，一次性返回 `Uint8Array`，没有进度回调；改成流式读取会破坏“一份字节同时供预览与元数据解析”的现有结构，代价大于收益。
   - 因此采用**不确定进度**（spinner）动画，不显示百分比；元数据解析同样是不确定耗时。
2. 组件与接线
   - 新增 `src/components/LoadingIndicator.tsx`：外层 `.loading-indicator` 带 `role="status"` 与 `aria-live="polite"`，内部是 `<span className="loading-spinner" aria-hidden="true" />` 加 `LOADING_TEXT` 文本。
   - `App.tsx`：`loading` 分支把 `<p className="preview-fallback">{LOADING_TEXT}</p>` 换成 `<LoadingIndicator />`，并在预览区居中显示。
   - `MetadataPanel.tsx`：`busy` 分支的 `<p className="metadata-empty">{LOADING_TEXT}</p>` 换成 `<LoadingIndicator />`。
3. 样式（`src/App.css`）
   - `.loading-indicator`：`inline-flex`、居中、`gap`、`color: var(--muted)`。
   - `.loading-spinner`：约 18px 的圆环（`border` 加透明顶边），`animation: promp-t-spin 0.8s linear infinite`；`@keyframes promp-t-spin { to { transform: rotate(360deg); } }`。
   - `@media (prefers-reduced-motion: reduce)` 关闭动画但保留静态圆环（仍可见）。
   - 颜色只使用现有 CSS 变量，深浅色自动适配，不新增调色板。
4. 文档
   - `AGENTS.md`（Key design → Preview / Metadata）补一句：加载态使用 spinner 动画而非纯文本、不显示进度百分比。
   - 两份 README 的“设计取舍 / 已知限制”各补一句说明。

验收：
- [ ] 切换到未命中预读缓存的大图时，预览区显示居中 spinner（不再是纯文本）；面板 `busy` 状态同样显示 spinner。
- [ ] 预读/缓存命中的切换不出现 spinner 闪烁（同步应用逻辑不变）。
- [ ] `prefers-reduced-motion` 下不旋转但仍显示静态圆环。
- [ ] `bun run check` 通过。

---

## 阶段 13：系统托盘常驻

任务：
1. Rust 侧托盘（新增 `src-tauri/src/tray.rs`，在 `lib.rs` 注册）
   - `src-tauri/Cargo.toml`：`tauri = { version = "2", features = ["tray-icon"] }`。
   - `setup` 中创建 `TrayIconBuilder::with_id("main")`：图标用 `app.default_window_icon().cloned()`（不新增图片资源；若为 `None` 则不创建托盘，之后 `set_tray_enabled(true)` 返回错误），`tooltip` 为 `promp-t`，菜单含 `show-hide`（`Show / Hide`）与 `quit`（`Quit`）两项，`show_menu_on_left_click(false)`（左键切换窗口、右键出菜单），初始 `visible(false)`。
   - 事件：菜单 `quit` → `app.exit(0)`；菜单 `show-hide` 与托盘 `TrayIconEvent::Click { button: Left, button_state: Up, .. }` → 调用共享的 `toggle_main_window(app)`。
   - `toggle_main_window(app)`（放 `tray.rs` 或 `lib.rs` 并 `pub(crate)`，阶段 15 复用）：`visible && focused` → `hide()`；否则 `unminimize()` + `show()` + `set_focus()`。
   - 新命令 `set_tray_enabled(enabled: bool) -> Result<(), String>`：更新托盘可见性（`app.tray_by_id("main")` + `set_visible`），失败返回错误字符串；加入 `invoke_handler!` 并管理一个 `TrayState`（记录当前是否启用，保证重复调用幂等）。
   - `app.exit(0)` 直接退出，不触发窗口关闭流程；此时 bounds 已在上一次关闭/隐藏时保存。
2. 前端设置与行为
   - `src/constants/persistence.ts` 新增 `STAY_IN_TRAY_STORAGE_KEY = 'promp-t:stay-in-tray'`。
   - `src/constants/ui.ts` 新增：
     - `SETTINGS_STAY_IN_TRAY_LABEL = 'Stay in system tray'`
     - `SETTINGS_STAY_IN_TRAY_HINT = 'Closing the window hides it to the system tray; use the tray icon to show it again or quit.'`
     - `FEEDBACK_STAY_IN_TRAY_FAILED = 'Failed to keep running in the tray'`
   - `src/lib/settings.ts` 导出 `stayInTraySetting`。
   - 新 hook `src/hooks/useStayInTray.ts`（参照 `useAlwaysOnTop` 的模式）：读写 localStorage；切换时 `invoke('set_tray_enabled', { enabled })`，失败回滚勾选并 `showFeedback(FEEDBACK_KIND_ERROR, FEEDBACK_STAY_IN_TRAY_FAILED)`；挂载时若已开启则同步调用一次 `set_tray_enabled(true)`（同样失败回滚）。
   - `src/hooks/useWindowBounds.ts` 增加入参 `stayInTray: boolean`（内部用 ref 跟随，避免重装监听）。关闭回调顺序：
     1. 同步 `if (stayInTrayRef.current) event.preventDefault()` —— 必须在任何 `await` 之前；
     2. 若 `Remember window position and size` 开启，`await saveCurrentWindowBounds(...)`；
     3. 若常驻开启，`await appWindow.hide().catch(() => {})`。
     - 关闭常驻后回到“关窗即退出”的原有行为。
   - `src-tauri/capabilities/default.json` 只新增 `core:window:allow-hide`（托盘与窗口切换都在 Rust 侧完成，不需要 `core:tray:*` 权限）。
   - `App.tsx` 接线：`useStayInTray(showFeedback)`，把 `stayInTray` 传给 `useWindowBounds`，并把 `stayInTray` / `onToggleStayInTray` 放进 `settings` 对象；`FieldSettings.tsx` 扩展 `SettingsProps` 并在 `Always on top` 下方渲染勾选项与提示；`MetadataPanel.tsx` 通过既有 `settings` 透传，无需改接口。
3. 测试
   - 把窗口切换判定抽成纯函数（如 `next_window_action(visible, focused) -> WindowAction`）并在 `tray.rs` 的 `#[cfg(test)]` 中加单测（可见且聚焦→隐藏；隐藏→显示；可见未聚焦→聚焦）。
   - 前端为纯 IPC/系统集成，不新增单测；`cargo test --lib` 保持通过。
4. 文档
   - `AGENTS.md`：技术栈（`tray-icon` feature）、Key design 新增 “System tray” 小节、Permissions 增加 `core:window:allow-hide`、验收项新增。
   - `README.md`、`documents/README.zh-CN.md`：功能、Settings 说明、Known limitations（Linux 托盘左键事件不触发）。

验收：
- [ ] 勾选 `Stay in system tray` 后托盘出现图标；关闭窗口不退出，窗口隐藏；点击托盘图标或 `Show / Hide` 再次显示并聚焦（已最小化时也会取消最小化）。
- [ ] 托盘菜单 `Quit` 真正退出进程。
- [ ] 取消勾选后托盘图标消失，关闭窗口恢复直接退出。
- [ ] 重启应用后设置保持（localStorage）。
- [ ] 隐藏到托盘时若开启 `Remember window position and size`，bounds 仍被保存。
- [ ] `bun run check` 与 `bun run rust:check` 通过。

---

## 阶段 14：开机启动

任务：
1. Rust 侧（`tauri-plugin-autostart`）
   - `src-tauri/Cargo.toml` 新增 `tauri-plugin-autostart = "2"`。
   - `lib.rs` 注册 `.plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec!["--hidden".to_string()])))`：开机启动时带 `--hidden` 参数。
   - 新命令（使用 `tauri_plugin_autostart::ManagerExt`，`app.autolaunch()`）：
     - `set_autostart(enabled: bool) -> Result<(), String>`：`enable()` / `disable()`，错误映射为字符串；插件在 Windows 上对“未启用时禁用”已按成功处理。
     - `autostart_enabled() -> Result<bool, String>`：`is_enabled()`，用于启动时与 localStorage 校准。
   - `--hidden` 处理：`setup` 中检测参数里是否含 `--hidden`（现有 `first_file_argument` 已忽略 `-` 开头的参数，因此不影响路径解析），结果存入 managed state 并通过新命令 `started_hidden() -> bool` 暴露；`--hidden` 存在时**跳过** 3 秒后自动 `show` 的兜底线程（否则又会弹窗）。
2. 前端
   - `src/constants/persistence.ts` 新增 `LAUNCH_AT_LOGIN_STORAGE_KEY = 'promp-t:launch-at-login'`。
   - `src/constants/ui.ts` 新增：
     - `SETTINGS_LAUNCH_AT_LOGIN_LABEL = 'Launch at login'`
     - `SETTINGS_LAUNCH_AT_LOGIN_HINT = 'Starts promp-t when you sign in. With Stay in system tray on, it starts hidden in the tray.'`
     - `FEEDBACK_LAUNCH_AT_LOGIN_FAILED = 'Failed to change launch at login'`
   - `src/lib/settings.ts` 导出 `launchAtLoginSetting`。
   - 新 hook `src/hooks/useLaunchAtLogin.ts`：读写 localStorage；挂载时调用 `autostart_enabled()` 校准（系统状态与 localStorage 不一致时以系统状态为准写回，避免移动 exe、重装或手动删启动项后状态漂移）；切换调用 `set_autostart`，失败回滚勾选并用 badge 报错。
   - `useWindowBounds.ts`：启动显示前调用 `started_hidden()`；仅当 `startedHidden && stayInTray` 时**不**调用 `show()`（窗口保持 `visible: false` 隐藏启动），其余情况照常 `show()`，避免出现“没有托盘可用却隐藏启动”的不可见进程。
   - `FieldSettings.tsx` + `App.tsx` 接线：在 `Stay in system tray` 下方一项。
3. 文档：`AGENTS.md`（技术栈、Key design、验收）、两份 README（功能、Settings、已知限制：Windows 写当前用户 Run 键；macOS 使用 LaunchAgent；Linux 依赖桌面环境 XDG autostart）。

验收：
- [ ] 勾选 `Launch at login` 后，系统启动项出现 promp-t；取消后移除。
- [ ] 同时开启 `Stay in system tray` 时，通过开机启动进入的进程不弹窗，托盘图标可见且可唤出窗口。
- [ ] 只开启 `Launch at login`、未开启常驻时，开机启动仍正常显示窗口（不会出现找不到窗口的后台进程）。
- [ ] 系统启动项被手动删除后，下次打开应用 Settings 的勾选状态自动校正为未开启。
- [ ] 失败时勾选回滚并显示顶部 badge。
- [ ] `bun run check` 与 `bun run rust:check` 通过。

---

## 阶段 15：全局快捷键激活/隐藏

任务：
1. Rust 侧（`tauri-plugin-global-shortcut`）
   - `src-tauri/Cargo.toml` 新增 `tauri-plugin-global-shortcut = "2"`。
   - `lib.rs` 注册 `tauri_plugin_global_shortcut::Builder::new().with_handler(|app, shortcut, event| { ... }).build()`：当 `event.state == ShortcutState::Pressed` 且 `shortcut.matches(Modifiers::CONTROL | Modifiers::SUPER, Code::NumpadDecimal)` 时调用阶段 13 的 `toggle_main_window(app)`。
   - 常量 `TOGGLE_SHORTCUT = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SUPER), Code::NumpadDecimal)`：即 `Win+Ctrl+Numpad .`，与 Arke 中 `Ctrl+Numpad .` 的 Open with 习惯配套；用 `Code`/`Modifiers` 构造而不是加速器字符串，避免字符串语法差异。
   - 新命令 `set_toggle_shortcut(enabled: bool) -> Result<(), String>`：用 `app.global_shortcut().register(&TOGGLE_SHORTCUT)` / `unregister(&TOGGLE_SHORTCUT)`，重复注册/未注册视为成功（幂等）；按键被其他程序占用等失败返回错误字符串。
   - 复用 `toggle_main_window`：窗口可见且聚焦 → 隐藏；否则取消最小化 + 显示 + 聚焦。
2. 前端
   - `src/constants/persistence.ts` 新增 `TOGGLE_SHORTCUT_STORAGE_KEY = 'promp-t:toggle-shortcut'`。
   - `src/constants/ui.ts` 新增：
     - `SETTINGS_TOGGLE_SHORTCUT_LABEL = 'Toggle window shortcut'`
     - `SETTINGS_TOGGLE_SHORTCUT_HINT = 'Win+Ctrl+Numpad . shows or hides the window from anywhere.'`
     - `FEEDBACK_TOGGLE_SHORTCUT_FAILED = 'Failed to register the shortcut'`
   - `src/lib/settings.ts` 导出 `toggleShortcutSetting`。
   - 新 hook `src/hooks/useToggleShortcut.ts`：模式同 `useAlwaysOnTop`（挂载时若已开启则注册一次，失败回滚勾选 + badge；切换同理）。
   - `FieldSettings.tsx` + `App.tsx` 接线：在 `Launch at login` 下方一项；快捷键固定，不提供录制 UI。
   - 文档需说明：关闭常驻托盘时用快捷键隐藏窗口后，只能再次按快捷键唤回（没有托盘入口）。
3. 文档：`AGENTS.md`（技术栈、Key design、Usage 快捷键表、验收）、两份 README（Settings 说明、使用表格新增快捷键、已知限制：Wayland / 被其他程序占用）。

验收：
- [ ] 勾选后任意焦点下按 `Win+Ctrl+Numpad .`：焦点在 promp-t → 窗口隐藏；再按一次 → 窗口显示并聚焦。
- [ ] 常驻托盘开启时，快捷键隐藏/显示的窗口与托盘菜单 `Show / Hide` 状态一致（共用 `toggle_main_window`）。
- [ ] 取消勾选后快捷键失效；重启应用后设置保持。
- [ ] 快捷键注册失败（被占用）时勾选回滚并显示顶部 badge。
- [ ] `bun run check` 与 `bun run rust:check` 通过。

---

## 全量回归验收

完成阶段 11–15 后，确认 `AGENTS.md` 中的验收项仍然成立并按新行为补充，同时检查以下文档与实际行为一致：
- `AGENTS.md`：功能描述、Settings 新选项（`Stay in system tray`、`Launch at login`、`Toggle window shortcut`）、技术栈（`tray-icon` feature、autostart / global-shortcut 插件）、Permissions（新增 `core:window:allow-hide`）、目录结构（新增 `src-tauri/src/tray.rs`、`components/LoadingIndicator.tsx`、`hooks/useStayInTray.ts`、`hooks/useLaunchAtLogin.ts`、`hooks/useToggleShortcut.ts`）、验收项与已知限制。
- `README.md`、`documents/README.zh-CN.md`：定位（独立可用 + 可选集成）、Settings、快捷键表、已知限制。
- `documents/TODOs.md`：删除已完成条目（保留未做的 Thoughts：「考虑添加选择自定义 workflow 字段的成本」）。
- 运行 `bun run check`、`bun run rust:check`、`bun run tauri build`（Windows 产物仍以 <10 MB 为目标）。

## 给 AI 的执行规则

- 一次只做当前阶段，完成后列出改动文件与验收项自查结果，然后停止。
- 除本计划明确列出的 `tauri-plugin-autostart`、`tauri-plugin-global-shortcut` 与 `tauri` 的 `tray-icon` feature 外，不新增依赖；不新增前端 npm 包（托盘、autostart、快捷键全部通过 Rust 命令暴露）。
- 新设置只用 `localStorage`（`promp-t:*` key）持久化，不写配置文件；autostart 的系统启动项注册属于系统状态，不算应用配置文件。
- 遇到文档里未规定的决策，选最简单的做法并在回复中说明。
- 每个阶段结束前运行 `bun run check`（Biome + tsc + bun test）；涉及 Rust 时在 `src-tauri` 下运行 `cargo fmt --check`、`cargo clippy --all-targets -- -D warnings`、`cargo test --lib`（即 `bun run rust:check`）。
- 不重构、不加测试框架、不加 lint 配置，除非被明确要求。
- 行为与文档不一致时，同步更新 `AGENTS.md`、`README.md`、`documents/README.zh-CN.md`。
- 变量命名遵循 `AGENTS.md`：非标准 EXIF 元数据统一使用 `metadata`，标准 EXIF 专用逻辑保留 `exif` 命名。
- 不修改 `data/` 中的示例图片与磁盘上的任何图片文件。
