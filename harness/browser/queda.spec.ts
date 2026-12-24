import { expect, test, type Page } from 'playwright/test'

// "Deu ruim!", a tela de quando o site não consegue rodar (src/queda). Ela precisa
// aparecer sem React, sem pacote e sem JavaScript, e nunca à toa.
const tela = (page: Page) => page.locator('#queda')

test('com o site de pé, a tela de falha não aparece', async ({ page }) => {
  await page.goto('/404.html')
  await expect(page.locator('.nf-404')).toHaveCount(1)
  await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'extensão' })))
  await expect(tela(page)).toBeHidden()
})

test('o pacote não baixa: a tela entra com o foco no título e recarrega', async ({ page }) => {
  let cair = true
  await page.route(/\/assets\/.*\.js$/, (r) => (cair ? r.abort() : r.continue()))
  await page.goto('/404.html')
  await expect(tela(page)).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(page.getByRole('link', { name: 'studiosleovox@gmail.com' })).toBeVisible()
  cair = false
  await page.getByRole('link', { name: 'Pôr de pé' }).click()
  // quem não vê as letras subindo ouve que o botão funcionou
  await expect(page.getByRole('status')).toHaveText(/Pondo de pé/)
  await expect(page.locator('.nf-404')).toHaveCount(1, { timeout: 15_000 })
  await expect(tela(page)).toBeHidden()
})

test('as letras caem, dá pra jogar uma e o botão não sai do lugar de ler', async ({
  page,
}, info) => {
  test.skip(info.project.name.includes('reduced'), 'Sem movimento, a pilha já nasce parada')
  await page.route(/\/assets\/.*\.js$/, (r) => r.abort())
  await page.goto('/404.html')
  const m = page.locator('.qd-letra').nth(6)
  const topo = async () => (await m.boundingBox())!.y
  const antes = await topo()
  await expect.poll(topo, { timeout: 8000 }).toBeGreaterThan(antes + 40)
  // espera a pilha assentar
  let ultimo = -1
  await expect
    .poll(
      async () => {
        const y = await topo()
        const parou = y === ultimo
        ultimo = y
        return parou
      },
      { timeout: 12_000, intervals: [400] },
    )
    .toBe(true)
  const caixa = (await m.boundingBox())!
  await page.mouse.move(caixa.x + caixa.width / 2 + caixa.width * 0.34, caixa.y + caixa.height / 2)
  await page.mouse.down()
  await page.mouse.move(caixa.x + caixa.width / 2, 160, { steps: 12 })
  await expect.poll(topo, { timeout: 5000 }).toBeLessThan(caixa.y - 60)
  await page.mouse.up()
  await expect(page.getByRole('link', { name: 'Pôr de pé' })).toBeInViewport()
})

test('o React quebra no meio: a mesma tela assume', async ({ page }) => {
  // a 404 lê a consulta de movimento ao montar; aqui ela explode
  await page.addInitScript(() => {
    window.matchMedia = () => {
      throw new Error('quebra de teste')
    }
  })
  await page.goto('/404.html')
  await expect(tela(page)).toBeVisible()
  await expect(page.locator('.nf-404')).toHaveCount(0)
})

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('a tela explica o motivo', async ({ page }) => {
    await page.goto('/')
    await expect(tela(page)).toBeVisible()
    await expect(page.getByText('ele está desligado no seu navegador')).toBeVisible()
    await expect(page.getByText('não foi nada que você fez')).toBeHidden()
  })
})
