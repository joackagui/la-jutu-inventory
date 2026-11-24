import { useState, type CSSProperties, type ReactNode } from 'react'
import { Package, type Category } from '../components/Package'
import { CATEGORIES, FRUITS, catToken, colorOf } from '../lib/brand'

const BASE = [
  ['Turquesa', '#0E6F7A', 'teal'],
  ['Azul marino', '#23305E', 'navy'],
  ['Rosa', '#E8457E', 'pink'],
  ['Rosa pastel', '#F7B8CF', 'pink-pastel'],
  ['Kraft', '#EBDCC3', 'kraft'],
  ['Papel crema', '#FBF6EC', 'cream'],
  ['Ocre', '#C9A15A', 'ochre'],
  ['Violeta', '#7457D8', 'violet'],
  ['Verde hoja', '#4E9A2E', 'leaf'],
] as const

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mt-16">
      <div className="mb-6 flex flex-wrap items-baseline gap-x-4">
        <h2 className="font-title text-2xl font-bold">{title}</h2>
        {note && <p className="font-hand text-2xl text-cat-jam-ink -rotate-2">{note}</p>}
      </div>
      {children}
    </section>
  )
}

/** Light wooden shelf the packages sit on. */
function Shelf({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-end justify-center gap-x-3 sm:gap-x-6 [&>svg]:h-auto [&>svg]:min-w-0 [&>svg]:shrink border-b-[10px] border-ochre px-2 pb-0 shadow-[0_6px_0_var(--color-shadow)]">
      {children}
    </div>
  )
}

function Tabs({ current, onChange }: { current: Category; onChange: (c: Category) => void }) {
  return (
    <div role="tablist" aria-label="Categorías" className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-2">
      {CATEGORIES.map((c) => {
        const selected = c.id === current
        const t = catToken(c.id)
        return (
          <button
            key={c.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(c.id)}
            style={{
              '--cat': `var(--color-cat-${t})`,
              '--pastel': `var(--color-cat-${t}-pastel)`,
              '--ink': `var(--color-cat-${t}-ink)`,
            } as CSSProperties}
            className={`flex min-h-16 shrink-0 items-center gap-2 rounded-t-lg border-x-[3px] border-t-[6px] border-[var(--cat)] px-4 text-lg font-semibold transition-transform ${
              selected ? 'translate-y-0 bg-[var(--pastel)] text-[var(--ink)]' : 'translate-y-2 bg-cream text-navy'
            }`}
          >
            <Package category={c.id} color={colorOf(c.examples[0])} size="sm" />
            <span className="pr-1">{c.name}</span>
          </button>
        )
      })}
    </div>
  )
}

function FruitPicker({ value, onChange }: { value: string; onChange: (n: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-semibold">Color de la etiqueta</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] gap-3">
        {FRUITS.map((f) => (
          <label key={f.name} className="group flex cursor-pointer flex-col items-center gap-1 rounded-md p-1 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-teal">
            <input type="radio" name="fruit" value={f.name} checked={value === f.name} onChange={() => onChange(f.name)} className="sr-only" />
            <span
              className="grid h-12 w-16 place-items-center rounded-oval border-4 border-white shadow-[0_0_0_2px_var(--color-navy)] group-has-[:checked]:shadow-[0_0_0_2px_var(--color-navy),0_0_0_6px_var(--color-teal)]"
              style={{ background: f.hex, color: f.light ? '#23305E' : 'white' }}
            >
              {value === f.name && (
                <svg viewBox="0 0 20 20" width="22" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              )}
            </span>
            <span className="text-sm font-medium group-has-[:checked]:font-bold">{f.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function ProductCard({ fruit, category }: { fruit: string; category: (typeof CATEGORIES)[number] }) {
  const [stock, setStock] = useState(4)
  const color = colorOf(fruit)
  const ink = `var(--color-cat-${catToken(category.id)}-ink)`
  const name = fruit === category.singular ? fruit : `${category.singular} de ${fruit}`
  const variant = { jam: 'Frasco de 400 g', honey: 'Frasco de 500 g', dried_fruit: 'Bolsita de 100 g', fruit_leather: 'Paquete de 3 unidades', fruit_pulp: 'Vasito de 500 ml' }[category.id]
  return (
    <article className="w-full max-w-sm overflow-hidden rounded-lg bg-cream shadow-paper" style={{ '--stitch': ink } as CSSProperties}>
      <div className="gingham scallop relative h-28" style={{ '--fruit': color } as CSSProperties} />
      <div className="stitch -mt-20 rounded-lg px-6 pb-6">
        <div className="relative flex justify-center">
          <Package category={category.id} color={color} size="md" title={name} />
        </div>
        <h3 className="mt-2 font-title text-xl font-bold">{name}</h3>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-base">{variant}</span>
          <span className="font-hand text-price font-bold -rotate-3" style={{ color: ink }}>Bs 25</span>
        </div>

        <p className="mt-5 text-lg font-semibold">¿Cuántos quedan?</p>
        <div className="mt-2 flex items-center gap-3">
          <button className="btn btn-secondary size-16 px-0 text-3xl" aria-label="Quitar uno" disabled={stock === 0} onClick={() => setStock((s) => s - 1)}>−</button>
          <output aria-live="polite" className="min-w-16 text-center text-3xl font-semibold tabular-nums">{stock}</output>
          <button className="btn btn-primary size-16 px-0 text-3xl" aria-label="Agregar uno" onClick={() => setStock((s) => s + 1)}>+</button>
        </div>
        <div className="mt-3 min-h-8">
          {stock === 0 ? (
            <span className="rounded-sm bg-error px-3 py-1 text-sm font-semibold text-white">Agotado</span>
          ) : stock <= 3 ? (
            <span className="rounded-sm bg-cat-honey-pastel px-3 py-1 text-sm font-semibold text-cat-honey-ink">Quedan pocos</span>
          ) : (
            <span className="rounded-sm bg-cat-fruit-leather-pastel px-3 py-1 text-sm font-semibold text-cat-fruit-leather-ink">Hay stock</span>
          )}
        </div>
      </div>
    </article>
  )
}

export default function StyleGuide() {
  const [fruit, setFruit] = useState('Frutilla')
  const [cat, setCat] = useState<Category>('jam')
  const category = CATEGORIES.find((c) => c.id === cat)!

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 md:px-6">
      {/* Logotype */}
      <header className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <img src="/brand/mascot.png" alt="Mascota de La Jut'u: niña de pelo rizado entre flores" className="size-40 rounded-oval border-4 border-white shadow-[0_0_0_3px_var(--color-navy),5px_6px_0_3px_var(--color-shadow)]" />
        <div>
          <h1 className="logo text-[clamp(56px,12vw,96px)] leading-none -rotate-2">La Jut'u</h1>
          <p className="shout mt-3 text-2xl text-teal">Alimentos naturales</p>
          <p className="mt-2 text-base">Guía de estilo para aprobar antes de construir la app.</p>
        </div>
      </header>

      <Section title="Colores de la marca">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
          {BASE.map(([n, hex, t]) => (
            <li key={t} className="flex items-center gap-3">
              <span className="size-14 shrink-0 rounded-oval border-[3px] border-navy" style={{ background: hex }} />
              <span><span className="block font-semibold">{n}</span><span className="text-sm">{hex}</span></span>
            </li>
          ))}
        </ul>
        <h3 className="mt-10 mb-4 text-xl font-semibold">Un color por categoría</h3>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((c) => {
            const t = catToken(c.id)
            return (
              <li key={c.id} className="stitch flex items-center gap-3 rounded-md p-4" style={{ background: `var(--color-cat-${t}-pastel)`, '--stitch': `var(--color-cat-${t})` } as CSSProperties}>
                <span className="size-10 shrink-0 rounded-oval border-[3px] border-navy" style={{ background: `var(--color-cat-${t})` }} />
                <span className="font-semibold" style={{ color: `var(--color-cat-${t}-ink)` }}>{c.name}</span>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="Letras" note="¡las de la etiqueta!">
        <div className="space-y-5 rounded-lg bg-cream p-6 shadow-paper">
          <p className="font-title text-3xl font-bold">Fredoka para títulos</p>
          <p className="text-lg">Fredoka para todo lo demás. Texto base de 18 px, fácil de leer en el celular.</p>
          <p className="font-hand text-price font-bold text-cat-jam-ink">Caveat para precios: Bs 25,50</p>
          <p className="shout text-2xl text-teal">Mermeladas de fruta natural</p>
        </div>
      </Section>

      <Section title="Botones">
        <div className="flex flex-wrap gap-4">
          <button className="btn btn-primary">Guardar</button>
          <button className="btn btn-accent">Agregar producto</button>
          <button className="btn btn-secondary">Volver</button>
          <button className="btn btn-primary" disabled>Falta el precio</button>
        </div>
      </Section>

      <Section title="Categorías">
        <Tabs current={cat} onChange={setCat} />
        <div className="rounded-b-lg rounded-tr-lg p-6" style={{ background: `var(--color-cat-${catToken(category.id)}-pastel)` }}>
          <p className="text-lg">Estás viendo <strong>{category.name}</strong>.</p>
        </div>
      </Section>

      <Section title="Elegir el color de la fruta">
        <div className="grid items-start gap-10 md:grid-cols-[1fr_auto]">
          <FruitPicker value={fruit} onChange={setFruit} />
          <ProductCard fruit={fruit} category={category} />
        </div>
      </Section>

      <Section title="Rojos parecidos" note="en envases chicos">
        <div className="flex flex-wrap gap-6">
          {['Frutilla', 'Locoto', 'Ciruela'].map((f) => (
            <div key={f} className="flex flex-col items-center gap-2">
              <Package category="jam" color={colorOf(f)} size="sm" />
              <span className="text-lg font-semibold">{f}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="La despensa" note="5 envases, 3 colores">
        <div className="space-y-10">
          {CATEGORIES.map((c) => (
            <div key={c.id}>
              <Shelf>
                {c.examples.map((f, i) => (
                  <Package key={f} category={c.id} color={colorOf(f)} size={i === 1 ? 'lg' : 'md'} title={`${c.name}, ${f}`} />
                ))}
              </Shelf>
              <p className="mt-4 text-center font-semibold">{c.name}: {c.examples.join(', ')}</p>
            </div>
          ))}
        </div>
      </Section>

      <footer className="mt-20 text-center text-base">
        Pedidos por WhatsApp: <strong>+591 70000000</strong>
      </footer>
    </main>
  )
}
