import { expect, test } from './fixtures'

// Cena 7 · Sobre (decisões 78 e 79): a folha sobe por cima do fecho dos
// Pilares com as fitas na borda, a folha de contato se revela e a mão
// circula o take de cada tira.
const ESTATICO = (nome: string) => nome.includes('reduced-motion')

test('a folha sobe por cima do fecho, que fica parado atrás', async ({ app }) => {
  test.skip(ESTATICO(test.info().project.name), 'Sem pin, a folha entra no fluxo')
  const ir = (p: number) =>
    app.evaluate((v) => window.__LEOVOX_HARNESS__!.setProgress('sobre', v), p)
  const topoPilares = () =>
    app.evaluate(() => document.querySelector('.pilares')!.getBoundingClientRect().top)

  await ir(0.06)
  // o fecho continua no quadro enquanto a folha cobre
  await expect.poll(topoPilares, { timeout: 4000 }).toBeLessThan(2)
  expect(await topoPilares()).toBeGreaterThan(-2)
  const cobre = await app.evaluate(() =>
    Number(getComputedStyle(document.querySelector('.pilares')!).getPropertyValue('--cobre')),
  )
  expect(cobre).toBeGreaterThan(0)
  expect(cobre).toBeLessThan(1)

  // a folha tem os cantos de cima arredondados e as duas fitas
  const raio = await app
    .locator('.sobre')
    .evaluate((el) => Number.parseFloat(getComputedStyle(el).borderTopLeftRadius))
  expect(raio).toBeGreaterThanOrEqual(18)
  await expect(app.locator('.sv-fita')).toHaveCount(2)
  await expect(app.locator('.sv-fita--set')).toBeInViewport()
})

test('as fitas correm sozinhas e em sentidos opostos', async ({ app }) => {
  test.skip(ESTATICO(test.info().project.name), 'Sem pin, as fitas ficam paradas')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('sobre', 0.08))
  // o salto do harness é uma rolagem enorme: espera a fita voltar à base
  await app.waitForTimeout(1500)
  // posição e largura de um jogo, pra desfazer a volta do trilho
  const x = () =>
    app.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.sv-fita-trilho')].map((t) => ({
        x: new DOMMatrix(getComputedStyle(t).transform).m41,
        w: (t.firstElementChild as HTMLElement).getBoundingClientRect().width,
      })),
    )
  const antes = await x()
  await app.waitForTimeout(250)
  const depois = await x()
  const passo = depois.map(({ x: v, w }, i) => {
    const d = v - antes[i].x
    return d - Math.round(d / w) * w
  })
  // as duas andam, devagar, uma pra cada lado
  expect(Math.abs(passo[0])).toBeGreaterThan(0.5)
  expect(Math.abs(passo[1])).toBeGreaterThan(0.5)
  expect(Math.sign(passo[0])).toBe(-Math.sign(passo[1]))
})

test('cada tira se revela e a mão circula o take, e desfaz na volta', async ({ app }) => {
  test.skip(ESTATICO(test.info().project.name), 'Sem pin, tudo já vem circulado')
  const primeira = app.locator('.sv-tira').first()
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('sobre', 0.04))
  await expect(primeira).not.toHaveClass(/is-circulada/)
  expect(
    Number(await primeira.evaluate((el) => el.style.getPropertyValue('--revela'))),
  ).toBeLessThan(0.5)

  await primeira.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await expect(primeira).toHaveClass(/is-circulada/, { timeout: 4000 })
  await expect
    .poll(() => primeira.evaluate((el) => Number(el.style.getPropertyValue('--revela'))))
    .toBeGreaterThan(0.95)

  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('sobre', 0.02))
  await expect(primeira).not.toHaveClass(/is-circulada/, { timeout: 4000 })
})

test('a folha de contato é uma lista em ordem, com as nove artes reais', async ({ app }) => {
  await expect(app.locator('ol.sv-tiras > li')).toHaveCount(3)
  const anos = await app.locator('.sv-tira').evaluateAll((els) => els.map((e) => e.dataset.ano))
  expect(anos).toEqual(['2020', '2023', '2025'])
  await expect(app.locator('.sv-take.is-escolhido')).toHaveCount(3)
  // as artes da folha são reais: cada take tem a sua imagem, que carrega,
  // e a descrição pro leitor de tela
  await expect(app.locator('.sv-take[data-placeholder]')).toHaveCount(0)
  const banner = app.locator('[data-ano="2023"]').getByRole('img', { name: /^Banner do Saikai/ })
  await banner.scrollIntoViewIfNeeded()
  await expect(banner).toBeInViewport()
  await expect(banner).toHaveCSS('object-fit', 'cover')
  await expect.poll(() => banner.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1200)
  expect(await banner.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(500)

  const artes = app.locator('.sv-take img.sv-foto')
  await expect(artes).toHaveCount(9)
  for (const arte of await artes.all()) {
    await arte.scrollIntoViewIfNeeded()
    await expect(arte).toHaveAttribute('alt', /\S/)
    await expect
      .poll(() => arte.evaluate((e) => (e as HTMLImageElement).naturalWidth))
      .toBeGreaterThan(0)
  }
  // no varal, quem ainda não tem foto se declara placeholder
  const semDeclarar = await app.evaluate(
    () => document.querySelectorAll('.sv-prova:not([data-placeholder]):not(:has(.is-real))').length,
  )
  expect(semDeclarar).toBe(0)
  // o elenco são miniaturas dos porta-cards, cada uma na sua corda; o
  // primeiro do elenco já tem foto
  await expect(app.locator('.sv-varal .sv-prova')).toHaveCount(3)
  await expect(app.getByRole('button', { name: /Eduardo Vinícius/ })).toHaveCount(1)
  await expect(app.locator('.sv-varal .sv-prova .sv-corda--frente')).toHaveCount(3)
  await expect(app.locator('.sv-varal .sv-pregador')).toHaveCount(0)
})

test('o salto direto ao fim resolve as anotações e mantém o varal ativo', async ({ app }) => {
  test.skip(ESTATICO(test.info().project.name), 'Sem pin, a cena já nasce resolvida')
  // o último quadro da cena: a base da folha encosta na base da janela. Daí em
  // diante ela continua subindo e revela o Contato
  await app.evaluate(() => {
    const altura = document.querySelector<HTMLElement>('.sobre')!.offsetHeight
    return window.__LEOVOX_HARNESS__!.setProgress('sobre', altura / (altura + window.innerHeight))
  })

  await expect(app.locator('.sv-tira.is-circulada')).toHaveCount(3)
  await expect(app.locator('.sv-tese')).toHaveClass(/is-assinada/)
  await expect(app.locator('.sv-varal')).toBeInViewport()
  expect(await app.evaluate(() => window.__LEOVOX_HARNESS__!.getSceneState('sobre').active)).toBe(
    true,
  )

  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('sobre', 0.02))
  await expect(app.locator('.sv-tira.is-circulada')).toHaveCount(0)
  await expect(app.locator('.sv-tese')).not.toHaveClass(/is-assinada/)
})

test('uma prova se solta quando o navegador retira a captura do ponteiro', async ({ app }) => {
  test.skip(ESTATICO(test.info().project.name), 'Sem interação com as provas')
  test.skip(test.info().project.name.includes('mobile'), 'Puxar a prova é gesto de mouse')
  const prova = app.locator('.sv-prova').first()
  await prova.scrollIntoViewIfNeeded()
  const box = (await prova.boundingBox())!
  await prova.evaluate((el) => {
    el.addEventListener(
      'gotpointercapture',
      (event) => {
        if (event instanceof PointerEvent) el.dataset.testPointerId = String(event.pointerId)
      },
      { once: true },
    )
  })
  await app.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
  await app.mouse.down()
  try {
    await expect(prova).toHaveClass(/is-pega/)
    await app.mouse.move(box.x + box.width * 0.5 + 10, box.y + box.height * 0.5)
    const pointerId = await prova.getAttribute('data-test-pointer-id')
    expect(pointerId).not.toBeNull()
    await prova.evaluate((el, id) => el.releasePointerCapture(Number(id)), pointerId)
    await app.mouse.move(box.x + box.width * 0.5 + 20, box.y + box.height * 0.5)
    await expect(prova).not.toHaveClass(/is-pega/)
  } finally {
    await app.mouse.up()
  }
})

test('o retrato do fundador é a TV de tubo 3D, desenhada quando chega à tela', async ({ app }) => {
  test.slow() // o teardown com o 3D aceso demora no swiftshader
  // girar é enfeite, mas tem caminho fora do arrasto: é um botão
  const tv = app.getByRole('button', { name: /TV de tubo/ })
  await expect(tv).toHaveCount(1)
  const canvas = app.locator('.persistent-canvas')
  await tv.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await expect(canvas).toHaveAttribute('data-ativo', 'true')
  await expect(canvas.locator('canvas')).toHaveCount(1)
  // com WebGL, a TV é 3D: nada de imagem parada por cima do canvas
  await expect(app.locator('.sv-tv img')).toHaveCount(0)
  // o toque na tela solta a onda de cor e o seguinte a desfaz; Enter também
  await expect(tv).toHaveAttribute('aria-pressed', 'false')
  await tv.click()
  await expect(tv).toHaveAttribute('aria-pressed', 'true')
  // com a onda correndo o toque espera: ela leva 1,8 s
  await app.waitForTimeout(2000)
  await tv.focus()
  await app.keyboard.press('Enter')
  await expect(tv).toHaveAttribute('aria-pressed', 'false')
  // a sombra é desenho, não conteúdo
  await expect(app.locator('.sv-sombra')).toHaveAttribute('aria-hidden', 'true')
})

test('sem pin, a cena já vem revelada, circulada e assinada', async ({ app }) => {
  test.skip(!ESTATICO(test.info().project.name), 'Só reduced motion')
  await expect(app.locator('.sobre')).toHaveClass(/is-estatica/)
  await expect(app.locator('.sv-tira.is-circulada')).toHaveCount(3)
  await expect(app.locator('.sv-tese')).toHaveClass(/is-assinada/)
})

test('a prova clicada vira o porta-card do elenco, que gira, fecha e devolve o foco', async ({
  app,
}) => {
  test.slow()
  const abrir = app.getByRole('button', { name: 'Abrir o card de Eduardo Vinícius' })
  await abrir.scrollIntoViewIfNeeded()
  await abrir.focus()
  await app.keyboard.press('Enter')
  const card = app.getByRole('dialog', { name: 'Eduardo Vinícius' })
  await expect(card).toBeVisible()
  const virar = card.getByRole('button', { name: 'Virar o card' })
  await expect(virar).toHaveAttribute('aria-pressed', 'false')
  await virar.click()
  await expect(virar).toHaveAttribute('aria-pressed', 'true')
  // com WebGL o card é o porta-card de acrílico em 3D, num canvas só dele
  await expect(card.locator('.ce3 canvas')).toHaveCount(1)
  await app.keyboard.press('Escape')
  await expect(card).toHaveCount(0)
  await expect(abrir).toBeFocused()
})
