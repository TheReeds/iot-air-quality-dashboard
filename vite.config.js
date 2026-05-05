import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages project page: base = '/nombre-del-repo/'
  // Se sobreescribe con la variable de entorno VITE_BASE_PATH si existe
  base: process.env.VITE_BASE_PATH || '/',
})
