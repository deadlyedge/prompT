# AGENTS.md

This file is for AI coding agents. Read it before making changes.

## Project goal

A tiny local image metadata viewer (Tauri v2 + React + TypeScript) supporting standard EXIF and ComfyUI PNG metadata.

Core features:

1. Drag in an image file to view its preview and selected metadata fields.
2. Navigate between images in the same folder using arrow keys or the mouse wheel, in natural filename order.
3. Choose which metadata fields to display; selection is persisted locally.
4. Click a metadata field, filename, or directory path to copy its value.

## Non-goals (do not implement)

- No EXIF editing/writing.
- No thumbnail grid, gallery, zoom, rotation, or slideshow.
- No RAW/video support.
- No router, state management library, or UI component library.
- No cloud sync, telemetry, or auto-update.
- Do not add features that were not requested.

## Tech stack

- Tauri v2 (Rust side stays small: plugin registration and dynamic dropped-directory scope extension)
- React 19 / TypeScript / Vite
- Package manager and scripts: bun
- Standard EXIF parsing: `exifr` (frontend, no exiftool)
- ComfyUI PNG metadata parsing: in-house (`src/lib/comfy.ts`)
- Filesystem: `@tauri-apps/plugin-fs`
- Clipboard: `@tauri-apps/plugin-clipboard-manager`
- Drag-and-drop: `getCurrentWebview().onDragDropEvent` (`@tauri-apps/api/webview`)
- Styling: plain CSS (single `App.css`)
- Persistence: `localStorage`

## Directory structure

```
src/
  main.tsx
  App.tsx
  App.css
  lib/
    files.ts      Sibling listing, extension filtering, natural sorting
    exif.ts       Standard EXIF field definitions and exifr wrapper
    comfy.ts      ComfyUI PNG metadata parser
    comfyWorkflow.ts  Workflow/prompt graph text input extraction
    metadata.ts   EXIF + ComfyUI metadata orchestration
    fields.ts     Field selection persistence in localStorage
    clipboard.ts  Clipboard write wrapper
  components/
    DropZone.tsx
    Preview.tsx
    ExifPanel.tsx
src-tauri/
  src/lib.rs
  capabilities/default.json
  tauri.conf.json
```

## Key design

### Drag-and-drop and paths

- Use Tauri's `onDragDropEvent` (event type `drop`, payload contains `paths: string[]`).
- Do not use HTML5 `drop`, because it does not provide file paths needed for sibling navigation.
- Keep window `dragDropEnabled` at its default `true` in `tauri.conf.json`.
- Use only `paths[0]`; ignore unsupported image extensions.

### Sibling navigation

- Compute `dirname(path)` and list files with `readDir`.
- Filter extensions: `jpg jpeg png webp heic avif tif tiff` (case-insensitive).
- Sort with `localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })` so `img2` comes before `img10`.
- Store `files: string[]` and `index: number`.
- Keyboard: `ArrowLeft/ArrowUp` previous, `ArrowRight/ArrowDown` next; do not wrap past either end.
- Mouse wheel over the image area and bottom position area also navigates.
- Register `keydown` on `window` once and remove it on unmount.
- Handle both `\` and `/` path separators (Windows/macOS/Linux).

### Preview

- Use `readFile(path)` to get `Uint8Array`, create a `Blob`, and display it via `URL.createObjectURL`.
- Revoke the previous URL with `URL.revokeObjectURL` when switching images.
- Fit with `object-fit: contain`.
- Pass the same bytes to metadata parsing to avoid reading the file again.

### Metadata

- Standard EXIF field definitions live in `lib/exif.ts`.
- ComfyUI fields and parsing live in `lib/comfy.ts`, supporting PNG `tEXt` and uncompressed `iTXt` chunks.
- `lib/metadata.ts` combines EXIF and ComfyUI metadata.
- Missing fields display `—`.
- Selection is stored as `string[]` in `localStorage` under `exif-viewer:fields`.
- Formatting: `ExposureTime` as `1/250`, `FNumber` as `f/2.8`, `FocalLength` with `mm`.
- On parse failure show `No metadata`; preview still works.
- Test files live in `data/`.
- Copy metadata fields, filename, and directory path on click; show a `Copied` / `Failed` floating badge at the top-right of the EXIF panel.

### Permissions (Tauri v2 capabilities)

- Enable `core:default`, `core:window:allow-set-title`, `clipboard-manager:allow-write-text`, `fs:allow-read-file`, `fs:allow-read-dir`, `fs:allow-watch`.
- Keep the static fs scope narrow; on drop, dynamically allow the dropped file's parent directory (non-recursive) on the Rust side.
- Do not enable shell, http, or file-write permissions.

## Development commands

```bash
bun install
bun run tauri dev      # Start frontend + Tauri dev window
bun run tauri build    # Build standalone release executable
bun run dev            # Frontend-only dev server
bun run build          # Frontend build only
bunx tsc --noEmit      # TypeScript type check
bunx biome check src   # Code checks
```

## Code conventions

- TypeScript `strict: true`; do not use `any`.
- Function components + hooks; keep files reasonably short.
- Keep structure clear and modular for extension and optimization.
- Do not add dependencies unless necessary; explain reason and size impact when adding one.
- Comments explain “why”, not “what”.
- Error handling: show a short inline message on file-read failure; do not use dialogs.
- All UI text and prompts must be in English.
- Use `bun add` / `bun remove` for dependency changes.

## Acceptance criteria

- [ ] Dragging a JPG shows preview and selected fields.
- [ ] Dragging a ComfyUI PNG shows Prompt, Steps, Sampler, CFG Scale, Seed, Size, etc.
- [ ] In a multi-image folder, arrow keys and mouse wheel navigate in natural filename order without wrapping.
- [ ] Toggling fields takes effect immediately and persists across restarts.
- [ ] Clicking metadata fields, filename, or directory path copies the value.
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

