import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // The icons' default files are old CommonJS modules that arrive as { default: Icon }
    // in the production build. Their ES module versions import correctly.
    alias: [
      { find: /^@mui\/icons-material\/(?!esm\/)(.+)$/, replacement: '@mui/icons-material/esm/$1' },
    ],
  },
  test: {
    server: { deps: { inline: [/@mui/] } },
    environment: 'jsdom',
    setupFiles: './src/tests/setup.js',
    coverage: {
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/tests/**', 'src/main.jsx'],
    },
  },
})
