import { BrowserRouter, HashRouter, Route, Routes } from 'react-router'
import { ToastHost } from './components/ui'
import { DEMO } from './lib/supabase'
import Live from './proto/Live'
import { AuthProvider, useAuth } from './state/auth'
import { useSettings } from './state/settings'
import { Onboarding, Welcome } from './screens/Onboarding'
import { Rujukan } from './screens/Profil'
import { Admin, Ustadz } from './screens/Ustadz'

/** Screens that are not part of the prototype keep their Tailwind styling inside .tw */
function Tw({ children }: { children: React.ReactNode }) {
  return (
    <div className="tw">
      {DEMO && <div className="pointer-events-none fixed top-0 right-0 z-[70] rounded-bl-xl bg-gold/90 px-2 py-0.5 text-[10px] font-bold text-white">MODE COBA</div>}
      {children}
      <ToastHost />
    </div>
  )
}

function Shell() {
  const { loading, profile } = useAuth()
  const onboarded = useSettings((s) => s.onboarded)
  if (loading)
    return (
      <div className="tw flex items-center justify-center">
        <div className="ar animate-pulse text-[40px] text-emerald">أَدْوَمُهَا</div>
      </div>
    )
  if (!profile)
    return (
      <Tw>
        <Welcome />
      </Tw>
    )
  if (!onboarded)
    return (
      <Tw>
        <Onboarding />
      </Tw>
    )
  return (
    <Routes>
      <Route path="/rujukan" element={<Tw><Rujukan /></Tw>} />
      <Route path="/ustadz" element={<Tw><Ustadz /></Tw>} />
      <Route path="/admin" element={<Tw><Admin /></Tw>} />
      <Route path="*" element={<Live />} />
    </Routes>
  )
}

/** Static previews (no server rewrites) use hash URLs. */
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </Router>
  )
}
