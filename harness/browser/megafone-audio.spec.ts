import { expect, test } from './fixtures'

test('o megafone toca uma vez por ativação e fica mudo na chegada', async ({ app, isMobile }) => {
  test.slow()
  const audio = app.locator('.ct-audio')
  const megafone = app.getByRole('button', { name: 'Gritar no megafone' })

  await audio.evaluate((element) => {
    const sound = element as HTMLAudioElement
    let plays = 0
    sound.dataset.plays = '0'
    sound.addEventListener('play', () => {
      plays += 1
      sound.dataset.plays = String(plays)
    })
  })

  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await expect(megafone).toBeInViewport()
  await expect(audio).toHaveAttribute('data-plays', '0')

  if (isMobile) await megafone.tap()
  else await megafone.click()

  await expect(audio).toHaveAttribute('data-plays', '1')
  await expect(audio).toHaveJSProperty('ended', true)
  const duration = await audio.evaluate((element) => (element as HTMLAudioElement).duration)
  expect(duration).toBeGreaterThan(0.12)
  expect(duration).toBeLessThan(0.22)

  await megafone.press('Enter')
  await expect(audio).toHaveAttribute('data-plays', '2')
  await expect(audio).toHaveJSProperty('ended', true)
})
