<p align="center">
  <img src="design/logo-pt-128.png" width="96" height="96" alt="promp-t — local ComfyUI prompt, PNG metadata and EXIF viewer logo" />
</p>

<h1 align="center">promp-t</h1>

<p align="center">
  <strong>A tiny, local, offline image metadata viewer for ComfyUI prompts, PNG metadata, and camera EXIF.</strong><br />
  Drag in an image to read its prompt and generation settings, inspect every text input node from the ComfyUI workflow, browse sibling images with the keyboard, and click any value to copy it.
</p>

<p align="center">
  <a href="https://github.com/deadlyedge/prompT/releases/latest"><img src="https://img.shields.io/badge/download-latest%20release-brightgreen" alt="Download latest release" /></a>
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" />
  <img src="https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-informational" alt="Windows, macOS and Linux" />
  <img src="https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri&logoColor=white" alt="Built with Tauri v2" />
  <img src="https://img.shields.io/badge/offline-100%25%20local-success" alt="100% local and offline" />
</p>

[中文文档](documents/README.zh-CN.md)

<p align="center">
  <img src="data/screen2026-12-19.jpg" width="600" alt="promp-t screenshot — local ComfyUI PNG metadata viewer showing prompt, sampler settings and workflow text inputs" />
</p>

## Optional integrations

promp-t works on its own as a standalone metadata viewer: dragging in an image, opening a path from the command line, browsing the folder with the keyboard, and copying any value need no file manager. The integrations below are optional extras for users of a file manager.

### Follow Arke

Enable **Follow Arke** in **Settings** (below **Always on top**) and promp-t updates its preview as you select images in [Arke](https://github.com/Koimsurai/Arke), a fast, keyboard-focused file manager for Windows. Pair it with **Always on top** to keep the metadata panel visible next to Arke. Selections that are not supported images are ignored. Arke has no plugin system on purpose; instead it exposes one documented local JSON interface — the [Arke Integration API](https://github.com/Koimsurai/Arke/blob/main/docs/integration.md) — which promp-t uses for this integration.

### Follow Windows Explorer

Enable **Follow Windows Explorer** in **Settings** and promp-t updates its preview as you select images in the foreground Windows Explorer window, including the active tab of a multi-tab window (Windows only).

### Open with

Launch promp-t with an image path (for example from an Arke custom command) and it opens that image; launching it again while it is running hands the path to the existing window instead of opening a second one.

### Setup in Arke

1. In Arke, open **Settings › Context menu › Custom commands** and add a command:
   - name: `promp-t`
   - command line: `promp-t.exe {file}` — use the full path to `promp-t.exe` when it is not on `PATH`; Arke adds the quotes for you and shows the command only when a single item is selected.
2. In **Settings › Keyboard shortcuts**, scroll to the bottom and bind a shortcut to the `promp-t` custom command.
3. Select an image in Arke and press the shortcut: promp-t opens it in the existing window. Turn on **Follow Arke** in promp-t (and optionally **Always on top**) to track every selection without pressing anything.

### Extending Arke without plugins

If you are building another Arke companion — a previewer, converter, prompt tool, launcher or script — this is the pattern promp-t uses, and none of it needs changes to Arke itself:

- **No helper process.** promp-t sends Arke's `state` request with `WM_COPYDATA` to Arke's window (Arke's fast channel for hotkeys and dialog jumps) and receives the reply on a hidden message-only window. Arke's CLI channel (`arke --api`) offers the same JSON when a process per query is acceptable.
- **No configuration or PATH assumptions.** Arke's windows are found by the `ArkeWindow` window class, so installed and portable copies alike are discovered at runtime.
- **Custom commands and shortcuts are the integration point.** `{file}`, `{sources}`, `{dir}` and `{list}` cover single and multiple selections, and any custom command can take a shortcut in Settings › Keyboard shortcuts.
- **Single-instance hand-off keeps it snappy.** Later launches forward their arguments to the first window, so a hotkey feels like refreshing the same view instead of spawning windows.

Read `state`, react to `selection`, register a custom command and a shortcut, reuse one window: that is the whole recipe. promp-t's own implementation lives in [`src-tauri/src/arke.rs`](src-tauri/src/arke.rs) and [`src/hooks/useArkeFollow.ts`](src/hooks/useArkeFollow.ts), and the interface is documented in [Arke's integration guide](https://github.com/Koimsurai/Arke/blob/main/docs/integration.md).

## Download

Grab a standalone executable from [GitHub Releases](https://github.com/deadlyedge/prompT/releases/latest):

| Platform | Release asset |
|---|---|
| Windows | `promp-t-<version>-windows-x64.exe` |
| macOS | `promp-t-<version>-macos-<arch>` |
| Linux | `promp-t-<version>-linux-x64` |

There is no installer and no account. Launch the executable and drag an image into the window. End users do **not** need Bun, Node.js, Rust, Python, exiftool, or network access — promp-t is fully offline and never uploads your files.

## Why promp-t?

When generating images with ComfyUI or other AI image tools, prompts are often rewritten by LLMs or prompt-enhancement nodes. Those optimized prompts are frequently not saved with the final image, so the prompt and the rendered result drift apart.

I save images with ComfyUI's `basic_data_handling/save_IMAGE_to_file` node so the final prompt and sampler settings are written into the PNG. QuickLook and most image viewers only show limited metadata for those files, so I built this small viewer to make prompts easy to inspect, compare, and copy.

promp-t is a focused desktop companion for:

- **ComfyUI prompt viewer** — read the saved `Prompt`, `Negative Prompt`, `Steps`, `Sampler`, `Schedule Type`, `CFG Scale`, `Seed`, and `Size`, plus `Model`, `CLIP`, `VAE`, and `LoRA` info from the API `prompt` graph when available.
- **Workflow text inspector** — parse the PNG `workflow` / `prompt` chunks and list every text input widget by node name.
- **PNG metadata viewer** — inspect ComfyUI `parameters`, `workflow`, and `prompt` chunks locally.
- **EXIF viewer** — check camera, lens, exposure, date, GPS, and software fields.
- **Prompt copy helper** — click any metadata field, filename, or folder path to copy it.
- **Workflow copy helper** — copy the stored workflow with `parameters` prompts injected as a plain-text Note node, ready to paste into ComfyUI (shown only for PNGs with a UI workflow).
- **Open with** — open an image from a file path argument and reuse the running window on later launches.
- **Optional file manager follow** — optionally follow the image selected in [Arke](https://github.com/Koimsurai/Arke), a fast keyboard-friendly file manager for Windows, or in the foreground Windows Explorer window, including the active tab of a multi-tab window (Windows only).
- **Settings, always on top, system tray & window bounds** — choose visible fields, keep the window on top, close the window to the system tray, launch at login, toggle the window with a global shortcut, optionally enable Arke or Windows Explorer following, and remember the window position and size on exit; all settings persist locally.

## Features

### ComfyUI metadata

- Reads A1111-style ComfyUI `parameters` from PNG `tEXt` and uncompressed `iTXt` chunks: `Prompt`, `Negative Prompt`, `Steps`, `Sampler`, `Schedule Type`, `CFG Scale`, `Seed`, `Size`.
- Reads model info from the PNG `prompt` chunk (API graph): `Model` (`ckpt_name` / `unet_name` / `gguf_name`), `CLIP` (`clip_name*`), `VAE` (`vae_name`), and `LoRA` (`lora_name` and `loras` JSON names), deduplicated in first-seen order and shown on separate lines.
- **Workflow Parse** field (enabled by default): extracts text inputs from the `workflow` (UI graph) or `prompt` (API graph) chunk and lists each one by node name — for example `Prompt #34`, `System Prompt #35`, `StringFormat #36`.
  - Supports `widgets_values_named`, older positional `widgets_values`, and subgraph definitions.
  - Skips muted/bypassed nodes, linked widget values (already overridden by a connection), Markdown notes, and JSON-style configuration strings.
  - UTF-8 aware decoding (with Latin-1 fallback) for Chinese and other non-ASCII prompts.
- If a PNG has workflow data but no saved `parameters`, the panel shows a hint recommending ComfyUI's `basic_data_handling/save_IMAGE_to_file` node instead of a wall of empty fields.
- Steps, Sampler, Schedule Type, CFG Scale, Seed, and Size appear as compact wrapping mini badges below the prompt; clicking a badge copies its value. `Model`, `CLIP`, `VAE`, and `LoRA` remain standard rows, with multiple CLIP or LoRA values on separate lines.
- **Settings** section contains the `Always on top` switch, the `Stay in system tray` checkbox with a short hint, the `Launch at login` checkbox with a short hint, the `Toggle window shortcut` checkbox with a short hint and a clickable shortcut button that records a new combination, the `Follow Arke` checkbox with a short hint and an Arke repository link, the `Follow Windows Explorer` checkbox with a short hint, the `Remember window position and size` checkbox with a short hint, and field toggles grouped into `Parameter` (`Prompt`, `Negative Prompt`, `Generation Parameters`), `Workflow`, and `General` with divider lines; `Generation Parameters` controls Steps, Sampler, Schedule Type, CFG Scale, Seed, Size, Model, CLIP, VAE, and LoRA together, and legacy per-parameter selections migrate automatically. It is expanded in the empty state and collapsed by default after an image is loaded. Settings persist in `localStorage`.
- The Settings **About** section shows the app version, GitHub repository URL, and latest release URL; clicking the version copies it, while GitHub and latest release open in the default browser.

### Empty state, feedback and settings

- The same two-column layout is used before and after dropping an image: the empty preview shows the app logo, `promp-t`, and a one-line description, while the right panel shows only the drop instructions and the expanded **Settings** section.
- Below 640px the panel stays a right-side translucent overlay in both empty and loaded states.
- Transient feedback appears as a single badge at the top-center of the window for 5 seconds: unsupported file drops (no folder scan or switch), copy results (`Copied` / `Failed`), Always on top, system tray, launch at login, and shortcut failures, and link-open failures (`Failed to open link`).
- File-read failures remain inline in the panel (`Failed to read file: ...`).
- **Always on top** toggles whether the window stays above other windows and is restored from `localStorage` on launch.
- **Stay in system tray** adds a tray icon with `Show / Hide` and `Quit` menu entries (double-clicking the icon also toggles the window on Windows; single click on macOS). Closing the window then forgets the displayed image and hides to the tray instead of quitting, so the next time the window appears it starts in the empty state; minimizing, the tray toggle, and the global shortcut only hide the window and keep the image. The setting is restored from `localStorage` on launch.
- **Launch at login** adds promp-t to the OS startup entries (current user's Run key on Windows, a LaunchAgent on macOS); with **Stay in system tray** on it starts hidden in the tray. The OS entry is checked on launch, so a manually removed entry or a moved executable turns the setting off again.
- **Toggle window shortcut** registers a global shortcut (default `Win+Ctrl+Numpad .`, saved in `localStorage`) to show or hide the window from anywhere: it brings the window to the front when it is behind other windows, minimized, or hidden, and hides it when it is focused. Click the shortcut button in **Settings** and press the new combination to change it; a combination needs Ctrl, Alt, Shift, or Win plus a key, and Esc cancels recording. A combination owned by another app is rejected and the previous shortcut stays active.
- **Follow Arke** updates the image as you select files in Arke, a fast file manager for Windows; it is restored from `localStorage` on launch and its hint links to the Arke repository.
- **Follow Windows Explorer** updates the image as you select files in the foreground Windows Explorer window, following the active tab in multi-tab windows (Windows only); it is restored from `localStorage` on launch.
- **Remember window position and size** saves the window bounds when closing and restores them on the next launch; a position saved on a monitor that is no longer attached is ignored. Bounds stay in `localStorage`.

### Copy workflow + prompt

- Click `Workflow + Prompt` below Path to copy a workflow JSON that can be pasted back into ComfyUI. The row appears only when the image stores a valid UI `workflow` chunk (JSON with a `nodes` array).
- Positive and negative prompts are read only from the PNG `parameters` chunk; when present, they are added to the existing `workflow` (UI graph) as a plain-text `Note` node placed next to the existing nodes. Other nodes, links, and subgraphs stay unchanged.
- If `parameters` has no prompts, the original `workflow` chunk is copied unchanged.
- Images without a valid UI `workflow` chunk (including API-only images) hide the `Workflow + Prompt` row.
- The copy is built in memory from the PNG metadata; nothing is written to the image or disk.

### Image browsing and preview

- Drag an image into the window to show a fitted preview and metadata for the same file.
- Navigate siblings in the same folder in natural filename order (`img2` comes before `img10`):
  - `←` / `↑` previous image, `→` / `↓` next image (no wrap-around).
  - Mouse wheel over the image area or the bottom position indicator also navigates (throttled per gesture, with `deltaMode` normalization).
  - Previous and next images are prefetched into a small LRU cache (bytes + metadata warmup), so navigation usually displays them without a loading flash.
- Folder watch: adding, deleting, or renaming images in the open folder refreshes the list automatically. The current image stays selected when possible; if it was deleted, the next image is selected (or the previous one at the end).
- Responsive narrow layout: below 640px the metadata panel becomes a translucent overlay on the right while the preview fills the window and stays left-aligned.

### Copy, formats and privacy

- Click any metadata field (including generation parameter badges), filename, or directory path to copy it; a top-center `Copied` / `Failed` badge appears for 5 seconds.
- Supported formats: JPG, PNG, WebP, HEIC, AVIF, TIFF (metadata and preview availability depend on the file and system codecs).
- RAW images and videos are not supported.
- Everything runs locally through Tauri's native filesystem, clipboard, and opener APIs. No telemetry, no network calls, no cloud sync; GitHub, release, and Arke links open in your default browser.
- Small single-file executable; the Windows release is about 4 MiB.

## Metadata fields

### ComfyUI fields

| Field | Source |
|---|---|
| Prompt, Negative Prompt | ComfyUI `parameters` text |
| Steps, Sampler, Schedule Type, CFG Scale, Seed, Size | ComfyUI `parameters` text (`Generation Parameters`) |
| Model, CLIP, VAE, LoRA | ComfyUI `prompt` API graph model loaders (`Generation Parameters`) |
| Workflow Parse | Text input widgets from the `workflow` / `prompt` PNG chunks, listed by node name |

### EXIF fields

`Make`, `Model`, `Lens Model`, `Focal Length` (mm), `F Number` (f/), `Exposure Time` (1/250), `ISO`, `Date Taken`, `Exposure Compensation`, `Flash`, `White Balance`, `Image Width`, `Exif Image Width`, `Exif Image Height`, `GPS Latitude`, `GPS Longitude`, `Software`.

Missing selected EXIF / Prompt / Workflow fields display `—`; missing generation parameters are omitted. A PNG with no readable metadata shows `No metadata` without breaking the preview.

## Usage

1. Launch promp-t.
2. Drag an image into the window.
3. Read the metadata in the right panel; use **Settings** (expanded before dropping an image and collapsed by default after an image is loaded) to choose fields, enable **Always on top**, stay in the system tray, launch at login, enable **Follow Arke** or **Follow Windows Explorer**, or remember the window position and size.
4. Use arrow keys or the mouse wheel to browse sibling images in the same folder.
5. Click a metadata field, filename, or folder path to copy its value, or click **Workflow + Prompt** to copy a ComfyUI-ready workflow (shown only when the image has a UI workflow).

| Action | Shortcut / gesture |
|---|---|
| Previous image | `←` / `↑` or wheel up |
| Next image | `→` / `↓` or wheel down |
| Toggle window | Enabled shortcut (default `Win+Ctrl+Numpad .`) |

## Runtime requirements

The release artifact is a standalone executable with the frontend and Rust code embedded.

| Platform | Runtime requirements |
|---|---|
| Windows | Windows 10/11 x64; Microsoft Edge WebView2 Runtime (usually preinstalled on Windows 11 and installed with Edge on Windows 10; install it manually if missing) |
| macOS | System WebKit (`WKWebView`); no extra runtime needed |
| Linux | WebKitGTK 4.1, GTK 3, librsvg2, and an X11 or Wayland session; on Debian/Ubuntu install `libwebkit2gtk-4.1-0 libgtk-3-0 librsvg2-2` |

Notes:

- Copying uses the OS clipboard, and files are read through Tauri's native filesystem APIs. No external service or CLI tool is required.
- Package names vary across Linux distributions (for example, Fedora uses `webkit2gtk4.1`, `gtk3`, `librsvg2`).
- HEIC / AVIF preview support depends on the system WebView's codecs.

## FAQ

**How do I view the prompt of a ComfyUI PNG?**
Drag the PNG into promp-t. If the image was saved with `parameters` metadata, the Prompt field appears immediately. Otherwise make sure **Workflow Parse** is enabled in **Settings** — it lists the text inputs stored in the workflow chunk by node name.

**Why does a ComfyUI PNG show no Prompt or parameters?**
The default ComfyUI save node does not write A1111-style `parameters`. Save images with ComfyUI's `basic_data_handling/save_IMAGE_to_file` node to keep the optimized prompt, sampler, seed, and size in the PNG. promp-t shows a hint when parameter metadata is missing.

**Why can Workflow Parse show a different prompt than the final image?**
Workflow Parse lists the text input widgets actually stored in the PNG. Prompts generated at runtime by an LLM node and never written back to a text widget cannot be recovered from the workflow graph.

**How do I copy a workflow with the prompts into ComfyUI?**
Click **Workflow + Prompt** below the Path row. promp-t copies the image's stored `workflow` JSON and, when the `parameters` chunk contains `Prompt` / `Negative Prompt`, adds them as a plain-text `Note` node. Paste (`Ctrl+V` / `Cmd+V`) into the ComfyUI canvas to load it. JPEGs and PNGs without a valid UI `workflow` chunk do not show the **Workflow + Prompt** row.

**How do I follow my selection in Arke?**
Enable **Follow Arke** in **Settings** and keep Arke open. Select images in Arke and promp-t updates its preview (Windows only). See [Follow Arke](#follow-arke) for setup and [Extending Arke without plugins](#extending-arke-without-plugins) for building other companion tools.

**Can promp-t follow the file selected in Windows Explorer?**
Yes (Windows only). Enable **Follow Windows Explorer** in **Settings** and select images in a File Explorer window. Multi-tab windows follow the active tab; virtual folders (This PC, Recycle Bin, Home), archives, and non-image files are skipped.

**Does promp-t work offline? Is anything uploaded?**
Yes, it works fully offline. promp-t reads dropped files through Tauri's native filesystem APIs; there is no telemetry, no network access, and no cloud sync.

**Can it edit EXIF or convert images?**
No. promp-t is intentionally read-only and focused: no EXIF writing, no gallery, no RAW/video support, no zoom or rotation.

## Development

### Requirements

- [Bun](https://bun.sh) 1.4.x (verified with Bun 1.4.4; used for package management and scripts; Node.js / npm / yarn / pnpm are not required)
- Rust stable (the project uses Rust 2024 edition, requiring Rust 1.85+; verified with 1.100.1)
- Platform build dependencies for Tauri v2, see [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/):
  - Windows: MSVC C++ Build Tools, Windows SDK, WebView2 Runtime
  - macOS: Xcode Command Line Tools
  - Linux (Debian / Ubuntu):

    ```bash
    sudo apt update
    sudo apt install -y \
      libwebkit2gtk-4.1-dev \
      build-essential \
      curl \
      wget \
      file \
      libxdo-dev \
      libssl-dev \
      libayatana-appindicator3-dev \
      librsvg2-dev \
      patchelf \
      xdg-utils
    ```

### Getting started

```bash
bun install
bun run tauri dev
```

Type-check, lint, test, or build only the frontend:

```bash
bun run check   # Biome + TypeScript + Bun tests
bun run build
```

### Build

```bash
bun run tauri build
```

- Windows: standalone executable at `src-tauri/target/release/promp-t.exe`
- macOS: app bundle and DMG at `src-tauri/target/release/bundle/dmg/promp-t_<version>_<arch>.dmg` (configured in `src-tauri/tauri.macos.conf.json`)

### Release

Cut a release locally with:

```bash
bun run release --dry-run   # preview the version and steps
bun run release             # sync version files, commit, push main and the release tag
```

`scripts/release.ts` requires a clean working tree on `main` that is not behind `origin/main`. It reads remote tags (`git ls-remote --tags origin`), GitHub releases, and the current `package.json` version, computes the next `YY.MM.N` version from the current UTC month, updates `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and `src-tauri/Cargo.lock`, commits `chore: release v<version>`, pushes `main`, and pushes the `v<version>` tag. Pushing the tag triggers `.github/workflows/release.yml`, which runs checks and builds the Windows executable and macOS DMG, uploading both to a GitHub Release draft. Use `--version 26.12.5` to override the computed version.

You can also trigger a release manually with **Actions → Release → Run workflow** or by pushing a `v*` tag. Linux builds are intentionally omitted.

#### Download warnings (macOS / Windows)

GitHub Actions artifacts are not signed with a paid code-signing certificate, so files downloaded from GitHub can trigger system warnings on first launch. Locally built binaries are not downloaded and therefore do not trigger them.

- **macOS:** the DMG is ad-hoc signed and not notarized, so Gatekeeper may show `promp-t is damaged and can't be opened` or `promp-t cannot be opened because the developer cannot be verified`. Right-click `promp-t.app` and choose **Open** (or use **System Settings → Privacy & Security → Open Anyway**), or remove the quarantine flag:

  ```bash
  xattr -dr com.apple.quarantine /Applications/promp-t.app
  ```

- **Windows:** the `.exe` is unsigned, so SmartScreen may show `Windows protected your PC`. Click **More info → Run anyway**.

Fully removing these warnings requires an Apple Developer ID certificate plus notarization (macOS) and an Authenticode signing certificate (Windows), which this project does not configure.

Recorded artifact size (Windows release):

| Platform | Artifact | Size |
|---|---|---|
| Windows | `promp-t.exe` | 3.98 MiB (4,177,920 bytes) |
| macOS | DMG (to be recorded after GitHub Actions build) | — |

## Project structure

```
src/
  App.tsx              Composes feature hooks and two-column layout
  App.css
  constants/           Shared app metadata, formats, parsers, fields, and UI copy (domain modules re-exported by index.ts)
  assets/
    logo-pt-128.png    Empty-state logo
  components/
    DropZone.tsx       Empty-state brand panel (logo, name, tagline)
    Preview.tsx        Image preview
    MetadataPanel.tsx  Always-visible panel: drop hint, metadata, Settings, file info, workflow copy
    FieldSettings.tsx  Collapsible Settings/Fields checkbox groups, Follow Arke hint, and About info
    FileInfoRows.tsx   Filename, Path, and Workflow + Prompt copy rows
    FeedbackBadge.tsx  Top-center 5-second feedback badge
    LoadingIndicator.tsx  Spinner shown while an image or metadata is loading
  hooks/
    useFeedback.ts     Transient feedback badge state and timer
    useSelectedFields.ts  Field selection state and localStorage persistence
    useAlwaysOnTop.ts  Always-on-top state, Tauri sync, and persistence
    useStayInTray.ts   Stay in system tray setting, tray command sync, and persistence
    useLaunchAtLogin.ts  Launch at login setting, OS entry sync, and persistence
    useToggleShortcut.ts  Toggle window shortcut setting, Rust registration, and persistence
    useFolderListing.ts  Sibling listing, navigation, folder watch, focus refresh
    useImageLoader.ts  Image bytes, preview URL, and metadata loading
    useImagePrefetch.ts  Prefetch previous/next sibling images
    useDragDrop.ts     Drag-drop registration and path validation
    useKeyboardNavigation.ts  Global arrow-key navigation
    useOpenPath.ts     Shared validation and selection for OS-provided paths
    useOpenWith.ts     Command line paths (startup and second launch)
    useArkeFollow.ts   Follow Arke setting, selection events, and persistence
  lib/
    files.ts           Sibling listing, path/extension matching, natural sort, listing reconciliation
    exif.ts            Standard EXIF parsing
    format.ts          Shared metadata value formatting
    comfy.ts           ComfyUI PNG text chunk reader and parameters parser
    modelInfo.ts       ComfyUI prompt graph model info parser
    comfyWorkflow.ts   Workflow/prompt graph text input extraction
    workflowCopy.ts    Workflow copy payload builder (plain-text Note injection)
    metadata.ts        EXIF + ComfyUI metadata orchestration and display fields
    fields.ts          Field selection persistence in localStorage
    settings.ts        Settings persistence in localStorage (always on top, tray, autostart, shortcut, follow, bounds)
    shortcut.ts        Accelerator parsing, validation, and display formatting for the toggle shortcut
    clipboard.ts       Clipboard write wrapper
    imageCache.ts      Prefetch/LRU cache for sibling image bytes and metadata warmup
    opener.ts          External URL opener wrapper
    dropValidation.ts  Dropped-path validation (extension + real file check)
    wheelNavigation.ts Wheel gesture throttling and delta normalization
    version.ts         Calendar version computation and SemVer normalization
    release.ts         GitHub remote and release tag parsing for the release script
tests/
  *.test.ts            Bun tests for parsing, metadata cache, workflow copy, paths, settings, and drop validation
src-tauri/
  src/lib.rs           Plugin registration, open path and single-instance handoff, fs scope extension
  src/arke.rs          Arke integration: state polling and selection parsing
  src/tray.rs          System tray icon, menu, and shared window show/hide toggle
  capabilities/default.json
  tauri.conf.json
  tauri.macos.conf.json  macOS app + DMG bundle target
```

## Design trade-offs

- EXIF/ComfyUI parsing stays on the frontend (`exifr` + in-house PNG/workflow parsers), so no exiftool binary or backend service is bundled.
- Tauri native drag-and-drop and filesystem APIs provide real paths for sibling navigation; previews use Blob URLs, avoiding asset protocol setup.
- Field selection and settings (always on top, system tray, launch at login, toggle shortcut, follow options, window bounds) live in `localStorage`, keeping the app single-file and avoiding file-write permissions.
- Clipboard writes use the official Tauri clipboard plugin for consistent behavior across WebViews.
- External GitHub, release, and Arke links open in the default browser through the official opener plugin with a narrow URL allowlist.
- Follow Arke is optional: because Arke has no plugin system, it asks Arke's window for its `state` every 500 ms over `WM_COPYDATA` — Arke's fast channel, so no helper process is started and nothing flashes in the taskbar or mouse cursor — and needs no path or PATH setup. A single-instance plugin hands later launches to the existing window.
- Workflow copy is built in memory from PNG chunks and injects only a plain-text `Note` node; the image is never modified.
- Loading states use an indeterminate spinner: `readFile` returns the whole file at once, so there is no progress percentage to show.
- Folder changes use Tauri watch with a focus-refresh fallback; unsupported drops use the transient badge while file-read failures stay inline.
- Editing, galleries, RAW/video, and online features are intentionally omitted to keep the app small and fast.

## Known limitations

- Large images (tens of MB) are read into memory as a whole.
- HEIC / AVIF preview depends on system WebView decoding support.
- Compressed ComfyUI `iTXt` / `zTXt` text chunks are not supported yet.
- Workflow Parse lists stored text widgets; prompts generated dynamically by LLM nodes and never saved as widget values cannot be recovered.
- Model info requires the PNG API `prompt` chunk; images without it do not show Model / CLIP / VAE / LoRA values.
- `Workflow + Prompt` requires the PNG UI `workflow` chunk; images with only the API `prompt` chunk hide the copy row.
- Always on top depends on the OS window manager; some Wayland compositors may ignore it.
- System tray: Linux does not emit tray icon mouse events (the menu still works); release builds target Windows and macOS.
- Launch at login registers the current executable path; moving the executable makes the OS entry stale and the setting turns itself off on the next launch.
- The toggle shortcut needs Ctrl, Alt, Shift, or Win plus a key: a combination owned by another app is rejected (the previous shortcut stays active) and some Wayland compositors do not allow global shortcuts.
- Follow Arke works on Windows only and needs a running [Arke](https://github.com/Koimsurai/Arke); selections that are not supported images are ignored. Windows blocks `WM_COPYDATA` from a non-elevated promp-t to an elevated Arke, so following stays idle when Arke runs as administrator.
- Some platforms or apps strip metadata when sharing or compressing images; the panel then shows `No metadata`.
- GitHub Release downloads are unsigned (macOS ad-hoc signed, not notarized), so Gatekeeper / SmartScreen warns on first launch; see [Download warnings](#download-warnings-macos--windows) for how to allow them.

## License

MIT

If promp-t saves you time, a ⭐ on GitHub helps other ComfyUI and AI-art users find it.

