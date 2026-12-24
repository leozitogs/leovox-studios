import { expect, test } from 'playwright/test'

// O bug: em rede lenta, o cartaz do Contato ficava até 11 s sem o megafone.
// O desenho parado segura o lugar até o 3D ser desenhado (decisão 168).
test('o megafone já está no cartaz enquanto o 3D não chega', async ({ page }) => {
  let soltar = () => {}
  const preso = new Promise<void>((resolve) => {
    soltar = resolve
  })
  let pediu = false
  await page.route('**/models/megafone*.glb', async (rota) => {
    pediu = true
    await preso
    await rota.continue()
  })

  await page.goto('/?harness=1')
  await page.waitForFunction(() => Boolean(window.__LEOVOX_HARNESS__))
  await page.evaluate(() => window.__LEOVOX_HARNESS__!.ready())
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

  const parado = page.locator('.ct-megafone img')
  await expect(parado).toBeVisible()
  await expect
    .poll(() => parado.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
    .toBe(true)

  // com o modelo na mão, o 3D assume e o desenho sai
  await expect.poll(() => pediu, { timeout: 15_000 }).toBe(true)
  await expect(parado).toBeVisible()
  soltar()
  await expect(parado).toHaveCount(0, { timeout: 20_000 })
})

test('se a rede cai no adiantamento, a cena baixa o 3D de novo', async ({ page }) => {
  let pedidos = 0
  await page.route('**/models/megafone*.glb', async (rota) => {
    pedidos += 1
    if (pedidos === 1) await rota.abort()
    else await rota.continue()
  })

  await page.goto('/?harness=1')
  await page.waitForFunction(() => Boolean(window.__LEOVOX_HARNESS__))
  await page.evaluate(() => window.__LEOVOX_HARNESS__!.ready())
  // o adiantamento sai sozinho pouco depois da abertura, e falha
  await expect.poll(() => pedidos, { timeout: 15_000 }).toBe(1)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

  await expect(page.locator('.ct-megafone img')).toHaveCount(0, { timeout: 20_000 })
  expect(pedidos).toBeGreaterThan(1)
})
