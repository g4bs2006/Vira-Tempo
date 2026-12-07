import { test, type Page } from '@playwright/test'

const DESTINO = 'docs/telas'

async function esperarCalmo(page: Page) {
  await page.waitForSelector('[aria-busy]', { state: 'detached', timeout: 10_000 }).catch(() => {})
  await page.waitForTimeout(1200)
}

for (const tema of ['claro', 'escuro'] as const) {
  test.describe(tema, () => {
    test.use({ colorScheme: tema === 'claro' ? 'light' : 'dark' })

    test('hoje', async ({ page }, info) => {
      await page.goto('/')
      await esperarCalmo(page)
      await page.screenshot({ path: `${DESTINO}/hoje-${info.project.name}-${tema}.png` })
    })

    test('dia', async ({ page }, info) => {
      await page.goto('/dia')
      await esperarCalmo(page)
      if (info.project.name === 'computador') {
        await page.getByRole('button', { name: 'Abrir Treino' }).click()
      } else {
        await page
          .getByRole('region', { name: 'Estudos' })
          .getByRole('button', { name: /Estudos/ })
          .first()
          .click()
      }
      await page.waitForTimeout(800)
      await page.screenshot({ path: `${DESTINO}/dia-${info.project.name}-${tema}.png` })
    })

    test('mais', async ({ page }, info) => {
      await page.goto('/mais')
      await esperarCalmo(page)
      await page.screenshot({
        path: `${DESTINO}/mais-${info.project.name}-${tema}.png`,
        fullPage: true,
      })
    })

    test('graficos', async ({ page }, info) => {
      await page.goto('/graficos')
      await esperarCalmo(page)
      await page.screenshot({ path: `${DESTINO}/graficos-${info.project.name}-${tema}.png` })
    })

    test('revisao', async ({ page }, info) => {
      await page.goto('/revisao')
      await esperarCalmo(page)
      await page.screenshot({ path: `${DESTINO}/revisao-${info.project.name}-${tema}.png` })
    })

    test('tarefas', async ({ page }, info) => {
      await page.goto('/tarefas')
      await esperarCalmo(page)
      await page
        .getByRole('button', { name: /subitens/ })
        .first()
        .click()
      await page.waitForTimeout(600)
      await page.screenshot({ path: `${DESTINO}/tarefas-${info.project.name}-${tema}.png` })
    })

    test('agenda', async ({ page }, info) => {
      await page.goto('/agenda')
      await esperarCalmo(page)
      await page.screenshot({ path: `${DESTINO}/agenda-${info.project.name}-${tema}.png` })
    })

    test('virar', async ({ page }, info) => {
      await page.goto('/virar')
      await esperarCalmo(page)
      await page.getByRole('button', { name: 'Continuar' }).click()
      await page.getByRole('button', { name: 'Continuar' }).click()
      await page.waitForTimeout(700)
      await page.screenshot({ path: `${DESTINO}/virar-${info.project.name}-${tema}.png` })
    })

    test('cronometro', async ({ page }, info) => {
      await page.goto('/dia')
      await esperarCalmo(page)
      if (info.project.name === 'celular')
        await page
          .getByRole('region', { name: 'Estudos' })
          .getByRole('button', { name: /Estudos/ })
          .first()
          .click()
      await page.getByRole('button', { name: 'Começar Estudos' }).click()
      await page.waitForTimeout(2600)
      await page.screenshot({ path: `${DESTINO}/cronometro-${info.project.name}-${tema}.png` })
    })

    test('registrar', async ({ page }, info) => {
      await page.goto('/')
      await esperarCalmo(page)
      await page.getByRole('button', { name: 'Registrar' }).last().click()
      await page.waitForTimeout(500)
      await page.getByRole('dialog').getByRole('button', { name: 'Estudos' }).click()
      await page.waitForTimeout(1300)
      await page.screenshot({ path: `${DESTINO}/registrar-${info.project.name}-${tema}.png` })
    })
  })
}
