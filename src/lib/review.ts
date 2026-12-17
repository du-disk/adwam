import type { ContentItem, ContentStatus } from '../content/types'
import { db, nowIso } from './db'
import { DEMO, supabase } from './supabase'

/** Review workflow: draft -> reviewed (by ustadz) -> published (by admin). */

export async function listForReview(): Promise<ContentItem[]> {
  if (DEMO) return (await db.content.toArray()).sort((a, b) => a.kind.localeCompare(b.kind) || a.sort - b.sort)
  const { data, error } = await supabase!.from('content_items').select('*').order('kind').order('sort')
  if (error) throw error
  return data as ContentItem[]
}

async function patch(id: string, p: Partial<ContentItem>) {
  if (DEMO) {
    const cur = await db.content.get(id)
    if (cur) await db.content.put({ ...cur, ...p, updated_at: nowIso() })
    return
  }
  const { error } = await supabase!.from('content_items').update(p).eq('id', id)
  if (error) throw error
}

export function approve(id: string, reviewer: { id: string; name: string }, note: string) {
  return patch(id, { status: 'reviewed', reviewed_by: DEMO ? null : reviewer.id, reviewer_name: reviewer.name, reviewed_at: nowIso(), review_note: note || null })
}

export function sendBack(id: string, note: string) {
  return patch(id, { status: 'draft', review_note: note, reviewed_by: null, reviewer_name: null, reviewed_at: null })
}

export function setStatus(id: string, status: ContentStatus) {
  return patch(id, { status })
}

export function saveDraft(item: ContentItem) {
  const { id, title, arabic, latin, translation, body, sources, data } = item
  return patch(id, { title, arabic, latin, translation, body, sources, data, status: 'draft', reviewed_by: null, reviewer_name: null, reviewed_at: null })
}

export async function createDraft(item: ContentItem) {
  if (DEMO) {
    await db.content.put({ ...item, status: 'draft', updated_at: nowIso() })
    return
  }
  const { error } = await supabase!.from('content_items').insert({ ...item, status: 'draft' })
  if (error) throw error
}
