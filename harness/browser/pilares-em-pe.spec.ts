import type { Page } from 'playwright/test'
import { expect, test } from './fixtures'

// A tira dos Pilares no toque: presa e andando de lado em qualquer largura.

async function abre(page: Page) {
  await page.goto('/?harness=1')
  await page.waitForFunction(() => Boolean(window.__LEOVOX_HARNESS__))
  await page.evaluate(() => window.__LEOVOX_HARNESS__!.ready())
}
// o descanso do painel n (o mesmo cálculo do trilho); 0 é o cartaz
const vaiAoPainel = (page: Page, n: number) =>
  page.evaluate((i) => {
    const cena = document.querySelector<HTMLElement>('.pilares')!
    const trilha = cena.querySelector<HTMLElement>('.pl-track')!
    const el = trilha.children[i] as HTMLElement
    const fim = trilha.lastElementChild as HTMLElement
    const topo = window.scrollY + cena.parentElement!.getBoundingClientRect().top
    const max = fim.offsetLeft + fim.offsetWidth - innerWidth
    const x = Math.min(max, Math.max(0, el.offsetLeft + el.offsetWidth / 2 - innerWidth / 2))
    window.scrollTo(0, topo + innerHeight * (i ? 0.7 : 0.5) + x / 1.25)
  }, n)

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1024, 1366],
  [667, 375],
  [844, 390],
] as const) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('a tira pina e cada folha cabe acima do trilho', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      await abre(page)
      const cena = page.locator('.pilares')
      await expect(cena).not.toHaveClass(/is-static/)

      await vaiAoPainel(page, 0)
      await expect(cena).toHaveClass(/is-aceso/)
      const lockup = (await page.locator('.pl-lockup').boundingBox())!
      expect(lockup.x).toBeGreaterThanOrEqual(0)
      expect(lockup.x + lockup.width).toBeLessThanOrEqual(width)

      const medidas = (n: number) =>
        page.evaluate((i) => {
          const el = document.querySelector('.pl-track')!.children[i]!
          const caixa = (e: Element) => e.getBoundingClientRect()
          const trilho = caixa(document.querySelector('.tr-trilho')!)
          const balao = [...document.querySelectorAll('.menu-botao')]
            .map(caixa)
            .find((r) => r.width > 0)
          const dentro = [
            ...el.querySelectorAll(
              '.tr-capa-nome, .tr-capa-entregas, .tr-midia, .tr-ficha, .tr-fecho-titulo',
            ),
          ].map(caixa)
          const papeis = [...el.querySelectorAll('.tr-capa-folha, .tr-midia, .tr-ficha')].map(caixa)
          return {
            fora: dentro.filter((r) => r.left < -1 || r.right > innerWidth + 1).length,
            sobe: papeis.filter((r) => r.top < 0).length,
            noTrilho: papeis.filter((r) => r.bottom > trilho.top + 4).length,
            balaoLivre: !balao || trilho.right <= balao.left || trilho.bottom <= balao.top,
          }
        }, n)

      // uma capa, um trabalho deitado, um em pé e o fecho
      for (const n of [1, 2, 3, 10]) {
        await vaiAoPainel(page, n)
        const id = await page
          .locator('.pl-track > *')
          .nth(n)
          .evaluate((e: HTMLElement) => e.dataset.panelId!)
        await expect(cena).toHaveAttribute('data-panel', id)
        await expect
          .poll(() => medidas(n), { timeout: 8_000, message: `painel ${n}` })
          .toEqual({ fora: 0, sobe: 0, noTrilho: 0, balaoLivre: true })
      }
      const marcas = () =>
        page
          .locator('.pl-nav-btn, .tr-tick')
          .evaluateAll((b) => Math.min(...b.flatMap((e) => [e.clientWidth, e.clientHeight])))
      expect(await marcas()).toBeGreaterThanOrEqual(24)
      // nenhum nome de frente cortado no trilho
      const nomes = page.locator('.pl-rolo')
      const cortados = () =>
        nomes.evaluateAll((e) => e.filter((n) => n.scrollWidth > n.clientWidth + 1).length)
      expect(await cortados()).toBe(0)

      // letra do aparelho em 200%, em pé: quebra e empurra, não sai nem cobre
      if (width > height || height < 800) return
      await page.addInitScript(() =>
        document.addEventListener('DOMContentLoaded', () => {
          document.documentElement.style.fontSize = '200%'
        }),
      )
      await abre(page)
      for (const n of [1, 2, 3]) {
        await vaiAoPainel(page, n)
        await expect
          .poll(() => medidas(n), { timeout: 8_000, message: `painel ${n} a 200%` })
          .toEqual({ fora: 0, sobe: 0, noTrilho: 0, balaoLivre: true })
      }
      expect(await marcas()).toBeGreaterThanOrEqual(24)
      expect(await cortados()).toBe(0)
    })
  })
}

test('arrastar de lado acompanha o dedo e passa a folha', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-mobile', 'Precisa de tela de toque no Chromium')
  await abre(page)
  await vaiAoPainel(page, 2)
  const cena = page.locator('.pilares')
  await expect(cena).toHaveAttribute('data-panel', 'identidade-01')
  await expect(cena).not.toHaveClass(/is-andando/, { timeout: 5_000 })

  const cdp = await page.context().newCDPSession(page)
  const toque = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 400) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    })
  const camera = () =>
    page
      .locator('.pl-track')
      .evaluate((e) => new DOMMatrix(getComputedStyle(e as HTMLElement).transform).e)
  const arrasta = async (de: number, ate: number) => {
    await toque('touchStart', de)
    for (let i = 1; i <= 8; i += 1) {
      await toque('touchMove', de + ((ate - de) * i) / 8)
      await page.waitForTimeout(16)
    }
  }

  // com o dedo na tela, a folha anda o mesmo tanto e não assenta sozinha
  const antes = await camera()
  await arrasta(300, 150)
  await expect.poll(async () => Math.abs((await camera()) - antes + 150)).toBeLessThan(16)
  await page.waitForTimeout(500)
  expect(Math.abs((await camera()) - antes + 150)).toBeLessThan(16)
  await toque('touchEnd')
  await expect(cena).toHaveAttribute('data-panel', 'identidade-02')
  await expect(cena).not.toHaveClass(/is-andando/, { timeout: 5_000 })

  // arrasto curto e parado: volta pra mesma folha
  const descanso = await camera()
  await arrasta(200, 170)
  await page.waitForTimeout(200)
  await toque('touchEnd')
  await expect.poll(async () => Math.abs((await camera()) - descanso)).toBeLessThan(6)
  await expect(cena).toHaveAttribute('data-panel', 'identidade-02')

  // pro outro lado, volta uma
  await arrasta(100, 260)
  await toque('touchEnd')
  await expect(cena).toHaveAttribute('data-panel', 'identidade-01')
})

test('girar o aparelho no meio da tira mantém a folha', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
  await page.setViewportSize({ width: 390, height: 844 })
  await abre(page)
  await vaiAoPainel(page, 6)
  const cena = page.locator('.pilares')
  const folha = page.locator('.pl-track > *').nth(6)
  const id = (await folha.getAttribute('data-panel-id'))!
  await expect(cena).toHaveAttribute('data-panel', id)
  for (const tela of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(tela)
    await expect
      .poll(
        async () => {
          const r = (await folha.boundingBox())!
          return Math.round(Math.abs(r.x + r.width / 2 - tela.width / 2))
        },
        { timeout: 6_000 },
      )
      .toBeLessThan(6)
    await expect(cena).toHaveAttribute('data-panel', id)
  }
})

test('dois dedos de lado no touchpad andam a tira e passam a folha', async ({ page }, info) => {
  test.setTimeout(90_000)
  test.skip(info.project.name !== 'chromium-desktop', 'Gesto de roda no desktop')
  await abre(page)
  await vaiAoPainel(page, 2)
  const cena = page.locator('.pilares')
  await expect(cena).toHaveAttribute('data-panel', 'identidade-01')
  await expect(cena).not.toHaveClass(/is-andando/, { timeout: 5_000 })
  await page.mouse.move(720, 450)
  const gesto = async (dx: number, dy = 0) => {
    for (let i = 0; i < 10; i += 1) {
      await page.mouse.wheel(dx / 10, dy / 10)
      await page.waitForTimeout(16)
    }
  }
  await gesto(360, 30)
  await expect(cena).toHaveAttribute('data-panel', 'identidade-02')
  await expect(cena).not.toHaveClass(/is-andando/, { timeout: 5_000 })
  await gesto(-360)
  await expect(cena).toHaveAttribute('data-panel', 'identidade-01')
  await expect(cena).not.toHaveClass(/is-andando/, { timeout: 5_000 })
  // um esbarrão volta pra mesma folha
  await gesto(60)
  await page.waitForTimeout(1_400)
  await expect(cena).toHaveAttribute('data-panel', 'identidade-01')
})

test('a parede também se arrasta com o mouse, sem soltar as folhas', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'Gesto de mouse')
  await abre(page)
  await vaiAoPainel(page, 2)
  const cena = page.locator('.pilares')
  await expect(cena).not.toHaveClass(/is-andando/, { timeout: 5_000 })
  await page.mouse.move(1300, 60)
  await page.mouse.down()
  await page.mouse.move(900, 70, { steps: 10 })
  await page.waitForTimeout(120)
  await page.mouse.up()
  await expect(cena).toHaveAttribute('data-panel', 'identidade-02')
})

test('pelo teclado, todo botão do trilho recebe foco visível e leva à folha', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'Teclado no desktop')
  await abre(page)
  await vaiAoPainel(page, 1)
  const cena = page.locator('.pilares')
  await expect(cena).toHaveClass(/has-trilho/)
  await expect(cena).not.toHaveClass(/is-andando/, { timeout: 5_000 })
  const botoes = page.locator('.tr-trilho button')
  await expect(botoes.first()).toBeVisible()
  await botoes.first().focus()
  for (let i = 0; i < (await botoes.count()); i += 1) {
    await expect(botoes.nth(i)).toBeFocused()
    const r = await botoes.nth(i).evaluate((e) => {
      const c = e.getBoundingClientRect()
      const topo = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2)
      return { livre: e.contains(topo), contorno: getComputedStyle(e).outlineStyle }
    })
    expect(r).toEqual({ livre: true, contorno: 'solid' })
    await page.keyboard.press('Tab')
  }
  await botoes.nth(4).focus()
  await page.keyboard.press('Enter')
  await expect(cena).toHaveAttribute('data-panel', 'digital-01')
  await expect(page.locator('.tr-sr')).not.toHaveText('')
  await expect(botoes.nth(4)).toBeFocused()
})
