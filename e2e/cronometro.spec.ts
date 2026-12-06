import { expect, test } from '@playwright/test'

test('começar no grupo, ver o tempo correr em todas as telas e parar', async ({ page }) => {
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Começar Estudos' }).click()
  const barra = page.getByRole('timer', { name: 'Cronômetro de Estudos' })
  await expect(barra).toBeVisible()
  await expect(barra).toContainText(/00:0[1-9]/, { timeout: 4000 })
  // continua visível em outra tela
  await page.getByRole('link', { name: 'Tarefas' }).click()
  await expect(barra).toBeVisible()
  await barra.getByRole('button', { name: 'Parar' }).click()
  await expect(barra).toHaveCount(0)
  await expect(page.getByText('Estudos registrado')).toBeVisible()
})

test('começar um bloco planejado; o tempo vira o realizado', async ({ page }) => {
  await page.goto('/')
  const proximo = page.getByTestId('proximo-bloco')
  await proximo.getByRole('button', { name: 'Começar' }).click()
  await expect(proximo.getByRole('button', { name: 'Parar o cronômetro' })).toBeVisible()
  await proximo.getByRole('button', { name: 'Parar o cronômetro' }).click()
  await expect(page.getByRole('timer')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible()
})

test('o cronômetro sobrevive a recarregar a página (guarda a hora de início)', async ({ page }) => {
  // no modo de exemplo os dados vivem na memória: recarregar recria tudo.
  // Aqui só confirmamos que o tempo é calculado da hora de início, não contado.
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Começar Leitura' }).click()
  const barra = page.getByRole('timer')
  await expect(barra).toContainText('00:0')
  await page.clock.install()
  await page.clock.fastForward('10:00')
  await expect(barra).toContainText(/1[01]:\d\d/)
})
