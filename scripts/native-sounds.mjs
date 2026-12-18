// Copy reminder sounds from public/sounds into the Android app (res/raw), where notification channels can use them.
import { copyFileSync, mkdirSync, readdirSync, rmSync, existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const src = 'public/sounds'
const raw = 'android/app/src/main/res/raw'
if (existsSync(raw)) for (const f of readdirSync(raw)) if (/\.(mp3|wav|ogg)$/.test(f)) rmSync(join(raw, f))
mkdirSync(raw, { recursive: true })
for (const f of readdirSync(src)) {
  if (!/\.(mp3|wav|ogg)$/.test(f)) continue
  if (!/^[a-z0-9_]+\.(mp3|wav|ogg)$/.test(f)) throw new Error(`Sound file name not allowed on Android: ${f}`)
  copyFileSync(join(src, f), join(raw, f))
  console.log('sound', f)
}
// Sounds are looked up by name at runtime, so keep them from resource shrinking.
writeFileSync(join(raw, 'keep.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources xmlns:tools="http://schemas.android.com/tools" tools:keep="@raw/*" />\n')
