# 青简 Qingjian

[English](README.md) | **简体中文**

**就改一个错别字，还得先找回密码？**

用青简，打开文档就能改。免费，无需登录，没有广告。

青简在你的设备上本地运行。文档留在你的设备上，青简不会把文档上传到云端。文件由你掌控。代码完全开源，无后门，采用 Apache License 2.0，你可以自行查看。

离开会还有五分钟，客户发来了新报价。核对 PDF 里的单价，改好预算表，再把新数字填进汇报幻灯片。三件事，在青简里就能做完。

青简支持编辑 DOCX、XLSX、PPTX 和纯文本，也能查看 PDF 和图片。

[下载青简，把时间留给正事。](https://github.com/hbwsmile/office-simple/releases/latest)

青简是一款小巧、简洁、无广告的中文办公套件。写文档、算表格、做演示，读 PDF、看图片、记 Markdown，都可以在一个应用里完成。无需登录，支持多种常用格式。

## 下载 Windows 版 · 1.0.5

适用于 **Windows x64**，以下两个安装包任选其一：

- [下载 EXE 安装程序（推荐）](https://github.com/hbwsmile/office-simple/releases/download/v1.0.5/Qingjian_1.0.5_x64-setup.exe) · 双击运行，按向导安装。
- [下载 MSI 安装包](https://github.com/hbwsmile/office-simple/releases/download/v1.0.5/Qingjian_1.0.5_x64_en-US.msi) · 适合使用 Windows Installer 部署。

运行需要 **Microsoft Edge WebView2 运行时**。如果电脑上没有，请从 [微软官网下载 WebView2](https://developer.microsoft.com/microsoft-edge/webview2/#download-section)。本版可将青简注册为受支持文件的默认打开方式，并增加了关于页以及英文、中文菜单。

[阅读使用手册](docs/使用手册.md) · [查看版本发布页](https://github.com/hbwsmile/office-simple/releases/tag/v1.0.5)

## Android 手机

青简使用 Tauri 2 的 Android 目标，和网页、桌面版共用中文编辑器。请使用较新的 Android 系统 WebView。下方调试包构建命令面向 ARM64 手机，最低安装版本为 Android 7.0（API 24）；旧版 WebView 可能不支持部分功能。

- 首页可直接打开 DOCX、XLSX、PPTX，也可以新建文档、表格或演示，或打开文本、PDF 和图片。
- 左右滑动工具栏查看更多操作。表格中轻点选中单元格，再点一次或点公式栏输入；演示中可拖动对象、拖动角点缩放，放映时可点按翻页和退出。
- 「保存」和自动保存都将副本写入手机的青简应用目录，不覆盖导入的原件。使用「导出」在系统文件选择器中另存 Office 文件或文本。PDF 和图片仅供查看。清除应用数据或卸载前，请先导出需要保留的文件。

## 打开与保存

> **重要文件请先备份。** 从资源管理器打开 Office 或文本文件时，青简可能在打开时就写回原文件。复杂排版、动画等可能丢失，XLSX 只读取第一张工作表。想保留原件，请从首页新建空白文档、表格或演示，再点「导入」；文本请从首页点「打开文本」。

安装后，右键单击文件副本 →「打开方式」→「选择其他应用」→ **Qingjian（青简）**。选择「始终」后，就能双击打开同类文件。也可以在 Windows「设置 → 应用 → 默认应用」中按扩展名设置。

在 Windows 桌面版首页点「设为默认打开方式」。青简会注册它能打开的全部格式：DOCX、XLSX、PPTX、MD、TXT、LOG、CSV、JSON、XML、YML、YAML、INI、CFG、PDF、PNG、JPG、JPEG、GIF、WEBP、BMP，以及 `.qj`。系统允许时，青简也会成为这些扩展名的默认打开方式。Windows 10 常常不允许程序静默更改默认应用；这时青简仍会完成系统允许的注册，然后打开青简的 Windows 默认应用页面。首页会列出已经生效的扩展名，以及仍需确认的扩展名。安装程序也会注册这些扩展名，方便全新安装后关联。如果 Windows 仍要求确认，安装完成并不表示青简已经是默认打开方式。

## 语言与关于

界面默认使用英文。首页、关于页和文件标签栏上都有 **English** 与 **中文** 切换，可更换菜单、对话框和默认打开操作。青简会记住这次选择。你在文档里输入的内容保持原样。

点「关于」可查看产品名称，以及当前应用构建中的版本号。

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

## 青简 Windows 性能实测

测量日期：2027-01-01。全部数字来自本机实测或 GitHub 发布页上的安装包体积，没有估算值。

### 结论

在这台电脑上，当前构建的青简安装包很小，冷启动到首页大约 1.1 秒，空闲时 CPU 接近 0。同一次测试里，它打开了 sample docx、sample xlsx、sample pptx、sample pdf 和 sample txt。空闲内存大约 452 MB，高于本机 LibreOffice Writer，低于本机 WPS。Microsoft Office 未安装，因此没有它的运行数字。

### 测试对象

| 项目 | 实测值 |
| --- | --- |
| 程序体积 | 9,670,656 字节（9.22 MiB） |
| 程序文件版本 / 产品版本 | 1.0.1 / 1.0.1 |
| 程序产品名 | Qingjian |
| Tauri 配置版本 | 1.0.1（`productName`: Qingjian） |
| 源码位置 | 分支 `cursor/open-file-progress-3f5e`，提交 `b812206` |
| NSIS 安装包 | `Qingjian_1.0.1_x64-setup.exe`，2,886,535 字节（2.75 MiB），文件版本 1.0.1 |
| MSI 安装包 | `Qingjian_1.0.1_x64_en-US.msi`，3,842,048 字节（3.66 MiB） |

程序 SHA-256：`B7E02CD5D8631CF07DC5C19FC23CEC404120381370227EEE3B751EE2489B79B1`  
NSIS SHA-256：`A397C6DBEC1E2B0FCFC3B36FAB66C0AC3BC94FC772DA56F41343402504010701`  
MSI SHA-256：`F03C6EF93161C43E192A905ADD5C5460C6F33417BF4BFD22BBA8BD6038140A17`

本机已安装的青简体积同为 9,670,656 字节，但哈希与上述当前构建不同。本次运行测量只用当前构建的程序。

GitHub 发布页上的体积是**发布体积**，不是这次的运行测量：

| 发布资源 | 发布体积 |
| --- | --- |
| v1.0.2 `Qingjian_1.0.2_x64-setup.exe` | 4,623,516 字节（4.41 MiB） |
| v1.0.2 `Qingjian_1.0.2_x64_en-US.msi` | 6,627,328 字节（6.32 MiB） |
| v1.0.1 `Qingjian_1.0.1_x64-setup.exe` | 2,840,328 字节（2.71 MiB） |
| v1.0.1 `Qingjian_1.0.1_x64_en-US.msi` | 3,801,088 字节（3.63 MiB） |

当前本机构建的 1.0.1 NSIS 为 2,886,535 字节，MSI 为 3,842,048 字节。

### 测试机器

| 项目 | 实测值 |
| --- | --- |
| 系统 | Windows 10 家庭版 10.0.18362 64 位 |
| CPU | AMD Ryzen 7 PRO 4750U，8 核 16 线程 |
| 内存 | 16,114,076 KB 可见内存（约 15.4 GiB） |
| WebView2 | 159.0.4402.78 |

本机已安装并可按同样方法测量的办公软件：

- LibreOffice 26.8.3.1，安装目录约 706,096,686 字节（673.4 MiB）
- WPS Office 12.1.0.30321，安装目录约 1,503,436,219 字节（1,433.8 MiB）

Microsoft Office：未找到 Word / Excel / PowerPoint 可执行文件。本机 Microsoft Office 目录下只有空的 `Office` 目录。因此没有 Microsoft Office 的启动、内存或打开时间。

### 方法

1. 只打开副本。报告里用 sample docx / xlsx / pptx / pdf / txt 称呼这些副本，不引用正文、单元格、幻灯片文字或能识别来源的路径。
2. 冷启动：先确认目标进程不在运行，再启动程序。青简记录两段时间：窗口变为可见，以及首页出现“新建文档”。LibreOffice Writer 与 WPS 记录主窗口标题出现可用界面的时间。青简 7 次，另外两个软件各 5 次，取中位数。
3. 空闲：首页或空白文档出现后再等 6 秒，记录工作集；随后连续采样 8 秒 CPU。青简统计自身进程树，包含其 WebView2 子进程。LibreOffice 统计 `soffice` / `soffice.bin` 等进程。WPS 统计 `wps` / `et` / `wpp` / `wpspdf` 等相关进程。
4. 打开文件：青简先启动到首页，再把副本路径交给已运行实例，计时到界面出现保存路径，或 PDF 页数就绪。LibreOffice 与 WPS 从进程启动计时到窗口标题出现对应 sample 文件名。每种格式 3 次，取中位数。
5. 打开用的副本体积：sample docx 612,563 字节，sample xlsx 64,603 字节，sample pptx 137,178 字节，sample pdf 774,560 字节，sample txt 6,962 字节。
6. 另有一份 81,747 字节的 sample xlsx 在青简中打开失败，单独记录，不计入上面的成功打开中位数。

### 实测表

#### 体积

| 项目 | 青简当前构建 | LibreOffice | WPS |
| --- | --- | --- | --- |
| 推荐安装包 | NSIS 2,886,535 字节 | 本次未测安装包 | 本次未测安装包 |
| 另一安装包 | MSI 3,842,048 字节 | — | — |
| 主程序 | 9,670,656 字节 | `soffice.bin` 2,731,352 字节 | `wps.exe` 1,328,632 字节 |
| 已安装目录 | 本机已装青简目录 9,753,281 字节 | 706,096,686 字节 | 1,503,436,219 字节 |

LibreOffice 与 WPS 的主程序体积小于青简主程序，但它们的完整安装目录大得多。安装目录体积是磁盘占用，不是启动速度。

#### 冷启动与空闲

| 指标 | 青简 | LibreOffice Writer | WPS |
| --- | --- | --- | --- |
| 窗口可见中位数 | 19 ms（7 次：32, 19, 20, 18, 19, 18, 21） | — | — |
| 可用界面中位数 | 首页 1,104 ms（7 次：1210, 1100, 1104, 1101, 1121, 1112, 1085） | 1,281 ms（5 次：1316, 1235, 1244, 1281, 1284） | 959 ms（5 次：1173, 991, 952, 959, 931） |
| 空闲工作集中位数 | 452.1 MB | 258.5 MB | 621.7 MB |
| 空闲专用内存中位数 | 308.2 MB | 190.2 MB | 337.8 MB |
| 空闲 CPU 中位数（单核口径） | 0.20% | 0% | 11.13% |
| 空闲 CPU 中位数（整机 16 线程口径） | 0.012% | 0% | 首次 4.822%，其后约 0.6%–0.7% |

青简窗口会先出现，首页内容大约再过 1 秒才就绪。用户能开始操作的时间应按首页就绪计算。

WPS 第一次空闲采样单核口径为 77.15%，后 4 次在 9.38%–11.52%。这是当时测到的值，包含 WPS 后台活动。

#### 打开 sample 文件

青简打开时间从“首页已就绪”算起。LibreOffice 与 WPS 从进程启动算起，因此包含各自的启动时间。

| 文件 | 青简打开中位数 | 青简打开后工作集中位数 | LibreOffice 打开中位数 | LibreOffice 打开后工作集中位数 | WPS 打开中位数 | WPS 打开后工作集中位数 |
| --- | --- | --- | --- | --- | --- | --- |
| sample docx | 738 ms（786, 720, 738） | 560.0 MB | 1,818 ms（1818, 1828, 1809） | 341.6 MB | 646 ms（658, 646, 618） | 785.1 MB |
| sample xlsx | 530 ms（523, 530, 540） | 501.7 MB | 1,642 ms（4335, 1642, 1614） | 276.5 MB | 755 ms（765, 749, 755） | 704.8 MB |
| sample pptx | 308 ms（289, 308, 318） | 486.5 MB | 1,276 ms（1585, 1276, 1253） | 215.1 MB | 742 ms（952, 736, 742） | 755.1 MB |
| sample pdf | 405 ms（404, 407, 405） | 640.5 MB | 2,781 ms（3260, 2781, 2693） | 330.2 MB | 820 ms（991, 820, 801） | 796.9 MB |
| sample txt | 255 ms（255, 261, 245） | 473.1 MB | 1,328 ms（1405, 1328, 1328） | 285.0 MB | 2,477 ms（2477, 2503, 2439） | 797.5 MB |

WPS 打开 sample txt 时先弹出打开方式选择框。第一次自动检测没有处理该对话框，3 次都在 45 秒超时。随后按同一文件重测：选中第一项并确认打开，窗口标题出现 sample txt。上表 WPS txt 使用重测的 3 次成功结果。

另一份 81,747 字节的 sample xlsx：

| 软件 | 结果 |
| --- | --- |
| 青简 | 失败。约 356 ms 后界面报错，未能进入表格 |
| LibreOffice Calc | 成功，1,364 ms |
| WPS 表格 | 成功，883 ms |

### 这些数字对普通用户意味着什么

- 下载：当前 NSIS 安装包约 2.75 MiB，MSI 约 3.66 MiB。相对本机已安装的 LibreOffice、WPS 目录，青简安装后占用的磁盘也小。
- 启动：点开青简后，大约 1.1 秒可以看到首页并开始新建或打开文件。窗口本身出现得更早，但那时首页还没准备好。
- 空闲：首页放着不动时，CPU 几乎不转。工作集约 452 MB，打开 sample pdf 后升到约 641 MB。这台 16 GB 内存的电脑可以同时开着它，但它并不是几十 MB 级别的进程。
- 打开：本次 5 类 sample 文件在青简里都在 1 秒内打开。日常短文档、表格、演示、PDF 和文本，等待时间短。
- 能力边界：青简能完成上述打开，但不是所有 xlsx 都能打开。本次有一份真实表格在青简中失败，LibreOffice 和 WPS 能打开同一份副本。

### 测试限制

- 只在这一台 Windows 10 电脑上测过，不能直接代表其他机器。
- 冷启动是“进程未运行后再启动”。多次重复后磁盘缓存已热，第一次青简首页就绪为 1,210 ms，中位数为 1,104 ms。
- 青简依赖本机已安装的 WebView2。未计入首次安装 WebView2 的时间和体积。
- 青简打开时间从首页已就绪算起；LibreOffice 与 WPS 的打开时间包含启动。两列不能直接当成同一种“双击文件”耗时。
- 内存用工作集，不同软件的进程模型不同。青简含 WebView2 子进程；WPS 含多个后台进程。
- 样本是少量副本，不是大型文件压力测试，也不是兼容性全检。
- 从资源管理器路径打开时，青简可能写回副本。本次只打开副本，原始文件哈希在测试后保持不变。
- Microsoft Office 未安装，没有对照数字。
- v1.0.2 安装包体积来自 GitHub 发布页，不是本机重新下载后的运行测量。
- 未改产品代码，未发布新版本，未把任何打开过的文件提交或上传到 GitHub。

## 许可证

青简采用 [Apache License 2.0](LICENSE) 许可。
