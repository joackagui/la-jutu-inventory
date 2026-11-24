import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { Header } from '../components/Header'
import { Package, type Category } from '../components/Package'
import { ProductCard } from '../components/ProductCard'
import { CATEGORIES, catToken, FRUITS } from '../lib/brand'
import { isSoldOut, useProducts, type Product } from '../lib/inventory'

type Tab = 'all' | Category
const TAB_KEY = 'lajutu.tab'
const TAB_IDS: Tab[] = ['all', ...CATEGORIES.map((c) => c.id)]
const savedTab = (): Tab => {
  const t = localStorage.getItem(TAB_KEY) as Tab | null
  return t && TAB_IDS.includes(t) ? t : 'all'
}

const ready = (ps: Product[]) => ps.reduce((n, p) => n + p.variants.reduce((m, v) => m + v.stock, 0), 0)
/** Lowercase without accents, so "pina" finds "Piña". */
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function Inventory() {
  const { data: products, isPending, isError, refetch } = useProducts()
  const [tab, setTabState] = useState<Tab>(savedTab)
  const [search, setSearch] = useState('')
  const setTab = (t: Tab) => {
    setTabState(t)
    localStorage.setItem(TAB_KEY, t)
  }

  const q = plain(search.trim())
  // Search looks in every category; otherwise show the chosen tab.
  const visible = (products ?? []).filter((p) =>
    q ? plain(`${p.name} ${p.note ?? ''}`).includes(q) : tab === 'all' || p.category_id === tab,
  )
  const groups = CATEGORIES.map((c) => ({ ...c, items: visible.filter((p) => p.category_id === c.id) })).filter(
    (g) => g.items.length,
  )
  const soldOut = visible.filter(isSoldOut).length
  const grouped = q || tab === 'all'

  return (
    <>
      <Header />
      <div className="mx-auto max-w-7xl md:flex md:gap-6 md:px-6">
        <nav aria-label="Categorías" className="sticky top-0 z-20 bg-kraft/95 py-3 md:top-4 md:w-64 md:shrink-0 md:self-start md:bg-transparent md:py-6">
          <ul className="flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:flex-col md:overflow-visible md:px-0">
            {TAB_IDS.map((id) => {
              const cat = CATEGORIES.find((c) => c.id === id)
              const active = tab === id && !q
              const accent = cat ? `var(--color-cat-${catToken(cat.id)})` : 'var(--color-navy)'
              return (
                <li key={id} className="shrink-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setTab(id)
                      setSearch('')
                    }}
                    style={{ '--accent': accent, '--pastel': cat ? `var(--color-cat-${catToken(cat.id)}-pastel)` : 'var(--color-cream)' } as CSSProperties}
                    className="flex min-h-16 w-full items-center gap-2 rounded-md border-[3px] border-(--accent) bg-cream py-1 pl-1 pr-4 text-left text-lg font-bold whitespace-nowrap aria-pressed:bg-(--pastel) aria-pressed:shadow-[0_4px_0_var(--accent)] md:whitespace-normal"
                  >
                    {cat ? (
                      <span className="flex h-14 w-11 shrink-0 items-center justify-center overflow-visible [&>svg]:h-14 [&>svg]:w-auto">
                        <Package category={cat.id} color={FRUITS.find((f) => f.name === cat.examples[0])?.hex ?? '#C8234A'} size="sm" />
                      </span>
                    ) : (
                      <span aria-hidden className="flex h-14 w-11 items-center justify-center text-3xl">★</span>
                    )}
                    {cat?.name ?? 'Todo'}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <main className="min-w-0 flex-1 px-4 pb-32 pt-2 md:px-0 md:pt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block flex-1 text-lg font-semibold">
              Buscar
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ej.: frutilla"
                className="mt-1 block h-14 w-full rounded-md border-[3px] border-navy bg-white px-4 text-xl outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-teal"
              />
            </label>
            {products && (
              <p className="text-xl font-bold sm:pb-3" aria-live="polite">
                {ready(visible)} listos · {soldOut} {soldOut === 1 ? 'agotado' : 'agotados'}
              </p>
            )}
          </div>

          {isPending && <p className="mt-10 text-center text-xl">Cargando tus productos…</p>}
          {isError && (
            <div role="alert" className="mt-8 rounded-md border-[3px] border-error bg-white p-4 text-lg font-semibold text-error">
              <p>No se pudieron traer los productos. Revisa tu internet.</p>
              <button className="btn btn-primary mt-3" onClick={() => refetch()}>Intentar de nuevo</button>
            </div>
          )}
          {products && !visible.length && (
            <p className="mt-10 text-center font-hand text-3xl font-bold">
              {q ? `No hay nada que diga “${search.trim()}”.` : 'Todavía no hay productos aquí.'}
            </p>
          )}

          {grouped
            ? groups.map((g) => (
                <section key={g.id} className="mt-8" aria-labelledby={`g-${g.id}`}>
                  <h2 id={`g-${g.id}`} className="flex items-baseline gap-3 font-title text-2xl font-bold">
                    {g.name}
                    <span className="text-lg" style={{ color: `var(--color-cat-${catToken(g.id)}-ink)` }}>
                      {ready(g.items)} listos
                    </span>
                  </h2>
                  <Grid items={g.items} />
                </section>
              ))
            : visible.length > 0 && <div className="mt-6"><Grid items={visible} /></div>}
        </main>
      </div>

      <Link
        to={tab === 'all' ? '/products/new' : `/products/new?category=${tab}`}
        className="btn btn-accent fixed bottom-5 right-4 z-30 min-h-16 rounded-pill px-6 text-xl md:bottom-8 md:right-8"
      >
        <span aria-hidden className="text-3xl leading-none">+</span> Nuevo producto
      </Link>
    </>
  )
}

function Grid({ items }: { items: Product[] }) {
  return (
    <div className="mt-3 grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      {items.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  )
}
