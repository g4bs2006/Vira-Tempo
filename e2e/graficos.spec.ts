import { expect, test } from '@playwright/test'

test('gráficos: trocar de meta, ver a tabela e o detalhe de um dia', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Gráficos das metas' }).click()
  await expect(page.getByRole('heading', { name: 'Gráficos' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Estudar: planejado × feito' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Estudar: saldo' })).toBeVisible()

  // passar o mouse numa coluna mostra feito, planejado e meta
  await page.locator('[data-ponto]').first().hover()
  await expect(page.getByRole('tooltip')).toContainText('feito')

  // o mesmo dado em tabela
  const grafico = page.getByRole('region', { name: 'Estudar: planejado × feito' })
  await grafico.getByRole('button', { name: 'Tabela' }).click()
  await expect(grafico.getByRole('table')).toBeVisible()

  // outra meta e outro intervalo
  await page.getByRole('radio', { name: 'Ler' }).click()
  await expect(page.getByRole('region', { name: 'Ler: saldo' })).toBeVisible()
  await page.getByRole('radio', { name: '8 semanas' }).click()
  await expect(page.getByRole('region', { name: 'Ler: planejado × feito' })).toBeVisible()
})

test('revisão da semana: números, grupos e semana anterior', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Mais', exact: true }).click()
  await page.getByRole('link', { name: /Revisão da semana/ }).click()
  await expect(page.getByText('Metas cumpridas')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Por grupo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Próxima semana' })).toBeDisabled()
  await page.getByRole('button', { name: 'Semana anterior' }).click()
  await expect(page.getByRole('button', { name: 'Próxima semana' })).toBeEnabled()
  await expect(page.getByRole('region', { name: 'Metas' })).toBeVisible()
})
