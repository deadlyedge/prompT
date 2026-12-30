# AGENTS.md

This file is for AI coding agents. Read it before making changes.

## Project goal

A tiny local image metadata viewer (Tauri v2 + React + TypeScript) supporting standard EXIF and ComfyUI PNG metadata.

Core features:

1. Drag in an image file (or launch the app with a file path argument, e.g. a file manager "Open with") to view its preview and selected metadata fields. Unsupported drops show a top-center error badge and do not scan that folder. Launching again while the app is running reuses the existing window.
2. Navigate between images in the same folder using arrow keys or the mouse wheel, in natural filename order.
3. Choose which metadata fields to display in the always-visible Settings panel, optionally toggle Always on top, enable Follow Arke or Follow Windows Explorer to track the image selected in a file manager (Windows), and optionally remember the window position and size across launches; settings are persisted locally.
4. Click a metadata field, filename, or directory path to copy its value, use `Workflow + Prompt` to copy the workflow with prompts injected, or open GitHub/release links from Settings in the default browser.

Follow Arke and Follow Windows Explorer are optional file manager integrations: the app must stay fully usable without either of them (for example on macOS or Linux, or when Arke is not installed). The README keeps them in an "Optional integrations" section instead of presenting the app as an Arke companion.

## Non-goals (do not implement)

- No EXIF editing/writing.
- No thumbnail grid, gallery, zoom, rotation, or slideshow.
- No RAW/video support.
- No router, state management library, or UI component library.
- No cloud sync, telemetry, or auto-update.
- No settings files on disk; all settings stay in `localStorage`.
- Do not add features that were not requested.

## Tech stack

- Tauri v2 (Rust side stays small: plugin registration, path type check and open path commands, single-instance handoff, dynamic dropped/opened directory scope extension, the file manager selection pollers, the system tray icon, the autostart commands, and the global shortcut registration)
- React 19 / TypeScript / Vite
- Package manager and scripts: bun
- Standard EXIF parsing: `exifr` (frontend, no exiftool)
- ComfyUI PNG metadata parsing: in-house (`src/lib/comfy.ts`)
- Filesystem: `@tauri-apps/plugin-fs`
- Clipboard: `@tauri-apps/plugin-clipboard-manager`
- External links: `@tauri-apps/plugin-opener` (scoped URL allowlist)
- Single instance: `tauri-plugin-single-instance` (Rust only, no JS package)
- Launch at login: `tauri-plugin-autostart` (Rust only, no JS package); the autostart entry passes the `--hidden` startup argument
- Global shortcut: `tauri-plugin-global-shortcut` (Rust only, no JS package); a user-recordable shortcut (default `Win+Ctrl+Numpad .`) toggles the main window and is registered on demand
- Arke follow: Arke's integration API queried from Rust with `WM_COPYDATA` (JSON `state` request/reply to Arke's `ArkeWindow` window, no helper process); `windows-sys` on Windows for the window lookup and the message-only reply window
- Windows Explorer follow: Shell automation COM (`IShellWindows`, `IShellBrowser`, `IShellFolderViewDual`) polled from Rust with the `windows` crate; `GetGUIThreadInfo` picks the active tab on Windows 11 (Windows only)
- Drag-and-drop: `getCurrentWebview().onDragDropEvent` (`@tauri-apps/api/webview`)
- Window control: `getCurrentWindow()` (`@tauri-apps/api/window`) for always-on-top, bounds restore (`setPosition`, `setSize`, `maximize`), close-time bounds saving, and hiding to the tray (`onCloseRequested`, `hide`)
- Styling: plain CSS (single `App.css`)
- Persistence: `localStorage`

## Directory structure

```
src/
  main.tsx
  App.tsx
  App.css
  constants/
    index.ts      Re-exports the app, field, format, parser, and UI constants
    app.ts        App identity, timing, cache limits, navigation constants
    fields.ts     EXIF/ComfyUI field schema and field groups
    formats.ts    Supported extensions, MIME types, natural sort, format labels
    persistence.ts  localStorage keys, migration flags, visibility threshold
    png.ts        PNG chunk and ComfyUI "parameters" parser constants
    ui.ts         Feedback, error, panel, Settings, and formatting copy
    workflow.ts   ComfyUI workflow parsing tables and workflow copy constants
  assets/
    logo-pt-128.png     App logo shown in the empty state
  lib/
    files.ts      Sibling listing, extension filtering, natural sorting, watch helpers
    exif.ts       Standard EXIF parsing
    format.ts     Shared metadata value formatting
    guards.ts     Shared isRecord / toFiniteNumber guards for parsed JSON
    comfy.ts      ComfyUI PNG metadata parser and per-buffer parsed caches
    modelInfo.ts  ComfyUI prompt graph model info parser
    comfyWorkflow.ts  Workflow/prompt graph text input extraction
    workflowCopy.ts   Workflow copy payload builder (Note injection)
    metadata.ts   EXIF + ComfyUI metadata orchestration
    fields.ts     Field selection persistence in localStorage
    settings.ts   Settings persistence in localStorage (always on top, tray, autostart, shortcut, follow, window bounds)
    shortcut.ts   Accelerator parsing, validation, and display formatting for the toggle shortcut
    windowBounds.ts  Window bounds parsing and monitor visibility helpers
    openWith.ts   Dedupe rule for OS-provided open paths
    clipboard.ts  Clipboard write wrapper
    opener.ts     External URL opener wrapper
    dropValidation.ts  Dropped-path validation (extension + real file check)
    imageCache.ts  Prefetch/LRU cache for sibling image bytes (entry-count and byte caps) and metadata warming
    wheelNavigation.ts  Wheel gesture throttling and delta normalization
    version.ts    Calendar version computation and SemVer normalization
    release.ts    GitHub remote and release tag parsing for the release script
  components/
    DropZone.tsx  Empty-state brand panel (logo, name, tagline)
    Preview.tsx
    MetadataPanel.tsx  Always-visible panel: drop hint, metadata, Settings, file info
    FieldSettings.tsx  Collapsible Settings/Fields checkbox groups
    FileInfoRows.tsx  Filename, Path, and Workflow + Prompt copy rows
    FeedbackBadge.tsx  Top-center 5-second feedback badge
    LoadingIndicator.tsx  Spinner shown while an image or metadata is loading
  hooks/
    useFeedback.ts  Transient feedback badge state and timer
    useSelectedFields.ts  Field selection state and localStorage persistence
    useAlwaysOnTop.ts  Always-on-top state, Tauri sync, and persistence
    useStayInTray.ts  Stay in system tray setting, tray command sync, and persistence
    useLaunchAtLogin.ts  Launch at login setting, OS entry sync, and persistence
    useToggleShortcut.ts  Toggle window shortcut setting, Rust registration, and persistence
    useFolderListing.ts  Sibling listing, navigation, folder watch, focus refresh
    useImageLoader.ts  Image bytes, preview URL, and metadata loading
    useImagePrefetch.ts  Prefetch previous/next sibling images
    useDragDrop.ts  Drag-drop registration and path validation
    useKeyboardNavigation.ts  Global arrow-key navigation
    useOpenPath.ts  Shared validation and selection for OS-provided paths
    useOpenWith.ts  Opens command line paths (startup and second launch)
    useArkeFollow.ts  Follow Arke setting, selection events, and persistence
    useWindowsExplorerFollow.ts  Follow Windows Explorer setting
    useFollowSelection.ts  Shared follow setting, selection events, and persistence
    useWindowBounds.ts  Saves window position/size on close and restores them on launch
tests/
  *.test.ts     Bun tests for parsing, metadata cache, workflow copy, paths, settings, shortcuts, and drop validation
documents/
  README.zh-CN.md  Chinese README
  SKILL-SUGGESTIONS.md    Agent skill suggestions for this repository
  TODOs.md         Open TODOs and thoughts
  history/
    PLAN.md          Completed staged development plan (stages 8-10)
    PLAN-11-15.md    Completed staged development plan (stages 11-15)
    PLAN-HISTORY.md  Archived completed stages 0-7
    CODE-REVIEW.md   Earlier code review notes
    OPTIMIZATION-REVIEW.md  2026-12-29 optimization review (implemented)
src-tauri/
  src/lib.rs    Plugin registration, fs scope, open path, autostart, and start-hidden commands and events
  src/follow.rs  Shared selection polling and event emission for followed file managers
  src/arke.rs   Arke integration: state polling and selection parsing
  src/windows_explorer.rs  Windows Explorer integration: Shell automation selection polling
  src/tray.rs   System tray icon, menu, and shared window show/hide toggle
  capabilities/default.json
  tauri.conf.json
  tauri.macos.conf.json  macOS app + DMG bundle target
```

## Key design

### Drag-and-drop and paths

- Use Tauri's `onDragDropEvent` (event type `drop`, payload contains `paths: string[]`).
- Do not use HTML5 `drop`, because it does not provide file paths needed for sibling navigation.
- Keep window `dragDropEnabled` at its default `true` in `tauri.conf.json`.
- Use only `paths[0]`; if it is not a supported image extension or is a directory, show the error feedback badge and do not list or watch that folder.

### Open with (command line and single instance)

- On startup read `std::env::args_os()` (skipping the executable); ignore arguments starting with `-`, resolve relative paths against the current directory, and keep the first one that is an existing file.
- Allow that file's parent directory (non-recursive) on the fs scope, store the path in managed state, and expose it through the `initial_open_path` command.
- Register `tauri-plugin-single-instance` first: a second launch hands its arguments and working directory to the running instance and exits. The running instance resolves the first existing file argument against that working directory, extends the fs scope, stores the path, emits `open-path`, and focuses its main window.
- `useOpenWith` reads `initial_open_path` once on mount, listens for `open-path`, and skips a repeated delivery only while that same path is still displayed (`shouldHandleOpenPath` in `lib/openWith.ts`; StrictMode and the stored state can repeat a path). Opening a path again after navigating elsewhere works. Both paths reuse drag-drop validation and selection through `useOpenPath`.
- No file associations and no macOS `RunEvent::Opened`.

### Arke follow

- Arke has no plugin system; its integration API is pull-only. The `Follow Arke` checkbox sits below `Always on top` with a short hint and a link to the Arke repository (opens in the default browser); it persists in `localStorage` under `promp-t:follow-arke`.
- While `Follow Arke` is on, `useArkeFollow` (a wrapper over `useFollowSelection`) calls `set_arke_watch`. Rust sends the `state` request to the frontmost `ArkeWindow` window with `WM_COPYDATA` every 500 ms (Arke's fast channel; no CLI process is spawned, so nothing flashes in the taskbar or mouse cursor) and emits `arke-selection` when the selection of the active pane of the active tab of the active window changes.
- A dedicated Windows-only thread owns a hidden message-only window that receives Arke's `WM_COPYDATA` reply and pumps its messages; the poll thread waits in `SendMessageTimeoutW` with `SMTO_ABORTIFHUNG`. No executable lookup or PATH setup is needed (`windows-sys`, Windows only).
- Allow the selection's parent directory on the fs scope before emitting. The shared follow hook ignores selections that are not supported images, so browsing non-images shows no feedback badge and keeps the current image.
- Turning `Follow Arke` off stops the requests; only one selection change is emitted per change (re-selecting the same file does not reload). Windows blocks `WM_COPYDATA` to an elevated Arke, so following stays idle while Arke runs as administrator.

### Windows Explorer follow

- Windows Explorer has no integration API. The `Follow Windows Explorer` checkbox sits below the `Follow Arke` hint with a short hint and persists in `localStorage` under `promp-t:follow-windows-explorer`; `useWindowsExplorerFollow` (a wrapper over `useFollowSelection`) calls `set_windows_explorer_watch`.
- While it is on, the Rust poller (`src-tauri/src/windows_explorer.rs`) every 500 ms checks that the foreground window is an Explorer frame (`CabinetWClass` / `ExploreWClass`), enumerates `IShellWindows`, keeps the shell window sharing the frame handle, and reads the folder view's focused item through `IShellBrowser` / `IShellFolderViewDual`; it emits `windows-explorer-selection`. No process is spawned, and ticks while Explorer is not in the foreground stop at the window class check.
- Windows 11 tabs are separate shell windows that share the frame handle. The active tab is the one whose `IShellView` window contains the focused control of the frame's UI thread (`GetGUIThreadInfo`); without a tab match (for example while the address bar has focus) nothing is emitted.
- Virtual locations (This PC, Recycle Bin, Home) and archive views have no file system paths and are skipped; non-image selections are filtered by the same hook as Arke. An elevated Explorer may be unreachable from the COM call.
- Uses the `windows` crate (COM interfaces, already in the lockfile via tauri); Windows only. A manual live check lives in the ignored test `windows_explorer::tests::reads_the_selected_file_from_explorer` (`cargo test --lib -- --ignored`).
- Enabling either follow option starts the poll thread; when the thread cannot open the manager channel it emits `follow-error` with the selection event name, and `useFollowSelection` reverts the checkbox, clears the stored flag, and shows the error badge (`Failed to follow ...`). The thread stays alive and retries `open()` with a 1–30 s backoff while the setting is on, so a transient COM or channel failure recovers without restarting the app.

### System tray

- The `Stay in system tray` checkbox sits below `Always on top` with a short hint and persists in `localStorage` under `promp-t:stay-in-tray`; `useStayInTray` calls `set_tray_enabled` on mount (when stored on) and on every toggle, reverting the checkbox and showing an error badge (`Failed to keep running in the tray`) on failure.
- The tray icon is created in Rust (`src-tauri/src/tray.rs`, Tauri's `tray-icon` feature) on first use and only toggled visible afterwards, using the app's default window icon; no tray exists while the setting is off. Its menu has `Show / Hide` and `Quit`, a left double click also toggles the window on Windows (single left click release on other platforms; `show_menu_on_left_click(false)`, so the menu stays on right click), and `Quit` exits the process directly.
- `toggle_main_window` hides the window when it is visible and not minimized; anything else is unminimized, shown, and focused. Tray interactions take focus away from the window, so the tray toggle only looks at visibility. Windows emits extra click events around a double click, so single clicks are ignored there to avoid toggling three times.
- While the setting is on, `useWindowBounds`'s `onCloseRequested` handler calls `preventDefault()` synchronously (the Tauri helper destroys the window after the handler resolves otherwise), saves the bounds if `Remember window position and size` is on, forgets the displayed image, and hides the window (`core:window:allow-hide`); turning the setting off restores closing normally. Window show/hide logic stays in Rust, so no `core:tray:*` permission is needed.
- Closing (X, Alt+F4) is distinct from hiding: it also calls `clearSelection` from `useFolderListing`, which invalidates pending list/drop requests, stops the folder watch, resets the listing and clears the image cache, so the next show starts in the empty state. Hiding via the tray icon/menu or the global shortcut keeps the displayed image.
- Minimizing while the setting is on is turned into hiding in Rust (`on_window_event` on `WindowEvent::Resized`: minimized + tray enabled → `unminimize` + `hide`), so the minimize button also hides to the tray and keeps the image.
- Linux does not emit tray icon mouse events (the menu still works); release builds are Windows/macOS only.

### Launch at login

- The `Launch at login` checkbox sits below the `Stay in system tray` hint with a short hint and persists in `localStorage` under `promp-t:launch-at-login`; `useLaunchAtLogin` toggles it through the Rust `set_autostart` command and reverts the checkbox with an error badge (`Failed to change launch at login`) on failure.
- The OS entry is the source of truth: on mount `useLaunchAtLogin` reads `autostart_enabled` and writes the system state back to `localStorage` (and the checkbox), so a moved executable or a manually removed entry corrects itself on the next launch.
- The plugin is registered in Rust with `MacosLauncher::LaunchAgent` and the startup argument `--hidden`. That flag makes the frontend skip `show()` in `useWindowBounds` when `Stay in system tray` is on, so an autostart launch stays hidden in the tray; without the tray setting the window still shows normally. A `--hidden` launch also skips the 3-second Rust fallback that shows the window.
- Windows writes the current user's Run key; macOS uses a LaunchAgent. No setting files or JS packages are added.

### Global shortcut

- The `Toggle window shortcut` checkbox sits below the `Launch at login` hint with a short hint and persists in `localStorage` under `promp-t:toggle-shortcut`; the chosen combination persists under `promp-t:toggle-shortcut-binding` as the plugin's accelerator text. Missing or invalid stored bindings fall back to the default `Super+Control+NumpadDecimal` (`Win+Ctrl+Numpad .`, mirroring the Arke "Open with" habit).
- `lib/shortcut.ts` builds accelerators from DOM key events (`acceleratorFromKeyEvent`, mirroring `KeyboardEvent.code` to the parser's key names), validates stored values (`isValidAccelerator`), and formats them for display (`formatShortcut`, e.g. `Win+Ctrl+Numpad .`). Combinations need at least one of Ctrl, Alt, Shift, or Win plus a supported key; modifier-only presses and bare keys are rejected.
- Below the checkbox, a shortcut button shows the current combination; clicking it enters recording (`Press a shortcut...`), where a capture-phase `keydown` listener stops propagation so arrow-key navigation does not react, Esc or blur cancels, and the first valid combination calls `onChangeShortcut`. Async registration failures revert to the previous binding.
- `useToggleShortcut` calls `set_toggle_shortcut(enabled, accelerator)` on mount (when stored on), on every toggle, and when the binding changes; failures revert the checkbox or binding and show an error badge (`Failed to register the shortcut`).
- In Rust, `set_toggle_shortcut` parses the accelerator (`Shortcut::from_str`) and keeps the registered shortcut in `ToggleShortcutState`. Enabling or changing registers the new shortcut first and then unregisters the old one, so a conflict leaves the previous shortcut working; disabling unregisters. The plugin handler in `lib.rs` reacts to `ShortcutState::Pressed` only (the toggle shortcut is the only one registered), so no `global-shortcut:*` capability is needed.
- The shortcut keeps the focus rule (`shortcut_window_action`): a visible focused window hides; anything else is unminimized, shown, and focused. This differs from the tray toggle, which only looks at visibility because tray interactions steal focus.
- Without `Stay in system tray`, a window hidden with the shortcut can only be brought back with the shortcut again (or a new launch).

### Sibling navigation

- Compute `dirname(path)` and list files with `readDir`.
- Filter extensions: `jpg jpeg png webp heic avif tif tiff` (case-insensitive).
- Sort with `localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })` so `img2` comes before `img10`.
- Store `files: string[]` and `index: number`.
- Keyboard: `ArrowLeft/ArrowUp` previous, `ArrowRight/ArrowDown` next; do not wrap past either end.
- Mouse wheel over the image area and bottom position area also navigates; wheel input is normalized by `deltaMode` and throttled per gesture so trackpad swipes do not jump multiple images.
- Register `keydown` on `window` once and remove it on unmount.
- Handle both `\` and `/` path separators (Windows/macOS/Linux); match paths exactly first, and accept a case-insensitive match only when unique.
- A non-recursive folder watch clears the image cache and refreshes the listing; when the watcher reports the displayed file changed (`includesTargetPath`), the listing bumps a reload token so `useImageLoader` re-reads that image in place (the old preview stays until the new bytes arrive). Window focus also refreshes the listing, throttled to one refresh per `FOCUS_REFRESH_THROTTLE_MS` (750 ms) after the last refresh.

### Preview

- Use `readFile(path)` to get `Uint8Array`, create a `Blob`, and display it via `URL.createObjectURL`; bytes are loaded through `lib/imageCache.ts`.
- Prefetch the previous and next sibling images (bytes plus metadata parsing warmup) through a 3-entry LRU cache capped by total bytes (64 MB) and per-entry bytes (16 MB): oversized images are still read and displayed but not kept in the cache. When a cached image and its metadata are ready, apply them synchronously to avoid loading flashes. Clear the cache on folder watch events.
- Revoke the previous URL with `URL.revokeObjectURL` when switching images.
- Fit with `object-fit: contain`.
- Pass the same bytes to metadata parsing to avoid reading the file again.
- Loading states (preview area and metadata panel) render `components/LoadingIndicator.tsx`: an animated spinner plus `Loading...`, with no progress percentage because `readFile` returns the whole buffer without progress callbacks. The animation stops under `prefers-reduced-motion` while the static ring stays visible.

### Metadata

- Standard EXIF and ComfyUI field definitions live in `src/constants/fields.ts`; other constants live in domain modules under `src/constants/` re-exported by `index.ts`.
- ComfyUI parsing lives in `lib/comfy.ts`, supporting PNG `tEXt` and uncompressed `iTXt` chunks.
- `lib/modelInfo.ts` reads the PNG `prompt` chunk (API graph) for model info: `Model` (`ckpt_name`, `unet_name`, `gguf_name`), `CLIP` (`clip_name`, `clip_name1`–`clip_name3`), `VAE` (`vae_name`), and `LoRA` (`lora_name`, entries in `loras` JSON). Values are deduplicated, keep first-seen order, and are separated by newlines.
- `lib/metadata.ts` combines EXIF and ComfyUI metadata; parse once per image byte buffer and cache in a `WeakMap`, with selected keys only filtering display fields. PNG text chunks are cached for workflow copy; the parsed `parameters` record (`readPngParameters`) and the parsed UI workflow root (`readWorkflowRoot`) are cached per byte buffer too, shared by metadata display, the copy-row visibility check, and workflow copy.
- `Generation Parameters` is one selectable field; when selected it expands present fields in order: Steps, Sampler, Schedule Type, CFG Scale, Seed, Size, Model, CLIP, VAE, LoRA. Missing generation fields are omitted (no `—` placeholders). `Prompt` and `Negative Prompt` stay separate toggles.
- Steps, Sampler, Schedule Type, CFG Scale, Seed, and Size render as compact wrapping mini badges in one group after Prompt rows; clicking a badge copies its value. `Model`, `CLIP`, `VAE`, and `LoRA` render as standard rows with multiple values on separate lines. Prompt, Negative Prompt, EXIF, and Workflow Parse also keep standard rows.
- Legacy individual generation-field selections in `promp-t:fields` migrate once to `Generation Parameters`.
- Model info from the `prompt` chunk is not treated as saved `parameters` for the save-node hint.
- Selected EXIF / Prompt groups are hidden when none of the selected fields has a value; inside a shown group, missing fields display `—` (product intent: no all-placeholder groups). `Workflow Parse` lists only fields with values, and missing generation parameters are omitted.
- Selection is stored as `string[]` in `localStorage` under `promp-t:fields`.
- Formatting: `ExposureTime` as `1/250`, `FNumber` as `f/2.8`, `FocalLength` with `mm`.
- On parse failure show `No metadata`; preview still works.
- Test files live in `data/`.
- Copy metadata fields, filename, and directory path on click; `Copied` / `Failed` feedback uses the unified top-center badge.

### Feedback badge

- Show transient feedback in one badge at the top-center of the window; it disappears after 5 seconds.
- Covers unsupported file drops, copy success/failure (`Copied` / `Failed`), Always on top failures, follow enable failures (`Failed to follow ...`), and link-open failures (`Failed to open link`). New messages replace the old one and reset the timer.
- File-read failures stay inline in the panel (`Failed to read file: ...`) and are not shown through the badge.

### Layout, Settings and Always on top

- Use the same two-column layout before and after dropping an image.
- Empty preview area: app logo (`src/assets/logo-pt-128.png`), `promp-t`, and a one-line English description.
- The right panel is always rendered. The empty state shows only the drop instruction (`Drop an image here` + supported formats) and the expanded Settings section; Metadata title, save hint, Filename/Path, workflow copy row, and bottom position are hidden.
- Below 640px the panel stays a right-side translucent overlay in both empty and loaded states.
- The collapsible `Fields` section is renamed to `Settings` (UI label only). It is expanded in the empty state and collapsed by default after an image is loaded; the user can still toggle it.
- Inside Settings, `Always on top`, `Stay in system tray`, `Launch at login`, `Toggle window shortcut` (with a clickable shortcut button that records a new combination), `Follow Arke` (with its hint and Arke repository link), `Follow Windows Explorer`, and `Remember window position and size` (each with a short hint) sit above a `Fields` heading. Field toggles are grouped as `Parameter`, `Workflow`, and `General` with divider lines.
- Settings also includes an `About` section showing the app version, GitHub URL, and latest release URL; clicking the version row copies it, while the GitHub and latest release rows open in the default browser (the Arke link in the `Follow Arke` hint does too).
- Always on top uses `getCurrentWindow().setAlwaysOnTop` and persists in `localStorage` under `promp-t:always-on-top`; restore it on launch. On failure revert the checkbox and show an error badge.
- `Remember window position and size` persists in `localStorage` under `promp-t:remember-window-bounds`, and the saved bounds (position, inner size, maximized flag) go to `promp-t:window-bounds`. The main window starts hidden (`"visible": false` in `tauri.conf.json`); `useWindowBounds` restores the bounds on launch (ignoring positions not visible on any attached monitor, checked with `availableMonitors`) and then shows the window (`show`, so `core:window:allow-show` is enabled), always showing it even when restoring fails; a Rust fallback shows the window after 3 seconds if the frontend never does. Bounds are saved when the window closes (`onCloseRequested`; the Tauri helper calls `destroy`, so `core:window:allow-destroy` is enabled). When maximized at close, the previous normal geometry is kept if one was saved; with no saved geometry, a default 800×600 window centered on the primary monitor's work area is stored instead.
- Field selection keeps using `fields.ts` and `localStorage` key `promp-t:fields`. Do not write setting files to disk.

### Copy workflow + prompts

- Add a clickable `Workflow + Prompt` row below Path in the file info section; show it only when the current image is a PNG with valid UI workflow JSON (a `workflow` chunk whose JSON contains a `nodes` array). Hide it in the empty state and for images without a UI workflow.
- Build the clipboard text on click from the current image bytes, independent of selected fields.
- Read only the PNG `workflow` chunk (UI graph); never build a workflow from the API `prompt` chunk.
- Read only `Prompt` / `Negative Prompt` from the `parameters` chunk.
- If `parameters` has no prompts, copy the original `workflow` string unchanged.
- Otherwise clone the cached workflow root (`structuredClone`, so the shared cache is never mutated) and append a plain-text note node: `type: "Note"`, `title: "Prompt"`, `widgets_values: [plain text]`. Plain text is the positive prompt plus a `Negative Prompt:` section when present.
- Use `id = max(last_node_id, largest numeric root node id) + 1`, update `last_node_id`, and place the node right of or below the root-node bounding box without overlap. Preserve all existing nodes, links, groups, `definitions.subgraphs`, and `extra`.
- Keep the no-workflow result and `No Comfy workflow data` message as a defensive fallback if copy is invoked without valid UI workflow JSON.
- Never modify the PNG or any file on disk.

### Permissions (Tauri v2 capabilities)

- Enable `core:default`, `core:window:allow-set-title`, `core:window:allow-set-always-on-top`, `core:window:allow-show`, `core:window:allow-hide`, `core:window:allow-set-position`, `core:window:allow-set-size`, `core:window:allow-maximize`, `core:window:allow-destroy`, `clipboard-manager:allow-write-text`, `fs:allow-read-file`, `fs:allow-read-dir`, `fs:allow-watch`, and a scoped `opener:allow-open-url` limited to the app repository, latest release, and Arke repository URLs.
- Window bounds getters (`outer-position`, `inner-size`, `is-maximized`, `available-monitors`, `primary-monitor`) come from `core:window:default`; only the setters, `maximize`, `destroy`, `hide`, and `show` are listed explicitly.
- Keep the static fs scope narrow; on drop, dynamically allow the dropped file's parent directory (non-recursive) on the Rust side. The dynamic scope is additive: Tauri has no API to remove allowed entries, and `forbid_directory` is permanent and overrides later allows, so never forbid a visited directory to revoke it (previously visited folders stay readable for the session).
- Do not enable `opener:default`, `opener:allow-open-path`, shell, http, or file-write permissions.
- Keep `app.security.csp` strict for production (`default-src 'self'`, `connect-src ipc: http://ipc.localhost`, `img-src 'self' blob: data:`); `devCsp` only relaxes Vite dev server/HMR.

## Development commands

```bash
bun install
bun run tauri dev      # Frontend + Tauri dev window
bun run tauri build    # Standalone release executable
bun run dev            # Frontend-only dev server
bun run build          # Frontend build only
bun run lint           # Biome checks (src, tests, vite.config.ts, scripts)
bun run typecheck      # tsc --noEmit
bun run test           # bun test
bun run check          # lint + typecheck + test
bun run rust:check     # cargo fmt --check + clippy + cargo test --lib
bun run release        # Local release: sync versions, commit, push main + v* tag
```

- `scripts/releaseVersions.ts` collects the known versions (origin tags with a local-tag fallback, plus GitHub release tags, `GITHUB_TOKEN`/`GH_TOKEN` optional) for both scripts below.
- `scripts/next-version.ts` computes the next `YY.MM.N` from those versions; `scripts/set-version.ts` writes it to the project files.
- `scripts/release.ts` (`bun run release`, supports `--dry-run` and `--version <version>`) fetches origin tags and GitHub releases, syncs version files, commits, and pushes `main` plus a `v<version>` tag to trigger `.github/workflows/release.yml`.
- `.github/workflows/release.yml` runs `bun run check` in its `check` job and a `rust-check` job on `windows-latest` (`cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test --lib`, which covers the `cfg(windows)` tests).
- Release builds run on Windows and macOS only: Windows produces `promp-t.exe`, macOS produces a DMG via `src-tauri/tauri.macos.conf.json`. Linux builds are intentionally omitted.

## Code conventions

- TypeScript `strict: true`; do not use `any`.
- Function components + hooks; keep files reasonably short.
- Keep structure clear and modular for extension and optimization.
- Do not add dependencies unless necessary; explain reason and size impact when adding one.
- Comments explain “why”, not “what”.
- Error handling: keep file-read failures as a short inline message in the panel; other feedback uses the top-center 5-second badge; do not use dialogs.
- All UI text and prompts must be in English.
- Use `bun add` / `bun remove` for dependency changes.

## Acceptance criteria

- [ ] Dragging a JPG shows preview and selected fields.
- [ ] Launching the app with an image path as the first argument opens that image; unsupported or missing arguments fall back to the empty state.
- [ ] Launching the app while it is running reuses the existing window: the new image path replaces the displayed image and no second window opens.
- [ ] Follow Arke is its own Settings option below Always on top, with a short hint and a link to the Arke repository, and persists across restarts.
- [ ] With Follow Arke on and Arke running, selecting an image in Arke updates the displayed image; selecting a non-image keeps the current image.
- [ ] Follow Windows Explorer is its own Settings option below Follow Arke and persists across restarts; selecting an image in the foreground Explorer window updates the displayed image, non-images keep the current image, and multi-tab windows follow the active tab (Windows only).
- [ ] Remember window position and size saves the window position and size on close and restores them on the next launch; bounds saved on a detached monitor are ignored.
- [ ] Dragging a ComfyUI PNG shows Prompt, Steps, Sampler, CFG Scale, Seed, Size, and model info when the prompt chunk provides it.
- [ ] In a multi-image folder, arrow keys and mouse wheel navigate in natural filename order without wrapping.
- [ ] Toggling fields takes effect immediately and persists across restarts; legacy per-parameter selections migrate to `Generation Parameters`.
- [ ] Steps/Sampler/Schedule Type/CFG Scale/Seed/Size render as compact clickable mini badges; clicking a badge copies its value. Model/CLIP/VAE/LoRA render as standard rows with multiple values on separate lines, and Prompt/Negative Prompt/EXIF/Workflow Parse remain standard rows.
- [ ] Clicking metadata fields, filename, or directory path copies the value.
- [ ] Dropping an unsupported file or a directory shows a top-center error badge for 5 seconds and does not scan or switch folders.
- [ ] Before any image is dropped, the preview shows logo + name + tagline and the panel shows drop instructions + expanded Settings.
- [ ] Settings shows the app version, GitHub URL, and latest release URL; clicking Version copies it, while GitHub and latest release open in the default browser.
- [ ] Loading an image or its metadata shows an animated spinner (`Loading...`) with no progress percentage; under `prefers-reduced-motion` it stops animating while the static ring stays visible.
- [ ] Always on top toggles window topmost state and persists across restarts.
- [ ] `Stay in system tray` shows the tray icon, closing the window hides it instead of quitting, the tray icon and `Show / Hide` menu entry show and hide the window, `Quit` exits, and turning the setting off removes the icon and restores normal closing.
- [ ] `Launch at login` adds and removes the OS startup entry, persists across restarts, corrects the stored flag when the entry is removed or the executable moves, and an autostart launch with the tray setting on starts hidden in the tray (with the setting off it shows the window normally).
- [ ] `Toggle window shortcut` registers the default `Win+Ctrl+Numpad .` (or a recorded binding) and persists across restarts: with another window focused the hotkey shows and focuses promp-t, with promp-t focused it hides it; an occupied shortcut reverts the checkbox or binding and shows an error badge.
- [ ] Closing the window with `Stay in system tray` on forgets the displayed image (next show is the empty state), while minimizing, the tray toggle, and the global shortcut only hide the window and keep the image.
- [ ] `Workflow + Prompt` copies a workflow with a plain-text Note node containing prompts from `parameters`; prompt-less PNGs copy the original workflow unchanged; images without a valid UI workflow hide the row.
- [ ] File-read failures still show inline in the panel, not through the badge.
- [ ] A PNG without metadata does not crash and shows `No metadata`.
- [ ] Filenames with Chinese characters and spaces work.
- [ ] `bun run tauri build` succeeds on Windows with a release size under 10MB.

## Rust release optimization (`src-tauri/Cargo.toml`)

```toml
[profile.release]
opt-level = "s"
lto = true
codegen-units = 1
panic = "abort"
strip = true
```

