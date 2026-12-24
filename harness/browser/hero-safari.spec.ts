import { expect, test } from 'playwright/test'

// O Safari ignora a transparência do webm: lá o mascote é um canvas que
// recorta o mp4 dobrado (src/scenes/Hero/mascoteSafari.ts).
test('no motor da Apple, o mascote do Hero aparece recortado', async ({ page, browserName }) => {
  test.skip(browserName !== 'webkit', 'Só o WebKit usa este caminho')
  test.slow()
  await page.goto('/')
  await page.getByRole('button', { name: 'Entrar com som' }).click({ timeout: 40_000 })
  await expect(page.locator('.loader')).toHaveCount(0, { timeout: 40_000 })
  // o laço dá a volta e segue: o WebKit pausava o vídeo na emenda
  await page.evaluate(() => {
    const v = document.querySelector<HTMLVideoElement>('.hero video')!
    v.addEventListener('timeupdate', () => {
      const w = window as unknown as { voltas?: number; antes?: number }
      if (v.currentTime < (w.antes ?? 0)) w.voltas = (w.voltas ?? 0) + 1
      w.antes = v.currentTime
    })
  })
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { voltas?: number }).voltas ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThanOrEqual(2)
  const recorte = page.locator('canvas.hero-mascote')
  await expect(recorte).toHaveClass(/is-vivo/, { timeout: 15_000 })
  const alfa = await recorte.evaluate((el: HTMLCanvasElement) => {
    const gl = el.getContext('webgl')!
    const le = (x: number, y: number) => {
      const p = new Uint8Array(4)
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p)
      return p[3]
    }
    return { peito: le(800, 225), canto: le(40, 860) }
  })
  expect(alfa.peito).toBeGreaterThan(240)
  expect(alfa.canto).toBeLessThan(10)
})
