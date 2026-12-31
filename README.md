# 青简 Qingjian

青简是一款小巧、简洁、无广告的中文办公套件。写文档、算表格、做演示，读 PDF、看图片、记 Markdown，都可以在一个应用里完成。无需登录，支持多种常用格式。

## 下载 Windows 版 · 1.0.1

适用于 **Windows x64**，以下两个安装包任选其一：

- [下载 EXE 安装程序（推荐）](https://github.com/hbwsmile/office-simple/releases/download/v1.0.1/Qingjian_1.0.1_x64-setup.exe) · 双击运行，按向导安装。
- [下载 MSI 安装包](https://github.com/hbwsmile/office-simple/releases/download/v1.0.1/Qingjian_1.0.1_x64_en-US.msi) · 适合使用 Windows Installer 部署。

运行需要 **Microsoft Edge WebView2 运行时**。如果电脑上没有，请从 [微软官网下载 WebView2](https://developer.microsoft.com/microsoft-edge/webview2/#download-section)。本版修复了高 DPI 屏幕上 PDF 右侧内容可能被裁切的问题。

[阅读使用手册](docs/使用手册.md) · [查看版本发布页](https://github.com/hbwsmile/office-simple/releases/tag/v1.0.1)

## 打开与保存

> **重要文件请先备份。** 从资源管理器打开 Office 或文本文件时，青简可能在打开时就写回原文件。复杂排版、动画等可能丢失，XLSX 只读取第一张工作表。想保留原件，请从首页新建空白文档、表格或演示，再点「导入」；文本请从首页点「打开文本」。

安装后，右键单击文件副本 →「打开方式」→「选择其他应用」→ **Qingjian（青简）**。选择「始终」后，就能双击打开同类文件。也可以在 Windows「设置 → 应用 → 默认应用」中按扩展名设置。

桌面版将文件保存在首页显示的本机目录，使用 `.qj` 格式。编辑器顶部若显示「保存到」，请核对写回路径。网页版数据只存在当前浏览器的 IndexedDB 中。分享文档、表格或演示时，使用编辑器的「导出」按钮。

## 支持的格式

| 类型 | 格式 | 常用操作 |
| --- | --- | --- |
| 文档 | DOCX | 编辑正文和标题、插入表格和图片、导入导出 |
| 表格 | XLSX | 设置单元格格式、使用 SUM 和 IF 等公式、导入导出 |
| 演示 | PPTX | 排列幻灯片、添加文本和形状、连续滚动或逐页放映、导入导出 |
| 文本 | MD、TXT、LOG、CSV、JSON、XML、YML、YAML、INI、CFG | 纯文本编辑，Markdown 可简单预览 |
| 阅读 | PDF、PNG、JPG、JPEG、GIF、WebP、BMP | 只读查看和缩放，PDF 支持连续滚动 |

## 从源码运行

### 网页版

```bash
npm ci
npm run dev
```

浏览器打开提示的本地地址。生产构建：

```bash
npm run build
npm run preview
```

### 桌面版

需要 Rust 和当前系统的 Tauri 依赖（Linux 上是 WebKitGTK 4.1 等）。

```bash
npm ci
npm run desktop:dev
```

打包：

```bash
npm run desktop:build
```

Linux 构建产物在 `src-tauri/target/release/` 和 `src-tauri/target/release/bundle/`。Windows 安装包需要在 Windows 上安装 Visual Studio Build Tools 与 WebView2 后再执行同一条打包命令。

## 许可证

青简采用 [Apache License 2.0](LICENSE) 许可。
