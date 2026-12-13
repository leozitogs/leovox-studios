import { expect, test } from './fixtures'

const DESKTOP = ['chromium-desktop', 'chromium-compact', 'firefox-desktop']

test('a folha do Sobre sobe e revela o cartaz, que fica parado', async ({ app }) => {
  const ler = () =>
    app.evaluate(() => ({
      frente: document.querySelector('.ct-frente')!.getBoundingClientRect().top,
      fundo: document.querySelector('.ct-fundo')!.getBoundingClientRect().top,
      folha: document.querySelector('.sobre')!.getBoundingClientRect().bottom / window.innerHeight,
    }))
  const folhas: number[] = []
  for (const p of [0.1, 0.5, 0.9, 0.5]) {
    await app.evaluate((x) => window.__LEOVOX_HARNESS__!.setProgress('contato', x), p)
    const { frente, fundo, folha } = await ler()
    expect(Math.abs(frente)).toBeLessThan(1.5)
    expect(Math.abs(fundo)).toBeLessThan(1.5)
    expect(folha).toBeCloseTo(1 - p, 1)
    folhas.push(folha)
  }
  // a volta é a ida ao contrário
  expect(folhas[3]).toBeCloseTo(folhas[1]!, 2)
})

test('o convite, o endereço e a volta ao início estão no mesmo quadro', async ({ app }) => {
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await expect(app.getByRole('heading', { name: /conta seu sonho/i })).toBeInViewport()
  const convite = app.getByRole('link', { name: /escrever pra leovox/i })
  await expect(convite).toBeInViewport()
  await expect(convite).toHaveAttribute('href', /^mailto:contato@leovox\.com\.br\?subject=/)
  await expect(app.getByRole('contentinfo')).toBeInViewport()
  await expect(app.getByRole('link', { name: 'contato@leovox.com.br', exact: true })).toBeVisible()

  await app.getByRole('link', { name: 'Voltar ao início', exact: true }).click()
  await expect.poll(() => app.evaluate(() => window.scrollY), { timeout: 8000 }).toBeLessThan(5)
})

test('o megafone grita no clique e no Enter, e girar não é gritar', async ({ app }) => {
  test.skip(!DESKTOP.includes(test.info().project.name), 'Gesto de mouse')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  const megafone = app.getByRole('button', { name: /gritar no megafone/i })
  const voando = () =>
    app
      .locator('.ct-chuva img')
      .evaluateAll((l) => l.filter((i) => getComputedStyle(i).visibility === 'visible').length)
  const calmo = () => expect.poll(voando, { timeout: 8000 }).toBe(0)

  // o grito da chegada passa antes
  await app.waitForTimeout(2600)
  await calmo()

  const r = (await megafone.boundingBox())!
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2]
  await app.mouse.move(x, y)
  await app.mouse.down()
  await app.mouse.move(x - 160, y + 10, { steps: 8 })
  await expect(megafone).toHaveClass(/is-pega/)
  await app.mouse.up()
  await expect(megafone).not.toHaveClass(/is-pega/)
  await app.waitForTimeout(200)
  expect(await voando()).toBe(0)

  await megafone.click()
  await expect.poll(voando).toBeGreaterThan(0)
  await calmo()

  await megafone.focus()
  await app.keyboard.press('Enter')
  await expect.poll(voando).toBeGreaterThan(0)
})

test('as setas giram o megafone sem gritar', async ({ app }) => {
  test.skip(test.info().project.name !== 'chromium-reduced-motion', 'O giro é direto, sem mola')
  // três fotos do 3D desenhado sem placa de vídeo passam dos 30s do padrão
  test.slow()
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  const megafone = app.getByRole('button', { name: /gritar no megafone/i })
  await expect(app.locator('.persistent-canvas canvas')).toBeVisible()
  await app.waitForTimeout(1500)
  await megafone.focus()
  const r = (await megafone.boundingBox())!
  const clip = { x: r.x + r.width / 3, y: r.y + r.height / 3, width: 160, height: 160 }
  const quadro = () => app.screenshot({ clip })
  const pose = await quadro()
  await app.keyboard.down('ArrowLeft')
  await app.waitForTimeout(300)
  expect((await quadro()).equals(pose)).toBe(false)
  await app.keyboard.up('ArrowLeft')
  await app.waitForTimeout(300)
  expect((await quadro()).equals(pose)).toBe(true)
  await expect(app.locator('.ct-chuva img:visible')).toHaveCount(0)
})

test('com reduced motion, o grito cola um sticker sem voo', async ({ app }) => {
  test.skip(test.info().project.name !== 'chromium-reduced-motion', 'Só em reduced motion')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await app.getByRole('button', { name: /gritar no megafone/i }).click()
  const colado = app.locator('.ct-chuva img:visible')
  await expect(colado).toHaveCount(1)
  const antes = await colado.boundingBox()
  await app.waitForTimeout(300)
  expect(await colado.boundingBox()).toEqual(antes)
})

test('o menu leva ao cartaz inteiro e a pill se recolhe', async ({ app }) => {
  test.skip(!DESKTOP.includes(test.info().project.name), 'Navbar de laptop primeiro')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('hero', 1))
  const pill = app.locator('.nav-pill')
  await expect(pill).toHaveClass(/is-open/, { timeout: 6000 })
  await app.locator('.nav-cta').click()
  await expect
    .poll(
      () =>
        app.evaluate(() =>
          Math.abs(document.documentElement.scrollHeight - window.innerHeight - window.scrollY),
        ),
      { timeout: 8000 },
    )
    .toBeLessThan(3)
  await app.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await app.mouse.move(400, 600)
  const topo = () => pill.evaluate((el) => el.getBoundingClientRect().bottom)
  await expect.poll(topo, { timeout: 4000 }).toBeLessThan(0)
  await app.mouse.move(400, 30)
  await expect.poll(topo, { timeout: 4000 }).toBeGreaterThan(0)
})

test('o foco do teclado nunca fica atrás da folha do Sobre', async ({ app }) => {
  test.skip(!DESKTOP.includes(test.info().project.name), 'Teclado no desktop')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 0.05))
  await app.keyboard.press('Shift')
  await app.locator('.ct-cta').focus()
  await expect
    .poll(
      () => app.evaluate(() => document.querySelector('.sobre')!.getBoundingClientRect().bottom),
      { timeout: 5000 },
    )
    .toBeLessThan(5)
})

test('fora de cena o canvas some e não cobre as outras cenas', async ({ app }) => {
  const canvas = app.locator('.persistent-canvas')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await expect(canvas).toHaveAttribute('data-ativo', 'true')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('hero', 0))
  await expect(canvas).toHaveAttribute('data-ativo', 'false')
  await expect(canvas).toBeHidden()
})
