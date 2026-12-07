import { expect, test } from '@playwright/test'

test('celular: cartões do dia, + sessão e folha de baixo', async ({ page }) => {
  await page.goto('/dia')
  const estudos = page.getByRole('region', { name: 'Estudos' })
  await expect(estudos).toBeVisible()
  // tocar no cartão abre as entradas
  await estudos
    .getByRole('button', { name: /Estudos/ })
    .first()
    .click()
  await expect(estudos.locator('[data-estado="planejada"]').first()).toBeVisible()
  // fechar bloco direto no cartão
  await estudos
    .locator('[data-estado="planejada"]')
    .first()
    .getByRole('button', { name: 'Feito' })
    .click()
  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible()
  // + sessão abre a folha de baixo já no grupo
  // (o bloco fechado foi o de Física: vira a última matéria usada)
  await estudos.getByRole('button', { name: 'sessão' }).click()
  const folha = page.getByRole('dialog')
  await expect(folha.getByRole('heading', { name: /Registrar estudos/ })).toBeVisible()
  await expect(folha.getByRole('button', { name: 'Física' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  // duração em dois toques: 2h + 30 = 2h30
  await folha.getByRole('button', { name: '2 horas' }).click()
  await folha.getByRole('button', { name: '30 minutos' }).click()
  await expect(folha.getByLabel('Tempo')).toHaveValue('2h30')
  await folha.getByRole('button', { name: 'Registrar' }).click()
  await expect(page.getByText('Estudos registrado')).toBeVisible()
})

test('celular: barra inferior navega entre as telas', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Tarefas' }).click()
  await expect(page.getByText('pendentes')).toBeVisible()
  await page.getByRole('link', { name: 'Mais' }).click()
  await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible()
})
