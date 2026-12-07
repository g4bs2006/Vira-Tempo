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

test('Mais → Grupos e colunas: tirar uma matéria e trocar a cor do grupo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Mais', exact: true }).click()
  await page.getByRole('link', { name: /Grupos e colunas/ }).click()
  await expect(page.getByRole('heading', { name: 'Grupos e colunas' })).toBeVisible()
  const materia = page.getByRole('button', { name: 'Editar a coluna Matéria de Estudos' })
  const antes = Number((await materia.textContent())?.match(/(\d+) opç/)?.[1])
  await materia.click()
  const folha = page.getByRole('dialog')
  await folha
    .getByRole('button', { name: /^Tirar / })
    .first()
    .click()
  await page.keyboard.press('Escape')
  await expect(materia).toContainText(`${antes - 1} opç`)

  await page.getByRole('button', { name: 'Editar Estudos' }).click()
  await page.getByRole('dialog').getByRole('radio', { name: 'Menta' }).first().click()
  await page.keyboard.press('Escape')
  await expect(
    page.getByRole('listitem', { name: 'Estudos' }).locator('.cor-menta').first(),
  ).toBeVisible()
})

test('deixar de acompanhar um grupo e acompanhar de novo', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Mais' })
    .click()
  await page.getByRole('link', { name: /Grupos e colunas/ }).click()
  await page.getByRole('button', { name: 'Editar Leitura' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Deixar de acompanhar' })
    .first()
    .click()
  await expect(page.getByText('Você deixou de acompanhar Leitura')).toBeVisible()
  const parados = page.getByRole('region', { name: 'Não acompanhados' })
  await expect(parados).toContainText('Leitura')
  // a meta de Ler some do Hoje
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Hoje' })
    .click()
  await expect(page.locator('[data-meta="Ler"]')).toHaveCount(0)

  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Mais' })
    .click()
  await page.getByRole('link', { name: /Grupos e colunas/ }).click()
  await parados.getByRole('button', { name: 'Acompanhar de novo' }).click()
  await expect(parados).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Editar Leitura' })).toBeVisible()
})
