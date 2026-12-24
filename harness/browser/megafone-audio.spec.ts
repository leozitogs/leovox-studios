import { expect, test } from './fixtures'

// O grito toca por Web Audio (Contato/somDoGrito): o botão conta os gritos
// com som e guarda a duração do buffer decodificado.
test('o megafone toca uma vez por ativação e fica mudo na chegada', async ({ app, isMobile }) => {
  test.slow()
  const megafone = app.getByRole('button', { name: 'Gritar no megafone' })

  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await expect(megafone).toBeInViewport()
  // a chegada grita sem som
  await expect(megafone).not.toHaveAttribute('data-gritos')

  // o primeiro gesto da pessoa liga a saída de som e decodifica o grito
  await app.mouse.click(5, 5)
  await app.waitForTimeout(400)

  if (isMobile) await megafone.tap()
  else await megafone.click()
  // o WebKit do Playwright no Windows vem sem Web Audio (o Safari tem): ali o
  // botão segue de pé e só não há som a contar
  if (await app.evaluate(() => typeof window.AudioContext === 'undefined')) {
    await expect(megafone).toBeEnabled()
    await expect(megafone).not.toHaveAttribute('data-gritos')
    return
  }
  await expect(megafone).toHaveAttribute('data-gritos', '1')
  // a batida de 808 (public/audio/README.md): cerca de 1 s com a cauda
  const duracao = Number(await megafone.getAttribute('data-som-s'))
  expect(duracao).toBeGreaterThan(0.8)
  expect(duracao).toBeLessThan(1.3)

  await megafone.press('Enter')
  await expect(megafone).toHaveAttribute('data-gritos', '2')
})
