import { useNavigate } from 'react-router'
import { BusinessForm } from '../components/BusinessForm'
import { useSettings } from '../lib/inventory'
import { toast } from '../lib/toast'

/** Shown after login while the business data is incomplete; afterwards it is edited in Ajustes. */
export default function Setup() {
  const { data: settings, isError } = useSettings()
  const navigate = useNavigate()
  return (
    <div className="min-h-svh pb-16">
      <header className="flex items-center gap-3 border-b-4 border-dashed border-ochre bg-cream px-4 py-3">
        <img src="/brand/mascot-192.png" alt="" className="size-12 rounded-oval border-[3px] border-navy" />
        <h1 className="font-title text-2xl font-bold">Datos de tu negocio</h1>
      </header>
      <main className="mx-auto max-w-2xl space-y-8 px-4 pt-6">
        <p className="text-xl">Antes de empezar, cuéntanos cómo te encuentran tus clientes. Esto sale en tu catálogo y lo puedes cambiar cuando quieras en Ajustes.</p>
        {isError ? (
          <p role="alert" className="text-lg font-semibold text-error">No se pudieron leer tus datos. Revisa tu internet y vuelve a abrir la app.</p>
        ) : settings ? (
          <BusinessForm
            settings={settings}
            submitLabel="Guardar y empezar"
            onSaved={() => {
              toast('¡Listo! Ya puedes usar la app.')
              navigate('/', { replace: true })
            }}
          />
        ) : (
          <p className="text-xl">Cargando…</p>
        )}
      </main>
    </div>
  )
}
