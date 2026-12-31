import type { SheetCell, SheetDoc } from './types.ts'

export type Scalar = number | string | boolean | null

export type EvalResult = {
  display: string
  value: Scalar
  error?: string
}

const COLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function colLabel(index: number): string {
  let n = index
  let s = ''
  do {
    s = COLS[n % 26] + s
    n = Math.floor(n / 26) - 1
  } while (n >= 0)
  return s
}

export function parseAddr(addr: string): { col: number; row: number } | null {
  const m = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(addr.trim())
  if (!m) return null
  const letters = m[1].toUpperCase()
  let col = 0
  for (const ch of letters) col = col * 26 + (ch.charCodeAt(0) - 64)
  col -= 1
  const row = Number(m[2]) - 1
  if (col < 0 || row < 0) return null
  return { col, row }
}

export function addrOf(col: number, row: number): string {
  return `${colLabel(col)}${row + 1}`
}

type Token =
  | { t: 'num'; v: number }
  | { t: 'str'; v: string }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string }
  | { t: 'lp' }
  | { t: 'rp' }
  | { t: 'comma' }
  | { t: 'colon' }

function tokenize(src: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (ch === '(') {
      tokens.push({ t: 'lp' })
      i += 1
      continue
    }
    if (ch === ')') {
      tokens.push({ t: 'rp' })
      i += 1
      continue
    }
    if (ch === ',' || ch === ';') {
      tokens.push({ t: 'comma' })
      i += 1
      continue
    }
    if (ch === ':') {
      tokens.push({ t: 'colon' })
      i += 1
      continue
    }
    if ('+-*/^=<>'.includes(ch)) {
      const two = src.slice(i, i + 2)
      if (two === '<=' || two === '>=' || two === '<>') {
        tokens.push({ t: 'op', v: two })
        i += 2
      } else {
        tokens.push({ t: 'op', v: ch })
        i += 1
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      const quote = ch
      i += 1
      let v = ''
      while (i < src.length && src[i] !== quote) {
        v += src[i]
        i += 1
      }
      i += 1
      tokens.push({ t: 'str', v })
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let v = ''
      while (i < src.length && /[0-9.]/.test(src[i])) {
        v += src[i]
        i += 1
      }
      tokens.push({ t: 'num', v: Number(v) })
      continue
    }
    if (/[A-Za-z_\u4e00-\u9fff$]/.test(ch)) {
      let v = ''
      while (i < src.length && /[A-Za-z0-9_\u4e00-\u9fff$]/.test(src[i])) {
        v += src[i]
        i += 1
      }
      tokens.push({ t: 'id', v })
      continue
    }
    throw new Error('#错误!')
  }
  return tokens
}

type Node =
  | { k: 'num'; v: number }
  | { k: 'str'; v: string }
  | { k: 'bool'; v: boolean }
  | { k: 'cell'; addr: string }
  | { k: 'range'; a: string; b: string }
  | { k: 'un'; op: string; x: Node }
  | { k: 'bin'; op: string; a: Node; b: Node }
  | { k: 'call'; name: string; args: Node[] }

class Parser {
  private i = 0
  private tokens: Token[]
  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  parse(): Node {
    const node = this.comparison()
    if (this.i < this.tokens.length) throw new Error('#错误!')
    return node
  }

  private peek(): Token | undefined {
    return this.tokens[this.i]
  }

  private eat(): Token {
    const tok = this.tokens[this.i]
    if (!tok) throw new Error('#错误!')
    this.i += 1
    return tok
  }

  private comparison(): Node {
    let left = this.concat()
    while (this.peek()?.t === 'op' && ['=', '<', '>', '<=', '>=', '<>'].includes((this.peek() as { v: string }).v)) {
      const op = (this.eat() as { v: string }).v
      left = { k: 'bin', op, a: left, b: this.concat() }
    }
    return left
  }

  private concat(): Node {
    let left = this.term()
    while (this.peek()?.t === 'op' && ['+', '-'].includes((this.peek() as { v: string }).v)) {
      const op = (this.eat() as { v: string }).v
      left = { k: 'bin', op, a: left, b: this.term() }
    }
    return left
  }

  private term(): Node {
    let left = this.unary()
    while (this.peek()?.t === 'op' && ['*', '/'].includes((this.peek() as { v: string }).v)) {
      const op = (this.eat() as { v: string }).v
      left = { k: 'bin', op, a: left, b: this.unary() }
    }
    return left
  }

  private unary(): Node {
    if (this.peek()?.t === 'op' && ['+', '-'].includes((this.peek() as { v: string }).v)) {
      const op = (this.eat() as { v: string }).v
      return { k: 'un', op, x: this.unary() }
    }
    return this.power()
  }

  private power(): Node {
    const left = this.primary()
    if (this.peek()?.t === 'op' && (this.peek() as { v: string }).v === '^') {
      this.eat()
      return { k: 'bin', op: '^', a: left, b: this.unary() }
    }
    return left
  }

  private primary(): Node {
    const tok = this.peek()
    if (!tok) throw new Error('#错误!')
    if (tok.t === 'num') {
      this.eat()
      return { k: 'num', v: tok.v }
    }
    if (tok.t === 'str') {
      this.eat()
      return { k: 'str', v: tok.v }
    }
    if (tok.t === 'lp') {
      this.eat()
      const inner = this.comparison()
      if (this.peek()?.t !== 'rp') throw new Error('#错误!')
      this.eat()
      return inner
    }
    if (tok.t === 'id') {
      this.eat()
      const name = tok.v
      if (this.peek()?.t === 'lp') {
        this.eat()
        const args: Node[] = []
        if (this.peek()?.t !== 'rp') {
          args.push(this.comparison())
          while (this.peek()?.t === 'comma') {
            this.eat()
            args.push(this.comparison())
          }
        }
        if (this.peek()?.t !== 'rp') throw new Error('#错误!')
        this.eat()
        return { k: 'call', name: name.toUpperCase(), args }
      }
      if (this.peek()?.t === 'colon') {
        this.eat()
        const right = this.peek()
        if (!right || right.t !== 'id') throw new Error('#错误!')
        this.eat()
        return { k: 'range', a: name, b: right.v }
      }
      const upper = name.toUpperCase()
      if (upper === 'TRUE' || name === '真') return { k: 'bool', v: true }
      if (upper === 'FALSE' || name === '假') return { k: 'bool', v: false }
      if (parseAddr(name)) return { k: 'cell', addr: name.replaceAll('$', '').toUpperCase() }
      throw new Error('#名称?')
    }
    throw new Error('#错误!')
  }
}

function toNumber(v: Scalar): number {
  if (v === null || v === '') return 0
  if (typeof v === 'number') return v
  if (typeof v === 'boolean') return v ? 1 : 0
  const n = Number(v)
  if (Number.isNaN(n)) throw new Error('#VALUE!')
  return n
}

function isTruthy(v: Scalar): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v !== 0
  if (v === null || v === '') return false
  return true
}

function compare(op: string, a: Scalar, b: Scalar): boolean {
  const an = typeof a === 'number' || (typeof a === 'string' && a !== '' && !Number.isNaN(Number(a)))
  const bn = typeof b === 'number' || (typeof b === 'string' && b !== '' && !Number.isNaN(Number(b)))
  const left = an && bn ? toNumber(a) : String(a ?? '')
  const right = an && bn ? toNumber(b) : String(b ?? '')
  switch (op) {
    case '=':
      return left === right
    case '<>':
      return left !== right
    case '<':
      return left < right
    case '>':
      return left > right
    case '<=':
      return left <= right
    case '>=':
      return left >= right
    default:
      return false
  }
}

function expandRange(a: string, b: string): string[] {
  const pa = parseAddr(a)
  const pb = parseAddr(b)
  if (!pa || !pb) throw new Error('#REF!')
  const c1 = Math.min(pa.col, pb.col)
  const c2 = Math.max(pa.col, pb.col)
  const r1 = Math.min(pa.row, pb.row)
  const r2 = Math.max(pa.row, pb.row)
  const out: string[] = []
  for (let r = r1; r <= r2; r += 1) {
    for (let c = c1; c <= c2; c += 1) out.push(addrOf(c, r))
  }
  return out
}

function flatten(node: Node, lookup: (addr: string) => Scalar): Scalar[] {
  if (node.k === 'range') return expandRange(node.a, node.b).map(lookup)
  return [evalNode(node, lookup)]
}

function numericList(values: Scalar[]): number[] {
  const nums: number[] = []
  for (const v of values) {
    if (v === null || v === '') continue
    if (typeof v === 'number') nums.push(v)
    else if (typeof v === 'boolean') nums.push(v ? 1 : 0)
    else if (!Number.isNaN(Number(v))) nums.push(Number(v))
  }
  return nums
}

function evalNode(node: Node, lookup: (addr: string) => Scalar): Scalar {
  switch (node.k) {
    case 'num':
      return node.v
    case 'str':
      return node.v
    case 'bool':
      return node.v
    case 'cell':
      return lookup(node.addr)
    case 'range':
      throw new Error('#VALUE!')
    case 'un': {
      const n = toNumber(evalNode(node.x, lookup))
      return node.op === '-' ? -n : n
    }
    case 'bin': {
      if (['=', '<', '>', '<=', '>=', '<>'].includes(node.op)) {
        return compare(node.op, evalNode(node.a, lookup), evalNode(node.b, lookup))
      }
      const a = toNumber(evalNode(node.a, lookup))
      const b = toNumber(evalNode(node.b, lookup))
      if (node.op === '+') return a + b
      if (node.op === '-') return a - b
      if (node.op === '*') return a * b
      if (node.op === '/') {
        if (b === 0) throw new Error('#DIV/0!')
        return a / b
      }
      if (node.op === '^') return a ** b
      throw new Error('#错误!')
    }
    case 'call': {
      const name = node.name
      if (name === 'IF' || name === '如果') {
        if (node.args.length < 2) throw new Error('#错误!')
        const cond = evalNode(node.args[0], lookup)
        return isTruthy(cond)
          ? evalNode(node.args[1], lookup)
          : node.args[2]
            ? evalNode(node.args[2], lookup)
            : false
      }
      const values = node.args.flatMap((arg) => flatten(arg, lookup))
      const nums = numericList(values)
      if (name === 'SUM' || name === '求和') return nums.reduce((s, n) => s + n, 0)
      if (name === 'AVERAGE' || name === '平均') {
        if (!nums.length) throw new Error('#DIV/0!')
        return nums.reduce((s, n) => s + n, 0) / nums.length
      }
      if (name === 'MIN' || name === '最小') {
        if (!nums.length) return 0
        return Math.min(...nums)
      }
      if (name === 'MAX' || name === '最大') {
        if (!nums.length) return 0
        return Math.max(...nums)
      }
      if (name === 'COUNT' || name === '计数') return nums.length
      throw new Error('#名称?')
    }
  }
}

function formatValue(v: Scalar): string {
  if (v === null) return ''
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return '#NUM!'
    const rounded = Math.round(v * 1e10) / 1e10
    return String(rounded)
  }
  return v
}

function rawValue(cell: SheetCell | undefined): Scalar {
  if (!cell || cell.raw === '') return null
  if (cell.raw.startsWith('=')) return null
  if (cell.raw === 'TRUE' || cell.raw === '真') return true
  if (cell.raw === 'FALSE' || cell.raw === '假') return false
  if (cell.raw.trim() !== '' && !Number.isNaN(Number(cell.raw))) return Number(cell.raw)
  return cell.raw
}

export function evaluateWorkbook(doc: SheetDoc): Record<string, EvalResult> {
  const cache = new Map<string, EvalResult>()
  const visiting = new Set<string>()

  const lookupResult = (addr: string): EvalResult => {
    const key = addr.toUpperCase()
    const hit = cache.get(key)
    if (hit) return hit
    if (visiting.has(key)) {
      const err = { display: '#循环!', value: null, error: '#循环!' }
      cache.set(key, err)
      return err
    }
    visiting.add(key)
    const cell = doc.cells[key]
    let result: EvalResult
    if (!cell || cell.raw === '') {
      result = { display: '', value: null }
    } else if (!cell.raw.startsWith('=')) {
      const value = rawValue(cell)
      result = { display: cell.raw, value }
    } else {
      try {
        const tokens = tokenize(cell.raw.slice(1))
        const ast = new Parser(tokens).parse()
        const value = evalNode(ast, (ref) => lookupResult(ref).value)
        result = { display: formatValue(value), value }
      } catch (err) {
        const message = err instanceof Error ? err.message : '#错误!'
        result = { display: message, value: null, error: message }
      }
    }
    visiting.delete(key)
    cache.set(key, result)
    return result
  }

  const out: Record<string, EvalResult> = {}
  for (const addr of Object.keys(doc.cells)) {
    out[addr] = lookupResult(addr)
  }
  return out
}
