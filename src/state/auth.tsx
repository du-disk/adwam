import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DEMO, supabase } from '../lib/supabase'
import { isNative, nativeGoogleSignIn } from '../lib/native'
import { startSyncLoop, stopSyncLoop } from '../lib/sync'
import { refreshContent } from '../lib/content'

export type Role = 'user' | 'ustadz' | 'admin'

export interface Profile {
  id: string
  name: string
  avatar_url: string | null
  role: Role
}

interface AuthState {
  loading: boolean
  profile: Profile | null
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  /** demo mode only: preview other roles */
  setDemoRole: (r: Role) => void
}

const Ctx = createContext<AuthState | null>(null)

const DEMO_KEY = 'adwam-demo-profile'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  useEffect(() => {
    refreshContent().catch((e) => console.warn('content', e))
    if (DEMO) {
      const raw = localStorage.getItem(DEMO_KEY)
      setProfile(raw ? JSON.parse(raw) : null)
      setLoading(false)
      return
    }
    supabase!.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setLoading(false)
    })
    const { data: sub } = supabase!.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (DEMO || !session) {
      if (!DEMO) setProfile(null)
      stopSyncLoop()
      return
    }
    const uid = session.user.id
    supabase!
      .from('profiles')
      .select('id, name, avatar_url, role')
      .eq('id', uid)
      .single()
      .then(({ data }) => {
        const meta = session.user.user_metadata ?? {}
        setProfile(
          (data as Profile) ?? { id: uid, name: meta.full_name ?? meta.name ?? 'Sahabat', avatar_url: meta.avatar_url ?? null, role: 'user' },
        )
        setLoading(false)
      })
    startSyncLoop(uid)
    return () => stopSyncLoop()
  }, [session])

  const value: AuthState = {
    loading,
    profile,
    async signIn() {
      if (DEMO) {
        const p: Profile = { id: 'demo', name: 'Sahabat Adwam', avatar_url: null, role: 'user' }
        localStorage.setItem(DEMO_KEY, JSON.stringify(p))
        setProfile(p)
        return
      }
      if (isNative) return nativeGoogleSignIn()
      await supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    },
    async signOut() {
      if (DEMO) {
        localStorage.removeItem(DEMO_KEY)
        setProfile(null)
        return
      }
      await supabase!.auth.signOut()
    },
    setDemoRole(role) {
      if (!DEMO || !profile) return
      const p = { ...profile, role }
      localStorage.setItem(DEMO_KEY, JSON.stringify(p))
      setProfile(p)
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth outside AuthProvider')
  return c
}
