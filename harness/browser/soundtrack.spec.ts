import type { Page } from 'playwright/test'
import { expect, test } from './fixtures'

/** No celular o controle mora no menu do balão. */
const abreMenu = async (page: Page) => {
  if (page.viewportSize()!.width < 768) {
    await page.getByRole('button', { name: 'Abrir o menu' }).click()
  }
}

test('a trilha começa pelo controle e continua do Hero até o Contato', async ({ app }) => {
  test.slow()
  const toggle = app.getByRole('button', { name: 'Trilha sonora' })
  const audio = app.locator('audio[src="/audio/skill-test-leovox.mp3"]')
  const time = () => audio.evaluate((element) => (element as HTMLAudioElement).currentTime)

  await abreMenu(app)
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(audio).toHaveJSProperty('paused', true)
  await expect(audio).toHaveAttribute('preload', 'none')

  await expect(toggle.locator('.disco-vinil')).toHaveCount(1)
  await toggle.press('Enter')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(time, { timeout: 15_000 }).toBeGreaterThan(5.25)

  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(audio).toHaveJSProperty('paused', false)
  expect(await time()).toBeGreaterThan(5.25)
  await expect(audio).toHaveJSProperty('volume', 1)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(audio).toHaveJSProperty('paused', true)
  await expect(audio).toHaveJSProperty('volume', 0)
  const stopped = await time()
  await toggle.click()
  await expect.poll(time).toBeGreaterThan(stopped + 0.05)
})

test('o controle informa falha da trilha e volta a tocar na tentativa seguinte', async ({
  page,
  browserName,
}) => {
  test.slow()
  // o WebKit busca o áudio por fora da rota, e o Firefox pede de novo sozinho
  // quando ele vem vazio: neles a falha é a recusa do play
  if (browserName !== 'chromium') {
    await page.addInitScript(() => {
      const toca = HTMLAudioElement.prototype.play
      let falta = 1
      HTMLAudioElement.prototype.play = function () {
        if (this.tagName === 'AUDIO' && falta-- > 0) {
          return Promise.reject(new DOMException('teste', 'NotSupportedError'))
        }
        return toca.call(this)
      }
    })
  }
  let requests = 0
  await page.route('**/audio/skill-test-leovox.mp3', (route) =>
    ++requests === 1 && browserName === 'chromium'
      ? route.fulfill({
          contentType: 'audio/mpeg',
          headers: { 'cache-control': 'no-store' },
          body: '',
        })
      : route.continue(),
  )

  await page.goto('/')
  await page.getByRole('button', { name: 'Entrar sem som' }).click({ timeout: 40_000 })
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 25_000 })
  const control = page.getByRole('button', { name: 'Trilha sonora' })
  const notice = page.getByText('Trilha indisponível. Tente de novo.').filter({ visible: true })
  await abreMenu(page)
  const audio = page.locator('audio[src="/audio/skill-test-leovox.mp3"]')

  await control.press('Enter')
  await expect(notice).toBeVisible()
  await expect(control).toHaveAttribute('aria-pressed', 'false')

  await control.press('Enter')
  await expect(notice).toHaveCount(0)
  await expect(control).toHaveAttribute('aria-pressed', 'true')
  await expect
    .poll(() => audio.evaluate((element: HTMLAudioElement) => element.currentTime))
    .toBeGreaterThan(0.15)
})
