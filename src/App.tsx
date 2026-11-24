import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { AuthProvider, useSession } from './lib/auth'
import { Toaster } from './components/Toaster'
import Inventory from './pages/Inventory'
import Login from './pages/Login'
import StyleGuide from './pages/StyleGuide'

// The form is only needed when adding/editing, so it loads apart from the inventory.
const ProductForm = lazy(() => import('./pages/ProductForm'))
const Catalog = lazy(() => import('./pages/Catalog'))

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

function RequireSession() {
  const session = useSession()
  const location = useLocation()
  if (session === undefined) return null // reading the saved session: avoids a flash of /login
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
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
            <Route path="/" element={<Inventory />} />
            <Route path="/products/new" element={<Suspense fallback={<Loading />}><ProductForm /></Suspense>} />
            <Route path="/products/:id/edit" element={<Suspense fallback={<Loading />}><ProductForm /></Suspense>} />
            <Route path="/catalog" element={<Suspense fallback={<Loading />}><Catalog /></Suspense>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  )
}
