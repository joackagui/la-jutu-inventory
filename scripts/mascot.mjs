// Crops the round logo (black corners) and writes public/brand/mascot*.png
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const SRC = 'design/artwork/logo-mascot-round.jpeg'
const OUT = 'public/brand'
mkdirSync(OUT, { recursive: true })

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const { width: w, height: h } = info
const dark = (x, y) => {
  const i = (y * w + x) * 3
  return data[i] + data[i + 1] + data[i + 2] < 60
}
// Circle edges: first non-black pixel from each side on the middle row/column
const cy = h >> 1, cx = w >> 1
let l = 0; while (l < cx && dark(l, cy)) l++
let r = w - 1; while (r > cx && dark(r, cy)) r--
let t = 0; while (t < cy && dark(cx, t)) t++
let b = h - 1; while (b > cy && dark(cx, b)) b--
const d = Math.min(r - l, b - t) - 4 // 2px inward so no black halo is left
const left = Math.round((l + r - d) / 2), top = Math.round((t + b - d) / 2)
console.log({ l, r, t, b, d, left, top })
if (d < w * 0.8) throw new Error(`Detected circle is too small (${d}px)`)

const mask = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}"/></svg>`)
const circle = await sharp(SRC)
  .extract({ left, top, width: d, height: d })
  .ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }])
  .png()
  .toBuffer()

await sharp(circle).toFile(`${OUT}/mascot.png`)
for (const s of [192, 512]) await sharp(circle).resize(s, s).toFile(`${OUT}/mascot-${s}.png`)
console.log('Done:', OUT)

// Maskable icons: the round logo at 78% on kraft, so launchers that crop to a circle or squircle keep it whole.
const KRAFT = '#EBDCC3'
for (const s of [192, 512]) {
  const inner = Math.round(s * 0.78)
  await sharp({ create: { width: s, height: s, channels: 4, background: KRAFT } })
    .composite([{ input: await sharp(circle).resize(inner, inner).toBuffer(), gravity: 'center' }])
    .png()
    .toFile(`${OUT}/mascot-maskable-${s}.png`)
}
console.log('Maskable icons done')
