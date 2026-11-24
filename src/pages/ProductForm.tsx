import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { z } from 'zod'
import { Package, type Category } from '../components/Package'
import { CATEGORIES, catToken, defaultSweetener, FRUITS, SWEETENERS, type Sweetener } from '../lib/brand'
import {
  compressPhoto,
  findTwin,
  saveErrorMessage,
  useCategories,
  useProducts,
  useSaveProduct,
  useSetActive,
  type Product,
  type Unit,
} from '../lib/inventory'
import { toast } from '../lib/toast'

const UNITS: Unit[] = ['g', 'ml', 'unidades']
/** Used until the categories (with their own default unit) have loaded. */
const fallbackUnit = (c?: Category): Unit => (c === 'fruit_leather' ? 'unidades' : 'g')
const CATEGORY_IDS = CATEGORIES.map((c) => c.id) as [Category, ...Category[]]
const SWEETENER_IDS = SWEETENERS.map((s) => s.id) as [Sweetener, ...Sweetener[]]

/** Shown under "Nota" as one-tap suggestions. */
const NOTE_IDEAS: Record<Category, string[]> = {
  jam: ['Refrigerar después de abrir'],
  dried_fruit: ['Guardar en lugar fresco y seco'],
  fruit_leather: ['Guardar en lugar fresco y seco'],
  fruit_pulp: ['Mantener congelada', 'No volver a congelar'],
  honey: ['Miel pura de abeja'],
}

// Commas are accepted as decimal point ("25,50").
// shortcut: empty number fields start as undefined (RHF shows NaN as "NaN"); zod reports them as missing.
const EMPTY = undefined as unknown as number
const num = (v: unknown) => (v === '' || v == null ? NaN : Number(String(v).replace(',', '.')))

const schema = z.object({
  category_id: z.enum(CATEGORY_IDS, { error: 'Elige qué producto es.' }),
  name: z.string().trim().min(1, 'Escribe el nombre, por ejemplo “Frutilla”.').max(60, 'El nombre es muy largo.'),
  sweetener: z.enum(SWEETENER_IDS),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Elige un color.'),
  note: z.string().max(200, 'La nota es muy larga.'),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        quantity: z.number({ error: 'Escribe la cantidad.' }).positive('La cantidad tiene que ser mayor que 0.'),
        unit: z.enum(UNITS),
        price_bs: z.number({ error: 'Escribe el precio.' }).min(0, 'El precio no puede ser menor que 0.').max(999999, 'El precio es muy alto.'),
        stock: z.number({ error: 'Escribe cuántos hay.' }).int('Escribe un número entero.').min(0, 'No puede ser menor que 0.'),
      }),
    )
    .min(1, 'Agrega al menos un tamaño.'),
})
type FormIn = z.input<typeof schema>
type FormOut = z.output<typeof schema>

export default function ProductForm() {
  const { id } = useParams()
  const { data: products, isPending } = useProducts()
  // key: /new → /:id/edit (after Recuperar) must start a fresh form, not keep the old state.
  if (!id) return <Editor key="new" />
  if (isPending) return <p className="p-8 text-center text-xl">Cargando…</p>
  const product = products?.find((p) => p.id === id)
  if (!product)
    return (
      <main className="p-8 text-center text-xl">
        <p>No se encontró ese producto.</p>
        <Link to="/" className="btn btn-primary mt-4">Volver al inventario</Link>
      </main>
    )
  return <Editor key={product.id} product={product} />
}

function Editor({ product }: { product?: Product }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { data: categories } = useCategories()
  const save = useSaveProduct(product)
  const setActive = useSetActive()
  const [saveError, setSaveError] = useState('')
  const [twinId, setTwinId] = useState<string | null>(null)

  const preset = params.get('category') as Category | null
  const startCat = product?.category_id ?? (preset && CATEGORY_IDS.includes(preset) ? preset : undefined)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: {
      category_id: startCat,
      name: product?.name ?? '',
      sweetener: product?.sweetener ?? (startCat ? defaultSweetener(startCat) : 'none'),
      color: product?.color ?? '',
      note: product?.note ?? '',
      variants: product?.variants.map((v) => ({ id: v.id, quantity: v.quantity, unit: v.unit as Unit, price_bs: v.price_bs, stock: v.stock })) ?? [
        { quantity: startCat === 'jam' ? 400 : EMPTY, unit: fallbackUnit(startCat), price_bs: EMPTY, stock: 0 },
      ],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'variants' })
  const category = watch('category_id')
  const color = watch('color')
  const sweetener = watch('sweetener')
  const catRow = categories?.find((c) => c.id === category)

  // Photo: undefined = keep, null = removed, Blob = new.
  const [photo, setPhoto] = useState<Blob | null | undefined>(undefined)
  const [preview, setPreview] = useState<string | null>(product?.photo_url ?? null)
  const [photoBusy, setPhotoBusy] = useState(false)
  useEffect(() => () => { if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview) }, [preview])

  async function pickPhoto(file?: File) {
    if (!file) return
    setPhotoBusy(true)
    try {
      const blob = await compressPhoto(file)
      setPhoto(blob)
      setPreview(URL.createObjectURL(blob))
    } catch {
      toast('No se pudo abrir esa foto. Prueba con otra.', 'error')
    } finally {
      setPhotoBusy(false)
    }
  }

  function pickCategory(c: Category) {
    setValue('category_id', c, { shouldValidate: true })
    if (!product) setValue('sweetener', defaultSweetener(c))
    const unit = categories?.find((r) => r.id === c)?.default_unit
    // New rows follow the category's usual unit; saved ones keep theirs.
    // (useFieldArray's `f.id` is its own render key, so the saved row id is read from the form values.)
    if (unit) fields.forEach((_, i) => !getValues(`variants.${i}.id`) && setValue(`variants.${i}.unit`, unit))
  }

  const onSubmit = handleSubmit(async (values) => {
    setSaveError('')
    setTwinId(null)
    try {
      const twin = await findTwin(values, product?.id)
      if (twin?.active) {
        const phrase = SWEETENERS.find((x) => x.id === values.sweetener)!.phrase
        const cat = CATEGORIES.find((c) => c.id === values.category_id)!.name
        setError('name', { message: `Ya existe «${values.name.trim()}» ${phrase} en ${cat}.` }, { shouldFocus: true })
        return
      }
      // A deleted twin doesn't block saving, but on a new product it's likely the same one: offer it back.
      if (twin && !product) {
        setTwinId(twin.id)
        return
      }
      await save.mutateAsync({ ...values, photo })
      toast(`Guardado: ${values.name.trim()}`)
      navigate('/')
    } catch (e) {
      setSaveError(saveErrorMessage(e))
    }
  })

  async function recover() {
    if (!twinId) return
    try {
      await setActive.mutateAsync({ id: twinId, active: true })
      navigate(`/products/${twinId}/edit?recovered=1`, { replace: true })
      window.scrollTo(0, 0)
    } catch {
      toast('No se pudo recuperar. Revisa tu internet y vuelve a intentar.', 'error')
    }
  }

  const confirmRef = useRef<HTMLDialogElement>(null)
  async function softDelete() {
    if (!product) return
    confirmRef.current?.close()
    try {
      await setActive.mutateAsync({ id: product.id, active: false })
      navigate('/')
      toast(`Borraste “${product.name}”.`, 'undo', () =>
        setActive.mutate(
          { id: product.id, active: true },
          { onError: () => toast('No se pudo deshacer. Revisa tu internet.', 'error') },
        ),
      )
    } catch {
      toast('No se pudo borrar. Revisa tu internet y vuelve a intentar.', 'error')
    }
  }

  const ink = category ? `var(--color-cat-${catToken(category)}-ink)` : 'var(--color-navy)'

  return (
    <div className="min-h-svh bg-cream md:bg-transparent md:py-8">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b-4 border-dashed border-ochre bg-cream px-4 py-3 md:static md:mx-auto md:max-w-2xl md:rounded-t-lg">
        <Link to="/" className="btn btn-secondary min-h-12 shrink-0 whitespace-nowrap px-4 text-base">← Volver</Link>
        <h1 className="font-title text-2xl font-bold">{product ? 'Editar producto' : 'Nuevo producto'}</h1>
      </header>

      <form onSubmit={onSubmit} noValidate className="space-y-10 px-4 pb-16 pt-6 md:mx-auto md:max-w-2xl md:rounded-b-lg md:bg-cream md:px-8 md:shadow-raised">
        {product && params.has('recovered') && (
          <p role="status" className="stitch flex items-center gap-3 rounded-md bg-white p-4 text-xl font-bold" style={{ '--stitch': 'var(--color-ochre)' } as CSSProperties}>
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-oval bg-navy text-2xl text-white">!</span>
            Recuperaste «{product.name}». Revisa cuántos tienes ahora.
          </p>
        )}
        <Step n={1} title="¿Qué es?" error={errors.category_id?.message}>
          <div role="radiogroup" aria-label="Categoría" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CATEGORIES.map((c) => {
              const tok = catToken(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={category === c.id}
                  onClick={() => pickCategory(c.id)}
                  style={{ '--accent': `var(--color-cat-${tok})`, '--pastel': `var(--color-cat-${tok}-pastel)` } as CSSProperties}
                  className="flex min-h-36 flex-col items-center justify-center gap-1 rounded-md border-[3px] border-(--accent) bg-white p-2 text-center text-lg font-bold aria-checked:bg-(--pastel) aria-checked:shadow-[0_4px_0_var(--accent)]"
                >
                  <Package category={c.id} color={category === c.id && color ? color : FRUITS.find((f) => f.name === c.examples[0])!.hex} size="sm" />
                  {c.name}
                </button>
              )
            })}
          </div>
        </Step>

        <Step n={2} title="Nombre" error={errors.name?.message} htmlFor="name">
          <input
            id="name"
            {...register('name')}
            placeholder={`Ej.: ${(CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0]).examples.join(', ')}`}
            aria-invalid={!!errors.name}
            className={field}
          />
        </Step>

        <Step n={3} title="¿Con qué está endulzado?">
          <div role="radiogroup" aria-label="Endulzante" className="grid grid-cols-2 gap-3">
            {SWEETENERS.map((x) => (
              <button
                key={x.id}
                type="button"
                role="radio"
                aria-checked={sweetener === x.id}
                onClick={() => setValue('sweetener', x.id)}
                className="min-h-16 rounded-md border-[3px] border-navy bg-white px-3 text-lg font-bold aria-checked:bg-navy aria-checked:text-white"
              >
                {x.label}
              </button>
            ))}
          </div>
        </Step>

        <Step n={4} title="Elige el color" error={errors.color?.message}>
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <div className="flex w-44 shrink-0 justify-center rounded-md bg-white p-3" aria-hidden>
              {category && color ? <Package category={category} color={color} size="md" /> : <p className="py-10 text-center text-base">Elige qué es y un color para ver el envase</p>}
            </div>
            <div role="radiogroup" aria-label="Color" className="grid w-full grid-cols-3 gap-2 sm:grid-cols-4">
              {FRUITS.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  role="radio"
                  aria-checked={color.toLowerCase() === f.hex.toLowerCase()}
                  onClick={() => setValue('color', f.hex, { shouldValidate: true })}
                  className="flex min-h-12 flex-col items-center gap-1 rounded-md p-1 text-sm font-semibold aria-checked:bg-white aria-checked:outline-3 aria-checked:outline-navy"
                >
                  <span className="size-12 rounded-oval border-[3px] border-navy" style={{ background: f.hex }} />
                  {f.name}
                </button>
              ))}
              <label className="flex min-h-12 cursor-pointer flex-col items-center gap-1 rounded-md p-1 text-center text-sm font-semibold has-checked:bg-white">
                <span
                  className="relative size-12 overflow-hidden rounded-oval border-[3px] border-dashed border-navy"
                  style={{ background: color && !FRUITS.some((f) => f.hex.toLowerCase() === color.toLowerCase()) ? color : 'conic-gradient(#C8234A,#F4D03F,#4E8F2A,#0E6F7A,#7457D8,#C8234A)' }}
                >
                  <input
                    type="color"
                    value={color || '#C8234A'}
                    onChange={(e) => setValue('color', e.target.value.toUpperCase(), { shouldValidate: true })}
                    className="absolute inset-0 size-full cursor-pointer opacity-0"
                  />
                </span>
                Otro color
              </label>
            </div>
          </div>
        </Step>

        <Step n={5} title="Foto (opcional)">
          {preview && <img src={preview} alt="Foto del producto" className="mb-3 max-h-64 rounded-md border-[3px] border-navy object-cover" />}
          <div className="flex flex-wrap gap-3">
            <label className="btn btn-secondary cursor-pointer">
              {photoBusy ? 'Preparando foto…' : 'Tomar foto'}
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
            </label>
            <label className="btn btn-secondary cursor-pointer">
              Elegir de la galería
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
            </label>
            {preview && (
              <button type="button" className="btn btn-secondary text-error" onClick={() => { setPhoto(null); setPreview(null) }}>
                Quitar foto
              </button>
            )}
          </div>
        </Step>

        <Step n={6} title="Tamaños y precios" error={errors.variants?.root?.message ?? errors.variants?.message}>
          <div className="space-y-4">
            {fields.map((f, i) => {
              const err = errors.variants?.[i]
              return (
                <fieldset key={f.id} className="stitch rounded-md bg-white p-4 pt-3" style={{ '--stitch': ink } as CSSProperties}>
                  <legend className="sr-only">Tamaño {i + 1}</legend>
                  <p className="text-lg font-semibold">Cantidad</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {catRow?.quick_sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={watch(`variants.${i}.quantity`) === s}
                        onClick={() => setValue(`variants.${i}.quantity`, s, { shouldValidate: true })}
                        className="min-h-12 min-w-16 rounded-md border-[3px] border-navy bg-cream px-3 text-lg font-bold aria-pressed:bg-navy aria-pressed:text-white"
                      >
                        {s.toLocaleString('es-BO')}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <label className="text-base font-semibold">
                      Otra cantidad
                      <input inputMode="decimal" {...register(`variants.${i}.quantity`, { setValueAs: num })} aria-invalid={!!err?.quantity} className={field} />
                    </label>
                    <label className="text-base font-semibold">
                      Unidad
                      <select {...register(`variants.${i}.unit`)} className={field}>
                        {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </label>
                    <label className="text-base font-semibold">
                      Precio (Bs)
                      <input inputMode="decimal" {...register(`variants.${i}.price_bs`, { setValueAs: num })} aria-invalid={!!err?.price_bs} className={field} />
                    </label>
                    <label className="text-base font-semibold">
                      {getValues(`variants.${i}.id`) ? '¿Cuántos hay ahora?' : '¿Cuántos hay?'}
                      <input inputMode="numeric" {...register(`variants.${i}.stock`, { setValueAs: num })} aria-invalid={!!err?.stock} className={field} />
                    </label>
                  </div>
                  {[err?.quantity, err?.price_bs, err?.stock].map((e) => e?.message && <FieldError key={e.message}>{e.message}</FieldError>)}
                  {fields.length > 1 && (
                    <button type="button" onClick={() => remove(i)} className="mt-3 min-h-12 rounded-sm px-2 text-lg font-semibold text-error underline decoration-2 underline-offset-4">
                      Quitar este tamaño
                    </button>
                  )}
                </fieldset>
              )
            })}
            <button
              type="button"
              className="btn btn-secondary w-full"
              onClick={() => append({ quantity: EMPTY, unit: catRow?.default_unit ?? fallbackUnit(category), price_bs: EMPTY, stock: 0 })}
            >
              + Agregar otro tamaño
            </button>
          </div>
        </Step>

        <Step n={7} title="Nota (opcional)" htmlFor="note" error={errors.note?.message}>
          <textarea id="note" rows={2} {...register('note')} className={`${field} h-auto py-3`} />
          {category && (
            <div className="mt-2 flex flex-wrap gap-2">
              {NOTE_IDEAS[category].map((idea) => (
                <button key={idea} type="button" onClick={() => setValue('note', idea)} className="min-h-12 rounded-pill border-2 border-dashed border-navy bg-white px-4 text-base font-semibold">
                  {idea}
                </button>
              ))}
            </div>
          )}
        </Step>

        {twinId && (
          <div role="alert" className="stitch rounded-md bg-white p-4" style={{ '--stitch': 'var(--color-ochre)' } as CSSProperties}>
            <p className="text-xl font-bold">Ya tenías «{watch('name').trim()}» guardado. ¿Quieres recuperarlo?</p>
            <button type="button" onClick={recover} disabled={setActive.isPending} className="btn btn-accent mt-3 w-full">
              {setActive.isPending ? 'Recuperando…' : 'Recuperar'}
            </button>
          </div>
        )}
        {saveError && <FieldError>{saveError}</FieldError>}
        {Object.keys(errors).length > 0 && <FieldError>Falta algo: revisa los mensajes en rojo.</FieldError>}
        <button type="submit" disabled={isSubmitting || photoBusy} className="btn btn-primary min-h-16 w-full text-xl">
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>

        {product && (
          <div className="border-t-4 border-dashed border-disabled pt-8">
            <button type="button" onClick={() => confirmRef.current?.showModal()} className="btn w-full border-[3px] border-error bg-white text-error">
              Borrar producto
            </button>
          </div>
        )}
      </form>

      {product && (
        <dialog ref={confirmRef} className="m-auto w-[min(92vw,28rem)] rounded-lg bg-cream p-6 text-navy shadow-raised backdrop:bg-navy/50">
          <p className="font-title text-2xl font-bold">¿Borrar “{product.name}”?</p>
          <p className="mt-2 text-lg">Va a desaparecer de tu inventario. Tendrás unos segundos para deshacerlo.</p>
          <div className="mt-6 flex flex-col gap-3">
            <button type="button" onClick={softDelete} className="btn w-full bg-error text-white">Sí, borrar</button>
            <button type="button" onClick={() => confirmRef.current?.close()} className="btn btn-secondary w-full">No, volver</button>
          </div>
        </dialog>
      )}
    </div>
  )
}

const field =
  'mt-1 block h-14 w-full rounded-md border-[3px] border-navy bg-white px-3 text-xl text-navy outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-teal aria-[invalid=true]:border-error'

function Step({ n, title, error, htmlFor, children }: { n: number; title: string; error?: string; htmlFor?: string; children: ReactNode }) {
  const Title = htmlFor ? 'label' : 'h2'
  return (
    <section>
      <Title htmlFor={htmlFor} className="mb-3 flex items-center gap-3 font-title text-2xl font-bold">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-oval bg-navy text-xl text-white">{n}</span>
        {title}
      </Title>
      {children}
      {error && <FieldError>{error}</FieldError>}
    </section>
  )
}

function FieldError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-2 flex items-start gap-2 text-lg font-semibold text-error">
      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-oval bg-error text-base text-white">!</span>
      {children}
    </p>
  )
}
