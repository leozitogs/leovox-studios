// O vinil da "Solta o som?" pousa e é o próprio disco do canto. Roda com a
// barra de rolagem à vista: era ela que empurrava o disco 15 px no pouso.

import { expect, test } from 'playwright/test'

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

interface Quadro {
  pouso: string
  x: number
  y: number
  papel: string
  tela: boolean
  larguraSite: number
  sobra: number
}

for (const [width, height, botao] of [
  [1440, 900, '.soundtrack-toggle'],
  [390, 844, '.menu-botao'],
] as const) {
  test.describe(`${width}x${height}`, () => {
    test.use({ viewport: { width, height } })
    test('o disco pousa uma vez só, e o papel vem depois', async ({ page }, info) => {
      test.skip(info.project.name !== 'chromium-desktop', 'O tamanho da tela vem do teste')
      test.slow()
      await page.goto('/')
      await expect(page.locator('.som[data-fase="pede"]')).toBeVisible({ timeout: 40_000 })
      // o site se desenha fora da tela, sem roubar o teclado da pergunta
      const inerte = () => page.locator('.site').evaluate((e: HTMLElement) => e.inert)
      await expect.poll(inerte).toBe(true)
      await expect(page.locator('.site')).toHaveClass(/is-riding/)

      await page.evaluate((botao) => {
        const w = window as unknown as { quadros: Quadro[] }
        w.quadros = []
        const olha = () => {
          const b = document.querySelector<HTMLElement>(botao)!
          const r = b.querySelector('.disco')!.getBoundingClientRect()
          const balao = b.querySelector('.balao')
          const palco = document.querySelector<HTMLElement>('.som-palco')
          const tela = palco?.querySelector('canvas')
          w.quadros.push({
            pouso: b.closest<HTMLElement>('[data-pouso]')!.dataset.pouso!,
            x: r.left,
            y: r.top,
            papel: (balao ? getComputedStyle(balao) : getComputedStyle(b, '::before')).visibility,
            tela: Boolean(tela?.getClientRects().length),
            larguraSite: document.querySelector<HTMLElement>('.site')!.offsetWidth,
            sobra: tela?.getClientRects().length ? tela.width - palco!.clientWidth : 0,
          })
          requestAnimationFrame(olha)
        }
        requestAnimationFrame(olha)
      }, botao)
      await page.getByRole('button', { name: 'Entrar com som' }).click()
      await expect(page.locator('.som')).toHaveCount(0, { timeout: 20_000 })
      await page.waitForTimeout(300)
      expect(await inerte()).toBe(false)

      const q = await page.evaluate(() => (window as unknown as { quadros: Quadro[] }).quadros)
      const fases = q.map((f) => f.pouso).filter((p, i, a) => p !== a[i - 1])
      expect(fases).toEqual(['fora', 'disco', 'chegando', 'pronto'])
      // nada muda de largura na subida, e o quadro 3D não é espremido
      expect(new Set(q.map((f) => f.larguraSite)).size).toBe(1)
      expect(q.every((f) => f.sobra === 0)).toBe(true)
      // pousou, não sai mais do lugar
      const fim = q.at(-1)!
      const pousado = q.filter((f) => f.pouso !== 'fora')
      const pulo = Math.max(...pousado.map((f) => Math.hypot(f.x - fim.x, f.y - fim.y)))
      expect(pulo).toBeLessThan(1)
      // o disco chega sem papel; quando o papel cresce, o 3D já saiu
      expect(q.filter((f) => f.pouso === 'disco').every((f) => f.papel === 'hidden')).toBe(true)
      expect(q.filter((f) => f.pouso === 'chegando').every((f) => !f.tela)).toBe(true)
      expect(fim.papel).toBe('visible')
    })
  })
}
