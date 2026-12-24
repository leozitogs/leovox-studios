// O menu do celular: o balão no canto, os destinos e a trilha dentro dele.

import { expect, test } from './fixtures'

const CELULAR = ['chromium-mobile', 'webkit-mobile']

test.beforeEach(() => {
  test.skip(!CELULAR.includes(test.info().project.name), 'Menu de celular')
})

test('o balão abre o menu, leva à cena e marca onde você está', async ({ app }) => {
  test.slow()
  const botao = app.getByRole('button', { name: 'Abrir o menu' })
  const caixa = app.getByRole('dialog', { name: 'Menu' })
  await expect(app.locator('.nav-pill')).toBeHidden()
  await expect(app.locator('.soundtrack-toggle')).toBeHidden()

  await botao.click()
  await expect(caixa).toBeVisible()
  await expect(caixa.getByRole('link')).toHaveText([
    'Início',
    'Projetos',
    'Sobre',
    'Serviços',
    'Contato',
  ])
  await expect(caixa.getByRole('link', { name: /contato/i })).toHaveAttribute('href', /wa\.me/)
  await caixa.getByRole('link', { name: 'Sobre' }).click()
  await expect(caixa).toBeHidden()
  await expect(app.locator('#sobre-titulo')).toBeInViewport({ timeout: 10_000 })
  await expect(app.locator('.lamina')).toBeHidden({ timeout: 6000 })
  await expect(app.locator('#sobre-titulo')).toBeFocused()

  await botao.click()
  await expect(caixa.locator('[aria-current]')).toHaveText('Sobre')
  await caixa.getByRole('link', { name: 'Início' }).click()
  await expect.poll(() => app.evaluate(() => window.scrollY), { timeout: 10_000 }).toBeLessThan(5)
})

test('com movimento reduzido o menu abre parado', async ({ app }) => {
  await app.emulateMedia({ reducedMotion: 'reduce' })
  await app.getByRole('button', { name: 'Abrir o menu' }).click()
  await expect(app.getByRole('dialog', { name: 'Menu' })).toBeVisible()
  const vivas = await app.evaluate(
    () =>
      [...document.querySelectorAll('.menu *')].filter(
        (e) => getComputedStyle(e).animationName !== 'none',
      ).length,
  )
  expect(vivas).toBe(0)
})

test('fecha no X, no Esc e no toque fora, e devolve o foco e o scroll', async ({ app }) => {
  const botao = app.getByRole('button', { name: 'Abrir o menu' })
  const caixa = app.getByRole('dialog', { name: 'Menu' })
  const fechos = [
    () => app.getByRole('button', { name: 'Fechar o menu' }).click(),
    () => app.keyboard.press('Escape'),
    () => app.mouse.click(195, 806),
  ]
  for (const fecha of fechos) {
    await botao.click()
    await expect(caixa).toBeVisible()
    await app.waitForTimeout(500)
    await fecha()
    await expect(caixa).toBeHidden()
    await expect(botao).toBeFocused()
  }
  await expect(app.locator('html')).not.toHaveClass(/lenis-stopped/)
})

for (const [width, height] of [
  [320, 568],
  [375, 667],
  [390, 844],
  [667, 375],
] as const) {
  test.describe(`${width}x${height}`, () => {
    // a página já abre no tamanho, como no aparelho
    test.use({ viewport: { width, height } })
    test('destinos e trilha cabem no balão', async ({ app }) => {
      await app.getByRole('button', { name: 'Abrir o menu' }).click()
      // mede com o balão já aberto: em máquina lenta a entrada demora mais
      await expect
        .poll(() =>
          app.evaluate(
            () =>
              document
                .getAnimations()
                .filter((a) => (a.effect as KeyframeEffect).target?.closest('.menu-caixa')).length,
          ),
        )
        .toBe(0)
      const m = await app.evaluate(() => {
        const d = document.querySelector('.menu-dentro')!
        const alvos = [...document.querySelectorAll('.menu-link, .menu-som, .menu-fechar')]
        return {
          sobra: d.scrollHeight - d.clientHeight,
          alvos: alvos.map((e) => {
            const r = e.getBoundingClientRect()
            return { x: r.left, d: r.right, y: r.top, b: r.bottom }
          }),
        }
      })
      expect(m.sobra).toBeLessThanOrEqual(1)
      for (const a of m.alvos) {
        expect(a.x).toBeGreaterThanOrEqual(0)
        expect(a.d).toBeLessThanOrEqual(width)
        expect(a.y).toBeGreaterThanOrEqual(0)
        expect(a.b).toBeLessThanOrEqual(height)
        expect(a.b - a.y).toBeGreaterThanOrEqual(24)
      }
    })
  })
}
