import type { Page } from 'playwright/test'
import { expect, test } from './fixtures'

// O Manifesto na tela em pé: uma composição só, de 320 a 1199 px.

async function abre(page: Page) {
  await page.goto('/?harness=1')
  await page.waitForFunction(() => Boolean(window.__LEOVOX_HARNESS__))
  await page.evaluate(() => window.__LEOVOX_HARNESS__!.ready())
}
const vaiAoAto = (page: Page, n: number) =>
  page.evaluate((i) => {
    const ato = document.querySelector(`#manifesto-ato-${i}`)!
    window.scrollTo(0, window.scrollY + ato.getBoundingClientRect().top)
  }, n)

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1024, 1366],
] as const) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('os quatro atos cabem na largura, sem vão entre eles', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      const erros: string[] = []
      page.on('pageerror', (e) => erros.push(e.message))
      await page.addInitScript(() => {
        const w = window as unknown as { avisos: string[] }
        w.avisos = []
        window.addEventListener('error', (e) => w.avisos.push(e.message))
      })
      await abre(page)
      for (const n of [1, 2, 3, 4]) {
        await vaiAoAto(page, n)
        await expect(page.locator(`#manifesto-ato-${n}`)).toHaveClass(/is-on/)
      }
      const medidas = () =>
        page.evaluate(() => {
          const caixa = (e: Element) => e.getBoundingClientRect()
          const texto =
            '.mf-kicker, .mf-linha, .mf-recusas li, .mf-aqui, .mf-wl, .mf-selo, .mf-encosta, .mf-081r'
          const nota = caixa(document.querySelector('.mf-note')!)
          const recusa = caixa(document.querySelector('.mf-recusas li:last-child')!)
          const pe = ['.mf-st-urso', '.mf-st-paz'].map((q) => caixa(document.querySelector(q)!))
          return {
            sobra: document.documentElement.scrollWidth - window.innerWidth,
            fora: [...document.querySelectorAll('.manifesto')]
              .flatMap((m) => [...m.querySelectorAll(texto)])
              .filter((e) => caixa(e).left < 0 || caixa(e).right > window.innerWidth)
              .map((e) => e.className),
            // os adesivos do pé não encostam no "sério?" nem na última recusa
            notaLivre: pe.every(
              (a) =>
                a.top >= recusa.bottom - a.height * 0.05 &&
                (nota.bottom <= a.top + a.height * 0.12 ||
                  nota.right <= a.left ||
                  nota.left >= a.right),
            ),
            // do fim do conteúdo de um ato ao kicker do seguinte
            vaos: [1, 2, 3].map((n) => {
              const fim = Math.max(
                ...[...document.querySelectorAll(`#manifesto-ato-${n} > :not(.mf-ht)`)].flatMap(
                  (e) =>
                    [e, ...e.querySelectorAll('.mf-st')]
                      .filter((f) => caixa(f).height > 0)
                      .map((f) => caixa(f).bottom),
                ),
              )
              const kicker = caixa(document.querySelector(`#manifesto-ato-${n + 1} .mf-kicker`)!)
              return (kicker.top - fim) / window.innerHeight
            }),
          }
        })
      await expect.poll(async () => (await medidas()).fora, { timeout: 8_000 }).toEqual([])
      const m = await medidas()
      expect(m.sobra).toBeLessThanOrEqual(0)
      expect(m.notaLivre).toBe(true)
      // o Ato 2 em pé é só a frase (PO, 2026-12-22)
      for (const s of await page.locator('#manifesto-ato-2 .mf-st').all())
        await expect(s).toBeHidden()
      // Ato 1 sem o estouro e com um adesivo por respiro; Ato 4 com a seta (PO, 2026-12-23)
      await expect(page.locator('.mf-st-estouro')).toBeHidden()
      const encosta = await page.evaluate(() => {
        const c = [...document.querySelectorAll('#manifesto-ato-1 .mf-st')]
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0)
        return c.some((a, i) =>
          c
            .slice(i + 1)
            .some(
              (b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
            ),
        )
      })
      expect(encosta).toBe(false)
      const seta = (await page.locator('.mf-enc-arrow').boundingBox())!
      const bilheteBox = (await page.locator('.mf-enc-1').boundingBox())!
      expect(seta.width).toBeGreaterThan(30)
      expect(seta.y).toBeLessThan(bilheteBox.y)
      for (const vao of m.vaos) {
        expect(vao).toBeGreaterThan(0.03)
        expect(vao).toBeLessThan(0.3)
      }
      // letra do aparelho em 200%: o que cresce empurra, não cobre nem sai
      await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
      await expect
        .poll(async () => {
          const g = await medidas()
          const livre = await page.evaluate(() => {
            const psiu = document.querySelector('.mf-enc-1')!.getBoundingClientRect()
            const selo = document.querySelector('.mf-selo')!.getBoundingClientRect()
            // a caixa do selo torto tem folga embaixo; no tablet os dois ficam lado a lado
            return psiu.top >= selo.bottom - selo.height * 0.2 || psiu.right <= selo.left
          })
          return { fora: g.fora, nota: g.notaLivre, bilhete: livre }
        })
        .toEqual({ fora: [], nota: true, bilhete: true })
      expect(erros).toEqual([])
      expect(await page.evaluate(() => (window as unknown as { avisos: string[] }).avisos)).toEqual(
        [],
      )
    })
  })
}

for (const [width, height] of [
  [667, 375],
  [844, 390],
] as const) {
  test.describe(`deitado ${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('os adesivos não cobrem as recusas e o bilhete cabe no ato', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      await abre(page)
      const folga = () =>
        page.evaluate(() => {
          const caixa = (q: string) => document.querySelector(q)!.getBoundingClientRect()
          const recusa = caixa('.mf-recusas li:last-child')
          const urso = caixa('.mf-st-urso')
          return {
            urso: urso.top >= recusa.bottom - 4 || urso.left >= recusa.right,
            bilhete: caixa('.mf-encosta').bottom < caixa('#manifesto-ato-4').bottom,
          }
        })
      for (const n of [1, 4]) await vaiAoAto(page, n)
      await expect.poll(folga, { timeout: 8_000 }).toEqual({ urso: true, bilhete: true })
    })
  })
}

test('no toque, as letras do wordmark abrem pro dedo e voltam quando ele sai', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'Precisa de tela de toque no Chromium')
  await abre(page)
  await vaiAoAto(page, 4)
  const letra = page.locator('.mf-w1 .mf-wch').nth(4)
  await expect(page.locator('.mf-w1')).toHaveCSS('opacity', '1', { timeout: 8_000 })
  await expect(page.locator('.mf-encosta')).toBeVisible()
  const desvio = () =>
    letra.evaluate((e) => {
      const m = new DOMMatrix(getComputedStyle(e).transform)
      return Math.hypot(m.e, m.f)
    })
  expect(await desvio()).toBeLessThan(0.5)
  const r = (await letra.boundingBox())!
  const cdp = await page.context().newCDPSession(page)
  const ponto = { x: r.x + r.width * 0.9, y: r.y + r.height * 0.6 }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [ponto] })
  await expect.poll(desvio).toBeGreaterThan(8)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(desvio).toBeLessThan(0.5)
})
