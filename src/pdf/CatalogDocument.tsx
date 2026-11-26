import { Circle, Document, Ellipse, G, Image, Page, Path, Rect, StyleSheet, Svg, Text, View } from '@react-pdf/renderer'
import QRCode from 'qrcode'
import { Package, type Category } from '../components/Package'
import { CATEGORIES, catToken, FRUITS, SWEETENERS, type Sweetener } from '../lib/brand'
import { formatPrice, formatQuantity } from '../lib/inventory'
import { PdfSvg } from './svg'

export type CatalogProduct = {
  id: string
  name: string
  color: string
  sweetener: Sweetener
  note: string | null
  /** JPEG data URL (react-pdf can't read the WebP photos), or null to draw the package. */
  photo: string | null
  variants: { id: string; quantity: number; unit: string; price_bs: number }[]
}
export type CatalogData = {
  sections: { category: Category; products: CatalogProduct[] }[]
  deliveryPoints: string[]
  whatsapp: string
  /** Pre-filled text of the WhatsApp chat the QR opens. */
  message: string
  /** Read from settings, like every business detail below: nothing real is hard-coded. */
  owner: string
  facebook: string | null
  date: Date
  origin: string
}

// Same tokens as the app (design/DESIGN.md), read from the CSS so they are never copied by hand.
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()
const C = () => ({
  navy: css('navy'), teal: css('teal'), pink: css('pink'), pinkPastel: css('pink-pastel'), kraft: css('kraft'),
  cream: css('cream'), ochre: css('ochre'), violet: css('violet'), leaf: css('leaf'),
})
const cat = (c: Category, v = '') => css(`cat-${catToken(c)}${v}`)

/** Page = 1080×1920 px at 1 pt = 2.667 px; sized to be read on a phone without zooming. */
const W = 405
const H = 720

const s = StyleSheet.create({
  page: { paddingTop: 42, paddingBottom: 74, paddingHorizontal: 34, fontFamily: 'Fredoka', fontWeight: 500, fontSize: 13 },
  footer: { position: 'absolute', bottom: 26, left: 34, right: 34, flexDirection: 'row', justifyContent: 'space-between', fontWeight: 600, fontSize: 11 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 6, marginBottom: 14 },
  card: { flexDirection: 'row', gap: 14, padding: 14, marginBottom: 12, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed' },
  name: { fontWeight: 700, fontSize: 19, lineHeight: 1.1 },
  stamp: { alignSelf: 'flex-start', marginTop: 5, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99, borderWidth: 1.2, fontWeight: 600, fontSize: 11 },
  price: { fontFamily: 'Caveat', fontWeight: 700, fontSize: 21, lineHeight: 1.15 },
})

/** Deterministic speckles, so every page has the same paper. */
const SPECKLES = (() => {
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: 420 }, () => ({ cx: rnd() * W, cy: rnd() * H, r: 0.4 + rnd() * 1.1 }))
})()

function Kraft({ c }: { c: ReturnType<typeof C> }) {
  return (
    <View fixed style={{ position: 'absolute', top: 0, left: 0, width: W, height: H, backgroundColor: c.kraft }}>
      <Svg width={W} height={H}>
        {SPECKLES.map((d, i) => <Circle key={i} {...d} fill={i % 3 ? '#8A6A3A' : '#FFFFFF'} opacity={0.12} />)}
      </Svg>
      <View style={{ position: 'absolute', top: 14, left: 14, right: 14, bottom: 14, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: c.ochre }} />
    </View>
  )
}

function Flower({ x, y, r, petal, leaf, turn = 0 }: { x: number; y: number; r: number; petal: string; leaf: string; turn?: number }) {
  const c = C()
  return (
    <G>
      {[-1, 1].map((side) => (
        <Ellipse key={side} cx={x + side * r * 1.5} cy={y + r * 0.9} rx={r * 0.95} ry={r * 0.42} fill={leaf} transform={`rotate(${side * 30 + turn} ${x + side * r * 1.5} ${y + r * 0.9})`} />
      ))}
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2 + (turn * Math.PI) / 180
        return <Circle key={i} cx={x + Math.cos(a) * r * 0.62} cy={y + Math.sin(a) * r * 0.62} r={r * 0.5} fill={petal} />
      })}
      <Circle cx={x} cy={y} r={r * 0.32} fill={c.ochre} />
    </G>
  )
}

/** Small flower clusters in two corners of every page. */
function CornerFlowers() {
  const c = C()
  return (
    <View fixed style={{ position: 'absolute', top: 0, left: 0, width: W, height: H }}>
      <Svg width={W} height={H}>
        <Flower x={W - 30} y={30} r={11} petal={c.pink} leaf={c.teal} turn={10} />
        <Flower x={W - 54} y={22} r={7} petal={c.violet} leaf={c.leaf} turn={40} />
        <Flower x={26} y={H - 64} r={8} petal={c.violet} leaf={c.teal} turn={20} />
      </Svg>
    </View>
  )
}

function Footer({ data }: { data: CatalogData }) {
  const c = C()
  const phone = data.whatsapp.replace(/^591/, '')
  return (
    <View fixed style={[s.footer, { color: c.navy }]}>
      <Text>Pedidos: {data.owner} · {phone}</Text>
      {data.facebook && <Text>Facebook: {data.facebook}</Text>}
    </View>
  )
}

/** White letters with a navy outline, like the logo (react-pdf has no text stroke). */
function Wordmark({ size }: { size: number }) {
  const c = C()
  const o = size * 0.06
  const offsets = [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, o], [-o, o], [o, -o]]
  const text = { fontWeight: 700, fontSize: size, textAlign: 'center' as const, width: '100%' }
  return (
    <View style={{ position: 'relative' }}>
      {offsets.map(([dx, dy], i) => (
        <Text key={i} style={[text, { position: 'absolute', left: dx, top: dy, color: c.navy }]}>La Jut'u</Text>
      ))}
      <Text style={[text, { color: 'white' }]}>La Jut'u</Text>
    </View>
  )
}

const sample = (c: Category) => FRUITS.find((f) => f.name === CATEGORIES.find((x) => x.id === c)!.examples[0])!.hex

function Cover({ data }: { data: CatalogData }) {
  const c = C()
  const ring = 214
  const flowers = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 - Math.PI / 2
    return { x: ring / 2 + Math.cos(a) * 96, y: ring / 2 + Math.sin(a) * 96, r: i % 2 ? 11 : 15, petal: i % 3 === 1 ? c.violet : c.pink, leaf: i % 2 ? c.leaf : c.teal, turn: i * 23 }
  })
  return (
    <Page size={[W, H]} style={[s.page, { color: c.navy, alignItems: 'center' }]}>
      <Kraft c={c} />
      <View style={{ width: ring, height: ring, alignItems: 'center', justifyContent: 'center' }}>
        <Image src={`${data.origin}/brand/mascot.png`} style={{ width: 166, height: 166, borderRadius: 83 }} />
        {/* Drawn on a larger canvas so the outer leaves aren't clipped. */}
        <View style={{ position: 'absolute', top: -40, left: -40 }}>
          <Svg width={ring + 80} height={ring + 80} viewBox={`-40 -40 ${ring + 80} ${ring + 80}`}>
            {flowers.map((f, i) => <Flower key={i} {...f} />)}
          </Svg>
        </View>
      </View>
      <View style={{ width: '100%' }}><Wordmark size={38} /></View>
      <Text style={{ fontFamily: 'Caveat', fontWeight: 700, fontSize: 26, color: cat('jam', '-ink'), marginTop: 2 }}>Alimentos Naturales</Text>
      <Text style={{ fontFamily: 'Montserrat', fontWeight: 800, fontSize: 19, color: c.teal, textAlign: 'center', lineHeight: 1.15, marginTop: 8 }}>
        DELICIOSOS ALIMENTOS{'\n'}DE FRUTA NATURAL
      </Text>
      <Text style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.3, marginTop: 8, maxWidth: 300 }}>
        Fruta nacional, sin importados ni pesticidas, pelada a mano y envasada en frascos esterilizados.
      </Text>
      <View style={{ marginTop: 12, width: '100%', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 14, backgroundColor: c.cream }}>
        <Text style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>En este catálogo</Text>
        {data.sections.map(({ category }) => (
          <View key={category} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 }}>
            <PdfSvg element={<Package category={category} color={sample(category)} />} width={20} />
            <Text style={{ fontWeight: 600, fontSize: 15, color: cat(category, '-ink') }}>{title(category)}</Text>
          </View>
        ))}
      </View>
      <Footer data={data} />
    </Page>
  )
}

const title = (c: Category) => (c === 'honey' ? 'Especial · Miel' : CATEGORIES.find((x) => x.id === c)!.name)

function ProductCard({ p, category }: { p: CatalogProduct; category: Category }) {
  const c = C()
  const ink = cat(category, '-ink')
  return (
    <View wrap={false} style={[s.card, { backgroundColor: c.cream, borderColor: cat(category) }]}>
      {p.photo ? (
        <Image src={p.photo} style={{ width: 68, height: 68, borderRadius: 10, borderWidth: 2, borderColor: c.navy, objectFit: 'cover' }} />
      ) : (
        <PdfSvg element={<Package category={category} color={p.color} />} width={68} />
      )}
      <View style={{ flex: 1 }}>
        <Text style={[s.name, { color: c.navy }]}>{p.name}</Text>
        <Text style={[s.stamp, { color: c.navy, borderColor: c.navy }]}>{SWEETENERS.find((x) => x.id === p.sweetener)!.label}</Text>
        {p.note && <Text style={{ fontSize: 13, marginTop: 5, color: c.navy }}>{p.note}</Text>}
        <View style={{ marginTop: 6 }}>
          {p.variants.map((v) => (
            <Text key={v.id} style={[s.price, { color: ink }]}>{formatQuantity(v.quantity, v.unit)} — {formatPrice(v.price_bs)}</Text>
          ))}
        </View>
      </View>
    </View>
  )
}

function Pin({ color }: { color: string }) {
  return (
    <Svg width={14} height={18} viewBox="0 0 14 18">
      <Path d="M7 17C7 17 1 10.5 1 6.5A6 6 0 0 1 13 6.5C13 10.5 7 17 7 17Z" fill={color} />
      <Circle cx={7} cy={6.5} r={2.3} fill="white" />
    </Svg>
  )
}

function Qr({ text, size, color }: { text: string; size: number; color: string }) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const n = modules.size
  const cells: { x: number; y: number }[] = []
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (modules.get(x, y)) cells.push({ x, y })
  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`}>
      <Rect x={-2} y={-2} width={n + 4} height={n + 4} fill="white" />
      {cells.map(({ x, y }) => <Rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={color} />)}
    </Svg>
  )
}

function Closing({ data }: { data: CatalogData }) {
  const c = C()
  const url = `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(data.message)}`
  const date = data.date.toLocaleDateString('es-BO', { day: 'numeric', month: 'long' })
  return (
    <View wrap={false} style={{ marginTop: 14, padding: 18, borderRadius: 16, backgroundColor: c.cream, borderWidth: 2, borderStyle: 'dashed', borderColor: c.teal }}>
      <Text style={{ fontWeight: 700, fontSize: 24, color: c.teal }}>¿Quieres pedir?</Text>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 10, alignItems: 'center' }}>
        <View style={{ padding: 6, borderRadius: 10, backgroundColor: 'white', borderWidth: 2, borderColor: c.navy }}>
          <Qr text={url} size={118} color={c.navy} />
        </View>
        <Text style={{ flex: 1, fontSize: 14, lineHeight: 1.35, color: c.navy }}>Escanea el código y escríbele a {data.owner} por WhatsApp.</Text>
      </View>
      <Text style={{ fontWeight: 700, fontSize: 15, marginTop: 16, color: c.navy }}>Puntos de entrega</Text>
      <View style={{ marginTop: 2 }}>
        {data.deliveryPoints.map((d) => (
          <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <Pin color={c.pink} />
            <Text style={{ fontSize: 14, color: c.navy }}>{d}</Text>
          </View>
        ))}
      </View>
      <Text style={{ fontFamily: 'Caveat', fontWeight: 700, fontSize: 18, marginTop: 14, color: c.navy }}>Catálogo actualizado el {date}</Text>
    </View>
  )
}

export function CatalogDocument({ data }: { data: CatalogData }) {
  const c = C()
  return (
    <Document title="Catálogo La Jut'u" author="La Jut'u" language="es-BO">
      <Cover data={data} />
      <Page size={[W, H]} style={[s.page, { color: c.navy }]}>
        <Kraft c={c} />
        <CornerFlowers />
        {data.sections.map(({ category, products }) => (
          <View key={category}>
            {/* The heading and the first product never get separated by a page break. */}
            <View wrap={false}>
            <View style={s.sectionHead}>
              <PdfSvg element={<Package category={category} color={sample(category)} />} width={34} />
              <View>
                {category === 'honey' && <Text style={{ fontFamily: 'Caveat', fontWeight: 700, fontSize: 18, color: cat(category, '-ink') }}>Especial</Text>}
                <Text style={{ fontWeight: 700, fontSize: 28, lineHeight: 1, color: cat(category, '-ink') }}>{category === 'honey' ? 'Miel' : title(category)}</Text>
              </View>
            </View>
              <ProductCard p={products[0]} category={category} />
            </View>
            {products.slice(1).map((p) => <ProductCard key={p.id} p={p} category={category} />)}
          </View>
        ))}
        <Closing data={data} />
        <Footer data={data} />
      </Page>
    </Document>
  )
}
