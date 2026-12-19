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

- **ComfyUI prompt viewer** — read the saved `Prompt`, `Negative Prompt`, `Steps`, `Sampler`, `Schedule Type`, `CFG Scale`, `Seed`, and `Size`.
- **Workflow text inspector** — parse the PNG `workflow` / `prompt` chunks and list every text input widget by node name.
- **PNG metadata viewer** — inspect ComfyUI `parameters`, `workflow`, and `prompt` chunks locally.
- **EXIF viewer** — check camera, lens, exposure, date, GPS, and software fields.
- **Prompt copy helper** — click any metadata field, filename, or folder path to copy it.

## Features

### ComfyUI metadata

- Reads A1111-style ComfyUI `parameters` from PNG `tEXt` and uncompressed `iTXt` chunks: `Prompt`, `Negative Prompt`, `Steps`, `Sampler`, `Schedule Type`, `CFG Scale`, `Seed`, `Size`.
- **Workflow Parse** field (enabled by default): extracts text inputs from the `workflow` (UI graph) or `prompt` (API graph) chunk and lists each one by node name — for example `Prompt #34`, `System Prompt #35`, `StringFormat #36`.
  - Supports `widgets_values_named`, older positional `widgets_values`, and subgraph definitions.
  - Skips muted/bypassed nodes, linked widget values (already overridden by a connection), Markdown notes, and JSON-style configuration strings.
  - UTF-8 aware decoding (with Latin-1 fallback) for Chinese and other non-ASCII prompts.
- If a PNG has workflow data but no saved `parameters`, the panel shows a hint recommending ComfyUI's `basic_data_handling/save_IMAGE_to_file` node instead of a wall of empty fields.
- Toggle fields in the collapsible **Fields** section; selections persist in `localStorage`.

### Image browsing and preview

- Drag an image into the window to show a fitted preview and metadata for the same file.
- Navigate siblings in the same folder in natural filename order (`img2` comes before `img10`):
  - `←` / `↑` previous image, `→` / `↓` next image (no wrap-around).
  - Mouse wheel over the image area or the bottom position indicator also navigates.
- Folder watch: adding, deleting, or renaming images in the open folder refreshes the list automatically. The current image stays selected when possible; if it was deleted, the next image is selected (or the previous one at the end).
- Responsive narrow layout: below 640px the metadata panel becomes a translucent overlay on the right while the preview fills the window and stays left-aligned.

### Copy, formats and privacy

- Click any metadata field, filename, or directory path to copy it; a `Copied` / `Failed` badge appears at the top-right of the panel.
- Supported formats: JPG, PNG, WebP, HEIC, AVIF, TIFF (metadata and preview availability depend on the file and system codecs).
- RAW images and videos are not supported.
- Everything runs locally through Tauri's native filesystem and clipboard APIs. No telemetry, no network calls, no cloud sync.
- Small single-file executable; the Windows release is about 3.7 MiB.

## Metadata fields

### ComfyUI fields

| Field | Source |
|---|---|
| Prompt, Negative Prompt, Steps, Sampler, Schedule Type, CFG Scale, Seed, Size | ComfyUI `parameters` text |
| Workflow Parse | Text input widgets from the `workflow` / `prompt` PNG chunks, listed by node name |

### EXIF fields

`Make`, `Model`, `Lens Model`, `Focal Length` (mm), `F Number` (f/), `Exposure Time` (1/250), `ISO`, `Date Taken`, `Exposure Compensation`, `Flash`, `White Balance`, `Image Width`, `Exif Image Width`, `Exif Image Height`, `GPS Latitude`, `GPS Longitude`, `Software`.

Missing fields display `—`; a PNG with no readable metadata shows `No metadata` without breaking the preview.

## Usage

1. Launch promp-t.
2. Drag an image into the window.
3. Read the metadata in the right panel; expand **Fields** at the bottom to choose fields.
4. Use arrow keys or the mouse wheel to browse sibling images in the same folder.
5. Click a metadata field, filename, or folder path to copy its value.

| Action | Shortcut / gesture |
|---|---|
| Previous image | `←` / `↑` or wheel up |
| Next image | `→` / `↓` or wheel down |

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
Drag the PNG into promp-t. If the image was saved with `parameters` metadata, the Prompt field appears immediately. Otherwise make sure **Workflow Parse** is enabled in **Fields** — it lists the text inputs stored in the workflow chunk by node name.

**Why does a ComfyUI PNG show no Prompt or parameters?**
The default ComfyUI save node does not write A1111-style `parameters`. Save images with ComfyUI's `basic_data_handling/save_IMAGE_to_file` node to keep the optimized prompt, sampler, seed, and size in the PNG. promp-t shows a hint when parameter metadata is missing.

**Why can Workflow Parse show a different prompt than the final image?**
Workflow Parse lists the text input widgets actually stored in the PNG. Prompts generated at runtime by an LLM node and never written back to a text widget cannot be recovered from the workflow graph.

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

Type-check, lint, or build only the frontend:

```bash
bunx tsc --noEmit
bunx biome check src
bun run build
```

### Build

```bash
bun run tauri build
```

The current configuration does not create installers; it only outputs a standalone executable:

- Windows: `src-tauri/target/release/promp-t.exe`
- macOS / Linux: `src-tauri/target/release/promp-t`

### Release

`.github/workflows/release.yml` builds standalone executables on Windows / macOS / Ubuntu and uploads them to a GitHub Release draft.

There are two ways to trigger a release:

1. **Manual with automatic versioning** — open **Actions → Release → Run workflow** on `main` and leave the version input empty. The workflow auto-generates a calendar version `YY.MM.N` (for example `v26.12.1`), where `N` increments from the highest existing `vYY.MM.*` tag in the current month. You can also type a version such as `26.12.2` to override it. The format is valid SemVer and works directly with Cargo and Tauri; the build updates `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and `src-tauri/Cargo.lock`. Release assets include the version, for example `promp-t-26.12.1-windows-x64.exe`.
2. **Tag push** — push a tag, and the tag name becomes the release version:

   ```bash
   git tag -a v0.2.0 -m "promp-t v0.2.0"
   git push origin v0.2.0
   ```

Recorded artifact size (v0.1.0, Windows release):

| Platform | Artifact | Size |
|---|---|---|
| Windows | `promp-t.exe` | 3.65 MiB (3,829,760 bytes) |
| macOS | To be recorded after GitHub Actions build | — |
| Linux | To be recorded after GitHub Actions build | — |

## Project structure

```
src/
  App.tsx              State, drag-and-drop, keyboard, wheel, folder watch, field persistence
  App.css
  components/
    DropZone.tsx       Empty-state hint
    Preview.tsx        Image preview
    ExifPanel.tsx      Metadata display, copy, field selection, save-node hint
  lib/
    files.ts           Sibling listing, extension filtering, natural sort, listing reconciliation
    exif.ts            Standard EXIF fields and exifr wrapper
    comfy.ts           ComfyUI PNG text chunk reader and parameters parser
    comfyWorkflow.ts   Workflow/prompt graph text input extraction
    metadata.ts        EXIF + ComfyUI metadata orchestration and display fields
    fields.ts          Field selection persistence in localStorage
    clipboard.ts       Clipboard write wrapper
src-tauri/
  src/lib.rs           Plugin registration and dropped-directory scope extension
  capabilities/default.json
  tauri.conf.json
```

## Design trade-offs

- Standard EXIF is parsed on the frontend with exifr, avoiding a bundled exiftool binary on every platform.
- ComfyUI PNG `parameters` text chunks are parsed in-house; `tEXt` and uncompressed `iTXt` chunks are supported.
- Workflow Parse lives in a separate module (`comfyWorkflow.ts`) that reads `workflow` and `prompt` graphs and exposes text input widgets as optional fields.
- Folder changes are detected with Tauri's filesystem watcher and reconciled against the current selection; window focus acts as a refresh fallback.
- Native Tauri drag-and-drop events are used to obtain file paths, which is required for sibling navigation.
- Previews use `readFile` + Blob URLs, avoiding asset protocol configuration.
- The official `@tauri-apps/plugin-clipboard-manager` ensures consistent clipboard behavior across platform WebViews.
- Editing, galleries, and RAW support are intentionally omitted to keep the app small and fast.

## Known limitations

- Large images (tens of MB) are read into memory as a whole.
- HEIC / AVIF preview depends on system WebView decoding support.
- Compressed ComfyUI `iTXt` / `zTXt` text chunks are not supported yet.
- Workflow Parse lists stored text widgets; prompts generated dynamically by LLM nodes and never saved as widget values cannot be recovered.
- Some platforms or apps strip metadata when sharing or compressing images; the panel then shows `No metadata`.

## License

MIT

If promp-t saves you time, a ⭐ on GitHub helps other ComfyUI and AI-art users find it.

