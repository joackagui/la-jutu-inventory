import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Category } from '../components/Package'
import { CATEGORIES } from '../lib/brand'
import {
  DEFAULT_WHATSAPP_MESSAGE,
  formatQuantity,
  useCategories,
  useEmptyTrash,
  useHistory,
  useSaveSettings,
  useSetActive,
  useSettings,
  useTrash,
  type Movement,
} from '../lib/inventory'
import { toast } from '../lib/toast'

const field =
  'mt-1 block min-h-14 w-full rounded-md border-[3px] border-navy bg-white px-3 text-xl text-navy outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-teal aria-[invalid=true]:border-error'

export default function Settings() {
  return (
    <div className="min-h-svh pb-16">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b-4 border-dashed border-ochre bg-cream px-4 py-3">
        <Link to="/" className="btn btn-secondary min-h-12 shrink-0 whitespace-nowrap px-4 text-base">← Volver</Link>
        <h1 className="font-title text-2xl font-bold">Ajustes</h1>
      </header>
      <main className="mx-auto max-w-2xl space-y-12 px-4 pt-6">
        <ContactForm />
        <Trash />
        <History />
      </main>
    </div>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="stitch rounded-lg bg-cream p-5 shadow-paper">
      <h2 className="mb-4 font-title text-2xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

function ContactForm() {
  const { data: settings } = useSettings()
  const { data: categories } = useCategories()
  const save = useSaveSettings()
  const [message, setMessage] = useState('')
  const [facebook, setFacebook] = useState('')
  const [points, setPoints] = useState<string[]>([])
  const [sizes, setSizes] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const loaded = useRef(false)

  // Fill the form once, when the data arrives.
  useEffect(() => {
    if (loaded.current || !settings || !categories) return
    loaded.current = true
    setMessage(settings.catalog_message ?? DEFAULT_WHATSAPP_MESSAGE)
    setFacebook(settings.facebook ?? '')
    setPoints(settings.delivery_points.length ? settings.delivery_points : [''])
    setSizes(Object.fromEntries(categories.map((c) => [c.id, c.quick_sizes.map((n) => n.toLocaleString('es-BO', { useGrouping: false })).join(', ')])))
  }, [settings, categories])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const cleanPoints = points.map((p) => p.trim()).filter(Boolean)
    if (!cleanPoints.length) errs.points = 'Escribe al menos un punto de entrega.'
    if (message.trim().length > 300) errs.message = 'El mensaje es muy largo. Usa menos de 300 letras.'
    const quick = {} as Record<Category, number[]>
    for (const c of CATEGORIES) {
      const parts = (sizes[c.id] ?? '').split(/[\s,;]+/).filter(Boolean)
      const nums = parts.map((p) => Number(p))
      if (nums.some((n) => !Number.isFinite(n) || n <= 0)) errs[c.id] = 'Escribe solo números mayores que 0, separados por comas. Ej.: 250, 400, 500'
      else if (nums.length > 6) errs[c.id] = 'Pon como máximo 6 tamaños.'
      else quick[c.id] = [...new Set(nums)].sort((a, b) => a - b)
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    try {
      await save.mutateAsync({ catalog_message: message, facebook, delivery_points: cleanPoints, quick_sizes: quick })
      setPoints(cleanPoints)
      toast('Ajustes guardados.')
    } catch {
      toast('No se pudo guardar. Revisa tu internet y vuelve a intentar.', 'error')
    }
  }

  if (!settings || !categories) return <p className="text-xl">Cargando…</p>
  return (
    <form onSubmit={submit} noValidate className="space-y-12">
      <Block title="Contacto">
        <label htmlFor="message" className="text-lg font-semibold">Mensaje de WhatsApp</label>
        <p className="text-base">Es lo que aparece escrito cuando un cliente escanea el código del catálogo.</p>
        <textarea id="message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} aria-invalid={!!errors.message} className={`${field} py-3`} />
        {errors.message && <Err>{errors.message}</Err>}
        <label htmlFor="facebook" className="mt-5 block text-lg font-semibold">Facebook</label>
        <input id="facebook" value={facebook} onChange={(e) => setFacebook(e.target.value)} className={field} />
      </Block>

      <Block title="Puntos de entrega">
        <ul className="space-y-3">
          {points.map((p, i) => (
            <li key={i} className="flex items-end gap-2">
              <label className="flex-1 text-base font-semibold">
                Punto {i + 1}
                <input value={p} onChange={(e) => setPoints(points.map((x, j) => (j === i ? e.target.value : x)))} className={field} />
              </label>
              {points.length > 1 && (
                <button type="button" onClick={() => setPoints(points.filter((_, j) => j !== i))} className="btn btn-secondary min-h-14 px-4 text-base text-error" aria-label={`Quitar ${p || `punto ${i + 1}`}`}>
                  Quitar
                </button>
              )}
            </li>
          ))}
        </ul>
        {errors.points && <Err>{errors.points}</Err>}
        <button type="button" onClick={() => setPoints([...points, ''])} className="btn btn-secondary mt-4 w-full">+ Agregar punto</button>
      </Block>

      <Block title="Tamaños rápidos">
        <p className="mb-3 text-base">Los botones de cantidad que salen al crear un producto. Sepáralos con comas.</p>
        <div className="space-y-4">
          {CATEGORIES.map((c) => (
            <div key={c.id}>
              <label className="text-lg font-semibold">
                {c.name} <span className="font-medium">({categories.find((x) => x.id === c.id)?.default_unit})</span>
                <input inputMode="decimal" value={sizes[c.id] ?? ''} onChange={(e) => setSizes({ ...sizes, [c.id]: e.target.value })} aria-invalid={!!errors[c.id]} className={field} />
              </label>
              {errors[c.id] && <Err>{errors[c.id]}</Err>}
            </div>
          ))}
        </div>
      </Block>

      {Object.keys(errors).length > 0 && <Err>Falta algo: revisa los mensajes en rojo.</Err>}
      <button type="submit" disabled={save.isPending} className="btn btn-primary min-h-16 w-full text-xl">
        {save.isPending ? 'Guardando…' : 'Guardar ajustes'}
      </button>
    </form>
  )
}

function Trash() {
  const { data: trash, isPending, isError } = useTrash()
  const empty = useEmptyTrash()
  const setActive = useSetActive()
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)

  async function recover(id: string) {
    try {
      await setActive.mutateAsync({ id, active: true })
      navigate(`/products/${id}/edit?recovered=1`)
    } catch (e) {
      const dupe = (e as { code?: string }).code === '23505'
      toast(dupe ? 'Ya tienes otro producto igual en el inventario. Cámbiale el nombre o el endulzante antes de recuperar este.' : 'No se pudo recuperar. Revisa tu internet y vuelve a intentar.', 'error')
    }
  }

  async function emptyAll() {
    dialog.current?.close()
    try {
      await empty.mutateAsync(trash ?? [])
      toast('Papelera vacía.')
    } catch {
      toast('No se pudo vaciar la papelera. Revisa tu internet y vuelve a intentar.', 'error')
    }
  }

  return (
    <Block title="Papelera">
      {isPending ? (
        <p className="text-lg">Cargando…</p>
      ) : isError ? (
        <Err>No se pudo abrir la papelera. Revisa tu internet y vuelve a abrir esta pantalla.</Err>
      ) : !trash.length ? (
        <p className="text-lg">La papelera está vacía.</p>
      ) : (
        <>
          <ul className="divide-y-2 divide-dashed divide-disabled">
            {trash.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <div className="flex-1">
                  <p className="text-xl font-bold">{p.name}</p>
                  <p className="text-base">{CATEGORIES.find((c) => c.id === p.category_id)?.name}</p>
                </div>
                <button type="button" onClick={() => recover(p.id)} disabled={setActive.isPending} className="btn btn-secondary min-h-12 px-4 text-base">Recuperar</button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => dialog.current?.showModal()} disabled={empty.isPending} className="btn mt-4 w-full border-[3px] border-error bg-white text-error">
            {empty.isPending ? 'Vaciando…' : 'Vaciar papelera'}
          </button>
          <dialog ref={dialog} className="m-auto w-[min(92vw,28rem)] rounded-lg bg-cream p-6 text-navy shadow-raised backdrop:bg-navy/50">
            <p className="font-title text-2xl font-bold">¿Vaciar la papelera?</p>
            <p className="mt-2 text-lg">
              Se van a borrar para siempre {trash.length === 1 ? '1 producto' : `${trash.length} productos`}, con sus tamaños y fotos. Esto no se puede deshacer.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button type="button" onClick={emptyAll} className="btn w-full bg-error text-white">Sí, borrar para siempre</button>
              <button type="button" onClick={() => dialog.current?.close()} className="btn btn-secondary w-full">No, volver</button>
            </div>
          </dialog>
        </>
      )}
    </Block>
  )
}

function dayLabel(d: Date) {
  const today = new Date()
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Hoy'
  if (d.toDateString() === yesterday.toDateString()) return 'Ayer'
  return d.toLocaleDateString('es-BO', { day: 'numeric', month: 'long', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' })
}

function History() {
  const { data, isPending, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useHistory()
  const rows = data?.pages.flat() ?? []
  const days: { label: string; items: Movement[] }[] = []
  for (const m of rows) {
    const label = dayLabel(new Date(m.created_at))
    if (days.at(-1)?.label !== label) days.push({ label, items: [] })
    days.at(-1)!.items.push(m)
  }

  return (
    <Block title="Historial de stock">
      {isPending ? (
        <p className="text-lg">Cargando…</p>
      ) : isError ? (
        <Err>No se pudo leer el historial. Revisa tu internet y vuelve a abrir esta pantalla.</Err>
      ) : !rows.length ? (
        <p className="text-lg">Todavía no hay cambios de stock.</p>
      ) : (
        <div className="space-y-6">
          {days.map((d) => (
            <div key={d.label}>
              <h3 className="font-title text-xl font-bold">{d.label}</h3>
              <ul className="mt-2 divide-y-2 divide-dashed divide-disabled">
                {d.items.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 py-2">
                    <span className="w-24 shrink-0 whitespace-nowrap text-base tabular-nums">{new Date(m.created_at).toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-semibold leading-tight">{m.product_name} · {formatQuantity(m.quantity, m.unit)}</span>
                      <span className="block text-base">{m.user_name ?? 'Alguien'} · quedan {m.resulting_stock}</span>
                    </span>
                    <span className={`w-12 shrink-0 text-right font-title text-xl font-bold tabular-nums ${m.delta > 0 ? 'text-cat-fruit-leather-ink' : 'text-error'}`}>
                      {m.delta > 0 ? `+${m.delta}` : `−${-m.delta}`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {hasNextPage && (
            <button type="button" onClick={() => fetchNextPage()} disabled={isFetchingNextPage} className="btn btn-secondary w-full">
              {isFetchingNextPage ? 'Cargando…' : 'Ver más'}
            </button>
          )}
        </div>
      )}
    </Block>
  )
}

function Err({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-2 flex items-start gap-2 text-lg font-semibold text-error">
      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-oval bg-error text-base text-white">!</span>
      {children}
    </p>
  )
}
