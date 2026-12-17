import { useEffect, useState } from 'react'
import { getMeta, setMeta } from './db'
import { supabase } from './supabase'

export interface AppConfig {
  coffee_url: string | null
  coffee_label: string | null
}

const FALLBACK: AppConfig = {
  coffee_url: (import.meta.env.VITE_COFFEE_URL as string | undefined) ?? null,
  coffee_label: null,
}

/** Admin-configurable values (table app_config), cached for offline use. */
export function useAppConfig() {
  const [cfg, setCfg] = useState<AppConfig>(FALLBACK)
  useEffect(() => {
    getMeta<AppConfig | null>('app_config', null).then((c) => c && setCfg(c))
    if (!supabase) return
    supabase
      .from('app_config')
      .select('key, value')
      .then(({ data }) => {
        if (!data) return
        const c = { ...FALLBACK }
        for (const r of data as { key: keyof AppConfig; value: string }[]) c[r.key] = r.value
        setCfg(c)
        setMeta('app_config', c)
      })
  }, [])
  return cfg
}

export async function saveAppConfig(key: keyof AppConfig, value: string) {
  if (!supabase) throw new Error('Mode coba: hubungkan Supabase dulu')
  const { error } = await supabase.from('app_config').upsert({ key, value })
  if (error) throw error
}
