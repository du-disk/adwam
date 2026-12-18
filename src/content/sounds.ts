/**
 * Sounds for prayer reminders. Audio files live in public/sounds/ (played as previews in the app)
 * and scripts/native-sounds.mjs copies them into the Android app (res/raw) at build time.
 * File names: lowercase letters, digits and underscores only (Android resource rule).
 */
export interface NotifSound {
  id: string
  name: string
  desc: string
  /** file in public/sounds/; none = no sound */
  file?: string
  /** optional Subuh version (with "ash-shalatu khairum minan naum") */
  subuhFile?: string
  vibrate: boolean
  /** recordings: who and under which licence */
  credit?: string
  source?: string
}

export const ADZAN_SOUNDS: NotifSound[] = []

export const SOUNDS: NotifSound[] = [
  ...ADZAN_SOUNDS,
  { id: 'lembut', name: 'Nada lembut', desc: 'Bunyi singkat yang tenang', file: 'nada_lembut.wav', vibrate: true },
  { id: 'getar', name: 'Getar saja', desc: 'Tanpa suara, HP bergetar', vibrate: true },
  { id: 'senyap', name: 'Senyap', desc: 'Hanya muncul di layar', vibrate: false },
]

export const DEFAULT_SOUND = SOUNDS[0].id

export function soundById(id: string | undefined): NotifSound {
  return SOUNDS.find((s) => s.id === id) ?? SOUNDS[0]
}
