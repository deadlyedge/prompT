# Mini EXIF Viewer

一个极简的本地图片 EXIF/Comfy info 查看器。拖入图片,显示预览和你关心的几个 EXIF 字段,
用 ←/→ 在同一文件夹内翻页。

- 技术栈:Tauri v2 + React + TypeScript + exifr
- 完全本地运行,不上传任何文件
- 不依赖 exiftool,使用系统 WebView 渲染,安装包很小

## 功能

- 拖入图片 → 显示预览 + 选定的 EXIF 字段
- ←/→ 方向键 → 按文件名(自然排序)切换同文件夹的上一张/下一张
- 可勾选要显示的 EXIF 字段,选择自动保存

支持格式:JPG、PNG、WebP、HEIC、AVIF、TIFF(能否读到 EXIF 取决于文件本身)。
不支持 RAW 和视频。

## 开发环境

- [Bun](https://bun.sh)(包管理与脚本运行)
- Rust(stable)
- 各平台的 Tauri 依赖,见 [Tauri 官方前置条件](https://v2.tauri.app/start/prerequisites/)
- Windows:WebView2(Win10/11 通常已自带)
- Linux:`webkit2gtk` 等系统库

## 开始

```bash
bun install
bun tauri dev
```

## 构建

```bash
bun tauri build
```

当前配置不生成安装程序,只输出单文件可执行程序:
`src-tauri/target/release/promp-t.exe`(Linux / macOS 为 `src-tauri/target/release/promp-t`)。

### 发布

推送 `v*` 标签(如 `v0.1.0`)会触发 `.github/workflows/release.yml`,
在 Windows / macOS / Ubuntu 上构建单文件可执行程序并上传到 GitHub Release 草稿。

产物体积记录(v0.1.0,Windows release):

| 平台 | 产物 | 大小 |
|---|---|---|
| Windows | `promp-t.exe` | 3.65 MiB(3,827,712 字节) |
| macOS | 待 GitHub Actions 构建后记录 | — |
| Linux | 待 GitHub Actions 构建后记录 | — |

## 使用

1. 启动应用,把一张图片拖进窗口。
2. 右侧(或下方)面板显示已勾选字段;点击"字段"可增减。
3. 按 `←` / `→` 浏览同文件夹内的其他图片;在图片区域或页码区域滚动鼠标滚轮也可翻页。
4. 点击元数据字段可复制其值。

## 项目结构
```
src/
App.tsx 状态、拖拽、键盘
lib/files.ts 同级目录列表与自然排序
lib/exif.ts 字段定义与 exifr 封装
components/ Preview / ExifPanel / DropZone
src-tauri/ Tauri 壳,几乎无自定义 Rust 代码
```


## 设计取舍

- 用 exifr 在前端解析,避免打包 exiftool,省去各平台二进制的维护。
- 拖拽使用 Tauri 的原生拖放事件以获取文件路径,这是实现"同文件夹翻页"的前提。
- 预览用 `readFile` 生成 Blob URL,无需配置 asset 协议。
- 刻意不做编辑、图库、RAW 支持,保持小而快。

## 已知限制

- 大图(几十 MB)会整文件读入内存。
- HEIC/AVIF 能否在预览中显示取决于系统 WebView 的解码支持。
- 有些平台或应用会在分享/压缩时抹掉 EXIF,此时只能显示"无 EXIF 数据"。

## 许可证

MIT