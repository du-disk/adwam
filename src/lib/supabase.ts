import { Capacitor } from '@capacitor/core'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null when the app runs without a backend ("mode coba"). */
export const supabase: SupabaseClient | null = url && key
  ? createClient(url, key, Capacitor.isNativePlatform() ? { auth: { flowType: 'pkce', detectSessionInUrl: false } } : undefined)
  : null

export const DEMO = !supabase
