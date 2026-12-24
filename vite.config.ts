import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  worker: {
    format: 'es',
  },
  plugins: [
    react(),
    VitePWA({
      strategies: 'generateSW',
      registerType: 'prompt',
      includeAssets: [
        'favicon.svg',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
        'apple-touch-icon.png',
      ],
      manifest: {
        name: 'StudioFork',
        short_name: 'StudioFork',
        description: 'Cloud-ready DAW workspace and music fork studio',
        lang: 'ja',
        display: 'standalone',
        start_url: '/',
        theme_color: '#111318',
        background_color: '#111318',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/worklets\//],
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,wasm}'],
        globIgnores: ['assets/nam-wasm-*.wasm', 'assets/worklet-*.js'],
      },
    }),
  ],
})
