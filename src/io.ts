import {
  AlignmentType,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import mammoth from 'mammoth'
import PptxGenJS from 'pptxgenjs'
import { addrOf, evaluateWorkbook, parseAddr } from './formula.ts'
import { uid } from './ids.ts'
import { sanitizeHtml } from './sanitize.ts'
import type { SheetDoc, Slide, SlideEl, SlidesDoc, WriterDoc } from './types.ts'

function headingOf(tag: string): (typeof HeadingLevel)[keyof typeof HeadingLevel] | undefined {
  if (tag === 'H1') return HeadingLevel.HEADING_1
  if (tag === 'H2') return HeadingLevel.HEADING_2
  if (tag === 'H3') return HeadingLevel.HEADING_3
  if (tag === 'H4') return HeadingLevel.HEADING_4
  if (tag === 'H5') return HeadingLevel.HEADING_5
  if (tag === 'H6') return HeadingLevel.HEADING_6
  return undefined
}

function alignOf(el: HTMLElement): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const align = (el.style.textAlign || el.getAttribute('align') || '').toLowerCase()
  if (align === 'center') return AlignmentType.CENTER
  if (align === 'right') return AlignmentType.RIGHT
  if (align === 'justify') return AlignmentType.BOTH
  if (align === 'left') return AlignmentType.LEFT
  return undefined
}

async function imageRunFromSrc(src: string): Promise<ImageRun | null> {
  try {
    const res = await fetch(src)
    const buf = new Uint8Array(await res.arrayBuffer())
    const type = src.includes('image/png') || src.endsWith('.png') ? 'png' : 'jpg'
    return new ImageRun({
      data: buf,
      transformation: { width: 420, height: 260 },
      type,
    })
  } catch {
    return null
  }
}

async function runsFrom(node: Node, marks: { bold?: boolean; italics?: boolean; underline?: boolean }): Promise<(TextRun | ImageRun)[]> {
  const out: (TextRun | ImageRun)[] = []
  for (const child of [...node.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent ?? ''
      if (text) {
        out.push(
          new TextRun({
            text,
            bold: marks.bold,
            italics: marks.italics,
            underline: marks.underline ? {} : undefined,
          }),
        )
      }
      continue
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue
    const el = child as HTMLElement
    if (el.tagName === 'BR') {
      out.push(new TextRun({ break: 1 }))
      continue
    }
    if (el.tagName === 'IMG') {
      const src = el.getAttribute('src')
      if (src) {
        const img = await imageRunFromSrc(src)
        if (img) out.push(img)
      }
      continue
    }
    const next = {
      bold: marks.bold || el.tagName === 'STRONG' || el.tagName === 'B',
      italics: marks.italics || el.tagName === 'EM' || el.tagName === 'I',
      underline: marks.underline || el.tagName === 'U',
    }
    out.push(...(await runsFrom(el, next)))
  }
  return out
}

async function blocksFrom(root: HTMLElement): Promise<(Paragraph | Table)[]> {
  const blocks: (Paragraph | Table)[] = []
  for (const child of [...root.childNodes]) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent?.trim()
      if (text) blocks.push(new Paragraph({ children: [new TextRun(text)] }))
      continue
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue
    const el = child as HTMLElement
    if (el.tagName === 'UL' || el.tagName === 'OL') {
      for (const li of [...el.querySelectorAll(':scope > li')]) {
        blocks.push(
          new Paragraph({
            children: await runsFrom(li, {}),
            bullet: el.tagName === 'UL' ? { level: 0 } : undefined,
            numbering: el.tagName === 'OL' ? { reference: 'num', level: 0 } : undefined,
          }),
        )
      }
      continue
    }
    if (el.tagName === 'TABLE') {
      const rows: TableRow[] = []
      for (const tr of [...el.querySelectorAll('tr')]) {
        const cells: TableCell[] = []
        for (const td of [...tr.children]) {
          cells.push(
            new TableCell({
              width: { size: 2400, type: WidthType.DXA },
              children: [new Paragraph({ children: await runsFrom(td, {}) })],
            }),
          )
        }
        if (cells.length) rows.push(new TableRow({ children: cells }))
      }
      if (rows.length) {
        blocks.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows,
          }),
        )
      }
      continue
    }
    if (el.tagName === 'IMG') {
      const src = el.getAttribute('src')
      const img = src ? await imageRunFromSrc(src) : null
      blocks.push(new Paragraph({ children: img ? [img] : [] }))
      continue
    }
    blocks.push(
      new Paragraph({
        heading: headingOf(el.tagName),
        alignment: alignOf(el),
        children: await runsFrom(el, {
          bold: el.tagName === 'STRONG' || el.tagName === 'B',
          italics: el.tagName === 'EM' || el.tagName === 'I',
          underline: el.tagName === 'U',
        }),
      }),
    )
  }
  if (!blocks.length) blocks.push(new Paragraph({ children: [new TextRun('')] }))
  return blocks
}

export async function exportDocx(doc: WriterDoc, title: string): Promise<Blob> {
  const parsed = new DOMParser().parseFromString(`<div>${sanitizeHtml(doc.html)}</div>`, 'text/html')
  const root = parsed.body.firstElementChild as HTMLElement
  const children = await blocksFrom(root)
  const file = new Document({
    numbering: {
      config: [
        {
          reference: 'num',
          levels: [{ level: 0, format: 'decimal', text: '%1.', alignment: AlignmentType.LEFT }],
        },
      ],
    },
    sections: [{ properties: {}, children }],
    title,
  })
  return Packer.toBlob(file)
}

export async function importDocx(buffer: ArrayBuffer): Promise<WriterDoc> {
  const styleMap = [1, 2, 3, 4, 5, 6].flatMap(level => [
    `p[style-name='标题 ${level}'] => h${level}:fresh`,
    `p[style-name='标题${level}'] => h${level}:fresh`,
  ])
  const result = await mammoth.convertToHtml({ arrayBuffer: buffer }, { styleMap })
  return { html: sanitizeHtml(result.value) }
}

export async function exportXlsx(doc: SheetDoc): Promise<Blob> {
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Sheet1')
  const evaluated = evaluateWorkbook(doc)
  for (const [addr, cell] of Object.entries(doc.cells)) {
    const pos = parseAddr(addr)
    if (!pos) continue
    const excel = ws.getCell(pos.row + 1, pos.col + 1)
    if (cell.raw.startsWith('=')) {
      excel.value = { formula: cell.raw.slice(1), result: evaluated[addr]?.value ?? undefined }
    } else if (cell.raw !== '' && !Number.isNaN(Number(cell.raw))) {
      excel.value = Number(cell.raw)
    } else {
      excel.value = cell.raw
    }
    excel.font = {
      bold: cell.bold,
      italic: cell.italic,
      underline: cell.underline,
      color: cell.color ? { argb: `FF${cell.color.replace('#', '')}` } : undefined,
    }
    excel.alignment = { horizontal: cell.align ?? 'left' }
    if (cell.fill) {
      excel.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: `FF${cell.fill.replace('#', '')}` },
      }
    }
  }
  const buf = await wb.xlsx.writeBuffer()
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export async function importXlsx(buffer: ArrayBuffer): Promise<SheetDoc> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer)
  const ws = wb.worksheets[0]
  const doc: SheetDoc = { rows: 60, cols: 16, cells: {} }
  if (!ws) return doc
  ws.eachRow((row, rowNumber) => {
    row.eachCell((cell, colNumber) => {
      const addr = addrOf(colNumber - 1, rowNumber - 1)
      let raw = ''
      const value = cell.value
      if (value && typeof value === 'object' && 'formula' in value && value.formula) {
        raw = `=${value.formula}`
      } else if (value && typeof value === 'object' && 'richText' in value) {
        raw = value.richText.map((part) => part.text).join('')
      } else if (value && typeof value === 'object' && 'text' in value) {
        raw = String(value.text ?? '')
      } else if (value !== null && value !== undefined) {
        raw = String(value)
      }
      const font = cell.font
      const fill = cell.fill && cell.fill.type === 'pattern' ? cell.fill.fgColor?.argb : undefined
      doc.cells[addr] = {
        raw,
        bold: font?.bold,
        italic: font?.italic,
        underline: Boolean(font?.underline),
        align: (cell.alignment?.horizontal as SheetDoc['cells'][string]['align']) ?? undefined,
        color: font?.color?.argb ? `#${font.color.argb.slice(-6)}` : undefined,
        fill: fill ? `#${fill.slice(-6)}` : undefined,
      }
      doc.rows = Math.max(doc.rows, rowNumber + 4)
      doc.cols = Math.max(doc.cols, colNumber + 2)
    })
  })
  return doc
}

function hex(color: string): string {
  return color.replace('#', '').slice(0, 6) || '1e3d36'
}

export async function exportPptx(doc: SlidesDoc, title: string): Promise<Blob> {
  const pptx = new PptxGenJS()
  pptx.title = title
  pptx.defineLayout({ name: 'WIDE', width: 13.333, height: 7.5 })
  pptx.layout = 'WIDE'
  for (const slide of doc.slides) {
    const s = pptx.addSlide()
    s.background = { color: hex(slide.background) }
    for (const el of slide.elements) {
      const box = {
        x: (el.x / 100) * 13.333,
        y: (el.y / 100) * 7.5,
        w: (el.w / 100) * 13.333,
        h: (el.h / 100) * 7.5,
      }
      if (el.kind === 'text') {
        s.addText(el.text, {
          ...box,
          fontSize: el.fontSize,
          bold: el.bold,
          color: hex(el.color),
          align: el.align,
          valign: 'middle',
          fill: el.fill === 'transparent' ? undefined : { color: hex(el.fill) },
        })
      } else {
        const shape = el.kind === 'ellipse' ? pptx.ShapeType.ellipse : el.kind === 'triangle' ? pptx.ShapeType.triangle : pptx.ShapeType.rect
        s.addShape(shape, {
          ...box,
          fill: { color: hex(el.fill === 'transparent' ? '#2f6f5e' : el.fill) },
        })
        if (el.text) {
          s.addText(el.text, {
            ...box,
            fontSize: el.fontSize,
            color: hex(el.color),
            align: 'center',
            valign: 'middle',
          })
        }
      }
    }
  }
  const out = await pptx.write({ outputType: 'blob' })
  return out as Blob
}

function emuToPct(value: number, total: number): number {
  return (value / total) * 100
}

export async function importPptx(buffer: ArrayBuffer): Promise<SlidesDoc> {
  const zip = await JSZip.loadAsync(buffer)
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)?.[0] ?? 0) - Number(b.match(/\d+/)?.[0] ?? 0))
  const slides: Slide[] = []
  const slideW = 12192000
  const slideH = 6858000
  for (const name of slideFiles) {
    const xml = await zip.files[name].async('string')
    const parsed = new DOMParser().parseFromString(xml, 'application/xml')
    const elements: SlideEl[] = []
    const shapes = [...parsed.getElementsByTagName('p:sp')]
    for (const sp of shapes) {
      const off = sp.getElementsByTagName('a:off')[0]
      const ext = sp.getElementsByTagName('a:ext')[0]
      const geom = sp.getElementsByTagName('a:prstGeom')[0]?.getAttribute('prst') ?? 'rect'
      const texts = [...sp.getElementsByTagName('a:t')].map((n) => n.textContent ?? '').join('')
      const x = Number(off?.getAttribute('x') ?? 0)
      const y = Number(off?.getAttribute('y') ?? 0)
      const w = Number(ext?.getAttribute('cx') ?? 2000000)
      const h = Number(ext?.getAttribute('cy') ?? 800000)
      const kind = geom === 'ellipse' ? 'ellipse' : geom === 'triangle' ? 'triangle' : texts ? 'text' : 'rect'
      elements.push({
        id: uid('el'),
        kind,
        x: emuToPct(x, slideW),
        y: emuToPct(y, slideH),
        w: Math.max(6, emuToPct(w, slideW)),
        h: Math.max(6, emuToPct(h, slideH)),
        text: texts,
        fill: kind === 'text' ? 'transparent' : '#2f6f5e',
        color: '#1e3d36',
        fontSize: 20,
        bold: false,
        align: 'left',
      })
    }
    slides.push({
      id: uid('slide'),
      background: '#f7f1e6',
      elements,
    })
  }
  if (!slides.length) {
    slides.push({ id: uid('slide'), background: '#f7f1e6', elements: [] })
  }
  return { slides }
}
