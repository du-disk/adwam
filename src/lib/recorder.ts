import { useEffect, useRef, useState } from 'react'
import { db } from './db'

/**
 * Listen-and-imitate: record the user's own voice with MediaRecorder.
 * Recordings stay on the device (IndexedDB) and are never uploaded.
 */
export function useRecorder(id: string) {
  const [recording, setRecording] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  useEffect(() => {
    let alive = true
    let u: string | null = null
    setUrl(null)
    db.recordings.get(id).then((r) => {
      if (alive && r) {
        u = URL.createObjectURL(r.blob)
        setUrl(u)
      }
    })
    return () => {
      alive = false
      if (u) URL.revokeObjectURL(u)
    }
  }, [id])

  const start = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' })
        await db.recordings.put({ id, blob, created_at: new Date().toISOString() })
        setUrl(URL.createObjectURL(blob))
        setRecording(false)
      }
      mr.start()
      rec.current = mr
      setRecording(true)
      // safety stop after 20 s
      setTimeout(() => mr.state === 'recording' && mr.stop(), 20_000)
    } catch {
      setError('Mikrofon tidak bisa dipakai. Izinkan akses mikrofon di pengaturan browser.')
    }
  }
  const stop = () => rec.current?.state === 'recording' && rec.current.stop()
  return { recording, url, error, start, stop }
}

let current: HTMLAudioElement | null = null

/** Play one audio at a time. Resolves when it ends. */
/** Play a sound; with several sources, each next one is tried when the previous fails to load. */
export function playAudio(src: string | string[], onEnd?: () => void): Promise<HTMLAudioElement | null> {
  const list = Array.isArray(src) ? src : [src]
  current?.pause()
  const a = new Audio(list[0])
  current = a
  let failed = false
  const fail = () => {
    if (failed) return
    failed = true
    if (current === a && list.length > 1) playAudio(list.slice(1), onEnd)
    else onEnd?.()
  }
  a.onended = () => onEnd?.()
  a.onerror = fail
  return a.play().then(() => a).catch((e: unknown) => {
    // NotAllowedError means autoplay was blocked: do not try other sources
    if (e instanceof DOMException && e.name === 'NotAllowedError') { onEnd?.(); return null }
    fail()
    return current && current !== a ? current : null
  })
}

export function stopAudio() {
  current?.pause()
  current = null
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
}

/** Whether the device can speak Arabic with its built-in voice (used until ustadz recordings exist). */
export function hasArabicVoice() {
  if (typeof speechSynthesis === 'undefined') return false
  const v = speechSynthesis.getVoices()
  return v.length === 0 || v.some((x) => x.lang.toLowerCase().startsWith('ar'))
}

/** Read Arabic text aloud with the device's own voice. Resolves false when speech is unavailable. */
export function speakArabic(text: string, onEnd?: () => void): boolean {
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') { onEnd?.(); return false }
  current?.pause()
  current = null
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('ar'))
  if (voice) u.voice = voice
  u.lang = voice?.lang || 'ar-SA'
  u.rate = 0.7
  let done = false
  const finish = () => { if (!done) { done = true; onEnd?.() } }
  u.onend = finish
  u.onerror = finish
  setTimeout(finish, 6000)
  speechSynthesis.speak(u)
  return true
}
