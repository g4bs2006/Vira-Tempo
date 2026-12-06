import { expect, test } from '@playwright/test'

// Editar onde se vê (fase 2): tudo a partir da própria tela, com Desfazer.

test('nova coluna num grupo, direto da planilha', async ({ page }) => {
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Editar Treino' }).click()
  const folha = page.getByRole('dialog')
  await folha.getByRole('button', { name: 'Coluna' }).click()
  await folha.getByLabel('Nome da coluna').fill('Local')
  await folha.getByRole('radio', { name: /Texto/ }).click()
  await folha.getByRole('button', { name: 'Criar coluna' }).click()
  // volta para o grupo, já com a coluna nova na lista
  await expect(folha.getByRole('button', { name: 'Texto Local' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Abrir Treino' }).click()
  await expect(
    page
      .getByRole('region', { name: 'Treino' })
      .getByRole('button', { name: 'Editar coluna Local' }),
  ).toBeVisible()
})

test('criar uma opção de seleção direto na célula', async ({ page }) => {
  await page.goto('/dia')
  const estudos = page.getByRole('region', { name: 'Estudos' })
  await estudos.getByRole('button', { name: 'Matéria' }).nth(1).click()
  await page.getByPlaceholder('Buscar ou criar').fill('Química')
  await page.getByRole('option', { name: /Criar “Química”/ }).click()
  await expect(estudos.getByText('Química', { exact: true })).toBeVisible()
})

test('mudar o valor de uma meta vale de hoje em diante', async ({ page }) => {
  await page.goto('/')
  const ler = page.locator('[data-meta="Ler"]')
  await expect(ler).toContainText('de 45')
  await ler.click()
  const folha = page.getByRole('dialog')
  await folha.getByLabel('Quanto').fill('40')
  await folha.getByLabel('Quanto').blur()
  await expect(folha.getByText(/Vale a partir de hoje/)).toBeVisible()
  await folha.getByRole('button', { name: 'Salvar' }).click()
  // 40 de hoje + 15 que ficou de ontem (calculado com a meta antiga)
  await expect(ler).toContainText('de 55')
  await expect(ler).toContainText('40 pág. + 15 pág. que ficou de ontem')
})

test('excluir meta e desfazer', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-meta="Beber água"]').click()
  await page.getByRole('button', { name: 'Excluir meta' }).click()
  await expect(page.locator('[data-meta="Beber água"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('[data-meta="Beber água"]')).toBeVisible()
})

test('novo grupo aparece na planilha com uma coluna pronta', async ({ page }) => {
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Grupo', exact: true }).click()
  const folha = page.getByRole('dialog')
  await folha.getByLabel('O que você quer acompanhar?').fill('Violão')
  await folha.getByRole('radio', { name: 'musica' }).click()
  await folha.getByRole('button', { name: 'Criar grupo' }).click()
  await expect(folha.getByRole('heading', { name: 'Editar Violão' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Violão' })).toBeVisible()
})

test('folga no dia, com Desfazer', async ({ page }) => {
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Folga' }).click()
  await expect(page.getByRole('button', { name: 'Tirar folga' })).toBeVisible()
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByRole('button', { name: 'Folga', exact: true })).toBeVisible()
})

test('período novo não pode se sobrepor ao atual', async ({ page }) => {
  await page.goto('/mais')
  await page.getByRole('link', { name: /Períodos/ }).click()
  await expect(page.getByRole('heading', { name: 'Períodos' })).toBeVisible()
  await page.getByRole('button', { name: 'Período', exact: true }).click()
  await page.getByLabel('Nome').fill('Semestre')
  await page.getByRole('button', { name: 'Criar período' }).click()
  await expect(page.getByRole('alert')).toHaveText('Essas datas se sobrepõem às do período Férias.')
})
