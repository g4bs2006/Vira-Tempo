import { expect, test } from '@playwright/test'

test('semana com eventos, blocos e tarefas; editar um evento', async ({ page }) => {
  await page.goto('/agenda')
  await expect(page.getByRole('radio', { name: 'Semana' })).toHaveAttribute('data-state', 'on')
  // blocos planejados (contorno) e o evento de hoje
  await expect(page.locator('[data-tipo="bloco"][data-estado="planejada"]').first()).toBeVisible()
  await page.getByRole('button', { name: /Almoço em família/ }).click()
  const folha = page.getByRole('dialog')
  await expect(folha.getByRole('heading', { name: 'Editar evento' })).toBeVisible()
  await folha.getByLabel('O quê').fill('Almoço com a família')
  await folha.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('button', { name: /Almoço com a família/ })).toBeVisible()
})

test('criar evento pelo botão e excluir com Desfazer', async ({ page }) => {
  await page.goto('/agenda?v=dia')
  await page.getByRole('button', { name: 'Novo evento' }).click()
  await page.getByLabel('O quê').fill('Dentista')
  await page.getByRole('button', { name: 'Criar evento' }).click()
  const evento = page.getByRole('button', { name: /Dentista/ })
  await expect(evento).toBeVisible()
  await evento.click()
  await page.getByRole('button', { name: 'Excluir' }).click()
  await expect(evento).toHaveCount(0)
  await page
    .getByRole('listitem')
    .filter({ hasText: 'Evento excluído' })
    .getByRole('button', { name: 'Desfazer' })
    .click()
  await expect(evento).toBeVisible()
})

test('tocar num horário vazio planeja um bloco ali', async ({ page }) => {
  await page.goto('/agenda?v=dia')
  const coluna = page.locator('[data-dia]').first()
  await coluna.scrollIntoViewIfNeeded()
  // 7:00 = 7 × 52px do topo da coluna
  await coluna.click({ position: { x: 40, y: 7 * 52 + 4 } })
  await page.getByRole('button', { name: /Planejar um bloco/ }).click()
  const folha = page.getByRole('dialog')
  await expect(folha.getByRole('heading', { name: 'O que planejar?' })).toBeVisible()
  await folha.getByRole('button', { name: 'Leitura' }).click()
  await expect(folha.getByRole('heading', { name: /Planejar leitura/ })).toBeVisible()
  await expect(folha.getByRole('button', { name: '07:00' })).toBeVisible()
  await folha.getByRole('button', { name: 'Planejar' }).click()
  await expect(page.getByText('Leitura planejado')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Leitura 07:00/ })).toBeVisible()
})

test('fechar um bloco direto na agenda', async ({ page }) => {
  await page.goto('/agenda?v=dia')
  const bloco = page.locator('[data-tipo="bloco"][data-estado="planejada"]').first()
  await bloco.click()
  await page
    .getByRole('dialog')
    .or(page.locator('[data-slot="popover-content"]'))
    .getByRole('button', { name: 'Feito' })
    .click()
  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible()
})

test('no mês, tocar num dia abre a planilha dele', async ({ page }) => {
  await page.goto('/agenda?v=mes')
  const amanha = page.locator('[data-dia]').filter({ hasNotText: /^$/ }).nth(10)
  const dia = await amanha.getAttribute('data-dia')
  await amanha.click()
  await expect(page).toHaveURL(new RegExp(`/dia/${dia}$`))
})
