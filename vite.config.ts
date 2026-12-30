import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  // GitHub Pages project site: https://barrybecker4.github.io/wealth-concentration-abm/
  base: '/wealth-concentration-abm/',
  plugins: [svelte(), viteSingleFile()],
  build: {
    target: 'esnext',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
