import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: "La Jut'u",
        short_name: "La Jut'u",
        description: "Inventario de La Jut'u",
        lang: 'es-BO',
        start_url: '/',
        display: 'standalone',
        theme_color: '#0E6F7A',
        background_color: '#EBDCC3',
        icons: [
          { src: '/brand/mascot-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/brand/mascot-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/brand/mascot-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/brand/mascot-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Only the app shell: data always comes fresh from Supabase. The PDF tools load on demand.
        globPatterns: ['**/*.{js,css,html}', 'brand/mascot-192.png'],
        globIgnores: ['**/render-*.js', '**/pdf.worker*'],
        navigateFallback: '/index.html',
      },
    }),
  ],
})
