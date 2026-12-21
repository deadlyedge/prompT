# AGENTS.md

This file is for AI coding agents. Read it before making changes.

## Project goal

A tiny local image metadata viewer (Tauri v2 + React + TypeScript) supporting standard EXIF and ComfyUI PNG metadata.

Core features:

1. Drag in an image file to view its preview and selected metadata fields. Unsupported drops show a top-center error badge and do not scan that folder.
2. Navigate between images in the same folder using arrow keys or the mouse wheel, in natural filename order.
3. Choose which metadata fields to display in the always-visible Settings panel, and optionally toggle Always on top; settings are persisted locally.
4. Click a metadata field, filename, or directory path to copy its value, use `Workflow + Prompt` to copy the workflow with prompts injected, or open GitHub/release links from Settings in the default browser.

## Non-goals (do not implement)

- No EXIF editing/writing.
- No thumbnail grid, gallery, zoom, rotation, or slideshow.
- No RAW/video support.
- No router, state management library, or UI component library.
- No cloud sync, telemetry, or auto-update.
- No settings files on disk; all settings stay in `localStorage`.
- Do not add features that were not requested.

## Tech stack

- Tauri v2 (Rust side stays small: plugin registration, dropped-path type check command, and dynamic dropped-directory scope extension)
- React 19 / TypeScript / Vite
- Package manager and scripts: bun
- Standard EXIF parsing: `exifr` (frontend, no exiftool)
- ComfyUI PNG metadata parsing: in-house (`src/lib/comfy.ts`)
- Filesystem: `@tauri-apps/plugin-fs`
- Clipboard: `@tauri-apps/plugin-clipboard-manager`
- External links: `@tauri-apps/plugin-opener` (scoped URL allowlist)
- Drag-and-drop: `getCurrentWebview().onDragDropEvent` (`@tauri-apps/api/webview`)
- Window control: `getCurrentWindow().setAlwaysOnTop` (`@tauri-apps/api/window`)
- Styling: plain CSS (single `App.css`)
- Persistence: `localStorage`

## Directory structure

```
src/
  main.tsx
  App.tsx
  App.css
  constants.ts  Shared app, format, parser, field, and UI constants
  assets/
    logo-pt-128.png     App logo shown in the empty state
  lib/
    files.ts      Sibling listing, extension filtering, natural sorting
    exif.ts       Standard EXIF parsing
    format.ts     Shared metadata value formatting
    comfy.ts      ComfyUI PNG metadata parser
    modelInfo.ts  ComfyUI prompt graph model info parser
    comfyWorkflow.ts  Workflow/prompt graph text input extraction
    workflowCopy.ts   Workflow copy payload builder (Note injection)
    metadata.ts   EXIF + ComfyUI metadata orchestration
    fields.ts     Field selection persistence in localStorage
    settings.ts   Always-on-top setting persistence in localStorage
    clipboard.ts  Clipboard write wrapper
    opener.ts     External URL opener wrapper
    dropValidation.ts  Dropped-path validation (extension + real file check)
    imageCache.ts  Prefetch/LRU cache for sibling image bytes and metadata warming
    wheelNavigation.ts  Wheel gesture throttling and delta normalization
  components/
    DropZone.tsx  Empty-state brand panel (logo, name, tagline)
    Preview.tsx
    MetadataPanel.tsx  Always-visible panel: drop hint, metadata, Settings, file info
    FieldSettings.tsx  Collapsible Settings/Fields checkbox groups
    FileInfoRows.tsx  Filename, Path, and Workflow + Prompt copy rows
    FeedbackBadge.tsx  Top-center 5-second feedback badge
  hooks/
    useFeedback.ts  Transient feedback badge state and timer
    useSelectedFields.ts  Field selection state and localStorage persistence
    useAlwaysOnTop.ts  Always-on-top state, Tauri sync, and persistence
    useFolderListing.ts  Sibling listing, navigation, folder watch, focus refresh
    useImageLoader.ts  Image bytes, preview URL, and metadata loading
    useImagePrefetch.ts  Prefetch previous/next sibling images
    useDragDrop.ts  Drag-drop registration and path validation
    useKeyboardNavigation.ts  Global arrow-key navigation
tests/
  *.test.ts     Bun tests for parsing, metadata cache, workflow copy, paths, and drop validation
src-tauri/
  src/lib.rs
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

### Sibling navigation

- Compute `dirname(path)` and list files with `readDir`.
- Filter extensions: `jpg jpeg png webp heic avif tif tiff` (case-insensitive).
- Sort with `localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })` so `img2` comes before `img10`.
- Store `files: string[]` and `index: number`.
- Keyboard: `ArrowLeft/ArrowUp` previous, `ArrowRight/ArrowDown` next; do not wrap past either end.
- Mouse wheel over the image area and bottom position area also navigates; wheel input is normalized by `deltaMode` and throttled per gesture so trackpad swipes do not jump multiple images.
- Register `keydown` on `window` once and remove it on unmount.
- Handle both `\` and `/` path separators (Windows/macOS/Linux); match paths exactly first, and accept a case-insensitive match only when unique.

### Preview

- Use `readFile(path)` to get `Uint8Array`, create a `Blob`, and display it via `URL.createObjectURL`; bytes are loaded through `lib/imageCache.ts`.
- Prefetch the previous and next sibling images (bytes plus metadata parsing warmup) through a 3-entry LRU cache; when a cached image and its metadata are ready, apply them synchronously to avoid loading flashes. Clear the cache on folder watch events.
- Revoke the previous URL with `URL.revokeObjectURL` when switching images.
- Fit with `object-fit: contain`.
- Pass the same bytes to metadata parsing to avoid reading the file again.

### Metadata

- Standard EXIF and ComfyUI field definitions live in `src/constants.ts`.
- ComfyUI parsing lives in `lib/comfy.ts`, supporting PNG `tEXt` and uncompressed `iTXt` chunks.
- `lib/modelInfo.ts` reads the PNG `prompt` chunk (API graph) for model info: `Model` (`ckpt_name`, `unet_name`, `gguf_name`), `CLIP` (`clip_name`, `clip_name1`–`clip_name3`), `VAE` (`vae_name`), and `LoRA` (`lora_name`, entries in `loras` JSON). Values are deduplicated, keep first-seen order, and are separated by newlines.
- `lib/metadata.ts` combines EXIF and ComfyUI metadata; parse once per image byte buffer and cache in a `WeakMap`, with selected keys only filtering display fields. PNG text chunks are cached for workflow copy.
- `Generation Parameters` is one selectable field; when selected it expands present fields in order: Steps, Sampler, Schedule Type, CFG Scale, Seed, Size, Model, CLIP, VAE, LoRA. Missing generation fields are omitted (no `—` placeholders). `Prompt` and `Negative Prompt` stay separate toggles.
- Steps, Sampler, Schedule Type, CFG Scale, Seed, and Size render as compact wrapping mini badges in one group after Prompt rows; clicking a badge copies its value. `Model`, `CLIP`, `VAE`, and `LoRA` render as standard rows with multiple values on separate lines. Prompt, Negative Prompt, EXIF, and Workflow Parse also keep standard rows.
- Legacy individual generation-field selections in `promp-t:fields` migrate once to `Generation Parameters`.
- Model info from the `prompt` chunk is not treated as saved `parameters` for the save-node hint.
- Missing selected EXIF / Prompt / Workflow fields display `—`; missing generation parameters are omitted.
- Selection is stored as `string[]` in `localStorage` under `promp-t:fields`.
- Formatting: `ExposureTime` as `1/250`, `FNumber` as `f/2.8`, `FocalLength` with `mm`.
- On parse failure show `No metadata`; preview still works.
- Test files live in `data/`.
- Copy metadata fields, filename, and directory path on click; `Copied` / `Failed` feedback uses the unified top-center badge.

### Feedback badge

- Show transient feedback in one badge at the top-center of the window; it disappears after 5 seconds.
- Covers unsupported file drops, copy success/failure (`Copied` / `Failed`), Always on top failures, and link-open failures (`Failed to open link`). New messages replace the old one and reset the timer.
- File-read failures stay inline in the panel (`Failed to read file: ...`) and are not shown through the badge.

### Layout, Settings and Always on top

- Use the same two-column layout before and after dropping an image.
- Empty preview area: app logo (`src/assets/logo-pt-128.png`), `promp-t`, and a one-line English description.
- The right panel is always rendered. The empty state shows only the drop instruction (`Drop an image here` + supported formats) and the expanded Settings section; Metadata title, save hint, Filename/Path, workflow copy row, and bottom position are hidden.
- Below 640px the panel stays a right-side translucent overlay in both empty and loaded states.
- The collapsible `Fields` section is renamed to `Settings` (UI label only). It is expanded in the empty state and collapsed by default after an image is loaded; the user can still toggle it.
- Inside Settings, `Always on top` sits above a `Fields` heading. Field toggles are grouped as `Parameter`, `Workflow`, and `General` with divider lines.
- Settings also includes an `About` section showing the app version, GitHub URL, and latest release URL; clicking the version row copies it, while the GitHub and latest release rows open in the default browser.
- Always on top uses `getCurrentWindow().setAlwaysOnTop` and persists in `localStorage` under `promp-t:always-on-top`; restore it on launch. On failure revert the checkbox and show an error badge.
- Field selection keeps using `fields.ts` and `localStorage` key `promp-t:fields`. Do not write setting files to disk.

### Copy workflow + prompts

- Add a clickable `Workflow + Prompt` row below Path in the file info section; show it only when the current image is a PNG with valid UI workflow JSON (a `workflow` chunk whose JSON contains a `nodes` array). Hide it in the empty state and for images without a UI workflow.
- Build the clipboard text on click from the current image bytes, independent of selected fields.
- Read only the PNG `workflow` chunk (UI graph); never build a workflow from the API `prompt` chunk.
- Read only `Prompt` / `Negative Prompt` from the `parameters` chunk.
- If `parameters` has no prompts, copy the original `workflow` string unchanged.
- Otherwise parse the workflow JSON, deep-copy it, and append a plain-text note node: `type: "Note"`, `title: "Prompt"`, `widgets_values: [plain text]`. Plain text is the positive prompt plus a `Negative Prompt:` section when present.
- Use `id = max(last_node_id, largest numeric root node id) + 1`, update `last_node_id`, and place the node right of or below the root-node bounding box without overlap. Preserve all existing nodes, links, groups, `definitions.subgraphs`, and `extra`.
- Keep the no-workflow result and `No Comfy workflow data` message as a defensive fallback if copy is invoked without valid UI workflow JSON.
- Never modify the PNG or any file on disk.

### Permissions (Tauri v2 capabilities)

- Enable `core:default`, `core:window:allow-set-title`, `core:window:allow-set-always-on-top`, `clipboard-manager:allow-write-text`, `fs:allow-read-file`, `fs:allow-read-dir`, `fs:allow-watch`, and a scoped `opener:allow-open-url` limited to the app repository and latest release URLs.
- Keep the static fs scope narrow; on drop, dynamically allow the dropped file's parent directory (non-recursive) on the Rust side.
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
bun run release        # Local release: sync versions, commit, push main + v* tag
```

- `scripts/next-version.ts` computes the next `YY.MM.N` from git tags and GitHub releases; `scripts/set-version.ts` writes it to the project files.
- `scripts/release.ts` (`bun run release`, supports `--dry-run` and `--version <version>`) fetches origin tags and GitHub releases, syncs version files, commits, and pushes `main` plus a `v<version>` tag to trigger `.github/workflows/release.yml`.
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
- [ ] Dragging a ComfyUI PNG shows Prompt, Steps, Sampler, CFG Scale, Seed, Size, and model info when the prompt chunk provides it.
- [ ] In a multi-image folder, arrow keys and mouse wheel navigate in natural filename order without wrapping.
- [ ] Toggling fields takes effect immediately and persists across restarts; legacy per-parameter selections migrate to `Generation Parameters`.
- [ ] Steps/Sampler/Schedule Type/CFG Scale/Seed/Size render as compact clickable mini badges; clicking a badge copies its value. Model/CLIP/VAE/LoRA render as standard rows with multiple values on separate lines, and Prompt/Negative Prompt/EXIF/Workflow Parse remain standard rows.
- [ ] Clicking metadata fields, filename, or directory path copies the value.
- [ ] Dropping an unsupported file or a directory shows a top-center error badge for 5 seconds and does not scan or switch folders.
- [ ] Before any image is dropped, the preview shows logo + name + tagline and the panel shows drop instructions + expanded Settings.
- [ ] Settings shows the app version, GitHub URL, and latest release URL; clicking Version copies it, while GitHub and latest release open in the default browser.
- [ ] Always on top toggles window topmost state and persists across restarts.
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

