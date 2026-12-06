import { defineConfig, devices } from '@playwright/test'

/** Gera as capturas de tela em docs/telas/ (npm run telas). */
export default defineConfig({
  testDir: './e2e',
  testMatch: /telas\.spec\.ts/,
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4317', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', trace: 'off' },
  projects: [
    { name: 'computador', use: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } },
    { name: 'celular', use: { ...devices['iPhone 15'], defaultBrowserType: 'chromium', deviceScaleFactor: 2 } },
  ],
  webServer: { command: 'VITE_DADOS=exemplo npx vite --port 4317 --strictPort --bypass-lock', url: 'http://localhost:4317', reuseExistingServer: true },
})
