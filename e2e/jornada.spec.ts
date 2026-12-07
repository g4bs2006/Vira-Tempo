import { expect, test } from '@playwright/test'

test('um dia comum: fechar bloco, ver a meta avançar, abrir o dia, registrar e concluir tarefa', async ({
  page,
}) => {
  // Abrir Hoje
  await page.goto('/')
  const metaLer = page.locator('[data-meta="Ler"]')
  await expect(metaLer).toContainText('12 pág.')

  // Marcar um bloco como Feito (Leitura de 25 páginas, no checklist)
  await page.getByRole('checkbox', { name: /Feito: Leitura/ }).click()
  await expect(page.getByText('Feito', { exact: true }).last()).toBeVisible()

  // Ver a meta avançar: 12 + 25 = 37 páginas
  await expect(metaLer).toContainText('37 pág.')

  // Abrir o Dia
  await page.getByRole('link', { name: 'Abrir a planilha' }).click()
  await expect(page).toHaveURL(/\/dia$/)
  const treino = page.getByRole('region', { name: 'Treino' })
  // grupos com algo no dia já abrem, um embaixo do outro
  await expect(treino).toHaveAttribute('data-aberto', 'true')

  // Fechar e abrir um grupo
  await page.getByRole('button', { name: 'Fechar Treino' }).click()
  await expect(treino).toHaveAttribute('data-aberto', 'false')
  await page.getByRole('button', { name: 'Abrir Treino' }).click()
  await expect(treino).toHaveAttribute('data-aberto', 'true')

  // Registrar uma entrada: + Registrar → Estudos → valores já preenchidos → Registrar
  const estudos = page.getByRole('region', { name: 'Estudos' })
  const linhasAntes = await estudos.locator('tbody tr').count()
  await page.getByRole('main').getByRole('button', { name: 'Registrar' }).click()
  const folha = page.getByRole('dialog')
  await expect(folha.getByRole('heading', { name: 'O que você fez?' })).toBeVisible()
  await folha.getByRole('button', { name: 'Estudos' }).click()
  await expect(folha.getByLabel('Tempo')).toHaveValue('1h')
  await folha.getByRole('button', { name: 'Registrar' }).click()
  await expect(page.getByText('Estudos registrado')).toBeVisible()
  await expect(estudos.locator('tbody tr')).toHaveCount(linhasAntes + 1)

  // Criar e concluir uma tarefa
  await page.getByRole('link', { name: 'Tarefas' }).click()
  await page.getByRole('button', { name: 'Nova tarefa' }).click()
  await page.getByLabel('O que fazer?').fill('Ligar para a Ana')
  await page.getByRole('button', { name: 'Criar tarefa' }).click()
  const hoje = page.getByRole('region', { name: 'Hoje' })
  await expect(hoje.getByText('Ligar para a Ana')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Concluir Ligar para a Ana' }).click()
  await expect(page.getByText('Tarefa concluída')).toBeVisible()
  await expect(hoje.getByText('Ligar para a Ana')).toHaveCount(0)
})

test('excluir não pede confirmação e pode ser desfeito', async ({ page }) => {
  await page.goto('/tarefas')
  await expect(page.getByText('Marcar dentista')).toBeVisible()
  await page.getByRole('button', { name: 'Excluir Marcar dentista' }).click()
  await expect(page.getByText('Marcar dentista')).toHaveCount(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.getByText('Marcar dentista')).toBeVisible()
})

test('nenhum controle nativo de data, horário, número ou lista', async ({ page }) => {
  for (const rota of ['/', '/dia', '/tarefas', '/mais']) {
    await page.goto(rota)
    await page.waitForTimeout(1200)
    await expect(
      page.locator(
        'select, input[type=date], input[type=time], input[type=number], input[type=datetime-local]',
      ),
    ).toHaveCount(0)
  }
})

test.describe('com prefers-reduced-motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('grupos abrem e fecham sem movimento', async ({ page }) => {
    await page.goto('/dia')
    const leitura = page.getByRole('region', { name: 'Leitura' })
    await page.getByRole('button', { name: 'Fechar Leitura' }).click()
    await expect(leitura).toHaveAttribute('data-aberto', 'false')
    await page.getByRole('button', { name: 'Abrir Leitura' }).click()
    await expect(leitura).toHaveAttribute('data-aberto', 'true')
    const largura = await leitura.evaluate((el) => el.getBoundingClientRect().width)
    expect(largura).toBeGreaterThan(400)
  })
})

test('trocar de dia na planilha: setas e calendário', async ({ page }) => {
  await page.goto('/dia')
  const titulo = page.getByRole('main').getByRole('heading', { level: 1 }).last()
  await expect(titulo).toContainText('Hoje')
  await page.getByRole('button', { name: 'Próximo dia' }).click()
  await expect(page).toHaveURL(/\/dia\/\d{4}-\d{2}-\d{2}$/)
  await expect(titulo).toContainText('Amanhã')
  await page.getByRole('button', { name: 'Dia anterior' }).click()
  await page.getByRole('button', { name: 'Dia anterior' }).click()
  await expect(titulo).toContainText('Ontem')
  await page.getByRole('button', { name: 'Escolher o dia' }).click()
  await page.getByRole('gridcell').filter({ hasText: /^15$/ }).first().click()
  await expect(titulo).toContainText('15 de')
})
