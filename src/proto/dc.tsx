// A small interpreter for the prototype's template language, so the approved
// design is rendered as-is: `{{path}}` holes, <sc-for list as>, <sc-if value>.
import { Component, Fragment, createElement, type ReactNode } from 'react'

type Part = string | { h: string[] }
type Attr = [name: string, parts: Part[]]
type TNode =
  | { t: 'el'; tag: string; attrs: Attr[]; kids: TNode[] }
  | { t: 'text'; parts: Part[] }
  | { t: 'for'; list: string[]; as: string; kids: TNode[] }
  | { t: 'if'; value: string[]; kids: TNode[] }

const VOID = new Set(['input', 'br', 'img', 'hr', 'meta', 'link', 'source'])

function parts(s: string): Part[] {
  const out: Part[] = []
  const re = /\{\{\s*([^}]*?)\s*\}\}/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index))
    out.push({ h: m[1].split('.') })
    last = re.lastIndex
  }
  if (last < s.length) out.push(s.slice(last))
  return out
}

const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#39|nbsp|middot);/g, (_, e) =>
    ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: '\u00a0', middot: '·' })[e as string] ?? _,
  )

export function parse(src: string): TNode[] {
  const root: TNode[] = []
  const stack: { tag: string; kids: TNode[] }[] = [{ tag: '#root', kids: root }]
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) {
    const top = stack[stack.length - 1]
    if (m[1]) {
      const tag = m[1]
      while (stack.length > 1 && stack[stack.length - 1].tag !== tag) stack.pop()
      if (stack.length > 1) stack.pop()
    } else if (m[2]) {
      const tag = m[2]
      const attrs: Attr[] = []
      const ar = /([^\s=>/]+)(?:="([^"]*)")?/g
      let a: RegExpExecArray | null
      while ((a = ar.exec(m[3] || ''))) {
        if (a[1].startsWith('hint-')) continue
        attrs.push([a[1], parts(decode(a[2] ?? ''))])
      }
      let node: TNode
      const get = (n: string) => {
        const p = attrs.find((x) => x[0] === n)?.[1][0]
        return typeof p === 'object' ? p.h : []
      }
      if (tag === 'sc-for') node = { t: 'for', list: get('list'), as: String(attrs.find((x) => x[0] === 'as')?.[1][0] ?? 'it'), kids: [] }
      else if (tag === 'sc-if') node = { t: 'if', value: get('value'), kids: [] }
      else node = { t: 'el', tag, attrs, kids: [] }
      top.kids.push(node)
      if (!m[4] && !VOID.has(tag)) stack.push({ tag, kids: node.kids })
    } else if (m[5]) {
      const text = decode(m[5]).replace(/\s+/g, ' ')
      top.kids.push({ t: 'text', parts: parts(text) })
    }
  }
  return root
}

type Scope = { vals: Record<string, unknown>; loop: Record<string, unknown> | null }

function look(path: string[], sc: Scope): unknown {
  const [head, ...rest] = path
  if (head === 'true') return true
  if (head === 'false') return false
  let v: unknown = sc.loop && head in sc.loop ? sc.loop[head] : sc.vals[head]
  for (const k of rest) v = v == null ? undefined : (v as Record<string, unknown>)[k]
  return v
}

function value(ps: Part[], sc: Scope): unknown {
  if (ps.length === 1 && typeof ps[0] === 'object') return look(ps[0].h, sc)
  let s = ''
  for (const p of ps) {
    if (typeof p === 'string') s += p
    else {
      const v = look(p.h, sc)
      s += v == null || v === false ? '' : String(v)
    }
  }
  return s
}

const styleCache = new Map<string, Record<string, string>>()
function styleObj(css: string): Record<string, string> {
  let o = styleCache.get(css)
  if (o) return o
  o = {}
  let depth = 0
  let start = 0
  const decls: string[] = []
  for (let i = 0; i < css.length; i++) {
    const c = css[i]
    if (c === '(') depth++
    else if (c === ')') depth--
    else if (c === ';' && depth === 0) {
      decls.push(css.slice(start, i))
      start = i + 1
    }
  }
  decls.push(css.slice(start))
  for (const d of decls) {
    const i = d.indexOf(':')
    if (i < 0) continue
    const prop = d.slice(0, i).trim()
    const val = d.slice(i + 1).trim()
    if (!prop) continue
    const key = prop.startsWith('--')
      ? prop
      : prop.replace(/^-(webkit|moz|ms)-/, (_, v: string) => v[0].toUpperCase() + v.slice(1) + '-').replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
    o[key] = val
  }
  if (styleCache.size > 4000) styleCache.clear()
  styleCache.set(css, o)
  return o
}

const RENAME: Record<string, string> = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', charset: '' }
const camel = (n: string) => n.replace(/[-:]([a-z])/g, (_, c: string) => c.toUpperCase())
const noop = () => {}

function props(node: Extract<TNode, { t: 'el' }>, sc: Scope, key: string) {
  const p: Record<string, unknown> = { key }
  for (const [name, ps] of node.attrs) {
    let n = name in RENAME ? RENAME[name] : name.startsWith('data-') || name.startsWith('aria-') || name.startsWith('on') ? name : camel(name)
    if (!n) continue
    const v = value(ps, sc)
    if (n === 'style') {
      p.style = styleObj(String(v ?? ''))
      continue
    }
    if (n === 'value' && node.tag === 'input' && !node.attrs.some((a) => a[0] === 'onChange')) p.onChange = noop
    if (n === 'ref' && typeof v !== 'function') continue
    if (n.startsWith('on') && typeof v !== 'function') continue
    if (n === 'xmlnsXlink') n = 'xmlnsXlink'
    p[n] = v
  }
  return p
}

function render(nodes: TNode[], sc: Scope, kp: string): ReactNode[] {
  const out: ReactNode[] = []
  nodes.forEach((n, i) => {
    const key = kp + i
    if (n.t === 'text') {
      out.push(value(n.parts, sc) as ReactNode)
    } else if (n.t === 'if') {
      out.push(look(n.value, sc) ? createElement(Fragment, { key }, ...render(n.kids, sc, key + '.')) : null)
    } else if (n.t === 'for') {
      const list = look(n.list, sc)
      const arr = Array.isArray(list) ? list : []
      out.push(
        createElement(
          Fragment,
          { key },
          arr.map((item, j) =>
            createElement(Fragment, { key: j }, ...render(n.kids, { vals: sc.vals, loop: { ...(sc.loop || {}), [n.as]: item } }, key + '.' + j + '.')),
          ),
        ),
      )
    } else {
      const kids = n.kids.length ? render(n.kids, sc, key + '.') : []
      out.push(createElement(n.tag, props(n, sc, key), ...kids))
    }
  })
  return out
}

/** Base class matching the prototype's DCLogic: subclasses supply state and renderVals(). */
export abstract class DCLogic<P = object, S = Record<string, any>> extends Component<P, S> { // eslint-disable-line @typescript-eslint/no-explicit-any
  static tree: TNode[] = []
  abstract renderVals(): Record<string, unknown>
  render() {
    const tree = (this.constructor as typeof DCLogic).tree
    const kids = render(tree, { vals: this.renderVals(), loop: null }, 'r')
    return createElement(Fragment, null, ...kids)
  }
}
