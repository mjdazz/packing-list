import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  root: 'src',
  plugins: [tailwindcss(), viteSingleFile()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'esnext',
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 100000000,
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        inlineDynamicImports: true
      }
    }
  },
  server: {
    // Bind all interfaces so the dev server is reachable from outside the
    // Docker container via -p 3000:3000. Vite's default binds loopback only.
    host: true,
    port: 3000,
    strictPort: true
  },
  preview: {
    // Same reason as server.host above.
    host: true,
    port: 4173,
    strictPort: true
  }
})
