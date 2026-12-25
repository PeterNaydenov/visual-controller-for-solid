import { defineConfig } from 'vitest/config'
import solid from '@solidjs/vite-plugin'

export default defineConfig({
  // Hydratable components still render normally, so one compile mode fits all tests
  plugins: [solid({ solid: { generate: 'dom', hydratable: true } })],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './test/setup.js',
    globalSetup: './test/ssr.setup.js',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: './coverage'
    }
  }
})