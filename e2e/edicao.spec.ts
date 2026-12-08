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
  await expect(ler).toContainText('+15 pág. que ficou de ontem')
})

test('excluir meta e desfazer', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-meta="Beber água"]').click()
  await page.getByRole('button', { name: 'Excluir meta' }).click()
  await expect(page.locator('[data-meta="Beber água"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('[data-meta="Beber água"]')).toBeVisible()
})

test('assistente: achar uma receita, ajustar a proposta e criar', async ({ page }) => {
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Grupo', exact: true }).click()
  const folha = page.getByRole('dialog')
  await folha.getByLabel('O que você quer acompanhar?').fill('quero meditar')
  await folha.getByRole('button', { name: 'Meditação' }).click()
  // a proposta em linguagem natural, editável no lugar
  await expect(folha.getByText('Vou criar o grupo')).toBeVisible()
  await folha.getByLabel('Nome do grupo').fill('Respirar')
  await folha.getByLabel('Quanto: Meditar').fill('15min')
  await folha.getByLabel('Quanto: Meditar').blur()
  await folha.getByRole('radio', { name: 'Sempre' }).click()
  await folha.getByRole('button', { name: 'Criar Respirar' }).click()
  await expect(folha.getByRole('heading', { name: 'Editar Respirar' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Respirar' })).toBeVisible()
  await page.getByRole('link', { name: 'Hoje' }).click()
  await expect(page.locator('[data-meta="Meditar"]')).toContainText('de 15min')
})

test('assistente: texto livre vira grupo do seu jeito', async ({ page }) => {
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Grupo', exact: true }).click()
  const folha = page.getByRole('dialog')
  await folha.getByLabel('O que você quer acompanhar?').fill('tricô')
  await folha.getByRole('button', { name: 'Tricô' }).click()
  await folha.getByRole('button', { name: 'Criar Tricô' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('region', { name: 'Tricô' })).toBeVisible()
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

test('feito por engano: desmarcar no Hoje e Reabrir na planilha', async ({ page }) => {
  await page.goto('/')
  const nome = await page
    .getByRole('checkbox', { name: /^Feito: Estudos/, checked: false })
    .first()
    .getAttribute('aria-label')
  const caixa = page.getByRole('checkbox', { name: nome!, exact: true })
  await caixa.check()
  await expect(page.locator('[data-sonner-toast]', { hasText: 'Feito' })).toBeVisible()
  await expect(caixa).toBeChecked()
  await caixa.uncheck()
  await expect(page.getByText('Reaberto: voltou a ser planejado')).toBeVisible()
  await expect(caixa).not.toBeChecked()

  // na planilha, uma linha feita tem Reabrir
  await page.getByRole('link', { name: 'Abrir a planilha' }).click()
  const estudos = page.getByRole('region', { name: 'Estudos' })
  const feitas = estudos.locator('[aria-label="Feita"]')
  await expect(estudos.getByRole('button', { name: 'Reabrir' }).first()).toBeAttached()
  const n = await feitas.count()
  await estudos.getByRole('button', { name: 'Reabrir' }).first().click()
  await expect(feitas).toHaveCount(n - 1)
})

test('trocar um grupo para "uma vez por dia" tira o horário', async ({ page }) => {
  await page.goto('/dia')
  await page.getByRole('button', { name: 'Editar Treino' }).click()
  const folha = page.getByRole('dialog')
  const tipo = folha.getByRole('radiogroup', { name: 'Tipo do grupo' })
  await expect(tipo.getByRole('radio', { name: /Várias/ })).toHaveAttribute('aria-checked', 'true')
  await tipo.getByRole('radio', { name: /Uma/ }).click()
  await expect(tipo.getByRole('radio', { name: /Uma/ })).toHaveAttribute('aria-checked', 'true')
})
