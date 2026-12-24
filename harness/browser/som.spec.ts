// A cena entre o load e o site. Entra pela página de verdade, sem o harness
// (com ele o load vai direto pro site).

import { expect, test, type Page } from 'playwright/test'

const abre = async (page: Page) => {
  await page.goto('/')
  const cena = page.locator('.som[data-fase="pede"]')
  await expect(cena).toBeVisible({ timeout: 40_000 })
  return cena
}
const disco = (page: Page) => page.getByRole('button', { name: 'Trilha sonora' })
/** No celular a trilha mora no menu: abre o balão antes de procurar. */
const vaiAoDisco = async (page: Page) => {
  const menu = page.getByRole('button', { name: 'Abrir o menu' })
  if (page.viewportSize()!.width < 768) await menu.click()
  await expect(disco(page)).toBeVisible()
}
const tocando = (page: Page) =>
  page.locator('.soundtrack audio').evaluate((a: HTMLAudioElement) => !a.paused)
const mascote = (page: Page) =>
  page.locator('.hero video').evaluate((v: HTMLVideoElement) => !v.paused)
const entrou = async (page: Page) => {
  await expect(page.locator('.som')).toHaveCount(0, { timeout: 20_000 })
  await expect(page.locator('.loader')).toHaveCount(0)
  await expect(page.locator('.som-palco')).toHaveCount(0)
}

test('com som: a trilha toca, o site sobe e o disco do canto assume', async ({ page }, info) => {
  test.slow()
  const erros: string[] = []
  page.on('pageerror', (e) => erros.push(e.message))
  await abre(page)
  await expect(page.getByRole('heading', { name: 'Solta o som?' })).toHaveCount(1)
  await page.getByRole('button', { name: 'Entrar com som' }).click()
  await entrou(page)
  await vaiAoDisco(page)
  await expect(disco(page)).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => tocando(page)).toBe(true)
  if (info.project.name !== 'chromium-reduced-motion') {
    await expect.poll(() => mascote(page)).toBe(true)
  }
  expect(erros).toEqual([])
})

test('sem som: nada toca, as animações param e o disco do canto liga tudo', async ({
  page,
}, info) => {
  test.slow()
  await abre(page)
  await page.getByRole('button', { name: 'Entrar sem som' }).click()
  await entrou(page)
  await vaiAoDisco(page)
  await expect(disco(page)).toHaveAttribute('aria-pressed', 'false')
  expect(await tocando(page)).toBe(false)
  expect(await mascote(page)).toBe(false)

  await disco(page).click()
  await expect(disco(page)).toHaveAttribute('aria-pressed', 'true')
  if (info.project.name !== 'chromium-reduced-motion') {
    await expect.poll(() => mascote(page)).toBe(true)
  }
  await disco(page).click()
  await expect.poll(() => mascote(page)).toBe(false)
})

test('pelo teclado: a pergunta recebe o foco e o Enter escolhe', async ({ page }, info) => {
  test.skip(info.project.name === 'webkit-mobile', 'sem teclado')
  test.slow()
  const cena = await abre(page)
  await expect(cena).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Entrar com som' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Entrar sem som' })).toBeFocused()
  await page.keyboard.press('Enter')
  await entrou(page)
  await expect(page.locator('.site main')).toBeFocused()
  await vaiAoDisco(page)
})

test('levar a agulha até o disco também solta o som', async ({ page }, info) => {
  test.skip(!/desktop|compact/.test(info.project.name), 'gesto de mouse')
  test.slow()
  await abre(page)
  await page.waitForTimeout(1600)
  const { width: w, height: h } = page.viewportSize()!
  const u = Math.min(w / 1846, h / 883)
  const x = (v: number) => w / 2 + (v - 923) * u
  const y = h / 2 + 40 * u
  await page.mouse.move(x(1690), y)
  await page.mouse.down()
  await page.mouse.move(x(1670), y, { steps: 3 })
  await page.mouse.up()
  await expect(page.locator('.som')).toHaveAttribute('data-fase', 'pede')
  await page.mouse.move(x(1690), y)
  await page.mouse.down()
  await page.mouse.move(x(1450), y, { steps: 10 })
  await page.mouse.up()
  await expect(page.locator('.som')).toHaveAttribute('data-fase', 'vai')
  await entrou(page)
  await vaiAoDisco(page)
  await expect(disco(page)).toHaveAttribute('aria-pressed', 'true')
})

test('sem WebGL a pergunta entra com o disco chapado', async ({ page }) => {
  test.slow()
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await abre(page)
  await expect(page.locator('.som-plano')).toBeVisible()
  await page.getByRole('button', { name: 'Entrar sem som' }).click()
  await entrou(page)
})

for (const [width, height] of [
  [2560, 900],
  [1440, 900],
  [844, 390],
  [768, 1024],
  [320, 568],
] as const) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('as letras esperam fora da tela, e depois tudo cabe nela', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      test.slow()
      // conta as letras à vista em cada quadro da montagem, antes da pergunta
      await page.addInitScript(() => {
        const w = window as unknown as { antes: number; quadros: number }
        w.antes = 0
        w.quadros = 0
        const olha = () => {
          if (document.querySelector('.som[data-fase="monta"]')) {
            w.quadros += 1
            document.querySelectorAll('.som-letra').forEach((l) => {
              const r = l.getBoundingClientRect()
              if (r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) {
                w.antes += 1
              }
            })
          }
          requestAnimationFrame(olha)
        }
        requestAnimationFrame(olha)
      })
      await abre(page)
      const antes = await page.evaluate(() => {
        const w = window as unknown as { antes: number; quadros: number }
        return { letras: w.antes, quadros: w.quadros }
      })
      expect(antes.quadros).toBeGreaterThan(0)
      expect(antes.letras).toBe(0)

      const fora = () =>
        page.evaluate(
          () =>
            [...document.querySelectorAll('.som-letra, .som-acoes > *')].filter((e) => {
              const r = e.getBoundingClientRect()
              return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight + 0.5
            }).length,
        )
      await expect.poll(fora, { timeout: 10_000 }).toBe(0)
      // com a letra do aparelho em 200%, as duas respostas continuam na tela
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      await expect.poll(fora, { timeout: 5_000 }).toBe(0)
    })
  })
}
