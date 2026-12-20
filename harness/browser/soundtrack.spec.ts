import { expect, test } from './fixtures'

test('a trilha começa pelo controle e continua do Hero até o Contato', async ({ app }) => {
  test.slow()
  const toggle = app.getByRole('button', { name: 'Trilha sonora' })
  const audio = app.locator('audio[src="/audio/skill-test-leovox.mp3"]')
  const time = () => audio.evaluate((element) => (element as HTMLAudioElement).currentTime)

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
}) => {
  test.slow()
  let requests = 0
  await page.route('**/audio/skill-test-leovox.mp3', (route) =>
    ++requests === 1
      ? route.fulfill({
          contentType: 'audio/mpeg',
          headers: { 'cache-control': 'no-store' },
          body: '',
        })
      : route.continue(),
  )

  await page.goto('/')
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 25_000 })
  const control = page.getByRole('button', { name: 'Trilha sonora' })
  const notice = page.getByText('Trilha indisponível. Tente de novo.')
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
