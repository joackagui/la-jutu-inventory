import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Category } from '../components/Package'
import type { Sweetener } from './brand'
import type { Database, Tables } from './database.types'
import { supabase } from './supabase'
import { toast } from './toast'

export type Unit = 'g' | 'ml' | 'unidades'
export type Variant = Tables<'variants'>
export type Product = Omit<Tables<'products'>, 'category_id' | 'sweetener'> & {
  category_id: Category
  sweetener: Sweetener
  variants: Variant[]
  /** Signed URL of the photo, valid for an hour. */
  photo_url: string | null
}
export type CategoryRow = Omit<Tables<'categories'>, 'id' | 'default_unit'> & { id: Category; default_unit: Unit }

const PRODUCTS = ['products'] as const

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('sort_order')
      if (error) throw error
      return data as CategoryRow[]
    },
  })
}

export function useProducts() {
  return useQuery({
    queryKey: PRODUCTS,
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from('products')
        .select('*, variants(*)')
        .eq('active', true)
        .order('sort_order')
        .order('name')
      if (error) throw error
      const paths = data.flatMap((p) => (p.photo_path ? [p.photo_path] : []))
      const urls = new Map<string, string>()
      if (paths.length) {
        const { data: signed } = await supabase.storage.from('products').createSignedUrls(paths, 3600)
        signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl))
      }
      return data.map((p) => ({
        ...p,
        category_id: p.category_id as Category,
        sweetener: p.sweetener as Sweetener,
        variants: [...p.variants].sort((a, b) => a.sort_order - b.sort_order || a.quantity - b.quantity),
        photo_url: p.photo_path ? (urls.get(p.photo_path) ?? null) : null,
      }))
    },
  })
}

function bumpStock(products: Product[] | undefined, variantId: string, delta: number) {
  return products?.map((p) => ({
    ...p,
    variants: p.variants.map((v) => (v.id === variantId ? { ...v, stock: Math.max(0, v.stock + delta) } : v)),
  }))
}

/** + / − on a variant: updates the screen first, undoes it if the server says no. */
export function useChangeStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationKey: ['change_stock'],
    mutationFn: async ({ variantId, delta }: { variantId: string; delta: number }) => {
      const { data, error } = await supabase.rpc('change_stock', { variant_id: variantId, delta })
      if (error) throw error
      return data
    },
    onMutate: async ({ variantId, delta }) => {
      await qc.cancelQueries({ queryKey: PRODUCTS })
      qc.setQueryData<Product[]>(PRODUCTS, (old) => bumpStock(old, variantId, delta))
    },
    // Reverting by -delta (not a snapshot) keeps other quick taps that did go through.
    onError: (_e, { variantId, delta }) => {
      qc.setQueryData<Product[]>(PRODUCTS, (old) => bumpStock(old, variantId, -delta))
      toast('No se pudo cambiar la cantidad. Revisa tu internet y toca de nuevo.', 'error')
    },
    onSettled: () => {
      // Refetch only after the last pending tap, so the numbers don't jump mid-tapping.
      if (qc.isMutating({ mutationKey: ['change_stock'] }) === 1) qc.invalidateQueries({ queryKey: PRODUCTS })
    },
  })
}

export type VariantInput = { id?: string; quantity: number; unit: Unit; price_bs: number; stock: number }
export type ProductInput = {
  category_id: Category
  name: string
  sweetener: Sweetener
  color: string
  note: string
  variants: VariantInput[]
  /** undefined = keep the current photo, null = remove it, Blob = new photo. */
  photo?: Blob | null
}

/** Shrinks a photo to ~800px on its long side as WebP, in the browser. */
export async function compressPhoto(file: File): Promise<Blob> {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, 800 / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close()
  return new Promise((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(new Error('compress failed'))), 'image/webp', 0.8),
  )
}

/** Plain Spanish message for a save error. */
export function saveErrorMessage(e: unknown) {
  const code = (e as { code?: string })?.code
  if (code === '23505') return 'Ya existe un producto igual (mismo nombre y endulzante). Cambia el nombre o el endulzante.'
  if (/fetch|network/i.test(String((e as Error)?.message))) return 'No se pudo guardar. Revisa tu internet y vuelve a intentar.'
  return 'No se pudo guardar. Espera un momento y vuelve a intentar.'
}

export function useSaveProduct(existing?: Product) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: ProductInput) => {
      let photo_path = existing?.photo_path ?? null
      if (input.photo !== undefined) {
        if (input.photo) {
          const path = `${crypto.randomUUID()}.webp`
          const { error } = await supabase.storage.from('products').upload(path, input.photo, { contentType: 'image/webp' })
          if (error) throw error
          photo_path = path
        } else photo_path = null
      }
      const row = { category_id: input.category_id, name: input.name.trim(), sweetener: input.sweetener, color: input.color, note: input.note.trim() || null, photo_path }
      const { data: product, error } = existing
        ? await supabase.from('products').update(row).eq('id', existing.id).select('id').single()
        : await supabase.from('products').insert(row).select('id').single()
      if (error) throw error

      const keep = input.variants.flatMap((v) => (v.id ? [v.id] : []))
      const removed = existing?.variants.filter((v) => !keep.includes(v.id)).map((v) => v.id) ?? []
      if (removed.length) {
        const { error: e } = await supabase.from('variants').delete().in('id', removed)
        if (e) throw e
      }
      for (const [i, v] of input.variants.entries()) {
        const data = { product_id: product.id, quantity: v.quantity, unit: v.unit, price_bs: v.price_bs, stock: v.stock, sort_order: i }
        const { error: e } = v.id
          ? await supabase.from('variants').update(data).eq('id', v.id)
          : await supabase.from('variants').insert(data)
        if (e) throw e
      }
      // Old photo goes only after everything else saved.
      if (existing?.photo_path && existing.photo_path !== photo_path) {
        await supabase.storage.from('products').remove([existing.photo_path])
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: PRODUCTS }),
  })
}

/** Soft delete (active=false). The real delete lives in Ajustes. */
export function useSetActive() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from('products').update({ active }).eq('id', id)
      if (error) throw error
    },
    onSettled: () => qc.invalidateQueries({ queryKey: PRODUCTS }),
  })
}

/** Another product (active or deleted) with the same category, name and sweetener. */
export async function findTwin(input: Pick<ProductInput, 'category_id' | 'name' | 'sweetener'>, exceptId?: string) {
  let q = supabase
    .from('products')
    .select('id, active')
    .eq('category_id', input.category_id)
    .eq('name', input.name.trim())
    .eq('sweetener', input.sweetener)
    .order('active', { ascending: false })
    .limit(1)
  if (exceptId) q = q.neq('id', exceptId)
  const { data, error } = await q
  if (error) throw error
  return data[0] ?? null
}

export const isSoldOut = (p: Product) => p.variants.every((v) => v.stock === 0)

/** "400 g", "5 unidades", "1 unidad". */
export function formatQuantity(quantity: number, unit: string) {
  if (unit === 'unidades') return `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`
  return `${quantity.toLocaleString('es-BO')} ${unit}`
}

/** "Bs 25" or "Bs 25,50". */
export function formatPrice(price: number) {
  return `Bs ${price.toLocaleString('es-BO', { minimumFractionDigits: Number.isInteger(price) ? 0 : 2, maximumFractionDigits: 2 })}`
}

export type Settings = Tables<'settings'>

/** The pre-filled WhatsApp text when the owner hasn't written her own. No real data lives in the code. */
export const defaultMessage = (owner: string) => `Hola ${owner}, vi tu catálogo de La Jut'u y quiero pedir…`
export const whatsappMessage = (s: Settings) => s.catalog_message ?? defaultMessage(s.owner_name ?? '')

/** WhatsApp is stored as 591 + the 8-digit Bolivian number. */
export const WHATSAPP_RE = /^591\d{8}$/

/** Everything the PDF and the WhatsApp link need. Until then the app asks for it (/setup). */
export const isSetupComplete = (s: Settings) =>
  !!s.owner_name?.trim() && WHATSAPP_RE.test(s.whatsapp) && s.delivery_points.some((p) => p.trim())

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('settings').select('*').single()
      if (error) throw error
      return data
    },
  })
}

export type BusinessInput = Pick<Settings, 'owner_name' | 'whatsapp' | 'facebook' | 'delivery_points' | 'catalog_message'>

export function useSaveBusiness() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: BusinessInput) => {
      const { error } = await supabase.from('settings').update(input).eq('id', true)
      if (error) throw error
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  })
}

export function useSaveQuickSizes() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (sizes: Record<Category, number[]>) => {
      for (const [id, quick_sizes] of Object.entries(sizes)) {
        const { error } = await supabase.from('categories').update({ quick_sizes }).eq('id', id)
        if (error) throw error
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  })
}

/** Soft-deleted products (the "papelera"). */
export function useTrash() {
  return useQuery({
    queryKey: ['trash'],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('id, name, category_id, photo_path, updated_at').eq('active', false).order('updated_at', { ascending: false })
      if (error) throw error
      return data.map((p) => ({ ...p, category_id: p.category_id as Category }))
    },
  })
}

/** Deletes trashed products for good: sizes go with them (cascade), photos are removed from storage. */
export function useEmptyTrash() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (items: { id: string; photo_path: string | null }[]) => {
      const { error } = await supabase.from('products').delete().in('id', items.map((p) => p.id)).eq('active', false)
      if (error) throw error
      const photos = items.flatMap((p) => (p.photo_path ? [p.photo_path] : []))
      // A leftover photo is only wasted space, so a failure here is not reported.
      if (photos.length) await supabase.storage.from('products').remove(photos)
    },
    onSettled: () => Promise.all([qc.invalidateQueries({ queryKey: ['trash'] }), qc.invalidateQueries({ queryKey: ['history'] })]),
  })
}

export type Movement = Database['public']['Functions']['stock_history']['Returns'][number]
const HISTORY_PAGE = 100

export function useHistory() {
  return useInfiniteQuery({
    queryKey: ['history'],
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase.rpc('stock_history', { before_id: pageParam, max_rows: HISTORY_PAGE })
      if (error) throw error
      return data
    },
    getNextPageParam: (last) => (last.length === HISTORY_PAGE ? last[last.length - 1].id : undefined),
  })
}
