import { defineConfig } from 'vite'
import wasm from 'vite-plugin-wasm'

export default defineConfig({
  base: './',
  plugins: [wasm()],
  worker: { format: 'es', plugins: () => [wasm()] },
  build: { target: 'es2022', minify: 'terser', terserOptions: { format: { comments: false } } },
})
