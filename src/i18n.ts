import type { FileKind } from './types.ts'

export type Lang = 'en' | 'zh'

const STORAGE_KEY = 'qingjian.uiLang'

const en = {
  'app.name': 'Qingjian',
  'app.nativeName': 'Qingjian',
  'home.intro.desktop': 'Write documents, build spreadsheets, and make presentations. You can also view PDFs and images, and edit text files. Files stay on this computer after you close the app. You can also double-click .docx, .xlsx, .pptx, .pdf, image, text, or .qj files to open them.',
  'home.intro.android': 'Files are saved automatically inside the app. Export a copy to save it somewhere else.',
  'home.intro.web': 'Write documents, build spreadsheets, and make presentations. You can also view PDFs and images, and edit text files. Files stay in this browser after you refresh.',
  'home.storage.android': 'Saved automatically in the app',
  'home.storage.desktop': 'Saved automatically on this computer',
  'home.storage.web': 'Saved automatically in this browser',
  'home.storagePath': 'Local folder: {path}',
  'home.newWriter': 'New document',
  'home.newWriterHint': 'Headings, body text, lists, tables, and images',
  'home.newSheet': 'New spreadsheet',
  'home.newSheetHint': 'Cells, formatting, and common formulas',
  'home.newSlides': 'New presentation',
  'home.newSlidesHint': 'Slides, text boxes, shapes, and slideshow',
  'home.openPdf': 'Open PDF',
  'home.openPdfHint': 'Scroll to read, and zoom as needed',
  'home.openImage': 'Open image',
  'home.openImageHint': 'PNG, JPG, GIF, WebP, BMP',
  'home.openText': 'Open text',
  'home.openTextHint': 'MD, TXT, LOG, CSV, JSON, and more',
  'home.openOffice': 'Open Office file',
  'home.setDefault': 'Set as default open method',
  'home.setDefaultHint': 'Register every format Qingjian supports, and make Qingjian the default opener where Windows allows it',
  'home.recent': 'Recent files',
  'home.fileCount': '{count} files',
  'home.empty': 'No files yet. After you create or open a file, you can continue editing or viewing it here.',
  'home.delete': 'Delete',
  'home.deleteConfirm': 'Delete “{title}”? This cannot be undone.',
  'home.assocWorking': 'Registering file associations…',
  'home.assocFailed': 'Could not set the default open method',
  'home.openOfficeFailed': 'Could not open the file. Choose a valid DOCX, XLSX, or PPTX file.',
  'home.openFailed': 'Could not open the file',
  'about.open': 'About',
  'about.title': 'About',
  'about.product': 'Product name',
  'about.version': 'Version',
  'about.back': 'Back to home',
  'lang.switch': 'Language',
  'lang.en': 'English',
  'lang.zh': '中文',
  'tabs.openFiles': 'Open files',
  'tabs.home': 'Home',
  'tabs.homeTitle': 'Return home to open other files',
  'tabs.close': 'Close tab',
  'tabs.closeNamed': 'Close tab: {title}',
  'kind.writer': 'Document',
  'kind.sheet': 'Spreadsheet',
  'kind.slides': 'Slides',
  'kind.pdf': 'PDF',
  'kind.image': 'Image',
  'kind.text': 'Text',
  'untitled.writer': 'Untitled document',
  'untitled.sheet': 'Untitled spreadsheet',
  'untitled.slides': 'Untitled presentation',
  'untitled.pdf': 'Untitled PDF',
  'untitled.text': 'Untitled text',
  'untitled.image': 'Untitled image',
  'untitled.generic': 'Untitled',
  'editor.back': 'Back',
  'editor.save': 'Save',
  'editor.saved': 'Saved',
  'editor.saving': 'Saving…',
  'editor.saveFailed': 'Save failed',
  'editor.unsaved': 'Unsaved',
  'editor.importDocx': 'Import .docx',
  'editor.exportDocx': 'Export .docx',
  'editor.importXlsx': 'Import .xlsx',
  'editor.exportXlsx': 'Export .xlsx',
  'editor.importPptx': 'Import .pptx',
  'editor.exportPptx': 'Export .pptx',
  'editor.exportText': 'Export text',
  'editor.preview': 'Preview',
  'editor.edit': 'Edit',
  'editor.present': 'Present',
  'editor.undo': 'Undo',
  'editor.redo': 'Redo',
  'editor.body': 'Body',
  'editor.heading': 'Heading {level}',
  'editor.bold': 'Bold',
  'editor.italic': 'Italic',
  'editor.underline': 'Underline',
  'editor.bullets': 'Bullets',
  'editor.numbers': 'Numbering',
  'editor.alignLeft': 'Align left',
  'editor.alignCenter': 'Center',
  'editor.alignRight': 'Align right',
  'editor.insertTable': 'Insert table',
  'editor.insertImage': 'Insert image',
  'editor.fill': 'Fill',
  'editor.fontColor': 'Text',
  'editor.background': 'Background',
  'editor.clearFormat': 'Clear formatting',
  'editor.formulaPlaceholder': 'Enter a value or formula, for example =SUM(A1:A3)',
  'editor.addSlide': 'New slide',
  'editor.dupSlide': 'Duplicate',
  'editor.moveUp': 'Move up',
  'editor.moveDown': 'Move down',
  'editor.delSlide': 'Delete slide',
  'editor.textBox': 'Text box',
  'editor.rect': 'Rectangle',
  'editor.ellipse': 'Ellipse',
  'editor.triangle': 'Triangle',
  'editor.delEl': 'Delete object',
  'editor.presentHint': 'Arrow keys turn pages, Esc exits',
  'editor.prevPage': 'Previous',
  'editor.nextPage': 'Next',
  'editor.exitPresent': 'Exit',
  'editor.blankSlide': 'Blank slide',
  'editor.outlineEmpty': 'No headings yet. Select a paragraph and apply Heading 1 or another heading style in the toolbar to build an outline.',
  'editor.imageAlt': 'Illustration',
  'slide.clickTitle': 'Click to add a title',
  'slide.clickSubtitle': 'Click to add a subtitle',
  'slide.doubleClick': 'Double-click to edit text',
  'outline.toggle': 'Outline',
  'outline.panel': 'Document outline',
  'outline.collapse': 'Collapse outline',
  'outline.page': 'Page',
  'outline.jump': 'Go',
  'outline.pages': '/ {count} pages',
  'viewer.pdfNote': 'View only. PDFs cannot be edited.',
  'viewer.imageNote': 'View only. Images cannot be edited.',
  'viewer.readOnly': 'Read-only',
  'viewer.pageCount': '{count} pages',
  'viewer.zoomOut': 'Zoom out',
  'viewer.zoomIn': 'Zoom in',
  'viewer.fitWidth': 'Fit width',
  'viewer.fitWindow': 'Fit window',
  'viewer.actualSize': 'Actual size',
  'viewer.openingPdf': 'Opening PDF…',
  'viewer.openingImage': 'Opening image…',
  'viewer.source': 'Source: {path}',
  'viewer.saveTo': 'Save to: {path}',
  'viewer.readingBookmarks': 'Reading bookmarks…',
  'viewer.bookmarkMissing': 'Could not find that bookmark',
  'viewer.pageMissing': 'Could not find that page',
  'viewer.bookmarkJumpFailed': 'Could not jump to this bookmark. Enter a page number instead.',
  'viewer.untitledBookmark': 'Untitled bookmark',
  'viewer.noBookmarks': 'This PDF has no bookmarks. Enter a page number to jump.',
  'viewer.bookmarksFailed': 'Could not read bookmarks. Enter a page number to jump.',
  'viewer.pageFailed': 'Could not display the page',
  'viewer.pdfMissing': 'Could not find PDF content',
  'viewer.pdfFailed': 'Could not open this PDF',
  'viewer.imageMissing': 'Could not find image content',
  'viewer.imageFailed': 'Could not open this image',
  'open.progress': 'Opening file',
  'open.opening': 'Opening “{name}”…',
  'open.switching': 'Switching to “{name}”…',
  'open.reading': 'Reading “{name}”…',
  'open.loading': 'Loading “{name}”…',
  'open.unsupported': 'This file type cannot be opened',
  'open.needOffice': 'Choose a DOCX, XLSX, or PPTX file',
  'dialog.saveFailedKeep': 'Save failed. The current edits were kept. Check storage space or file permissions and try again.',
  'dialog.readFailed': 'Could not read the file. Try again later.',
  'dialog.exportFailed': 'Export failed. Check the save location and available space.',
  'assoc.allDefault': 'Qingjian is now the default open method for every supported format: {exts}.',
  'assoc.registered': 'Registered every format Qingjian supports.',
  'assoc.noneDefault': 'No format currently uses Qingjian as the default open method.',
  'assoc.becameDefault': 'Already default: {exts}.',
  'assoc.needsConfirm': 'Still need confirmation in Windows: {exts}.',
  'assoc.openedSettings': 'Opened the Windows default-apps page. Choose Qingjian and confirm these formats.',
  'assoc.openSettingsHint': 'Open Windows Settings → Apps → Default apps and choose Qingjian for the formats above.',
  'error.missingRoot': 'Could not find the app root',
  'error.invalidId': 'Invalid file id',
  'error.missingOpen': 'Could not find the file to open',
  'error.missingId': 'Missing file id',
  'error.writeOpenedOnly': 'Only the file opened in this session can be written back',
  'error.windowsOnly': 'This feature is only available in the Windows desktop app',
} as const

const zh: Record<keyof typeof en, string> = {
  'app.name': '青简',
  'app.nativeName': '青简',
  'home.intro.desktop': '写文档、做表格、编演示，也可查看 PDF 和图片，并编辑文本文件。文件保存在这台电脑上，关闭后再打开仍在。也可双击 .docx、.xlsx、.pptx、.pdf、图片、文本或 .qj 文件打开。',
  'home.intro.android': '文件自动保存在本机应用内。导出副本可保存到其他位置。',
  'home.intro.web': '写文档、做表格、编演示，也可查看 PDF 和图片，并编辑文本文件。文件保存在这台浏览器里，刷新后仍在。',
  'home.storage.android': '自动保存在本机应用内',
  'home.storage.desktop': '自动保存在本机',
  'home.storage.web': '自动保存在此浏览器',
  'home.storagePath': '本机目录：{path}',
  'home.newWriter': '新建文档',
  'home.newWriterHint': '标题、正文、列表、表格与图片',
  'home.newSheet': '新建表格',
  'home.newSheetHint': '单元格、格式与常用公式',
  'home.newSlides': '新建演示',
  'home.newSlidesHint': '幻灯片、文本框、形状与放映',
  'home.openPdf': '打开 PDF',
  'home.openPdfHint': '向下滚动查看，可缩放',
  'home.openImage': '打开图片',
  'home.openImageHint': 'PNG、JPG、GIF、WebP、BMP',
  'home.openText': '打开文本',
  'home.openTextHint': 'MD、TXT、LOG、CSV、JSON 等',
  'home.openOffice': '打开 Office 文件',
  'home.setDefault': '设为默认打开方式',
  'home.setDefaultHint': '注册青简支持的全部格式，并在 Windows 允许时设为默认打开',
  'home.recent': '最近文件',
  'home.fileCount': '{count} 个',
  'home.empty': '还没有文件。新建或打开文件后，就能在这里继续编辑或查看。',
  'home.delete': '删除',
  'home.deleteConfirm': '删除「{title}」？此操作不能撤销。',
  'home.assocWorking': '正在注册文件关联…',
  'home.assocFailed': '无法设置默认打开方式',
  'home.openOfficeFailed': '无法打开文件，请选择有效的 DOCX、XLSX 或 PPTX 文件。',
  'home.openFailed': '无法打开文件',
  'about.open': '关于',
  'about.title': '关于',
  'about.product': '产品名称',
  'about.version': '版本',
  'about.back': '返回首页',
  'lang.switch': '语言',
  'lang.en': 'English',
  'lang.zh': '中文',
  'tabs.openFiles': '已打开的文件',
  'tabs.home': '首页',
  'tabs.homeTitle': '回到首页，打开其他文件',
  'tabs.close': '关闭标签',
  'tabs.closeNamed': '关闭标签：{title}',
  'kind.writer': '文档',
  'kind.sheet': '表格',
  'kind.slides': '演示',
  'kind.pdf': 'PDF',
  'kind.image': '图片',
  'kind.text': '文本',
  'untitled.writer': '未命名文档',
  'untitled.sheet': '未命名表格',
  'untitled.slides': '未命名演示',
  'untitled.pdf': '未命名 PDF',
  'untitled.text': '未命名文本',
  'untitled.image': '未命名图片',
  'untitled.generic': '未命名',
  'editor.back': '返回',
  'editor.save': '保存',
  'editor.saved': '已保存',
  'editor.saving': '保存中…',
  'editor.saveFailed': '保存失败',
  'editor.unsaved': '未保存',
  'editor.importDocx': '导入 .docx',
  'editor.exportDocx': '导出 .docx',
  'editor.importXlsx': '导入 .xlsx',
  'editor.exportXlsx': '导出 .xlsx',
  'editor.importPptx': '导入 .pptx',
  'editor.exportPptx': '导出 .pptx',
  'editor.exportText': '导出文本',
  'editor.preview': '预览',
  'editor.edit': '编辑',
  'editor.present': '放映',
  'editor.undo': '撤销',
  'editor.redo': '重做',
  'editor.body': '正文',
  'editor.heading': '标题 {level}',
  'editor.bold': '加粗',
  'editor.italic': '斜体',
  'editor.underline': '下划线',
  'editor.bullets': '项目符号',
  'editor.numbers': '编号',
  'editor.alignLeft': '左对齐',
  'editor.alignCenter': '居中',
  'editor.alignRight': '右对齐',
  'editor.insertTable': '插入表格',
  'editor.insertImage': '插入图片',
  'editor.fill': '填充',
  'editor.fontColor': '文字',
  'editor.background': '背景',
  'editor.clearFormat': '清除格式',
  'editor.formulaPlaceholder': '输入内容或公式，例如 =SUM(A1:A3)',
  'editor.addSlide': '新建幻灯片',
  'editor.dupSlide': '复制',
  'editor.moveUp': '上移',
  'editor.moveDown': '下移',
  'editor.delSlide': '删除幻灯片',
  'editor.textBox': '文本框',
  'editor.rect': '矩形',
  'editor.ellipse': '椭圆',
  'editor.triangle': '三角形',
  'editor.delEl': '删除对象',
  'editor.presentHint': '方向键翻页，Esc 退出',
  'editor.prevPage': '上一页',
  'editor.nextPage': '下一页',
  'editor.exitPresent': '退出',
  'editor.blankSlide': '空白幻灯片',
  'editor.outlineEmpty': '暂无标题。选中段落，在工具栏中设置“标题 1”等样式，即可生成目录。',
  'editor.imageAlt': '插图',
  'slide.clickTitle': '单击此处添加标题',
  'slide.clickSubtitle': '单击此处添加副标题',
  'slide.doubleClick': '双击编辑文字',
  'outline.toggle': '目录',
  'outline.panel': '目录大纲',
  'outline.collapse': '收起目录',
  'outline.page': '页码',
  'outline.jump': '跳转',
  'outline.pages': '/ {count} 页',
  'viewer.pdfNote': '仅查看，不能编辑 PDF',
  'viewer.imageNote': '仅查看，不能编辑图片',
  'viewer.readOnly': '只读',
  'viewer.pageCount': '共 {count} 页',
  'viewer.zoomOut': '缩小',
  'viewer.zoomIn': '放大',
  'viewer.fitWidth': '适应宽度',
  'viewer.fitWindow': '适应窗口',
  'viewer.actualSize': '实际大小',
  'viewer.openingPdf': '正在打开 PDF…',
  'viewer.openingImage': '正在打开图片…',
  'viewer.source': '来源：{path}',
  'viewer.saveTo': '保存到：{path}',
  'viewer.readingBookmarks': '正在读取书签…',
  'viewer.bookmarkMissing': '找不到书签',
  'viewer.pageMissing': '找不到页面',
  'viewer.bookmarkJumpFailed': '无法定位此书签，请输入页码跳转。',
  'viewer.untitledBookmark': '未命名书签',
  'viewer.noBookmarks': '此 PDF 没有书签，可输入页码跳转。',
  'viewer.bookmarksFailed': '无法读取书签，可输入页码跳转。',
  'viewer.pageFailed': '无法显示页面',
  'viewer.pdfMissing': '找不到 PDF 内容',
  'viewer.pdfFailed': '无法打开这个 PDF',
  'viewer.imageMissing': '找不到图片内容',
  'viewer.imageFailed': '无法打开这张图片',
  'open.progress': '正在打开文件',
  'open.opening': '正在打开「{name}」，请稍候…',
  'open.switching': '正在切换到「{name}」…',
  'open.reading': '正在读取「{name}」…',
  'open.loading': '正在加载「{name}」…',
  'open.unsupported': '不支持打开这种文件',
  'open.needOffice': '请选择 DOCX、XLSX 或 PPTX 文件',
  'dialog.saveFailedKeep': '保存失败，已保留当前编辑。请检查存储空间或文件权限后重试。',
  'dialog.readFailed': '无法读取文件，请稍后重试。',
  'dialog.exportFailed': '导出失败，请检查保存位置和可用空间。',
  'assoc.allDefault': '已将青简设为全部支持格式的默认打开方式：{exts}。',
  'assoc.registered': '已注册青简支持的全部格式。',
  'assoc.noneDefault': '当前还没有格式把青简作为默认打开方式。',
  'assoc.becameDefault': '已设为默认打开：{exts}。',
  'assoc.needsConfirm': '仍需在 Windows 中确认：{exts}。',
  'assoc.openedSettings': '已打开 Windows 默认应用页面，请选择 Qingjian（青简）并确认这些格式。',
  'assoc.openSettingsHint': '请打开 Windows「设置 → 应用 → 默认应用」，为上述格式选择 Qingjian（青简）。',
  'error.missingRoot': '找不到应用根节点',
  'error.invalidId': '无效的文件编号',
  'error.missingOpen': '找不到要打开的文件',
  'error.missingId': '缺少文件编号',
  'error.writeOpenedOnly': '只能写回本次打开的文件',
  'error.windowsOnly': '此功能仅支持 Windows 桌面版',
}

export type MessageKey = keyof typeof en

const catalogs: Record<Lang, Record<MessageKey, string>> = { en, zh }

const errorAliases: Record<string, MessageKey> = {
  '找不到应用根节点': 'error.missingRoot',
  'Could not find the app root': 'error.missingRoot',
  '无效的文件编号': 'error.invalidId',
  'Invalid file id': 'error.invalidId',
  '找不到要打开的文件': 'error.missingOpen',
  'Could not find the file to open': 'error.missingOpen',
  '不支持打开这种文件': 'open.unsupported',
  'This file type cannot be opened': 'open.unsupported',
  '请选择 DOCX、XLSX 或 PPTX 文件': 'open.needOffice',
  'Choose a DOCX, XLSX, or PPTX file': 'open.needOffice',
  '缺少文件编号': 'error.missingId',
  'Missing file id': 'error.missingId',
  '只能写回本次打开的文件': 'error.writeOpenedOnly',
  'Only the file opened in this session can be written back': 'error.writeOpenedOnly',
  '此功能仅支持 Windows 桌面版': 'error.windowsOnly',
  'This feature is only available in the Windows desktop app': 'error.windowsOnly',
}

function readStoredLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'zh' || stored === 'en') return stored
  } catch {
    // Ignore storage access errors and keep the default language.
  }
  return 'en'
}

let lang: Lang = typeof localStorage === 'undefined' ? 'en' : readStoredLang()

export function currentLang(): Lang {
  return lang
}

export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  let text = catalogs[lang][key] ?? catalogs.en[key] ?? key
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value))
    }
  }
  return text
}

export function kindLabel(kind: FileKind): string {
  return t(`kind.${kind}`)
}

export function untitledTitle(kind: FileKind): string {
  return t(`untitled.${kind}`)
}

export function localizeError(message: string): string {
  const key = errorAliases[message]
  return key ? t(key) : message
}

export function joinExtensions(exts: string[]): string {
  return lang === 'zh' ? exts.join('、') : exts.join(', ')
}

export function formatAssocResult(result: {
  becameDefault: string[]
  needsConfirmation: string[]
  openedSettings: boolean
}): string {
  if (!result.needsConfirmation.length) {
    return t('assoc.allDefault', { exts: joinExtensions(result.becameDefault) })
  }
  const parts = [t('assoc.registered')]
  parts.push(result.becameDefault.length
    ? t('assoc.becameDefault', { exts: joinExtensions(result.becameDefault) })
    : t('assoc.noneDefault'))
  parts.push(t('assoc.needsConfirm', { exts: joinExtensions(result.needsConfirmation) }))
  parts.push(result.openedSettings ? t('assoc.openedSettings') : t('assoc.openSettingsHint'))
  return parts.join(lang === 'zh' ? '' : ' ')
}

export function applyDocumentLanguage(): void {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  document.title = t('app.name')
  const description = document.querySelector('meta[name="description"]')
  if (description) {
    description.setAttribute('content', lang === 'zh'
      ? '青简：在浏览器里写文档、做表格、编演示，查看 PDF 和图片，并编辑文本文件。'
      : 'Qingjian: write documents, build spreadsheets, make presentations, view PDFs and images, and edit text files.')
  }
}

export async function syncNativeWindowTitle(): Promise<void> {
  const { isNativeApp } = await import('./desktop.ts')
  if (!isNativeApp()) return
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window')
    await getCurrentWindow().setTitle(t('app.name'))
  } catch {
    // The webview title still updates even if the native window title cannot.
  }
}

export function setLang(next: Lang): void {
  lang = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // Keep the in-memory choice if storage is unavailable.
  }
  applyDocumentLanguage()
}

export function langSwitchHtml(): string {
  return `
    <div class="lang-switch" role="group" aria-label="${t('lang.switch')}">
      <button type="button" data-lang="en" aria-pressed="${lang === 'en'}">${t('lang.en')}</button>
      <button type="button" data-lang="zh" aria-pressed="${lang === 'zh'}">${t('lang.zh')}</button>
    </div>`
}

export function chromeControlsHtml(): string {
  return `
    <div class="chrome-controls">
      ${langSwitchHtml()}
      <button type="button" class="chrome-about" data-open-about>${t('about.open')}</button>
    </div>`
}

export function bindChromeControls(
  root: ParentNode,
  handlers: { onAbout: () => void; onLang: (lang: Lang) => void },
): void {
  root.querySelector('[data-open-about]')?.addEventListener('click', () => handlers.onAbout())
  root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.lang
      if (next === 'en' || next === 'zh') handlers.onLang(next)
    })
  })
}

export type AppInfo = {
  name: string
  version: string
}

export async function loadAppInfo(): Promise<AppInfo> {
  const { desktopInvoke, isNativeApp } = await import('./desktop.ts')
  if (isNativeApp()) {
    try {
      return await desktopInvoke<AppInfo>('app_info')
    } catch {
      // Fall through to the bundled web version if the native command is unavailable.
    }
  }
  return {
    name: 'Qingjian',
    version: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.1',
  }
}

applyDocumentLanguage()
