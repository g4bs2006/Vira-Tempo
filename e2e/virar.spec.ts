import { expect, test } from '@playwright/test'

test('virar a ampulheta: fechar blocos, ficha, resumo, amanhã', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Virar a ampulheta' }).click()
  const passo = (nome: string) => page.getByRole('region', { name: nome })

  // 1. blocos em aberto
  await expect(passo('Blocos do dia')).toBeVisible()
  const abertos = passo('Blocos do dia').getByRole('button', { name: 'Não fiz' })
  const antes = await abertos.count()
  expect(antes).toBeGreaterThan(0)
  await abertos.first().click()
  await expect(abertos).toHaveCount(antes - 1)
  await page.getByRole('button', { name: 'Continuar' }).click()

  // 2. ficha do dia
  await expect(passo('Ficha do dia')).toBeVisible()
  await passo('Ficha do dia')
    .getByRole('radiogroup', { name: 'Cumpriu?' })
    .getByRole('button', { name: 'Sim' })
    .click()
  await page.getByRole('button', { name: 'Continuar' }).click()

  // 3. resumo
  await expect(passo('Resumo')).toContainText(/metas? cumpridas?/)
  await expect(passo('Resumo')).toContainText('O que passa para amanhã')
  await page.getByRole('button', { name: 'Continuar' }).click()

  // 4. amanhã
  await expect(passo('Amanhã')).toContainText('bloco')
  await page.getByRole('button', { name: 'Virar a ampulheta' }).click()
  await expect(page.getByText('Ampulheta virada. Boa noite!')).toBeVisible()
  await expect(page).toHaveURL(/\/$/)
})

test('virar a ampulheta de outro dia', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Virar a ampulheta' }).click()
  const seguinte = page.getByRole('button', { name: 'Dia seguinte' })
  const escolher = page.getByRole('button', { name: 'Escolher o dia' })
  const antes = await escolher.textContent()
  await page.getByRole('button', { name: 'Dia anterior' }).click()
  await expect(escolher).not.toHaveText(antes ?? '')
  await expect(seguinte).toBeEnabled()
  await expect(page.getByRole('region', { name: 'Blocos do dia' })).toBeVisible()
  await seguinte.click()
  await expect(escolher).toHaveText(antes ?? '')
})
