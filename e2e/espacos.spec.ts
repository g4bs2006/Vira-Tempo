/// <reference lib="dom" />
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

async function abrirCasa(page: import('@playwright/test').Page) {
  await page.goto('/')
  await seletor(page).click()
  await page.getByRole('button', { name: /Casa da Rua 7/ }).click()
  await expect(seletor(page)).toHaveAttribute('aria-label', /Casa da Rua 7/)
}

test('quem fez: iniciais na agenda, filtro por pessoa e Eu/Todos no Hoje', async ({ page }) => {
  await abrirCasa(page)
  // Hoje: Eu mostra menos itens que Todos
  const itens = page.getByRole('checkbox', { name: /^Feito: / })
  await expect(page.getByRole('radio', { name: 'Eu' })).toBeVisible()
  const meus = await itens.count()
  await page.getByRole('radio', { name: 'Todos' }).click()
  await expect.poll(() => itens.count()).toBeGreaterThan(meus)

  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Agenda' })
    .click()
  const blocos = page.locator('[data-tipo="bloco"]')
  await expect(blocos.first()).toBeVisible()
  await expect(blocos.first().getByRole('img', { name: /Ana|Bruno|Carla/ })).toBeVisible()
  const todos = await blocos.count()
  await page
    .getByRole('radiogroup', { name: 'Blocos de quem' })
    .getByRole('radio', { name: 'Bruno' })
    .click()
  await expect.poll(() => blocos.count()).toBeLessThan(todos)
  await expect(page.locator('[data-tipo="bloco"] [role="img"][aria-label="Ana"]')).toHaveCount(0)
})

test('registrar por outra pessoa, meta de uma pessoa e tarefa com responsável', async ({
  page,
}) => {
  await abrirCasa(page)
  // registrar: Quem fez
  await page.getByRole('button', { name: 'Registrar' }).first().click()
  const folha = page.getByRole('dialog')
  await folha
    .getByRole('button', { name: /Treino/ })
    .first()
    .click()
  const quem = folha.getByRole('radiogroup', { name: 'Quem fez' })
  await expect(quem.getByRole('radio', { name: 'Eu' })).toBeChecked()
  await quem.getByRole('radio', { name: 'Carla' }).click()
  await folha.getByRole('button', { name: '1 hora' }).click()
  await folha.getByRole('button', { name: 'Registrar', exact: true }).click()
  await expect(page.getByText('Treino registrado')).toBeVisible()

  // meta: uma para cada pessoa
  await page.getByRole('button', { name: 'Nova meta' }).click()
  const meta = page.getByRole('dialog')
  await meta.getByRole('switch', { name: 'Uma meta para cada pessoa' }).click()
  await meta.getByLabel('Quanto').fill('2')
  await meta.getByLabel('Quanto').blur()
  await meta.getByRole('button', { name: /Criar meta|Salvar/ }).click()
  await expect(page.getByText('3 metas criadas, uma para cada pessoa')).toBeVisible()

  // tarefa: quem cuida
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Tarefas' })
    .click()
  await page
    .getByRole('button', { name: /Nova tarefa|Tarefa/ })
    .first()
    .click()
  const tarefa = page.getByRole('dialog')
  await tarefa.getByLabel('O que fazer?').fill('Lavar a louça')
  await tarefa
    .getByRole('radiogroup', { name: 'Quem cuida' })
    .getByRole('radio', { name: 'Bruno' })
    .click()
  await tarefa.getByRole('button', { name: 'Criar tarefa' }).click()
  await expect(page.getByRole('button', { name: 'Responsável: Bruno. Trocar' })).toBeVisible()
  await page
    .getByRole('radiogroup', { name: 'Tarefas de quem' })
    .getByRole('radio', { name: 'Carla' })
    .click()
  await expect(page.getByText('Lavar a louça')).toHaveCount(0)
})

test('foto de perfil: pôr, aparecer no lugar das iniciais e tirar', async ({ page }) => {
  await abrirCasa(page)
  await seletor(page).click()
  await page.getByRole('link', { name: /Pessoas e ajustes/ }).click()
  // uma imagem de verdade, feita no navegador (40x30, retangular: o app recorta o centro)
  const png = await page.evaluate(async () => {
    const c = document.createElement('canvas')
    c.width = 40
    c.height = 30
    const g = c.getContext('2d')!
    g.fillStyle = '#6a55d4'
    g.fillRect(0, 0, 40, 30)
    const b = await new Promise<Blob>((ok) => c.toBlob((x: Blob | null) => ok(x!), 'image/png'))
    return Array.from(new Uint8Array(await b.arrayBuffer()))
  })
  await page.getByLabel('Escolher foto').setInputFiles({
    name: 'eu.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png),
  })
  await expect(page.getByText('Foto trocada')).toBeVisible()
  const pessoas = page.getByRole('region', { name: 'Pessoas' })
  await expect(pessoas.getByRole('img', { name: 'Ana' }).locator('img')).toBeVisible()
  // na agenda, os blocos da Ana mostram a foto
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Agenda' })
    .click()
  await expect(page.locator('[data-tipo="bloco"] [aria-label="Ana"] img').first()).toBeVisible()
  // tirar
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Mais' })
    .click()
  await seletor(page).click()
  await page.getByRole('link', { name: /Pessoas e ajustes/ }).click()
  await page.getByRole('button', { name: 'Tirar', exact: true }).click()
  await expect(pessoas.getByRole('img', { name: 'Ana' }).locator('img')).toHaveCount(0)
})
