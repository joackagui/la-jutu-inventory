import { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, Polyline, Rect, Stop, Svg } from '@react-pdf/renderer'
import type { ComponentType, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { shade } from '../components/Package'

// Attributes are copied as-is from the DOM, so props are untyped here.
// react-pdf has the same SVG primitives as the browser, under capitalized names.
const TAGS: Record<string, ComponentType<Record<string, unknown>>> = {
  svg: Svg, g: G, path: Path, rect: Rect, circle: Circle, ellipse: Ellipse, line: Line,
  polygon: Polygon, polyline: Polyline, defs: Defs, linearGradient: LinearGradient, stop: Stop, clipPath: ClipPath,
} as unknown as Record<string, ComponentType<Record<string, unknown>>>
const SKIP = new Set(['class', 'role', 'aria-hidden', 'aria-label', 'xmlns', 'style'])
const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

/**
 * Draws a browser SVG element (e.g. <Package/>) with react-pdf primitives, so it stays vector in the PDF.
 * react-pdf has no <pattern>: fills that use one get the pattern's colour mixed with white instead.
 */
export function PdfSvg({ element, width }: { element: ReactNode; width: number }) {
  const doc = new DOMParser().parseFromString(renderToStaticMarkup(element), 'image/svg+xml')
  const patterns = new Map<string, string>()
  doc.querySelectorAll('pattern').forEach((p) => {
    const color = [...p.querySelectorAll('[fill]')].map((n) => n.getAttribute('fill')!).find((f) => f.startsWith('#') && f.toLowerCase() !== '#ffffff')
    patterns.set(p.id, color ? shade(color, 0.55) : '#FFFFFF')
  })

  function walk(node: Element, key: number): ReactNode {
    const Tag = TAGS[node.tagName]
    if (!Tag) return null
    const props: Record<string, unknown> = {}
    for (const { name, value } of node.attributes) {
      if (SKIP.has(name)) continue
      const ref = /^url\(#(.+)\)$/.exec(value)?.[1]
      props[camel(name)] = ref && patterns.has(ref) ? patterns.get(ref) : value
    }
    if (node.tagName === 'svg') {
      const [, , w, h] = (node.getAttribute('viewBox') ?? '0 0 1 1').split(' ').map(Number)
      Object.assign(props, { width, height: (width * h) / w })
    }
    return <Tag key={key} {...props}>{[...node.children].map(walk)}</Tag>
  }
  return walk(doc.documentElement, 0)
}
