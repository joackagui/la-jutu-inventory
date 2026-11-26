import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import type { Category } from '../components/Package'
import { CATEGORIES } from '../lib/brand'
import { Block, BusinessForm, Err, field } from '../components/BusinessForm'
import {
  formatQuantity,
  useCategories,
  useEmptyTrash,
  useHistory,
  useSaveQuickSizes,
  useSetActive,
  useSettings,
  useTrash,
  type Movement,
} from '../lib/inventory'
import { toast } from '../lib/toast'

export default function Settings() {
  const { data: settings } = useSettings()
  return (
    <div className="min-h-svh pb-16">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b-4 border-dashed border-ochre bg-cream px-4 py-3">
        <Link to="/" className="btn btn-secondary min-h-12 shrink-0 whitespace-nowrap px-4 text-base">← Volver</Link>
        <h1 className="font-title text-2xl font-bold">Ajustes</h1>
      </header>
      <main className="mx-auto max-w-2xl space-y-12 px-4 pt-6">
        {settings ? <BusinessForm settings={settings} submitLabel="Guardar datos" onSaved={() => toast('Datos guardados.')} /> : <p className="text-xl">Cargando…</p>}
        <QuickSizes />
        <Trash />
        <History />
      </main>
    </div>
  )
}

function QuickSizes() {
  const { data: categories } = useCategories()
  const save = useSaveQuickSizes()
  const [sizes, setSizes] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const loaded = useRef(false)

  // Fill the form once, when the data arrives.
  useEffect(() => {
    if (loaded.current || !categories) return
    loaded.current = true
    setSizes(Object.fromEntries(categories.map((c) => [c.id, c.quick_sizes.map((n) => n.toLocaleString('es-BO', { useGrouping: false })).join(', ')])))
  }, [categories])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const quick = {} as Record<Category, number[]>
    for (const c of CATEGORIES) {
      const nums = (sizes[c.id] ?? '').split(/[\s,;]+/).filter(Boolean).map(Number)
      if (nums.some((n) => !Number.isFinite(n) || n <= 0)) errs[c.id] = 'Escribe solo números mayores que 0, separados por comas. Ej.: 250, 400, 500'
      else if (nums.length > 6) errs[c.id] = 'Pon como máximo 6 tamaños.'
      else quick[c.id] = [...new Set(nums)].sort((a, b) => a - b)
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    try {
      await save.mutateAsync(quick)
      toast('Tamaños guardados.')
    } catch {
      toast('No se pudo guardar. Revisa tu internet y vuelve a intentar.', 'error')
    }
  }

  if (!categories) return null
  return (
    <form onSubmit={submit} noValidate>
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
        <button type="submit" disabled={save.isPending} className="btn btn-primary mt-6 w-full">
          {save.isPending ? 'Guardando…' : 'Guardar tamaños'}
        </button>
      </Block>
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
