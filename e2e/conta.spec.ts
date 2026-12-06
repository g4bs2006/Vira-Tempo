import { expect, test } from '@playwright/test'

// Modo nuvem. As respostas do Supabase são simuladas: o teste não depende de rede.

test('sem conta, abre a tela de entrar e valida antes de ir ao servidor', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Vira-Tempo' })).toBeVisible()
  await page.getByLabel('E-mail').fill('gabriel')
  await page.getByLabel('Senha').fill('123456')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Esse e-mail não parece válido.')
})

test('senha errada mostra a mensagem em português', async ({ page }) => {
  await page.route('**/auth/v1/token**', (r) =>
    r.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 'invalid_credentials',
        error_code: 'invalid_credentials',
        msg: 'Invalid login credentials',
      }),
    }),
  )
  await page.goto('/')
  await page.getByLabel('E-mail').fill('voce@exemplo.com')
  await page.getByLabel('Senha').fill('senha-errada')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha não conferem.')
})

test('criar conta com confirmação por e-mail pede para confirmar', async ({ page }) => {
  await page.route('**/auth/v1/signup**', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'u1',
        email: 'voce@exemplo.com',
        identities: [{ id: 'i1' }],
        aud: 'authenticated',
        role: '',
        app_metadata: {},
        user_metadata: {},
        created_at: '2026-12-06T00:00:00Z',
      }),
    }),
  )
  await page.goto('/')
  await page.getByRole('radio', { name: 'Criar conta' }).click()
  await page.getByLabel('E-mail').fill('voce@exemplo.com')
  await page.getByLabel('Senha').fill('123456')
  await page.getByRole('button', { name: 'Criar conta' }).last().click()
  await expect(page.getByText(/Enviamos um link para/)).toBeVisible()
})
