import { expect, test, type Page } from 'playwright/test'

// As quatro telas de erro no celular (em pé e deitado) e no tablet: cabem na
// tela, o botão aparece inteiro e nenhum texto cobre outro, também com a
// letra do aparelho a 200%.

const TELAS = [
  {
    nome: '404',
    url: '/404.html',
    botao: '.nf-fita',
    textos: ['.nf-fita-texto', '.nf-metade--baixo .nf-kicker', '.nf-metade--baixo .nf-nota'],
  },
  {
    nome: 'deu ruim',
    url: '/',
    botao: '.qd-botao',
    textos: ['.qd-comjs', '.qd-miudo', '.qd-botao'],
  },
  {
    nome: 'desplugou',
    url: '/sem-conexao.html',
    botao: '.dp-chave',
    textos: ['.dp-plugou', '.dp-texto', '.dp-chave'],
  },
  {
    nome: 'rebobinando',
    url: '/manutencao.html',
    botao: '.rb-play',
    textos: ['.rb-palavra', '.rb-titulo', '.rb-nota', '.rb-nome'],
  },
] as const

const mede = (page: Page, botao: string, textos: readonly string[]) =>
  page.evaluate(
    ([b, lista]) => {
      const caixa = (q: string) => {
        const faixa = document.createRange()
        faixa.selectNodeContents(document.querySelector(q)!)
        const r =
          q === b
            ? document.querySelector(q)!.getBoundingClientRect()
            : faixa.getBoundingClientRect()
        return { q, r }
      }
      const todas = lista.map(caixa)
      const alvo = caixa(b).r
      const dentro = (r: DOMRect, folga: number) =>
        r.left > -folga &&
        r.top > -folga &&
        r.right < innerWidth + folga &&
        r.bottom < innerHeight + folga
      // a caixa da linha é mais alta que a tinta, ainda mais inclinada: sem
      // esse ar, textos que não se tocam contariam como cobertos
      const ar = (r: DOMRect) => Math.min(12, r.height * 0.2)
      return {
        sobra: document.documentElement.scrollWidth - innerWidth,
        botao: dentro(alvo, 12),
        fora: todas
          .filter(({ q, r }) => !/palavra|plugou/.test(q) && !dentro(r, 12))
          .map(({ q }) => q),
        cobertos: todas.flatMap((x, i) =>
          todas
            .slice(i + 1)
            .filter(
              (y) =>
                x.r.left < y.r.right - 4 &&
                y.r.left < x.r.right - 4 &&
                x.r.top + ar(x.r) < y.r.bottom - ar(y.r) &&
                y.r.top + ar(y.r) < x.r.bottom - ar(x.r),
            )
            .map((y) => `${x.q} e ${y.q}`),
        ),
      }
    },
    [botao, textos] as const,
  )

for (const tela of TELAS)
  test(`${tela.nome} cabe no celular e no tablet`, async ({ page }, info) => {
    test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
    test.setTimeout(150_000)
    if (tela.nome === 'deu ruim') await page.route(/assets\/main-[^/]+\.js/, (r) => r.abort())
    for (const [width, height] of [
      [320, 568],
      [390, 664],
      [390, 844],
      [768, 1024],
      [667, 320],
      [844, 390],
    ] as const) {
      await page.setViewportSize({ width, height })
      await page.goto(tela.url)
      await expect(page.locator(tela.botao)).toBeVisible()
      for (const letra of ['100%', '200%']) {
        await page.evaluate((l) => (document.documentElement.style.fontSize = l), letra)
        await expect
          .poll(() => mede(page, tela.botao, tela.textos), {
            timeout: 12_000,
            message: `${width}x${height} com letra a ${letra}`,
          })
          .toEqual({ sobra: 0, botao: true, fora: [], cobertos: [] })
      }
    }
  })

test('no celular deitado as cenas continuam vivas', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/sem-conexao.html')
  await expect(page.locator('.dp-palco')).toBeVisible()
  await page.goto('/manutencao.html')
  await expect(page.locator('.rb-palco')).toBeVisible()
  await page.route(/assets\/main-[^/]+\.js/, (r) => r.abort())
  await page.goto('/')
  await expect(page.locator('#queda')).toHaveClass(/is-viva/)
})

test('com zoom de 400%, título, texto e botão se leem rolando', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 320, height: 180 })
  await page.route(/assets\/main-[^/]+\.js/, (r) => r.abort())
  for (const [url, titulo, texto, botao] of [
    ['/', '#queda h1', '.qd-miudo', '.qd-botao'],
    ['/sem-conexao.html', '.dp-plugou', '.dp-texto', '.dp-chave'],
    ['/manutencao.html', '.rb-palavra', '.rb-nota', '.rb-play'],
  ] as const) {
    await page.goto(url)
    for (const q of [titulo, texto, botao]) {
      const peca = page.locator(q)
      await expect(peca).toBeVisible()
      await peca.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await expect(peca).toBeInViewport({ ratio: 0.9 })
      const { altura, letra } = await peca.evaluate((e) => ({
        altura: (e as HTMLElement).offsetHeight,
        letra: Number.parseFloat(getComputedStyle(e).fontSize),
      }))
      expect(altura, q).toBeGreaterThan(12)
      expect(letra, q).toBeGreaterThanOrEqual(13)
    }
  }
})
