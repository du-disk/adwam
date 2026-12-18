# Native assets

Reminder sounds (adzan recordings, chimes) live in `public/sounds/` and are listed in
`src/content/sounds.ts`. The Android build copies them into `res/raw` with
`node scripts/native-sounds.mjs`. File names: lowercase letters, digits, underscores.

iOS (later, together with Apple signing): clips of at most 30 seconds; iOS plays nothing longer.
