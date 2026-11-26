import { useState, type ReactNode } from 'react'
import { defaultMessage, useSaveBusiness, WHATSAPP_RE, type Settings } from '../lib/inventory'
import { toast } from '../lib/toast'

export const field =
  'mt-1 block min-h-14 w-full rounded-md border-[3px] border-navy bg-white px-3 text-xl text-navy outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-teal aria-[invalid=true]:border-error'

export function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="stitch rounded-lg bg-cream p-5 shadow-paper">
      <h2 className="mb-4 font-title text-2xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

export function Err({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-2 flex items-start gap-2 text-lg font-semibold text-error">
      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-oval bg-error text-base text-white">!</span>
      {children}
    </p>
  )
}

/** The 8-digit number without 591 and without the spaces or dashes people type. */
const localNumber = (s: string) => s.replace(/\D/g, '').replace(/^591(?=\d{8}$)/, '')

/**
 * Owner name, WhatsApp, Facebook, delivery points and message: the business data the PDF and links use.
 * It lives only in the settings table; this form is the only way it gets there.
 */
export function BusinessForm({ settings, submitLabel, onSaved }: { settings: Settings; submitLabel: string; onSaved: () => void }) {
  const save = useSaveBusiness()
  const [owner, setOwner] = useState(settings.owner_name ?? '')
  const [phone, setPhone] = useState(WHATSAPP_RE.test(settings.whatsapp) ? settings.whatsapp.slice(3) : '')
  const [facebook, setFacebook] = useState(settings.facebook ?? '')
  const [points, setPoints] = useState(settings.delivery_points.length ? settings.delivery_points : [''])
  // Empty means "use the standard text with the owner's name", so it follows a name change.
  const [message, setMessage] = useState(settings.catalog_message ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    const number = localNumber(phone)
    const cleanPoints = points.map((p) => p.trim()).filter(Boolean)
    if (!owner.trim()) errs.owner = 'Escribe tu nombre, como quieres que te saluden tus clientes.'
    if (!/^[67]\d{7}$/.test(number)) errs.phone = 'Escribe tu número de celular de 8 números, por ejemplo 70000000.'
    if (!cleanPoints.length) errs.points = 'Escribe al menos un punto de entrega.'
    if (message.trim().length > 300) errs.message = 'El mensaje es muy largo. Usa menos de 300 letras.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    try {
      await save.mutateAsync({
        owner_name: owner.trim(),
        whatsapp: `591${number}`,
        facebook: facebook.trim() || null,
        delivery_points: cleanPoints,
        catalog_message: message.trim() || null,
      })
      setPoints(cleanPoints)
      onSaved()
    } catch {
      toast('No se pudo guardar. Revisa tu internet y vuelve a intentar.', 'error')
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-12">
      <Block title="Contacto">
        <label htmlFor="owner" className="text-lg font-semibold">Tu nombre</label>
        <p className="text-base">Sale en el catálogo: «Pedidos: {owner.trim() || 'tu nombre'}».</p>
        <input id="owner" value={owner} onChange={(e) => setOwner(e.target.value)} autoComplete="given-name" aria-invalid={!!errors.owner} className={field} />
        {errors.owner && <Err>{errors.owner}</Err>}

        <label htmlFor="phone" className="mt-5 block text-lg font-semibold">Tu WhatsApp</label>
        <div className="flex items-end gap-2">
          <span className="mb-4 shrink-0 text-xl font-semibold">+591</span>
          <input id="phone" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!errors.phone} className={field} />
        </div>
        {errors.phone && <Err>{errors.phone}</Err>}

        <label htmlFor="facebook" className="mt-5 block text-lg font-semibold">Facebook (opcional)</label>
        <input id="facebook" value={facebook} onChange={(e) => setFacebook(e.target.value)} className={field} />

        <label htmlFor="message" className="mt-5 block text-lg font-semibold">Mensaje de WhatsApp (opcional)</label>
        <p className="text-base">Lo que aparece escrito cuando un cliente escanea el código del catálogo. Si lo dejas vacío, se usa este:</p>
        <p className="mt-1 font-hand text-2xl">{defaultMessage(owner.trim() || 'tu nombre')}</p>
        <textarea id="message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} aria-invalid={!!errors.message} className={`${field} py-3`} />
        {errors.message && <Err>{errors.message}</Err>}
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

      {Object.keys(errors).length > 0 && <Err>Falta algo: revisa los mensajes en rojo.</Err>}
      <button type="submit" disabled={save.isPending} className="btn btn-primary min-h-16 w-full text-xl">
        {save.isPending ? 'Guardando…' : submitLabel}
      </button>
    </form>
  )
}
