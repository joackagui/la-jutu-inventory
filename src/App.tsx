import { lazy, Suspense, useSyncExternalStore } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { AuthProvider, useSession } from './lib/auth'
import { isSetupComplete, useSettings } from './lib/inventory'
import { Toaster } from './components/Toaster'
import Inventory from './pages/Inventory'
import Login from './pages/Login'
import StyleGuide from './pages/StyleGuide'

// The form is only needed when adding/editing, so it loads apart from the inventory.
const ProductForm = lazy(() => import('./pages/ProductForm'))
const Catalog = lazy(() => import('./pages/Catalog'))
const Settings = lazy(() => import('./pages/Settings'))
const Setup = lazy(() => import('./pages/Setup'))

function Loading() {
  return (
    <div role="status" className="grid min-h-svh place-items-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <img src="/brand/mascot.png" alt="" className="size-28 motion-safe:animate-pulse" />
        <p className="font-title text-2xl font-bold text-navy">Cargando…</p>
      </div>
    </div>
  )
}

const onLineEvents = (cb: () => void) => {
  addEventListener('online', cb)
  addEventListener('offline', cb)
  return () => {
    removeEventListener('online', cb)
    removeEventListener('offline', cb)
  }
}

/** Covers the app while there's no internet: without Supabase nothing on screen can be trusted. */
function Offline() {
  const online = useSyncExternalStore(onLineEvents, () => navigator.onLine)
  if (online) return null
  return (
    <div role="alert" className="fixed inset-0 z-50 grid place-items-center bg-kraft p-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <img src="/brand/mascot-192.png" alt="" className="size-40 rounded-oval border-4 border-navy" />
        <p className="font-title text-2xl font-bold text-navy">Sin conexión. Revisa tu internet y vuelve a intentar.</p>
        <button type="button" onClick={() => location.reload()} className="btn btn-primary w-full">Volver a intentar</button>
      </div>
    </div>
  )
}

function RequireSession() {
  const session = useSession()
  const location = useLocation()
  if (session === undefined) return null // reading the saved session: avoids a flash of /login
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}

/** Until the business data is filled in, every screen sends the owner to /setup. */
function RequireSetup() {
  const { data: settings } = useSettings()
  const { pathname } = useLocation()
  if (settings && !isSetupComplete(settings) && pathname !== '/setup') return <Navigate to="/setup" replace />
  return <Outlet />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/style" element={<StyleGuide />} />
          <Route element={<RequireSession />}>
            <Route element={<RequireSetup />}>
              <Route path="/" element={<Inventory />} />
              <Route path="/products/new" element={<Suspense fallback={<Loading />}><ProductForm /></Suspense>} />
              <Route path="/products/:id/edit" element={<Suspense fallback={<Loading />}><ProductForm /></Suspense>} />
              <Route path="/catalog" element={<Suspense fallback={<Loading />}><Catalog /></Suspense>} />
              <Route path="/settings" element={<Suspense fallback={<Loading />}><Settings /></Suspense>} />
              <Route path="/setup" element={<Suspense fallback={<Loading />}><Setup /></Suspense>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Route>
        </Routes>
        <Toaster />
        <Offline />
      </BrowserRouter>
    </AuthProvider>
  )
}
