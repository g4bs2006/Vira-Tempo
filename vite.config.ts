/// <reference types="vitest/config" />
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icone.svg', 'icone-maskable.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Vira-Tempo',
        short_name: 'Vira-Tempo',
        description:
          'Agenda em que cada dia é uma planilha: planejado × realizado e saldo de metas.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#f5f5f5',
        theme_color: '#0e0e0e',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icone-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          { src: 'icone.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // push e clique nas notificações (lembretes, fase 6)
        importScripts: ['sw-lembretes.js'],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // bibliotecas em pacotes próprios: mudam pouco e ficam no cache entre deploys
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
            {
              name: 'interface',
              test: /node_modules[\\/](radix-ui|@radix-ui|cmdk|vaul|sonner|react-day-picker|@tanstack)[\\/]/,
            },
            {
              name: 'movimento',
              test: /node_modules[\\/](motion|motion-dom|motion-utils|framer-motion)[\\/]/,
            },
            { name: 'datas', test: /node_modules[\\/](date-fns|@date-fns)[\\/]/ },
            { name: 'icones', test: /node_modules[\\/]lucide-react[\\/]/ },
          ],
        },
      },
    },
  },
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
})
