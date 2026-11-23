import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from './supabase'

// undefined = still reading the saved session; null = signed out.
const AuthContext = createContext<Session | null | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    // supabase-js keeps the session in localStorage and refreshes it, so the user stays signed in.
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>
}

export const useSession = () => useContext(AuthContext)

/** user_metadata.display_name, else the part of the email before the @. */
export function displayName(user: User) {
  const name = user.user_metadata?.display_name
  return typeof name === 'string' && name.trim() ? name.trim() : (user.email ?? '').split('@')[0]
}

/** Turns a Supabase sign-in error into a plain Spanish message. */
export function signInErrorMessage(error: { code?: string; status?: number; message: string }) {
  if (error.code === 'invalid_credentials') return 'El correo o la contraseña no coinciden. Revisa y vuelve a intentar.'
  if (error.code === 'over_request_rate_limit' || error.status === 429) return 'Hubo muchos intentos seguidos. Espera un minuto y vuelve a intentar.'
  if (error.status === 0 || /fetch|network/i.test(error.message)) return 'No hay conexión a internet. Revisa el wifi o los datos y vuelve a intentar.'
  return 'No se pudo entrar. Espera un momento y vuelve a intentar.'
}
