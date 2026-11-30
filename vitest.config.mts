import { configDefaults, defineConfig } from 'vitest/config'

// server/ has its own dependencies and test command
export default defineConfig({ test: { exclude: [...configDefaults.exclude, 'server/**'] } })
