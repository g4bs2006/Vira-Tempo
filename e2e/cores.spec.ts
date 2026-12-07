import { expect, test } from '@playwright/test'

test('assistente: escolher a cor e tirar uma opção que veio na receita', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Mais', exact: true }).click()
  await page.getByRole('button', { name: /Acompanhar algo novo/ }).click()
  await page.keyboard.type('estudos')
  await page.getByRole('button', { name: 'Estudos' }).first().click()
  const janela = page.getByRole('dialog')
  await janela.getByRole('radio', { name: 'Rosa' }).click()
  await expect(janela.getByRole('radio', { name: 'Rosa' })).toBeChecked()
  await janela.getByRole('button', { name: 'Editar a coluna Matéria' }).click()
  await janela.getByRole('button', { name: 'Tirar Português' }).click()
  await expect(janela.getByLabel('Nome da opção Português')).toHaveCount(0)
  await expect(janela.getByRole('button', { name: 'Editar a coluna Matéria' })).toContainText(
    '2 opções',
  )
  await janela.getByRole('button', { name: /^Criar/ }).click()
  // abre a edição do grupo novo, já na cor escolhida
  await expect(page.getByRole('heading', { name: 'Editar Estudos' })).toBeVisible()
  await expect(
    page
      .getByRole('dialog', { name: 'Editar Estudos' })
      .getByRole('radio', { name: 'Rosa' })
      .first(),
  ).toBeChecked()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'Agenda' }).click()
  await expect(page.locator('[data-paleta="Estudos"]').last()).toHaveClass(/cor-rosa/)
})

test('Ctrl+B recolhe e abre a barra lateral', async ({ page }) => {
  await page.goto('/')
  const barra = page.locator('aside[data-recolhida]')
  await expect(barra).toHaveAttribute('data-recolhida', 'false')
  await page.keyboard.press('Control+b')
  await expect(barra).toHaveAttribute('data-recolhida', 'true')
  await expect(page.getByRole('link', { name: 'Agenda' })).toBeVisible()
  await page.keyboard.press('Control+b')
  await expect(barra).toHaveAttribute('data-recolhida', 'false')
})
