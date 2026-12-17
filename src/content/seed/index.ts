import type { ContentItem } from '../types'
import { lessons } from './curriculum'
import dzikirPP from './dzikir-pp.json'
import { dzikirBadaSholat, motivation, references, sunnahPrayers, tajwid } from './general'

/** All draft content shipped with the app (used for demo mode and to seed Supabase). */
export const SEED: ContentItem[] = [
  ...(dzikirPP as ContentItem[]),
  ...dzikirBadaSholat,
  ...motivation,
  ...sunnahPrayers,
  ...tajwid,
  ...references,
  ...lessons,
]
