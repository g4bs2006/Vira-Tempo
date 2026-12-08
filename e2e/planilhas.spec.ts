import { expect, test } from '@playwright/test'

// Planilhas: o grupo inteiro como planilha, e importar a planilha que já existe.

test('ver o grupo como planilha e trocar o intervalo', async ({ page }) => {
  await page.goto('/planilhas')
  const tabela = page.getByRole('table', { name: 'Estudos' })
  await expect(tabela).toBeVisible()
  const linhas = await tabela.locator('tbody tr[data-dia]').count()
  expect(linhas).toBeGreaterThan(1)
  await page.getByRole('radio', { name: 'Tudo' }).click()
  await expect
    .poll(() => tabela.locator('tbody tr[data-dia]').count())
    .toBeGreaterThanOrEqual(linhas)
  await page.getByRole('button', { name: /Treino/ }).click()
  await expect(page.getByRole('table', { name: 'Treino' })).toBeVisible()
})

test('importar células coladas, com coluna e matéria novas, e desfazer', async ({ page }) => {
  await page.goto('/planilhas')
  await page.getByRole('radio', { name: 'Tudo' }).click()
  const tabela = page.getByRole('table', { name: 'Estudos' })
  await expect(tabela).toBeVisible()
  const antes = await tabela.locator('tbody tr[data-dia]').count()

  await page.getByRole('button', { name: 'Importar' }).click()
  const folha = page.getByRole('dialog')
  await folha
    .getByLabel('Células coladas')
    .fill(
      'Data\tMatéria\tTempo\tAssunto\n01/12/2026\tBiologia\t1:30\tCélulas\n02/12/2026\tFísica\t2h\tOndas',
    )
  await folha.getByRole('button', { name: 'Continuar' }).click()
  await expect(folha.getByRole('button', { name: 'Destino de Assunto' })).toContainText(
    'Nova: Assunto',
  )
  await folha.getByRole('button', { name: 'Importar 2 linhas' }).click()
  await expect(page.getByText('2 linhas importadas')).toBeVisible()
  await expect(tabela.locator('tbody tr[data-dia]')).toHaveCount(antes + 2)
  await expect(tabela.locator('tbody').getByText('Biologia', { exact: true })).toBeVisible()
  await expect(tabela.getByRole('columnheader', { name: 'Assunto' })).toBeVisible()

  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(tabela.locator('tbody tr[data-dia]')).toHaveCount(antes)
})

test('editar a estrutura direto da planilha: coluna nova, coluna e grupo', async ({ page }) => {
  await page.goto('/planilhas')
  const tabela = page.getByRole('table', { name: 'Estudos' })
  await expect(tabela).toBeVisible()

  await tabela.getByRole('button', { name: 'Nova coluna em Estudos' }).click()
  const folha = page.getByRole('dialog')
  await folha.getByLabel('Nome da coluna').fill('Local')
  await folha.getByRole('radio', { name: /Texto/ }).click()
  await folha.getByRole('button', { name: 'Criar coluna' }).click()
  await page.keyboard.press('Escape')
  await expect(tabela.getByRole('button', { name: 'Editar coluna Local' })).toBeVisible()

  await tabela.getByRole('button', { name: 'Editar coluna Matéria' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Editar grupo' }).click()
  await expect(page.getByRole('dialog').getByLabel('Nome')).toHaveValue('Estudos')
})
