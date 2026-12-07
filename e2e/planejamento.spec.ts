import { expect, test, type Page } from '@playwright/test'

async function arrastar(page: Page, de: { x: number; y: number }, para: { x: number; y: number }) {
  await page.mouse.move(de.x, de.y)
  await page.mouse.down()
  await page.mouse.move(de.x + 4, de.y + 4, { steps: 2 })
  await page.mouse.move(para.x, para.y, { steps: 8 })
  await page.mouse.up()
}

test('aviso de meta não coberta na semana', async ({ page }) => {
  await page.goto('/agenda')
  // dias úteis com 3h30 de estudo planejado: faltam 30min para as 4h
  await expect(page.locator('[data-cobertura="Estudar"]').first()).toBeVisible()
})

test('aplicar um modelo de dia e desfazer', async ({ page }) => {
  await page.goto('/agenda?v=dia')
  const blocos = page.locator('[data-tipo="bloco"]')
  await expect(blocos.first()).toBeVisible()
  const antes = await blocos.count()
  await page.getByRole('button', { name: 'Modelos' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Aplicar' }).first().click()
  await expect(page.getByText(/blocos? planejados?/)).toBeVisible()
  await expect.poll(() => blocos.count()).toBeGreaterThan(antes)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect.poll(() => blocos.count()).toBe(antes)
})

test('guardar a semana como modelo', async ({ page }) => {
  await page.goto('/agenda')
  await page.getByRole('button', { name: 'Modelos' }).click()
  const folha = page.getByRole('dialog')
  await folha.getByLabel('Nome do modelo').fill('Semana de estudo')
  await folha.getByRole('button', { name: 'Guardar' }).click()
  await expect(folha.getByText('Semana de estudo')).toBeVisible()
})

test('arrastar um bloco para outro horário, com Desfazer', async ({ page }) => {
  await page.goto('/agenda?v=dia')
  const bloco = page.locator('[data-tipo="bloco"][data-estado="planejada"]').last()
  await bloco.scrollIntoViewIfNeeded()
  const caixa = (await bloco.boundingBox())!
  const nome = (await bloco.getAttribute('aria-label'))!
  await arrastar(
    page,
    { x: caixa.x + 20, y: caixa.y + 8 },
    { x: caixa.x + 20, y: caixa.y + 8 - 52 * 2 },
  )
  await expect(page.getByText(/^Movido para/)).toBeVisible()
  await expect(page.getByRole('button', { name: nome, exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByRole('button', { name: nome, exact: true })).toBeVisible()
})

test('arrastar um grupo da paleta para a grade planeja ali', async ({ page }) => {
  await page.goto('/agenda?v=dia')
  const coluna = page.locator('[data-coluna-dia]').first()
  await expect(coluna).toBeVisible()
  await expect(page.locator('[data-paleta="Treino"]')).toBeVisible()
  // espera a grade terminar de entrar e rolar até a hora atual antes de medir
  await page.waitForTimeout(600)
  const chip = (await page.locator('[data-paleta="Treino"]').boundingBox())!
  const c = (await coluna.boundingBox())!
  const grade = (await page
    .locator('[data-coluna-dia]')
    .first()
    .locator('xpath=../..')
    .boundingBox())!
  // um ponto visível da coluna (a grade rola por dentro), na beirada direita, longe dos blocos
  await arrastar(
    page,
    { x: chip.x + 10, y: chip.y + 10 },
    { x: c.x + c.width - 6, y: grade.y + grade.height - 20 },
  )
  await expect(page.getByText('Bloco planejado')).toBeVisible()
})
