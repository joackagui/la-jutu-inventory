import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router'
import { AuthProvider, useSession } from './lib/auth'
import { Toaster } from './components/Toaster'
import Inventory from './pages/Inventory'
import Login from './pages/Login'
import ProductForm from './pages/ProductForm'
import StyleGuide from './pages/StyleGuide'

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
            <Route path="/products/new" element={<ProductForm />} />
            <Route path="/products/:id/edit" element={<ProductForm />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  )
}
