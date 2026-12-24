import { expect, test, type Page } from 'playwright/test'

// "Desplugou", a tela sem conexão (src/desplugou), e o guarda que a mantém
// no navegador.
const pagina = '/sem-conexao.html'
const chave = (page: Page) => page.getByRole('button', { name: 'Religar' })
const semSinal = (page: Page) => page.route(/sinal=/, (r) => r.abort())

test('a chave liga, confere e avisa que ainda não tem internet', async ({ page }) => {
  await semSinal(page)
  await page.goto(pagina)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/sem internet/)
  await page.locator('body').focus()
  await chave(page).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('status')).toHaveText(/Ainda sem internet/, { timeout: 20_000 })
  // o plugue volta e dá pra tentar de novo
  await expect(chave(page)).toHaveAttribute('aria-disabled', 'false')
})

test('com internet, o DES cai e o site abre', async ({ page }) => {
  await page.goto(pagina)
  await chave(page).click()
  await expect(page.locator('.dp')).toHaveAttribute('data-voltou', 'true', { timeout: 20_000 })
  await page.waitForURL((u) => u.pathname === '/', { timeout: 10_000 })
})

test('arrastar o plugue até a tomada também liga', async ({ page }, info) => {
  test.skip(/mobile/.test(info.project.name), 'O gesto de mouse é do desktop')
  test.slow()
  await semSinal(page)
  await page.goto(pagina)
  await expect(page.locator('.dp-palco canvas')).toBeVisible({ timeout: 20_000 })
  const { width: w, height: h } = page.viewportSize()!
  // acha o plugue pelo cursor de pegar, sem depender da medida exata
  await expect
    .poll(
      async () => {
        await page.mouse.move(w * 0.33, h * 0.77)
        await page.mouse.move(w * 0.33 + 2, h * 0.77)
        return page.locator('.dp-palco').getAttribute('class')
      },
      { timeout: 10_000 },
    )
    .toContain('pode-pegar')
  await page.mouse.down()
  await page.mouse.move(w * 0.4, h * 0.6, { steps: 8 })
  await page.mouse.move(w * 0.5, h * 0.71, { steps: 12 })
  await expect(page.locator('.dp')).toHaveAttribute('data-fase', /indo|ligado/, { timeout: 10_000 })
  await page.mouse.up()
  await expect(page.getByRole('status')).toHaveText(/Ainda sem internet/, { timeout: 20_000 })
})

test('sem WebGL entra o desenho e a chave funciona igual', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await semSinal(page)
  await page.goto(pagina)
  await expect(page.locator('.dp-plana')).toBeVisible()
  await chave(page).click()
  await expect(page.getByRole('status')).toHaveText(/Ainda sem internet/, { timeout: 10_000 })
})

test.describe('o guarda', () => {
  test.use({ serviceWorkers: 'allow' })
  test('a internet cai, a tela guardada abre, e o site volta com ela', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Só o Chromium simula a rede caída com guarda')
    test.slow()
    await page.goto('/404.html')
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    // com rede, o guarda não aparece no caminho
    await page.goto('/404.html')
    await expect(page.locator('.nf-404')).toHaveCount(1)
    await expect(page.locator('.dp')).toHaveCount(0)

    await context.setOffline(true)
    await page.goto('/404.html')
    await expect(page.locator('.dp')).toBeVisible()
    await expect(page.locator('.dp-palco canvas')).toBeVisible({ timeout: 20_000 })
    expect(new URL(page.url()).pathname).toBe('/404.html')

    await context.setOffline(false)
    await expect(page.locator('.nf-404')).toHaveCount(1, { timeout: 30_000 })
  })
})
