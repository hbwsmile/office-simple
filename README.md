# 青简

青简是一套中文办公套件，包含文档、表格和演示三个模块，并可以查看 PDF 和常见图片，以及编辑常见文本文件。网页版把文件保存在浏览器 IndexedDB 中；桌面版用 Tauri 封装同一套界面，并把文件写到本机应用数据目录。

这是独立设计的产品，与任何商业办公软件无品牌或界面上的关联。

## 功能

- 首页：新建文档 / 表格 / 演示，打开 PDF、图片和文本，列出和删除最近文件
- 文档：标题、加粗、斜体、下划线、列表、对齐、表格、图片、撤销与重做；导入导出 `.docx`。正文是一整页连续编辑
- 表格：单元格编辑、基础格式，以及 `SUM`、`AVERAGE`、`MIN`、`MAX`、`COUNT`、`IF` 和单元格引用；导入导出 `.xlsx`
- 演示：新建、复制、排序、删除幻灯片，文本框与基本形状，放映模式；导入导出 `.pptx`。普通查看时幻灯片纵向排列，向下滚动即可看到下一张；放映仍是全屏逐页
- PDF：多页排成一列，向下滚动即可看到下一页，可缩放。不能编辑 PDF 内容
- 图片：查看 `.png`、`.jpg`、`.jpeg`、`.gif`、`.webp`、`.bmp`，可缩放。不能在查看器里编辑图片
- 文本：打开并编辑 `.md`、`.txt`、`.log`、`.csv`、`.json`、`.xml`、`.yml`、`.yaml`、`.ini`、`.cfg`。Markdown 按文本编辑，也可切换简单预览。保存会写回原文件

## 网页版

```bash
npm install
npm run dev
```

浏览器打开提示的本地地址。生产构建：

```bash
npm run build
npm run preview
```

## 桌面版

需要 Rust、以及当前系统的 Tauri 依赖（Linux 上是 WebKitGTK 4.1 等）。

```bash
npm install
npm run desktop:dev
```

打包：

```bash
npm run desktop:build
```

Linux 构建产物在 `src-tauri/target/release/` 和 `src-tauri/target/release/bundle/`。Windows 安装包需要在 Windows 上安装 Visual Studio Build Tools 与 WebView2 后再执行同一条打包命令。

Windows 安装包会把青简登记为 `.docx`、`.xlsx`、`.pptx`、`.qj`、`.pdf`、`.png`、`.jpg`、`.jpeg`、`.gif`、`.webp`、`.bmp`，以及 `.md`、`.txt`、`.log`、`.csv`、`.json`、`.xml`、`.yml`、`.yaml`、`.ini`、`.cfg` 的可用打开方式，并出现在“打开方式”和默认应用列表中。安装程序不会在用户不知情时抢走已有的默认应用。若 Windows 已经把这些类型交给其他软件，需要在“打开方式”或“设置 → 应用 → 默认应用”里选择青简。`.qj` 是青简自己的保存格式，安装后可以由青简直接打开。

从资源管理器打开的 Office 文件和文本文件，保存时会写回原文件。`.docx` / `.pptx` 的导入导出仍可能简化复杂排版，写回后以青简能保存的内容为准。编辑器顶部会显示当前写回路径。PDF 和图片只供查看，不会写回原文件。

## 说明

- 无需登录
- 网页版数据只存在当前浏览器
- 桌面版数据写在本机，首页会显示保存目录
- 桌面版内部文件使用 `.qj` 扩展名，并继续读取旧的 `.qj.json`
- `.docx` 导入依赖 Mammoth，复杂排版可能被简化
- `.pptx` 导入会提取幻灯片中的文本和基本形状，动画、母版和精细样式不会完整还原
