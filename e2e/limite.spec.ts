import { expect, test } from '@playwright/test'

// Meta de limite (decisão 0014): "no máximo", inclusive zero.

test('criar uma meta de limite e ver o cartão contar os dias dentro', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Nova meta' }).click()
  const folha = page.getByRole('dialog')
  await folha.getByRole('radio', { name: 'No máximo' }).click()
  await expect(folha.getByText('E se passar?')).toBeVisible()
  await folha.locator('#valor-meta').fill('1')
  await folha.locator('#valor-meta').blur()
  await folha.getByLabel('Nome', { exact: true }).fill('Limite de teste')
  await folha.getByRole('button', { name: /Criar meta|Salvar/ }).click()
  await expect(page.getByText('Meta criada')).toBeVisible()
  const cartao = page.locator('[data-meta="Limite de teste"]')
  await expect(cartao).toContainText('de no máximo')
  // limite não entra no checklist do dia
  await expect(
    page.getByRole('region', { name: 'Checklist do dia' }).getByText('Limite de teste'),
  ).toHaveCount(0)
})
