import { expect, test } from '@playwright/test'

test('lembretes: ligar o do próximo bloco e o da noite', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Mais', exact: true }).click()
  const secao = page.getByRole('region', { name: 'Lembretes' })
  await expect(secao.getByTestId('estado-aparelho')).toHaveText(/desligadas/)

  // ligar um lembrete já liga o aparelho
  await secao.getByRole('switch', { name: 'Lembrar antes de cada bloco' }).click()
  await expect(secao.getByTestId('estado-aparelho')).toHaveText(/recebe os lembretes/)
  await secao.getByRole('radio', { name: '15 min' }).click()
  await expect(secao.getByText('O que vem a seguir, 15 min antes')).toBeVisible()

  await secao.getByRole('switch', { name: 'Lembrar de virar a ampulheta' }).click()
  await expect(secao.getByText('Todo dia às 21:30')).toBeVisible()

  // desligar o aparelho não apaga as preferências
  await secao.getByRole('button', { name: 'Desligar' }).click()
  await expect(secao.getByTestId('estado-aparelho')).toHaveText(/desligadas/)
  await expect(secao.getByRole('switch', { name: 'Lembrar antes de cada bloco' })).toBeChecked()
})
