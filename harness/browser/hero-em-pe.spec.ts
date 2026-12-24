import { expect, test } from './fixtures'

// O Hero e a navegação em tela em pé: balão no celular, pill no tablet. Os tamanhos são fixados aqui: um perfil
// de navegador basta.
const TELAS = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 1366],
] as const

for (const [width, height] of TELAS) {
  test(`${width}x${height}: navegação inteira, frase à vista e cantos livres`, async ({
    app,
  }, info) => {
    test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
    await app.setViewportSize({ width, height })
    await app.evaluate(() => window.__LEOVOX_HARNESS__!.ready())
    await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('hero', 0.72))
    await app.evaluate(() => window.__LEOVOX_HARNESS__!.settle(3000))
    const celular = width < 768
    await expect(app.locator('.nav-pill')).toBeVisible({ visible: !celular })
    await expect(app.locator('.menu-botao').first()).toBeVisible({ visible: celular })

    await expect(app.locator('.globe-hub')).toBeVisible({ visible: !celular })

    const m = await app.evaluate(() => {
      const caixa = (q: string) => {
        const r = document.querySelector(q)!.getBoundingClientRect()
        return { x: r.left, y: r.top, d: r.right, b: r.bottom, w: r.width, h: r.height }
      }
      return {
        sobra: document.documentElement.scrollWidth - innerWidth,
        pill: caixa('.nav-pill'),
        cta: caixa('.nav-cta'),
        links: [...document.querySelectorAll('.nav-link')].map((e) => {
          const r = e.getBoundingClientRect()
          return { x: r.left, d: r.right, w: r.width, h: r.height }
        }),
        a: caixa('.headline-ghost .hl-a'),
        b: caixa('.headline-ghost .hl-b'),
        mascote: caixa('.hero-mascote-vivo'),
        // no celular o globo não existe: o menu leva aos projetos
        globo: document.querySelector('.globe-hub') && caixa('.globe-hub'),
        canto: caixa(innerWidth < 768 ? '.menu-botao' : '.soundtrack-toggle'),
      }
    })

    expect(m.sobra).toBeLessThanOrEqual(1)
    expect(m.canto.d).toBeLessThanOrEqual(width)
    expect(m.canto.b).toBeLessThanOrEqual(height)
    expect(m.pill.x).toBeGreaterThanOrEqual(0)
    expect(m.pill.d).toBeLessThanOrEqual(width)
    // os destinos cabem na pill, em ordem, sem um cobrir o outro
    const fila = celular ? [] : [...m.links, { x: m.cta.x, d: m.cta.d, w: m.cta.w, h: m.cta.h }]
    fila.forEach((alvo, i) => {
      expect(alvo.w).toBeGreaterThanOrEqual(24)
      expect(alvo.h).toBeGreaterThanOrEqual(43)
      expect(alvo.d).toBeLessThanOrEqual(m.pill.d + 0.5)
      if (i) expect(alvo.x).toBeGreaterThanOrEqual(fila[i - 1]!.d - 0.5)
    })

    // a frase fica entre a navbar e o cabelo (8% do quadro do mascote é ar)
    expect(m.a.y).toBeGreaterThan(m.pill.b)
    expect(m.a.x).toBeGreaterThanOrEqual(0)
    expect(m.a.d).toBeLessThanOrEqual(width)
    expect(m.b.d).toBeLessThanOrEqual(width)
    expect(m.b.b).toBeLessThan(m.mascote.y + m.mascote.h * 0.12)

    expect(m.globo === null).toBe(celular)
    if (!m.globo) return
    const cruza =
      m.globo.x < m.canto.d &&
      m.canto.x < m.globo.d &&
      m.globo.y < m.canto.b &&
      m.canto.y < m.globo.b
    expect(cruza).toBe(false)
    expect(m.globo.b).toBeLessThanOrEqual(height)
  })
}
