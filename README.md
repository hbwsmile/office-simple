# 青简 Qingjian

青简是一款小巧、简洁、无广告的中文办公套件。写文档、算表格、做演示，读 PDF、看图片、记 Markdown，都可以在一个应用里完成。无需登录，支持多种常用格式。

## 下载 Windows 版 · 1.0.3

适用于 **Windows x64**，以下两个安装包任选其一：

- [下载 EXE 安装程序（推荐）](https://github.com/hbwsmile/office-simple/releases/download/v1.0.3/Qingjian_1.0.3_x64-setup.exe) · 双击运行，按向导安装。
- [下载 MSI 安装包](https://github.com/hbwsmile/office-simple/releases/download/v1.0.3/Qingjian_1.0.3_x64_en-US.msi) · 适合使用 Windows Installer 部署。

运行需要 **Microsoft Edge WebView2 运行时**。如果电脑上没有，请从 [微软官网下载 WebView2](https://developer.microsoft.com/microsoft-edge/webview2/#download-section)。本版在打开文件时显示「正在打开文件」进度提示：桌面版从资源管理器或命令行打开时可见，Android 从首页打开文件时同样可见。

[阅读使用手册](docs/使用手册.md) · [查看版本发布页](https://github.com/hbwsmile/office-simple/releases/tag/v1.0.3)

## Windows 性能实测

以下数字来自 2027-01-01 在一台 Windows 10 电脑上的实测，没有估算值。

- **安装包**：实测 NSIS 安装包 2,886,535 字节（约 2.75 MiB），MSI 3,842,048 字节（约 3.66 MiB）。本机已安装的 LibreOffice 目录约 673.4 MiB，WPS 目录约 1,433.8 MiB。
- **冷启动**：进程未运行时再启动，青简首页就绪中位数 1,104 ms（约 1.1 秒）。同机 LibreOffice Writer 可用界面中位数 1,281 ms，WPS 959 ms。窗口会先出现，首页大约再过 1 秒才就绪。
- **空闲**：首页就绪后再等 6 秒。青简空闲 CPU 中位数 0.20%（单核口径），工作集 452.1 MB。LibreOffice Writer 空闲 CPU 为 0%，工作集 258.5 MB。WPS 空闲 CPU 中位数 11.13%（单核口径），工作集 621.7 MB。青简内存含 WebView2 子进程。
- **打开**：青简从首页已就绪算起，打开文档、表格、演示、PDF 和文本的中位数分别为 738 ms、530 ms、308 ms、405 ms、255 ms。LibreOffice / WPS 从进程启动计时，对应中位数为文档 1,818 / 646 ms、表格 1,642 / 755 ms、演示 1,276 / 742 ms、PDF 2,781 / 820 ms、文本 1,328 / 2,477 ms。两列计时起点不同，不能直接当成同一种双击打开耗时。

限制：只在这一台电脑上测过。本机未安装 Microsoft Office，因此没有它的对照数字。另有一份表格样本在青简中打开失败，LibreOffice 和 WPS 能打开同一份副本。

## Android 手机

青简使用 Tauri 2 的 Android 目标，和网页、桌面版共用中文编辑器。请使用较新的 Android 系统 WebView。下方调试包构建命令面向 ARM64 手机，最低安装版本为 Android 7.0（API 24）；旧版 WebView 可能不支持部分功能。

- 首页可直接打开 DOCX、XLSX、PPTX，也可以新建文档、表格或演示，或打开文本、PDF 和图片。
- 左右滑动工具栏查看更多操作。表格中轻点选中单元格，再点一次或点公式栏输入；演示中可拖动对象、拖动角点缩放，放映时可点按翻页和退出。
- 「保存」和自动保存都将副本写入手机的青简应用目录，不覆盖导入的原件。使用「导出」在系统文件选择器中另存 Office 文件或文本。PDF 和图片仅供查看。清除应用数据或卸载前，请先导出需要保留的文件。

## 打开与保存

> **重要文件请先备份。** 从资源管理器打开 Office 或文本文件时，青简可能在打开时就写回原文件。复杂排版、动画等可能丢失，XLSX 只读取第一张工作表。想保留原件，请从首页新建空白文档、表格或演示，再点「导入」；文本请从首页点「打开文本」。

安装后，右键单击文件副本 →「打开方式」→「选择其他应用」→ **Qingjian（青简）**。选择「始终」后，就能双击打开同类文件。也可以在 Windows「设置 → 应用 → 默认应用」中按扩展名设置。

桌面版将文件保存在首页显示的本机目录，使用 `.qj` 格式。编辑器顶部若显示「保存到」，请核对写回路径。网页版数据只存在当前浏览器的 IndexedDB 中。分享文档、表格或演示时，使用编辑器的「导出」按钮。

## 文件标签、目录与图片操作（当前源码版）

- 点顶部「首页」继续打开其他文件，点标签切换，点「×」关闭标签，不会删除文件。切换或关闭前会先保存编辑，保存失败时保留当前页面。标签列表仅在本次运行期间保留。
- 点「目录」展开或收起大纲。Word 文档使用「标题 1」至「标题 6」生成目录；PDF 显示内嵌书签，也能输入页码跳转。点选条目即可定位，手机上目录会自动收起。
- 查看图片时，滚动鼠标滚轮可围绕指针缩放，按住左键拖动可平移。手机上用工具栏缩放，放大后滑动查看；点「适应窗口」恢复全图。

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

### Android 调试包

安装 Node.js、Rust stable、JDK 21 和 Android SDK 命令行工具。设置 `JAVA_HOME`、`ANDROID_HOME`，将 SDK 的 `cmdline-tools/latest/bin` 和 `platform-tools` 添加到 `PATH`。仓库已包含 Android 工程，无需重新初始化。以下为 Linux 示例：

```bash
sdkmanager "platform-tools" "platforms;android-37.0" "build-tools;37.0.0" "ndk;28.2.13676358"
export NDK_HOME="$ANDROID_HOME/ndk/28.2.13676358"
rustup target add aarch64-linux-android
npm ci
npm run android:debug
```

生成 `src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`（仅含 `arm64-v8a`，使用 Android 调试证书，不是正式发行包）。连接已允许 USB 调试的手机后，可使用 `adb install -r` 安装该文件，或用 `npm run android:dev` 联调。

### 浏览器回归检查

执行 `npx playwright install chromium` 后运行 `npm test`，或通过 `CHROME_PATH` 指定本地 Chrome。完整测试会构建一次，依次检查手机布局与 Office 导入导出、文件切换与保存、Word/PDF 目录、图片滚轮缩放和拖动，以及模拟的 Android 和 Windows 通信。仅运行手机基础检查可用 `npm run test:phone`，指定 `PHONE_SHOTS` 可保存该套件的截图。系统文件选择器与软键盘仍需真机验证。

## 许可证

青简采用 [Apache License 2.0](LICENSE) 许可。
