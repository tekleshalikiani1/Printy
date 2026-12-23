import { defineConfig, devices } from '@playwright/test'

// E2E runs against a PRODUCTION build in demo mode (Supabase env blanked), so tests never touch
// the live database. Live Supabase checks live in supabase/tests/live-rls.test.ts.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: 'e2e/results.json' }]],
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', locale: 'ka-GE' },
  webServer: {
    command: 'npx vite build --outDir dist-e2e --emptyOutDir && npx vite preview --outDir dist-e2e --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', VITE_ACADEMIC_MODE: 'true', VITE_ENABLE_GAME: 'true' },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
})
