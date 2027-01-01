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
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-react',
              test: /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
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
        globIgnores: [
          'worklets/nam/**',
          'worklets/native-input-bridge-processor.js',
          'worklets/native-output-bridge-processor.js',
          'assets/lamejs-*.js',
          'assets/nam-wasm-*.wasm',
          'assets/worklet-*.js',
          'assets/ExportShareModal-*',
          'assets/LatencyCalibrationModal-*',
          'assets/NewTrackModal-*',
          'assets/StorageManagerModal-*',
          'assets/AiToolsPanel-*',
          'assets/InvitePage*',
          'assets/BandInvitePage*',
          'assets/GitWorkflowTab-*',
          'assets/FxAutoPitchPanel-*',
          'assets/BandReposSection-*',
          'assets/nativeOutputBridge-*',
          'assets/nativeInputBridge-*',
        ],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              /^\/worklets\/native-(input|output)-bridge-processor\.js$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'studiofork-native-worklets-v1',
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 8,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith('/worklets/nam/') ||
              /^\/assets\/(lamejs|ExportShareModal|LatencyCalibrationModal|NewTrackModal|StorageManagerModal|AiToolsPanel|InvitePage|BandInvitePage|GitWorkflowTab|BandReposSection|nativeOutputBridge|nativeInputBridge)-.*\.(js|css)$/.test(
                url.pathname,
              ),
            handler: 'CacheFirst',
            options: {
              cacheName: 'studiofork-ondemand-assets-v1',
              expiration: {
                maxEntries: 32,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
})
