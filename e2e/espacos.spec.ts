import { expect, test } from '@playwright/test'

const seletor = (page: import('@playwright/test').Page) =>
  page.getByRole('complementary').getByRole('button', { name: /Trocar de espaço/ })

test('trocar para o espaço compartilhado, ver as pessoas e convidar', async ({ page }) => {
  await page.goto('/')
  await expect(seletor(page)).toHaveAttribute('aria-label', /Pessoal/)
  await seletor(page).click()
  await page.getByRole('button', { name: /Casa da Rua 7/ }).click()
  await expect(seletor(page)).toHaveAttribute('aria-label', /Casa da Rua 7/)

  await seletor(page).click()
  await page.getByRole('link', { name: /Pessoas e ajustes/ }).click()
  const pessoas = page.getByRole('region', { name: 'Pessoas' })
  await expect(pessoas).toContainText('Ana')
  await expect(pessoas).toContainText('Bruno')
  await expect(pessoas).toContainText('Carla')
  await pessoas.getByRole('button', { name: 'Convidar' }).click()
  await expect(page.getByTestId('codigo-convite')).toHaveText(/^[A-Z2-9]{6}$/)
  await expect(page.getByLabel('Link do convite')).toHaveValue(/\/convite\/[A-Z2-9]{6}$/)
})

test('criar um espaço compartilhado e voltar ao pessoal', async ({ page }) => {
  await page.goto('/')
  await seletor(page).click()
  await page.getByRole('button', { name: 'Espaço compartilhado' }).click()
  const folha = page.getByRole('dialog')
  await folha.getByLabel('Nome do espaço').fill('Equipe de estudos')
  await folha.getByLabel('Como você aparece para os outros').fill('Ana')
  await folha.getByRole('button', { name: 'Criar espaço' }).click()
  await expect(seletor(page)).toHaveAttribute('aria-label', /Equipe de estudos/)
  await seletor(page).click()
  await page.getByRole('button', { name: /^Pessoal/ }).click()
  await expect(seletor(page)).toHaveAttribute('aria-label', /Pessoal/)
})

test('tenho um código: link colado leva à tela do convite', async ({ page }) => {
  await page.goto('/')
  await seletor(page).click()
  await page.getByRole('button', { name: 'Tenho um código' }).click()
  await page.getByLabel('Código do convite').fill('https://viratempo.vercel.app/convite/zzz999')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await expect(page).toHaveURL(/\/convite\/ZZZ999$/)
  await expect(page.getByText('Não achamos esse convite')).toBeVisible()
})
