import type { Page } from 'playwright/test'
import { expect, test } from './fixtures'

// O Contato e o rodapé no celular e no tablet: convite, megafone e faixa em
// coluna, cada um no seu lugar, também com a letra do aparelho ampliada.

async function chegaNoFim(page: Page) {
  await page.goto('/?harness=1')
  await page.waitForFunction(() => Boolean(window.__LEOVOX_HARNESS__))
  await page.evaluate(() => window.__LEOVOX_HARNESS__!.ready())
  await vaiAoFim(page)
}
const vaiAoFim = (page: Page) =>
  page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))

const quadro = (page: Page) =>
  page.evaluate(() => {
    const pecas = [
      '.ct-titulo',
      '.ct-texto',
      '.ct-cta',
      '.ct-megafone',
      '.rd-logo',
      '.rd-contato',
      '.rd-direitos',
      '.rd-topo',
    ]
    const caixas = pecas.flatMap((q) => {
      const alvo = document.querySelector(q)!
      const r = alvo.getBoundingClientRect()
      return r.width ? [{ q, r }] : []
    })
    const cruza = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
    const menu = document.querySelector('.menu-botao')?.getBoundingClientRect()
    return {
      sobra: document.documentElement.scrollWidth - window.innerWidth,
      fora: caixas
        .filter(({ r }) => r.left < -1 || r.right > window.innerWidth + 1)
        .map(({ q }) => q),
      cobertos: caixas.flatMap((a, i) =>
        caixas
          .slice(i + 1)
          .filter((b) => cruza(a.r, b.r))
          .map((b) => `${a.q} e ${b.q}`),
      ),
      sobOMenu: menu?.width
        ? caixas.filter(({ q, r }) => q.startsWith('.rd') && cruza(r, menu)).map(({ q }) => q)
        : [],
    }
  })

const LIVRE = { sobra: 0, fora: [], cobertos: [], sobOMenu: [] }

for (const [width, height, inteiro] of [
  [320, 568, false],
  [390, 664, true],
  [390, 844, true],
  [768, 1024, true],
  [1024, 1366, true],
  [667, 375, true],
  [844, 390, true],
] as const) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('o quadro final cabe e nada se cobre', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      test.setTimeout(90_000)
      await chegaNoFim(page)
      await expect.poll(() => quadro(page), { timeout: 10_000 }).toEqual(LIVRE)
      if (inteiro) {
        const topo = await page.locator('.ct-titulo').evaluate((e) => e.getBoundingClientRect().top)
        expect(topo).toBeGreaterThan(0)
      }
      if (height < width) return
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      await vaiAoFim(page)
      await expect.poll(() => quadro(page), { timeout: 10_000 }).toEqual(LIVRE)
    })
  })
}

for (const [width, height] of [
  [390, 844],
  [844, 390],
] as const) {
  test.describe(`placa de volta em ${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('com reduced motion, o foco não tira a placa do lugar', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      test.setTimeout(90_000)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await chegaNoFim(page)
      const placa = page.locator('.rd-topo')
      const lugar = () =>
        placa.evaluate((e) => {
          const r = e.getBoundingClientRect()
          return [r.left, r.right, r.width].map(Math.round)
        })
      const parada = await lugar()
      await page.locator('.rd-contato a').focus()
      await page.keyboard.press('Tab')
      await expect(placa).toBeFocused()
      expect(await placa.evaluate((e) => e.matches(':focus-visible'))).toBe(true)
      expect(await lugar()).toEqual(parada)
      expect(parada[0]).toBeGreaterThanOrEqual(0)
      expect(parada[1]).toBeLessThanOrEqual(width)
    })
  })
}
