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

/** Free-licensed recordings from Wikimedia Commons (credits also in public/sounds/CREDITS.md). */
export const ADZAN_SOUNDS: NotifSound[] = [
  {
    id: 'adzan-aaqib',
    name: 'Adzan · Aaqib Azeez',
    desc: '1 menit 27 detik',
    file: 'adzan_aaqib.mp3',
    vibrate: true,
    credit: 'rekaman Atcovi, CC0',
    source: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
  },
  {
    id: 'adzan-adam',
    name: 'Adzan · rekaman Adam',
    desc: '2 menit 34 detik',
    file: 'adzan_adam.mp3',
    vibrate: true,
    credit: 'Adam-synagda, CC0',
    source: 'https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg',
  },
  {
    id: 'adzan-andrewler',
    name: 'Adzan · rekaman Andrewler',
    desc: '3 menit 3 detik',
    file: 'adzan_andrewler.mp3',
    vibrate: true,
    credit: 'Andrewler, CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Azan.ogg',
  },
]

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
