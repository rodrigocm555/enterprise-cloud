import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 5173 },
  build: { rollupOptions: { output: { manualChunks(id) {
    if (id.includes('/node_modules/echarts/') || id.includes('/node_modules/zrender/')) return 'echarts'
    if (id.includes('/node_modules/xlsx/')) return 'excel'
    if (id.includes('/node_modules/react-dom/') || id.includes('/node_modules/react/') || id.includes('/node_modules/scheduler/')) return 'react'
    if (id.includes('/node_modules/@tanstack/')) return 'tanstack'
  } } } },
})
