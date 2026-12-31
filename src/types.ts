export type FileKind = 'writer' | 'sheet' | 'slides' | 'pdf' | 'image' | 'text'

export type WriterDoc = {
  html: string
}

export type CellAlign = 'left' | 'center' | 'right'

export type SheetCell = {
  raw: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  align?: CellAlign
  fill?: string
  color?: string
}

export type SheetDoc = {
  rows: number
  cols: number
  cells: Record<string, SheetCell>
}

export type SlideElKind = 'text' | 'rect' | 'ellipse' | 'triangle'

export type SlideEl = {
  id: string
  kind: SlideElKind
  x: number
  y: number
  w: number
  h: number
  text: string
  fill: string
  color: string
  fontSize: number
  bold: boolean
  align: CellAlign
}

export type Slide = {
  id: string
  background: string
  elements: SlideEl[]
}

export type SlidesDoc = {
  slides: Slide[]
}

export type ViewerDoc = {
  dataUrl: string
  mime: string
}

export type TextEncoding = 'utf-8' | 'utf-8-bom' | 'gb18030'

export type TextDoc = {
  text: string
  encoding: TextEncoding
}

export type SourceFormat =
  | 'qj'
  | 'docx'
  | 'xlsx'
  | 'pptx'
  | 'pdf'
  | 'png'
  | 'jpg'
  | 'jpeg'
  | 'gif'
  | 'webp'
  | 'bmp'
  | 'md'
  | 'txt'
  | 'log'
  | 'csv'
  | 'json'
  | 'xml'
  | 'yml'
  | 'yaml'
  | 'ini'
  | 'cfg'

export type OfficeFile = {
  id: string
  kind: FileKind
  title: string
  createdAt: number
  updatedAt: number
  writer?: WriterDoc
  sheet?: SheetDoc
  slides?: SlidesDoc
  viewer?: ViewerDoc
  textDoc?: TextDoc
  sourcePath?: string
  sourceFormat?: SourceFormat
}

export const KIND_LABEL: Record<FileKind, string> = {
  writer: '文档',
  sheet: '表格',
  slides: '演示',
  pdf: 'PDF',
  image: '图片',
  text: '文本',
}

export const IMAGE_FORMATS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'] as const

export type ImageFormat = (typeof IMAGE_FORMATS)[number]

export const TEXT_FORMATS = ['md', 'txt', 'log', 'csv', 'json', 'xml', 'yml', 'yaml', 'ini', 'cfg'] as const

export type TextFormat = (typeof TEXT_FORMATS)[number]
