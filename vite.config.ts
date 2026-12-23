import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'Habits Liburan — Personal Habits Tracker',
        short_name: 'Habits Liburan',
        description: 'Pencatat rutinitas harian pribadi offline-first dengan portabilitas CSV.',
	id: '/',
        theme_color: '#10B981',
        background_color: '#F8FAFC',
        display: 'standalone',
        lang: 'id',
        icons: [
          {
     	   src: '/pwa-192x192.png',
	   sizes: '192x192',
	   type: 'image/png',
	   purpose: 'any'
	  },
	  {
	   src: '/pwa-512x512.png',
	   sizes: '512x512',
	   type: 'image/png',
	   purpose: 'any'
	  }
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      },
    }),
  ],
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom', 'zustand', 'dexie'],
        },
      },
    },
  },
});
