import { useLiveQuery } from 'dexie-react-hooks'
import type { ContentItem, ContentKind } from '../content/types'
import { SEED } from '../content/seed'
import { db, getMeta, setMeta } from './db'
import { DEMO, supabase } from './supabase'

/**
 * Religious content. Production shows only items the ustadz reviewed and the admin
 * published (enforced by RLS too). Demo mode shows the bundled drafts, labelled DRAF.
 */
export async function refreshContent() {
  if (DEMO) {
    if ((await db.content.count()) !== SEED.length) {
      await db.content.clear()
      await db.content.bulkPut(SEED)
    }
    return
  }
  if (!navigator.onLine) return
  const since = await getMeta<string>('content:since', '1970-01-01T00:00:00Z')
  const { data, error } = await supabase!
    .from('content_items')
    .select('*')
    .eq('status', 'published')
    .gt('updated_at', since)
    .order('updated_at')
  if (error) throw error
  if (data?.length) {
    await db.content.bulkPut(data as ContentItem[])
    await setMeta('content:since', data[data.length - 1].updated_at)
  }
  // drop items that were unpublished
  const { data: ids } = await supabase!.from('content_items').select('id').eq('status', 'published')
  if (ids) {
    const keep = new Set(ids.map((r: { id: string }) => r.id))
    const stale = (await db.content.toCollection().primaryKeys()).filter((k) => !keep.has(k))
    if (stale.length) await db.content.bulkDelete(stale)
  }
}

export function useContent<D = unknown>(kind: ContentKind, group?: string): ContentItem<D>[] | undefined {
  return useLiveQuery(async () => {
    const rows = await db.content.where('kind').equals(kind).toArray()
    return rows
      .filter((r) => (group ? r.group === group : true))
      .filter((r) => DEMO || r.status === 'published')
      .sort((a, b) => a.sort - b.sort) as ContentItem<D>[]
  }, [kind, group])
}

export function useContentItem<D = unknown>(id: string | undefined): ContentItem<D> | undefined | null {
  return useLiveQuery(async () => {
    if (!id) return null
    const r = await db.content.get(id)
    if (!r || (!DEMO && r.status !== 'published')) return null
    return r as ContentItem<D>
  }, [id])
}
