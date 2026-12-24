import { expect, test, type Page } from 'playwright/test'

// "Rebobinando", a tela de manutenção (src/rebobinando). O 503 de verdade é
// do worker/manutencao.ts; aqui ele é encenado na resposta do HEAD.
const pagina = '/manutencao.html'
const play = (page: Page) => page.getByRole('button', { name: 'Dar play' })
const aviso = (page: Page) => page.getByRole('status')
const fechado = (page: Page) =>
  page.route(
    (u) => u.pathname === '/',
    (r) => (r.request().method() === 'HEAD' ? r.fulfill({ status: 503 }) : r.continue()),
  )

test('o play puxa a película, e com o site fechado ela escapa', async ({ page }) => {
  await fechado(page)
  await page.goto(pagina)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/em manutenção/)
  await play(page).focus()
  await page.keyboard.press('Enter')
  await expect(aviso(page)).toHaveText(/Ainda não abriu/, { timeout: 25_000 })
  await expect(play(page)).toHaveAttribute('aria-disabled', 'false', { timeout: 10_000 })
})

test('quando o site abre, o play entra nele', async ({ page }) => {
  await page.goto(pagina)
  await play(page).click()
  await expect(page.locator('.rb')).toHaveAttribute('data-fase', 'voltou', { timeout: 25_000 })
  await page.waitForURL((u) => u.pathname === '/', { timeout: 15_000 })
})

test('girar a bobina com a mão também rebobina', async ({ page }, info) => {
  test.skip(/mobile|reduced/.test(info.project.name), 'O gesto é do mouse e com movimento')
  test.slow()
  await fechado(page)
  await page.goto(pagina)
  await expect(page.locator('.rb-palco canvas')).toBeVisible({ timeout: 20_000 })
  const { width: w, height: h } = page.viewportSize()!
  const em = (a: number) =>
    [w / 2 + Math.cos(a) * h * 0.18, h * 0.665 + Math.sin(a) * h * 0.18] as const
  await page.mouse.move(...em(0))
  await expect(page.locator('.rb-palco')).toHaveClass(/pode-pegar/)
  await page.mouse.down()
  for (let a = 0.35; a < 90; a += 0.35) {
    await page.mouse.move(...em(a))
    if ((await page.locator('.rb').getAttribute('data-fase')) !== 'solta') break
  }
  await page.mouse.up()
  await expect(aviso(page)).toHaveText(/Ainda não abriu/, { timeout: 20_000 })
})

test('sem WebGL entra o desenho e o play funciona igual', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await fechado(page)
  await page.goto(pagina)
  await expect(page.locator('.rb-plana')).toBeVisible()
  await play(page).click()
  await expect(aviso(page)).toHaveText(/Ainda não abriu/, { timeout: 10_000 })
})
