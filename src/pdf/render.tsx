import { Font, pdf } from '@react-pdf/renderer'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { CatalogDocument, type CatalogData } from './CatalogDocument'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

const font = (file: string) => `${location.origin}/fonts/${file}.ttf`
Font.register({ family: 'Fredoka', fonts: [500, 600, 700].map((w) => ({ src: font(`Fredoka-${w}`), fontWeight: w })) })
Font.register({ family: 'Caveat', fonts: [{ src: font('Caveat-700'), fontWeight: 700 }] })
Font.register({ family: 'Montserrat', fonts: [{ src: font('Montserrat-800'), fontWeight: 800 }] })
// Spanish words must not be split with hyphens.
Font.registerHyphenationCallback((word) => [word])

export const renderCatalog = (data: CatalogData) => pdf(<CatalogDocument data={data} />).toBlob()

/** Product photos are WebP, which react-pdf can't read: re-encode as a small JPEG. */
export async function photoAsJpeg(url: string): Promise<string | null> {
  try {
    const img = await createImageBitmap(await (await fetch(url)).blob())
    const side = 240
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side })
    const scale = Math.max(side / img.width, side / img.height)
    canvas.getContext('2d')!.drawImage(img, (side - img.width * scale) / 2, (side - img.height * scale) / 2, img.width * scale, img.height * scale)
    img.close()
    return canvas.toDataURL('image/jpeg', 0.85)
  } catch {
    return null // the package drawing is used instead
  }
}

/** Each PDF page as an image URL, for a preview that looks the same on every phone. */
export async function pageImages(blob: Blob, width: number): Promise<string[]> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise
  const urls: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width })
    const canvas = Object.assign(document.createElement('canvas'), { width: viewport.width, height: viewport.height })
    await page.render({ canvas, viewport }).promise
    const png = await new Promise<Blob>((ok) => canvas.toBlob((b) => ok(b!), 'image/png'))
    urls.push(URL.createObjectURL(png))
  }
  await doc.cleanup()
  return urls
}
