import { defineConfig } from 'vitest/config'

// Keeps the app's config at the repository root from applying here
export default defineConfig({ test: { include: ['src/**/*.test.ts'] } })
