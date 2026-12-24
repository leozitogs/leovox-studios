import { expect, test } from 'playwright/test'

// A 404 é uma página própria, sem o harness da home.
const abertura = (el: Element) => Number(getComputedStyle(el).getPropertyValue('--a'))

test.beforeEach(async ({ page }) => {
  const erros: string[] = []
  page.on('pageerror', (e) => erros.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) erros.push(`${r.status()} ${r.url()}`)
  })
  await page.goto('/404.html')
  await expect(page.locator('.nf-404')).toHaveText(/Erro 404/)
  await expect
    .poll(() => page.locator('.nf').evaluate(abertura), { timeout: 12_000 })
    .toBeGreaterThan(0.9)
  // só depois de bater na folha a fita aceita foco e clique
  await expect(page.locator('.nf-fita')).not.toHaveAttribute('inert')
  expect(erros).toEqual([])
})

test('a fita é um link de volta, com nome e tamanho de alvo', async ({ page }) => {
  const fita = page.getByRole('link', { name: 'Emendar e voltar para o início' })
  await expect(fita).toHaveAttribute('href', '/')
  const caixa = (await fita.boundingBox())!
  expect(caixa.height).toBeGreaterThanOrEqual(44)
})

test('o mascote carrega e deita na linha do rasgo', async ({ page }) => {
  const imagem = page.locator('.nf-mascote img')
  await expect.poll(() => imagem.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(624)
  // negativo é subir pra direita, como a lâmina; o Firefox já deixou isto em none
  const giro = await page.locator('.nf-mascote').evaluate((el) => getComputedStyle(el).rotate)
  expect(giro).toMatch(/^-/)
})

test('o foco na fita puxa as metades', async ({ page }) => {
  test.skip(test.info().project.name === 'chromium-reduced-motion', 'Cena parada')
  await page.locator('.nf-fita').focus()
  await expect.poll(() => page.locator('.nf').evaluate(abertura)).toBeLessThan(0.6)
})

test('emendar fecha a folha e leva pra home', async ({ page }) => {
  const reduzido = test.info().project.name === 'chromium-reduced-motion'
  await page.locator('.nf-fita').click({ force: true })
  if (!reduzido) await expect(page.locator('.nf')).toHaveClass(/is-emendando/)
  await page.waitForURL((url) => url.pathname === '/', { timeout: 12_000 })
})
