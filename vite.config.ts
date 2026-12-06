import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vitest/config'

// GitHub Pages project sites live under /<repo>/. The workflow passes the
// correct value at build time; local dev/build defaults to the domain root.
const base = process.env.BASE_PATH || '/'

export default defineConfig({
  base,
  plugins: [tailwindcss(), svelte()],
  resolve: {
    alias: {
      $lib: path.resolve('./src/lib'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
