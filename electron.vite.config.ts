import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    build: {
      rollupOptions: {
        input: {
          main: resolve('src/renderer/main/index.html'),
          preview: resolve('src/renderer/preview/index.html')
        }
      }
    },
    plugins: [react()]
  }
})
