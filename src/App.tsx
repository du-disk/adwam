import { useEffect } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { TabBar } from './components/TabBar'
import { ToastHost } from './components/ui'
import { DEMO } from './lib/supabase'
import { AuthProvider, useAuth } from './state/auth'
import { useSettings } from './state/settings'
import { BelajarMap, LanjutBelajar, LessonScreen } from './screens/Belajar'
import Catatan from './screens/Catatan'
import Home from './screens/Home'
import { Onboarding, Welcome } from './screens/Onboarding'
import { Profil, Rujukan, TargetPlanner } from './screens/Profil'
import { QuranLanjut, QuranList, SurahReader, TajwidList } from './screens/Quran'
import { DzikirBada, Kiblat, PagiPetang, Sholat } from './screens/Sholat'
import { Admin, Ustadz } from './screens/Ustadz'

function useTheme() {
  const theme = useSettings((s) => s.theme)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0E1411' : '#F3F3EF')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

function Shell() {
  const { loading, profile } = useAuth()
  const onboarded = useSettings((s) => s.onboarded)
  const loc = useLocation()
  useTheme()
  if (loading)
    return (
      <div className="flex h-full items-center justify-center">
        <div className="ar animate-pulse text-[40px] text-emerald">أَدْوَمُهَا</div>
      </div>
    )
  if (!profile) return <Welcome />
  if (!onboarded) return <Onboarding />
  const hideTabs = /^\/belajar\/(?!lanjut)[^/]+/.test(loc.pathname)
  return (
    <>
      {DEMO && <div className="pointer-events-none fixed top-0 right-0 z-[70] rounded-bl-xl bg-gold/90 px-2 py-0.5 text-[10px] font-bold text-white">MODE COBA</div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/belajar" element={<BelajarMap />} />
        <Route path="/belajar/lanjut" element={<LanjutBelajar />} />
        <Route path="/belajar/:id" element={<LessonScreen />} />
        <Route path="/quran" element={<QuranList />} />
        <Route path="/quran/lanjut" element={<QuranLanjut />} />
        <Route path="/quran/tajwid" element={<TajwidList />} />
        <Route path="/quran/:n" element={<SurahReader />} />
        <Route path="/sholat" element={<Sholat />} />
        <Route path="/sholat/kiblat" element={<Kiblat />} />
        <Route path="/sholat/dzikir" element={<DzikirBada />} />
        <Route path="/sholat/pagi-petang" element={<PagiPetang />} />
        <Route path="/catatan" element={<Catatan />} />
        <Route path="/profil" element={<Profil />} />
        <Route path="/profil/target" element={<TargetPlanner />} />
        <Route path="/rujukan" element={<Rujukan />} />
        <Route path="/ustadz" element={<Ustadz />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!hideTabs && <TabBar />}
    </>
  )
}

/** Static previews (no server rewrites) use hash URLs. */
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="h-full">
          <Shell />
        </div>
        <ToastHost />
      </AuthProvider>
    </Router>
  )
}
