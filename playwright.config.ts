import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  testIgnore: /telas\.spec\.ts/,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4317',
    timezoneId: 'America/Sao_Paulo',
    locale: 'pt-BR',
    trace: 'off',
  },
  projects: [
    { name: 'computador', use: { viewport: { width: 1440, height: 900 } }, testMatch: /(jornada|edicao|cronometro|virar|agenda|boas-vindas|planejamento|graficos|lembretes|cores|espacos|limite|planilhas)\.spec\.ts/ },
    { name: 'celular', use: { ...devices['iPhone 15'], defaultBrowserType: 'chromium' }, testMatch: /celular\.spec\.ts/ },
    {
      name: 'nuvem',
      use: { viewport: { width: 1440, height: 900 }, baseURL: 'http://localhost:4318' },
      testMatch: /conta\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: 'VITE_DADOS=exemplo npx vite --port 4317 --strictPort --bypass-lock',
      url: 'http://localhost:4317',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      // modo nuvem (Supabase); nos testes as respostas do servidor são simuladas
      command: 'npx vite --port 4318 --strictPort --bypass-lock',
      url: 'http://localhost:4318',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
})
