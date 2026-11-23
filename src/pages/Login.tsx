import { useState, type CSSProperties, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { signInErrorMessage, useSession } from '../lib/auth'
import { supabase } from '../lib/supabase'

const field =
  'mt-2 block h-16 w-full rounded-md border-[3px] border-navy bg-white px-4 text-xl text-navy outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-teal aria-[invalid=true]:border-error'

export default function Login() {
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to={from} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Escribe tu correo y tu contraseña para entrar.')
      return
    }
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setError(signInErrorMessage(error))
    else navigate(from, { replace: true })
  }

  return (
    <main className="grid min-h-svh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <img
          src="/brand/mascot.png"
          alt="Mascota de La Jut'u: niña de pelo rizado entre flores"
          className="relative z-10 mx-auto -mb-20 size-48 animate-drop rounded-oval border-[6px] border-white shadow-[0_0_0_4px_var(--color-navy),6px_8px_0_4px_var(--color-shadow)] sm:size-56"
        />
        <section className="animate-stick overflow-hidden rounded-lg bg-cream shadow-raised" aria-labelledby="login-title">
          {/* Gingham lid in strawberry, like the jam jars */}
          <div className="gingham scallop h-28" style={{ '--fruit': '#C8234A' } as CSSProperties} />
          <div className="stitch px-6 pb-8 pt-10 sm:px-8" style={{ '--stitch': 'var(--color-cat-jam-ink)' } as CSSProperties}>
            <h1 id="login-title" className="logo text-center text-[clamp(52px,14vw,72px)] leading-none -rotate-2">La Jut'u</h1>
            <p className="mt-2 text-center font-hand text-3xl font-bold text-cat-jam-ink -rotate-1">¡Qué gusto verte!</p>

            <form onSubmit={submit} noValidate className="mt-8 space-y-6">
              <label className="block text-lg font-semibold">
                Correo
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  className={field}
                />
              </label>

              <div>
                <label htmlFor="password" className="block text-lg font-semibold">Contraseña</label>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'login-error' : undefined}
                  className={field}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  aria-controls="password"
                  className="mt-2 min-h-12 rounded-sm px-2 text-lg font-semibold text-teal underline decoration-2 underline-offset-4"
                >
                  {showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                </button>
              </div>

              {error && (
                <p id="login-error" role="alert" className="flex items-start gap-3 rounded-md border-[3px] border-error bg-white p-4 text-lg font-semibold text-error">
                  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" className="shrink-0">
                    <circle cx="12" cy="12" r="10" fill="currentColor" />
                    <path d="M12 7v6M12 17v.5" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
                  </svg>
                  {error}
                </p>
              )}

              <button type="submit" disabled={busy} className="btn btn-primary w-full text-xl">
                {busy ? 'Entrando…' : 'Entrar'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  )
}
