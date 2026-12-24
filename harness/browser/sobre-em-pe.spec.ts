import type { Page } from 'playwright/test'
import { expect, test } from './fixtures'

// O Sobre no celular e no tablet: a mesma cena viva do desktop, com o
// quadro alto. Nada sai da folha e a mão não escreve por cima de nada.

async function abre(page: Page) {
  await page.goto('/?harness=1')
  await page.waitForFunction(() => Boolean(window.__LEOVOX_HARNESS__))
  await page.evaluate(() => window.__LEOVOX_HARNESS__!.ready())
}
const vaiAo = (page: Page, seletor: string, n = 0) =>
  page
    .locator(seletor)
    .nth(n)
    .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))

const medidas = (page: Page) =>
  page.evaluate(() => {
    const caixa = (e: Element) => e.getBoundingClientRect()
    const cruza = (a: DOMRect, b: DOMRect, folga = 0) =>
      a.left < b.right - folga &&
      b.left < a.right - folga &&
      a.top < b.bottom - folga &&
      b.top < a.bottom - folga
    const um = (q: string) => caixa(document.querySelector(q)!)
    const textos =
      '.sv-titulo, .sv-abre-texto, .sv-negativo, .sv-nota span, .sv-tese-frase, .sv-setas li, .sv-convite, .sv-prova'
    return {
      sobra: document.documentElement.scrollWidth - window.innerWidth,
      fora: [...document.querySelectorAll(`.sobre :is(${textos})`)]
        .filter((e) => caixa(e).left < -1 || caixa(e).right > window.innerWidth + 1)
        .map((e) => e.className || e.textContent),
      // a anotação não encosta no ano nem na tira de negativo
      notas: [...document.querySelectorAll('.sv-tira')].filter((t) => {
        const texto = t.querySelector('.sv-nota span')!
        const nota = caixa(texto)
        const folga = Number.parseFloat(getComputedStyle(texto).paddingBottom)
        return (
          cruza(nota, caixa(t.querySelector('.sv-tira-ano')!), 2) ||
          nota.bottom - folga > caixa(t.querySelector('.sv-negativo')!).top
        )
      }).length,
      convite: cruza(um('.sv-convite'), um('#sv-elenco-rot b')),
      convitePrende: um('.sv-convite').bottom > um('.sv-fio').top + 6,
    }
  })

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1024, 1366],
  [844, 390],
] as const) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('a cena cabe na largura e a mão não cobre nada', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      test.setTimeout(120_000)
      await abre(page)
      const percorre = async () => {
        for (const n of [0, 1, 2]) {
          await vaiAo(page, '.sv-tira', n)
          await expect(page.locator('.sv-tira').nth(n)).toHaveClass(/is-circulada/)
        }
        await vaiAo(page, '.sv-tese')
        await expect(page.locator('.sv-tese')).toHaveClass(/is-assinada/)
        await expect
          .poll(() => medidas(page), { timeout: 8_000 })
          .toEqual({ sobra: 0, fora: [], notas: 0, convite: false, convitePrende: false })
      }
      await percorre()
      // os títulos vão de margem a margem
      const titulo = await page.evaluate(() => {
        const r = document.createRange()
        r.selectNodeContents(document.querySelector('.sv-titulo')!)
        return r.getBoundingClientRect().width / window.innerWidth
      })
      if (width < height) expect(titulo).toBeGreaterThan(0.8)

      // letra do aparelho em 200%
      if (width < 390 || width > 800) return
      await page.addInitScript(() =>
        document.addEventListener('DOMContentLoaded', () => {
          document.documentElement.style.fontSize = '200%'
        }),
      )
      await abre(page)
      await percorre()
    })
  })
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
] as const) {
  test.describe(`setas e botões em ${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('as setas chegam no take e na TV, e os botões do card têm uma linha', async ({
      page,
    }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      test.setTimeout(90_000)
      await abre(page)
      for (const n of [0, 1, 2]) {
        await vaiAo(page, '.sv-tira', n)
        await expect(page.locator('.sv-tira').nth(n)).toHaveClass(/is-circulada/)
      }
      // a ponta da seta cai no alto do círculo do take escolhido
      const pontas = await page.evaluate(() =>
        [...document.querySelectorAll('.sv-take.is-escolhido')].map((take) => {
          const seta = take.querySelector<SVGPathElement>('.sv-seta--pe path')!
          const p = new DOMPoint(14, 84).matrixTransform(seta.getScreenCTM()!)
          const c = take.querySelector('.sv-circulo')!.getBoundingClientRect()
          return p.x > c.left && p.x < c.right && p.y > c.top - 14 && p.y < c.top + c.height * 0.3
        }),
      )
      expect(pontas).toEqual([true, true, true])
      await vaiAo(page, '.sv-tese')
      await expect
        .poll(() =>
          page.evaluate(() => {
            const tv = document.querySelector('.sv-tv')!.getBoundingClientRect()
            return [...document.querySelectorAll<SVGPathElement>('.sv-arcos path')].map((arco) => {
              const fim = /M([\d.]+) ([\d.]+) l 10/.exec(arco.getAttribute('d') ?? '')
              if (!fim) return false
              const p = new DOMPoint(Number(fim[1]), Number(fim[2])).matrixTransform(
                arco.getScreenCTM()!,
              )
              return p.x > tv.left && p.x < tv.right && p.y > tv.top - 24 && p.y < tv.top + 60
            })
          }),
        )
        .toEqual([true, true, true])
      await vaiAo(page, '.sv-prova-abrir')
      await page.locator('.sv-prova-abrir').first().dispatchEvent('click')
      const botoes = page.locator('.ce-botao')
      await expect(botoes.first()).toBeVisible()
      for (const altura of await botoes.evaluateAll((l) =>
        l.map((b) => (b as HTMLElement).offsetHeight),
      ))
        expect(altura).toBeLessThan(60)
    })
  })
}

test('no toque, a folha sobe por cima do fecho parado', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'Precisa de tela de toque no Chromium')
  await abre(page)
  const topos = () =>
    page.evaluate(() => ({
      pilares: Math.round(document.querySelector('.pilares')!.getBoundingClientRect().top),
      folha: document.querySelector('.sobre')!.getBoundingClientRect().top / window.innerHeight,
      painel: document.querySelector<HTMLElement>('.pilares')!.dataset.panel,
    }))
  for (const parte of [0.7, 0.3]) {
    await page.evaluate((p) => {
      const topo = window.scrollY + document.querySelector('.sobre')!.getBoundingClientRect().top
      window.scrollTo(0, topo - window.innerHeight * p)
    }, parte)
    await expect.poll(async () => (await topos()).folha).toBeCloseTo(parte, 1)
    // a gravidade da tira não puxa a folha de volta
    await page.waitForTimeout(900)
    const t = await topos()
    expect(t.folha).toBeCloseTo(parte, 1)
    expect(Math.abs(t.pilares)).toBeLessThanOrEqual(1)
    expect(t.painel).toBe('fecho')
  }
})

test('no toque, tocar na prova abre o card e fechar devolve o varal', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'Precisa de tela de toque')
  await abre(page)
  // o último quadro antes da queda: a base da folha na base da janela. O
  // varal está inteiro, parado e livre do balão do menu
  await page.evaluate(() => {
    const base = document.querySelector('.sobre')!.getBoundingClientRect().bottom
    window.scrollTo(0, window.scrollY + base - window.innerHeight - 4)
  })
  // a prova balança no fio: o dedo toca onde ela está, sem esperar parar
  await page.waitForTimeout(900)
  const alvo = (await page.locator('.sv-prova-abrir').first().boundingBox())!
  const terceira = (await page.locator('.sv-prova').nth(2).boundingBox())!
  const balao = (await page.getByRole('button', { name: /menu/i }).boundingBox())!
  expect(terceira.y + terceira.height).toBeLessThanOrEqual(balao.y + 8)
  await page.touchscreen.tap(alvo.x + alvo.width / 2, alvo.y + alvo.height / 2)
  const card = page.locator('dialog.ce')
  await expect(card).toBeVisible()
  const botoes = (await card.locator('.ce-controles').boundingBox())!
  expect(botoes.x).toBeGreaterThanOrEqual(0)
  expect(botoes.x + botoes.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await card.getByRole('button', { name: 'Fechar' }).tap()
  await expect(card).toHaveCount(0)
  await expect(page.locator('.sv-prova-abrir').first()).toBeFocused()
})
