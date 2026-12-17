import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DCLogic, parse } from './dc'
import TPL from './template.html?raw'

function view(tpl: string, vals: Record<string, unknown>) {
  class V extends DCLogic {
    static tree = parse(tpl)
    renderVals() {
      return vals
    }
  }
  return renderToStaticMarkup(createElement(V))
}

describe('prototype template interpreter', () => {
  it('fills holes in text, attributes and styles', () => {
    const html = view('<div class="{{c}}" style="width: {{w}}px; -webkit-backdrop-filter: blur(2px)" aria-label="Hi {{n}}">{{n}} · {{o.k}}</div>', { c: 'x', w: 10, n: 'Dudi', o: { k: 3 } })
    expect(html).toBe('<div class="x" style="width:10px;-webkit-backdrop-filter:blur(2px)" aria-label="Hi Dudi">Dudi · 3</div>')
  })
  it('loops and conditions', () => {
    const tpl = '<ul><sc-for list="{{xs}}" as="x" hint-placeholder-count="2"><li>{{x.t}}</li></sc-for></ul><sc-if value="{{on}}"><b>on</b></sc-if>'
    expect(view(tpl, { xs: [{ t: 'a' }, { t: 'b' }], on: false })).toBe('<ul><li>a</li><li>b</li></ul>')
    expect(view(tpl, { xs: [], on: true })).toBe('<ul></ul><b>on</b>')
  })
  it('camel-cases svg attributes and keeps data/aria', () => {
    const html = view('<svg viewBox="0 0 2 2"><path d="M0 0" stroke-width="2" data-se="k" aria-hidden="true"></path></svg>', {})
    expect(html).toContain('stroke-width="2"')
    expect(html).toContain('data-se="k"')
    expect(html).toContain('viewBox="0 0 2 2"')
  })
  it('parses the full prototype template', () => {
    const tree = parse(TPL)
    expect(tree.filter((n) => n.t === 'el').length).toBe(1)
  })
})
