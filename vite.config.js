import { defineConfig } from 'vite'
import solid from '@solidjs/vite-plugin'
import { resolve } from 'path'

export default defineConfig({
  publicDir: false,
  plugins: [
    solid()
  ],
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'src/main.js'),
      name: 'VisualControllerForSolid',
      formats: ['es', 'cjs', 'umd'],
      fileName: (format) => {
        switch (format) {
          case 'es':
            return 'visual-controller-for-solid.esm.js'
          case 'cjs':
            return 'visual-controller-for-solid.cjs'
          case 'umd':
            return 'visual-controller-for-solid.umd.js'
          default:
            return 'visual-controller-for-solid.js'
        }
      }
    },
    rollupOptions: {
      external: ['solid-js', '@solidjs/web', 'ask-for-promise'],
      output: {
        globals: {
          'solid-js': 'solidJs',
          '@solidjs/web': 'solidJsWeb',
          'ask-for-promise': 'askForPromise'
        },
        exports: 'named'
      }
    }
  }
})