import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { displayName, useSession } from '../lib/auth'
import { useSettings } from '../lib/inventory'
import { toast } from '../lib/toast'

export function Header() {
  const session = useSession()
  const menu = useRef<HTMLDetailsElement>(null)
  const { data: settings } = useSettings()
  const waLink = settings && `https://wa.me/${settings.whatsapp}`

  async function copyWhatsApp() {
    if (menu.current) menu.current.open = false
    if (!waLink) return
    try {
      await navigator.clipboard.writeText(waLink)
      toast('Enlace copiado. Pégalo en el chat del cliente.')
    } catch {
      toast(`No se pudo copiar. El enlace es: ${waLink}`, 'error')
    }
  }

  // Close the menu when tapping outside it.
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  if (!session) return null
  return (
    <header className="relative z-30 flex items-center gap-3 border-b-4 border-dashed border-ochre bg-cream px-4 py-3 md:px-6">
      <img src="/brand/mascot-192.png" alt="" className="size-12 rounded-oval border-[3px] border-navy" />
      <p className="font-title text-xl font-bold">Hola, {displayName(session.user)}</p>
      <Link to="/catalog" className="btn btn-accent ml-auto min-h-12 px-4 text-base">Catálogo</Link>
      <details ref={menu} className="relative">
        <summary className="btn btn-secondary min-h-12 cursor-pointer list-none px-4 text-base [&::-webkit-details-marker]:hidden">
          Menú
        </summary>
        <div className="absolute right-0 z-10 mt-3 flex w-72 flex-col gap-2 rounded-md bg-cream p-2 shadow-raised outline-2 outline-navy">
          <button className="btn btn-secondary w-full" onClick={copyWhatsApp} disabled={!waLink}>Copiar enlace de WhatsApp</button>
          <Link to="/settings" className="btn btn-secondary w-full">Ajustes</Link>
          <button className="btn btn-secondary w-full" onClick={() => supabase.auth.signOut()}>
            Cerrar sesión
          </button>
        </div>
      </details>
    </header>
  )
}
