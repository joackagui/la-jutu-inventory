import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { Package, type Category } from '../components/Package'
import { CATEGORIES, catToken, FRUITS } from '../lib/brand'
import { useProducts, type Product } from '../lib/inventory'
import { supabase } from '../lib/supabase'
import type { CatalogData } from '../pdf/CatalogDocument'
import { toast } from '../lib/toast'

function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('settings').select('*').single()
      if (error) throw error
      return data
    },
  })
}

/** Only what can be sold today: variants with stock, products with at least one. */
const inStock = (p: Product) => ({ ...p, variants: p.variants.filter((v) => v.stock > 0) })
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function Catalog() {
  const { data: products, isError: productsFailed } = useProducts()
  const { data: settings, isError: settingsFailed } = useSettings()
  const [picked, setPicked] = useState<Set<Category>>(() => new Set(CATEGORIES.map((c) => c.id)))
  const [pdf, setPdf] = useState<Blob | null>(null)
  const [pages, setPages] = useState<string[]>([])
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const run = useRef(0)

  const sellable = (products ?? []).map(inStock).filter((p) => p.variants.length)
  const withStock = new Set(sellable.map((p) => p.category_id))
  const chosen = CATEGORIES.filter((c) => withStock.has(c.id) && picked.has(c.id))
  const key = chosen.map((c) => c.id).join()
  const fileName = `La-Jutu-catalogo-${localDay(new Date())}.pdf`

  useEffect(() => {
    if (!products || !settings || !chosen.length) return
    const mine = ++run.current
    setBusy(true)
    setFailed(false)
    ;(async () => {
      try {
        const { renderCatalog, photoAsJpeg, pageImages } = await import('../pdf/render')
        const sections = await Promise.all(
          chosen.map(async (c) => ({
            category: c.id,
            products: await Promise.all(
              sellable
                .filter((p) => p.category_id === c.id)
                .map(async (p) => ({ ...p, photo: p.photo_url ? await photoAsJpeg(p.photo_url) : null })),
            ),
          })),
        )
        const data: CatalogData = {
          sections,
          deliveryPoints: settings.delivery_points,
          whatsapp: settings.whatsapp,
          facebook: settings.facebook ?? "La Jut'u",
          date: new Date(),
          origin: location.origin,
        }
        const blob = await renderCatalog(data)
        const imgs = await pageImages(blob, 810)
        if (mine !== run.current) return imgs.forEach(URL.revokeObjectURL)
        setPdf(blob)
        setPages((old) => (old.forEach(URL.revokeObjectURL), imgs))
      } catch (e) {
        console.error(e)
        if (mine === run.current) setFailed(true)
      } finally {
        if (mine === run.current) setBusy(false)
      }
    })()
    // `key` stands for `chosen`; products/settings change when the data does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, products, settings])

  function download() {
    if (!pdf) return
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(pdf), download: fileName })
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  }

  async function share() {
    if (!pdf) return
    const file = new File([pdf], fileName, { type: 'application/pdf' })
    if (!navigator.canShare?.({ files: [file] })) return download()
    try {
      await navigator.share({ files: [file] })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') {
        toast('No se pudo abrir el menú para compartir. Lo descargamos para que lo envíes tú.', 'error')
        download()
      }
    }
  }

  const toggle = (c: Category) =>
    setPicked((old) => {
      const next = new Set(old)
      if (!next.delete(c)) next.add(c)
      return next
    })

  const loadFailed = productsFailed || settingsFailed
  const ready = !!pdf && !busy && !failed && chosen.length > 0

  return (
    <div className="min-h-svh pb-32">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b-4 border-dashed border-ochre bg-cream px-4 py-3">
        <Link to="/" className="btn btn-secondary min-h-12 shrink-0 whitespace-nowrap px-4 text-base">← Volver</Link>
        <h1 className="font-title text-2xl font-bold">Catálogo</h1>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-6">
        <fieldset>
          <legend className="font-title text-xl font-bold">¿Qué quieres mostrar?</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {CATEGORIES.map((c) => {
              const has = withStock.has(c.id)
              const tok = catToken(c.id)
              return (
                <label
                  key={c.id}
                  style={{ '--accent': `var(--color-cat-${tok})`, '--pastel': `var(--color-cat-${tok}-pastel)` } as CSSProperties}
                  className={`flex min-h-16 items-center gap-3 rounded-md border-[3px] border-(--accent) bg-white px-3 text-lg font-bold has-checked:bg-(--pastel) has-focus-visible:outline-3 has-focus-visible:outline-teal ${has ? 'cursor-pointer' : 'opacity-60'}`}
                >
                  <input type="checkbox" checked={has && picked.has(c.id)} disabled={!has} onChange={() => toggle(c.id)} className="size-7 shrink-0 accent-navy" />
                  <Package category={c.id} color={FRUITS.find((f) => f.name === c.examples[0])!.hex} size="sm" />
                  <span>
                    {c.name}
                    {!has && products && <span className="block text-base font-semibold">No hay nada con stock</span>}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <section aria-label="Vista previa" aria-busy={busy} className="mt-8">
          {loadFailed ? (
            <p role="alert" className="text-lg font-semibold text-error">No se pudo leer el inventario. Revisa tu internet y vuelve a abrir esta pantalla.</p>
          ) : products && !withStock.size ? (
            <p className="text-lg">Todavía no hay productos con stock. Suma alguno en el inventario y vuelve aquí.</p>
          ) : !chosen.length ? (
            <p className="text-lg font-semibold">Marca al menos una categoría para armar el catálogo.</p>
          ) : failed ? (
            <p role="alert" className="text-lg font-semibold text-error">No se pudo armar el catálogo. Espera un momento y vuelve a intentar.</p>
          ) : (
            <>
              <p role="status" className="mb-3 min-h-7 text-lg font-semibold">{busy ? 'Preparando el catálogo…' : `${pages.length} ${pages.length === 1 ? 'página' : 'páginas'}`}</p>
              <div className={`mx-auto flex max-w-[405px] flex-col gap-4 transition-opacity ${busy ? 'opacity-50' : ''}`}>
                {pages.map((src, i) => (
                  <img key={src} src={src} alt={`Página ${i + 1} del catálogo`} className="w-full rounded-md shadow-raised" />
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-dashed border-ochre bg-cream px-4 py-3">
        <div className="mx-auto flex max-w-2xl gap-3">
          <button type="button" onClick={share} disabled={!ready} className="btn btn-primary min-h-14 flex-1">Enviar por WhatsApp</button>
          <button type="button" onClick={download} disabled={!ready} className="btn btn-secondary min-h-14 flex-1">Descargar</button>
        </div>
      </div>
    </div>
  )
}
