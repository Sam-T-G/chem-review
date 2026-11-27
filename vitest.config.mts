import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// The unit tests cover src/chem and the Lewis module's guide and store. None of that touches
// React, React Native or Three.js, so the suite runs in plain Node. The `@/` alias is tsconfig.json's
// `paths`, so a test can import a file that uses it (src/modules/registry.ts does).
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
})
