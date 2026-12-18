# promp-t

A tiny local viewer for image EXIF and ComfyUI metadata. Drop an image to see its preview and selected metadata fields, then browse sibling images in the same folder in natural filename order.

[中文文档](documents/README.zh-CN.md)

## Why this exists

When using ComfyUI or other image generation tools, people often enhance prompts with LLMs or prompt-enhancement tools. The enhanced prompt is frequently not saved with the final image, so the prompt and the generated result can drift apart.

I use ComfyUI's `basic_data_handling/save_IMAGE_to_file` node to save images with the final prompt preserved. Such PNG metadata is only partially supported by tools like QuickLook and is still cumbersome to inspect, so I built this small viewer. I hope it helps you too.

- Stack: Tauri v2 + React + TypeScript + exifr
- Fully local: no files are uploaded
- No exiftool dependency; renders with the system WebView; small single-file executable

## Features

- Drag an image in to view its preview and selected EXIF / ComfyUI metadata fields
- Reads ComfyUI PNG metadata: `Prompt`, `Negative Prompt`, `Steps`, `Sampler`, `Schedule Type`, `CFG Scale`, `Seed`, `Size`
- `←` / `↑` for previous image, `→` / `↓` for next image (natural filename order, no wrap-around)
- Mouse wheel over the image area or bottom position area also flips images
- Expandable `Fields` section in the panel; selections persist in `localStorage`
- Click any metadata field, filename, or directory path to copy it; a green `Copied` or red `Failed` badge appears in the top-right of the EXIF panel
- Shows the full filename and its directory path
- Supported formats: JPG, PNG, WebP, HEIC, AVIF, TIFF (metadata availability depends on the file)
- RAW images and videos are not supported

## Runtime dependencies

The release artifact is a standalone executable with the frontend and Rust code embedded. End users do **not** need Bun, Node.js, Rust, Python, exiftool, or network access.

| Platform | Runtime requirements |
|---|---|
| Windows | Windows 10/11 x64; Microsoft Edge WebView2 Runtime (usually preinstalled on Windows 11 and installed with Edge on Windows 10; install it manually if missing) |
| macOS | System WebKit (`WKWebView`); no extra runtime needed |
| Linux | WebKitGTK 4.1, GTK 3, librsvg2, and an X11 or Wayland session; on Debian/Ubuntu install `libwebkit2gtk-4.1-0 libgtk-3-0 librsvg2-2` |

Notes:

- Copying uses the OS clipboard, and files are read through Tauri's native filesystem APIs. No external service or CLI tool is required.
- Package names vary across Linux distributions (for example, Fedora uses `webkit2gtk4.1`, `gtk3`, `librsvg2`).
- HEIC / AVIF preview support depends on the system WebView's codecs.

## Development requirements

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

## Getting started

```bash
bun install
bun run tauri dev
```

Type-check or build only the frontend:

```bash
bunx tsc --noEmit
bun run build
```

## Build

```bash
bun run tauri build
```

The current configuration does not create installers; it only outputs a standalone executable:

- Windows: `src-tauri/target/release/promp-t.exe`
- macOS / Linux: `src-tauri/target/release/promp-t`

### Release

Pushing a `v*` tag (for example `v0.1.0`) triggers `.github/workflows/release.yml`, which builds standalone executables on Windows / macOS / Ubuntu and uploads them to a GitHub Release draft.

Recorded artifact size (v0.1.0, Windows release):

| Platform | Artifact | Size |
|---|---|---|
| Windows | `promp-t.exe` | 3.65 MiB (3,827,712 bytes) |
| macOS | To be recorded after GitHub Actions build | — |
| Linux | To be recorded after GitHub Actions build | — |

## Usage

1. Launch the app and drag an image into the window.
2. The right panel shows selected metadata fields; expand `Fields` at the bottom to choose fields.
3. Use the arrow keys, or the mouse wheel over the image / position area, to switch images in the same folder.
4. Click a metadata field, filename, or path to copy its value.

## Project structure

```
src/
  App.tsx              State, drag-and-drop, keyboard, wheel, field persistence
  App.css
  components/
    DropZone.tsx       Empty-state hint
    Preview.tsx        Image preview
    ExifPanel.tsx      Metadata display, copy, and field selection
  lib/
    files.ts           Sibling listing, extension filtering, natural sort
    exif.ts            Standard EXIF fields and exifr wrapper
    comfy.ts           ComfyUI PNG metadata parser
    metadata.ts        EXIF + ComfyUI metadata orchestration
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
- Native Tauri drag-and-drop events are used to obtain file paths, which is required for sibling navigation.
- Previews use `readFile` + Blob URLs, avoiding asset protocol configuration.
- The official `@tauri-apps/plugin-clipboard-manager` ensures consistent clipboard behavior across platform WebViews.
- Editing, galleries, and RAW support are intentionally omitted to keep the app small and fast.

## Known limitations

- Large images (tens of MB) are read into memory as a whole.
- HEIC / AVIF preview depends on system WebView decoding support.
- Compressed ComfyUI `iTXt` / `zTXt` text chunks are not supported yet.
- Some platforms or apps strip metadata when sharing or compressing images; the panel then shows `No metadata`.

## License

MIT

