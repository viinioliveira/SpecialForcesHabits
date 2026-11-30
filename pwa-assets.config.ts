import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Só o símbolo sobre fundo preto, sem moldura e com pouca margem.
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: { ...minimal2023Preset.maskable, padding: 0.08, resizeOptions: { background: '#000000' } },
    apple: { ...minimal2023Preset.apple, padding: 0.06, resizeOptions: { background: '#000000' } },
  },
  images: ['public/icon.svg'],
})
