import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#0E5E4A' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#0E5E4A' } },
  },
  images: ['public/favicon.svg'],
})
