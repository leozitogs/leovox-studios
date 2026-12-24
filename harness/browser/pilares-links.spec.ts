import type { Page } from 'playwright/test'
import { expect, test } from './fixtures'

// Trabalho com repositório público leva até ele. O GitHub fica bloqueado aqui:
// o teste prova o destino do clique, não o site de fora.
const LINKS = {
  'tecnologia-02': 'https://github.com/leozitogs/analista-agentico',
} as const

const ESTREITOS = ['chromium-mobile', 'webkit-mobile']

async function assenta(app: Page, id: string) {
  const cartao = app.locator(`[data-trabalho="${id}"] .tr-cartao`)
  for (let q = 0.55; q < 0.99; q += 0.015) {
    await app.evaluate((v) => window.__LEOVOX_HARNESS__!.setProgress('pilares', v), q)
    await app.waitForTimeout(60)
    const centro = await cartao.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return Math.abs((r.left + r.right) / 2 / window.innerWidth - 0.5)
    })
    if (centro < 0.12) break
  }
  await expect(app.locator(`[data-trabalho="${id}"]`)).toHaveClass(/is-on/)
  await app.waitForTimeout(1500)
}

for (const [id, url] of Object.entries(LINKS)) {
  test(`${id}: peça e ficha abrem o repositório`, async ({ app }) => {
    const projeto = test.info().project.name
    test.skip(![...ESTREITOS, 'chromium-desktop', 'firefox-desktop'].includes(projeto))
    await app.context().route(/github\.com/, (r) => r.fulfill({ body: 'ok' }))
    await assenta(app, id)
    for (const alvo of ['.tr-midia', '.tr-ficha']) {
      const box = (await app.locator(`[data-trabalho="${id}"] ${alvo}`).boundingBox())!
      const x = box.x + box.width / 2
      const y = box.y + box.height * 0.6
      const [nova] = await Promise.all([
        app.context().waitForEvent('page'),
        ESTREITOS.includes(projeto) ? app.touchscreen.tap(x, y) : app.mouse.click(x, y),
      ])
      await nova.waitForURL(url)
      await nova.close()
    }
  })
}

test('puxar a folha não abre o link dela', async ({ app }) => {
  test.skip(!['chromium-desktop', 'firefox-desktop'].includes(test.info().project.name))
  await app.context().route(/github\.com/, (r) => r.fulfill({ body: 'ok' }))
  await assenta(app, 'tecnologia-02')
  let abriu = 0
  app.context().on('page', () => (abriu += 1))
  const box = (await app.locator('[data-trabalho="tecnologia-02"] .tr-midia').boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await app.mouse.move(x, y)
  await app.mouse.down()
  await app.mouse.move(x + 80, y + 12, { steps: 6 })
  await app.mouse.up()
  await app.waitForTimeout(800)
  expect(abriu).toBe(0)
  expect(app.url()).toContain('127.0.0.1')
})
