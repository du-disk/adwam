import { supabase } from './supabase'

/** Same "Web application" client Supabase's Google provider uses. Public, not a secret. */
export const GOOGLE_WEB_CLIENT_ID = import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined

interface Gis {
  accounts: {
    id: {
      initialize(o: Record<string, unknown>): void
      renderButton(el: HTMLElement, o: Record<string, unknown>): void
    }
  }
}

let loading: Promise<Gis> | null = null

/** Load Google Identity Services once. */
export function loadGis(): Promise<Gis> {
  const w = window as unknown as { google?: Gis }
  if (w.google?.accounts?.id) return Promise.resolve(w.google)
  loading ??= new Promise<Gis>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => (w.google?.accounts?.id ? resolve(w.google) : reject(new Error('gis')))
    s.onerror = () => {
      loading = null
      reject(new Error('gis'))
    }
    document.head.appendChild(s)
  })
  return loading
}

export async function sha256Hex(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Render Google's own "Sign in with Google" button. Its popup names this site
 * (not the Supabase project address), and the ID token goes straight to Supabase.
 */
export async function renderGoogleButton(el: HTMLElement, width: number, onError: (msg: string) => void) {
  if (!GOOGLE_WEB_CLIENT_ID || !supabase) throw new Error('not configured')
  const gis = await loadGis()
  const raw = crypto.randomUUID()
  gis.accounts.id.initialize({
    client_id: GOOGLE_WEB_CLIENT_ID,
    nonce: await sha256Hex(raw),
    ux_mode: 'popup',
    use_fedcm_for_button: true,
    callback: async ({ credential }: { credential: string }) => {
      const { error } = await supabase!.auth.signInWithIdToken({ provider: 'google', token: credential, nonce: raw })
      if (error) onError(error.message)
    },
  })
  el.innerHTML = ''
  gis.accounts.id.renderButton(el, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    shape: 'rectangular',
    text: 'continue_with',
    logo_alignment: 'center',
    locale: 'id',
    width: Math.min(400, Math.round(width)),
  })
}
