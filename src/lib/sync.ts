import { db, getMeta, setMeta, SYNCED_TABLES, type Synced } from './db'
import { supabase } from './supabase'

/**
 * Offline-first sync. Local rows are the source of truth on the device; each row
 * carries updated_at. Push dirty rows, then pull rows changed since the last pull.
 * Last write wins per row.
 */
export async function syncAll(userId: string) {
  if (!supabase || !navigator.onLine) return
  for (const name of SYNCED_TABLES) {
    const table = db.table<Synced, string>(name)
    const dirty = await table.where('dirty').equals(1).toArray()
    if (dirty.length) {
      const rows = dirty.map(({ dirty: _d, ...r }) => ({ ...r, user_id: userId }))
      const { error } = await supabase.from(name).upsert(rows)
      if (error) {
        console.warn('sync push', name, error.message)
        continue
      }
      await table.bulkPut(dirty.map((r) => ({ ...r, dirty: 0 as const })))
    }
    const since = await getMeta<string>(`pulled:${name}`, '1970-01-01T00:00:00Z')
    const { data, error } = await supabase.from(name).select('*').gt('updated_at', since).order('updated_at').limit(1000)
    if (error) {
      console.warn('sync pull', name, error.message)
      continue
    }
    if (data?.length) {
      await db.transaction('rw', table, async () => {
        for (const remote of data as (Synced & { user_id?: string })[]) {
          const local = await table.get(remote.id)
          if (local?.dirty && local.updated_at > remote.updated_at) continue
          const { user_id: _u, ...row } = remote
          await table.put({ ...row, dirty: 0 })
        }
      })
      await setMeta(`pulled:${name}`, data[data.length - 1].updated_at)
    }
  }
}

let timer: number | undefined

export function startSyncLoop(userId: string) {
  stopSyncLoop()
  const run = () => syncAll(userId).catch((e) => console.warn('sync', e))
  run()
  timer = window.setInterval(run, 60_000)
  window.addEventListener('online', run)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && run())
}

export function stopSyncLoop() {
  if (timer) window.clearInterval(timer)
}
