# 青简

青简是一套中文办公套件，包含文档、表格和演示三个模块。网页版把文件保存在浏览器 IndexedDB 中；桌面版用 Tauri 封装同一套界面，并把文件写到本机应用数据目录。

这是独立设计的产品，与任何商业办公软件无品牌或界面上的关联。

## 功能

- 首页：新建文档 / 表格 / 演示，打开、列出和删除最近文件
- 文档：标题、加粗、斜体、下划线、列表、对齐、表格、图片、撤销与重做；导入导出 `.docx`
- 表格：单元格编辑、基础格式，以及 `SUM`、`AVERAGE`、`MIN`、`MAX`、`COUNT`、`IF` 和单元格引用；导入导出 `.xlsx`
- 演示：新建、复制、排序、删除幻灯片，文本框与基本形状，放映模式；导入导出 `.pptx`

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

## 说明

- 无需登录
- 网页版数据只存在当前浏览器
- 桌面版数据写在本机，首页会显示保存目录
- `.docx` 导入依赖 Mammoth，复杂排版可能被简化
- `.pptx` 导入会提取幻灯片中的文本和基本形状，动画、母版和精细样式不会完整还原
