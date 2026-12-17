import { useLiveQuery } from 'dexie-react-hooks'
import type { ContentItem, LessonData } from '../content/types'
import { useContent } from './content'
import { db, save, nowIso, type LessonProgress } from './db'
import { bumpActivity } from './hooks'

export type Lesson = ContentItem<LessonData>

export function useLessons() {
  const lessons = useContent<LessonData>('lesson')
  const progress = useLiveQuery(() => db.lesson_progress.toArray(), []) ?? []
  const done = new Set(progress.filter((p) => p.done).map((p) => p.lesson_id))
  return { lessons, progress, done }
}

export function nextLesson(lessons: Lesson[] | undefined, done: Set<string>, startTahap = 1): Lesson | undefined {
  if (!lessons?.length) return undefined
  return lessons.find((l) => l.data!.tahap >= startTahap && !done.has(l.id)) ?? lessons.find((l) => !done.has(l.id))
}

/** A tahap unlocks when the previous tahap is complete, or when the user placed into it. */
export function tahapUnlocked(tahap: number, lessons: Lesson[], done: Set<string>, startTahap: number) {
  if (tahap <= startTahap) return true
  const prev = lessons.filter((l) => l.data!.tahap === tahap - 1)
  return prev.length > 0 && prev.every((l) => done.has(l.id))
}

export async function completeLesson(lesson: Lesson, score: number, minutes: number) {
  const prev = await db.lesson_progress.get(lesson.id)
  const row: Omit<LessonProgress, 'updated_at' | 'dirty'> = {
    id: lesson.id,
    lesson_id: lesson.id,
    done: true,
    score: Math.max(score, prev?.score ?? 0),
    completed_at: nowIso(),
  }
  await save(db.lesson_progress, row)
  await bumpActivity((d) => ({ learn_minutes: d.learn_minutes + minutes, lessons: d.lessons + 1 }))
}

export interface QuizQuestion {
  prompt: string // arabic shown
  answer: string // correct latin
  options: string[]
}

/** "Lihat lalu pilih bunyi": shuffle units into 4-option questions. */
export function buildQuiz(units: { ar: string; latin: string }[], count = 4, rnd = Math.random): QuizQuestion[] {
  if (units.length < 2) return []
  const shuffled = [...units].sort(() => rnd() - 0.5)
  return shuffled.slice(0, Math.min(count, units.length)).map((u) => {
    const others = units.filter((o) => o.latin !== u.latin).sort(() => rnd() - 0.5).slice(0, 3).map((o) => o.latin)
    const options = [...new Set([u.latin, ...others])].sort(() => rnd() - 0.5)
    return { prompt: u.ar, answer: u.latin, options }
  })
}
