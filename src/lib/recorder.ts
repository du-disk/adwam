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
export function playAudio(src: string, onEnd?: () => void) {
  current?.pause()
  const a = new Audio(src)
  current = a
  a.onended = () => onEnd?.()
  a.onerror = () => onEnd?.()
  return a.play().then(() => a).catch(() => {
    onEnd?.()
    return null
  })
}

export function stopAudio() {
  current?.pause()
  current = null
}
