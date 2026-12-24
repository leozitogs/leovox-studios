import { expect, test } from './fixtures'

const PALAVRAS = ['SONHOS.', 'PROJETOS.', 'PLANOS.', 'NEGÓCIOS.', 'PRODUTOS.']

const tinta = () => {
  const tracos = [...document.querySelectorAll<SVGPathElement>('.hero-grafism .pixo-traco')]
  const visiveis = tracos.filter((t) => getComputedStyle(t).visibility !== 'hidden').length
  const cheio = document.querySelector<SVGImageElement>('.hero-grafism .pixo-cheio')
  return {
    total: tracos.length,
    visiveis,
    cheio: Number(cheio ? getComputedStyle(cheio).opacity : 0),
  }
}
const palavra = () =>
  document.querySelector<HTMLElement>('.headline-ghost .hl-troca')?.textContent ?? ''
const escalaA = () =>
  new DOMMatrix(getComputedStyle(document.querySelector('.headline-ghost .hl-a')!).transform).a

const montagem = () => {
  const photo = getComputedStyle(document.querySelector('.hero-photo')!)
  const frame = getComputedStyle(document.querySelector('.hero-frame')!)
  const tape = getComputedStyle(document.querySelector('.hero-tape--top')!)
  const bottomTape = getComputedStyle(document.querySelector('.hero-tape--bottom')!)
  // a folga do scale esconde a margem amassada de 13px enquanto a foto
  // cobre a tela (useHeroScroll): 1 + 18px sobre o menor lado da janela
  const folga = Math.round((1 + 18 / Math.min(innerWidth, innerHeight)) * 1e4) / 1e4
  return {
    escala: Math.round(new DOMMatrix(photo.transform).a * 1e4) / 1e4,
    folga,
    borda: Number(/[\d.]+/.exec(photo.getPropertyValue('--photo-edge'))?.[0]),
    canto: frame.borderTopLeftRadius,
    recorte: frame.clipPath,
    fita: Number(tape.opacity),
    fitaOposta: Number(bottomTape.opacity),
    angulo: new DOMMatrix(tape.transform).b,
  }
}

test('o pixo só é escrito depois que a frase assenta e some na volta', async ({ app }) => {
  test.skip(
    test.info().project.name.includes('reduced-motion'),
    'Sem movimento, o hero já nasce no estado final',
  )
  const hero = app.locator('[data-harness-scene="hero"]')
  const ir = (p: number) =>
    app.evaluate((v) => window.__LEOVOX_HARNESS__!.setProgress('hero', v), p)

  await ir(0)
  await expect.poll(() => app.evaluate(tinta)).toMatchObject({ total: 25, visiveis: 0, cheio: 0 })
  await expect(hero).not.toHaveClass(/is-assentado/)

  // a frase assentou e a mão está sem tinta
  await ir(0.3)
  await expect.poll(() => app.evaluate(tinta), { timeout: 4000 }).toMatchObject({ visiveis: 0 })
  await expect(hero).toHaveClass(/is-assentado/)
  await expect.poll(() => app.evaluate(escalaA)).toBeGreaterThan(1.5)

  await ir(0.45)
  await expect.poll(async () => (await app.evaluate(tinta)).visiveis).toBeGreaterThan(0)
  expect((await app.evaluate(tinta)).cheio).toBe(0)

  // a mão terminou de escrever a assinatura
  await ir(0.62)
  await expect
    .poll(() => app.evaluate(tinta), { timeout: 4000 })
    .toMatchObject({ visiveis: 25, cheio: 1 })

  // a volta desfaz na ordem: a palavra volta a ser SONHOS. e a frase sobe
  await ir(0.1)
  await expect(hero).not.toHaveClass(/is-assentado/, { timeout: 4000 })
  expect(await app.evaluate(palavra)).toBe('SONHOS.')
  await ir(0)
  await expect.poll(() => app.evaluate(escalaA), { timeout: 4000 }).toBeLessThan(1.01)
  await expect.poll(() => app.evaluate(tinta)).toMatchObject({ visiveis: 0, cheio: 0 })
})

// quanto de verde o contorno tem numa fatia vertical da tela (0 a 1)
const contorno = ([de, ate]: [number, number]) => {
  const c = document.querySelector<HTMLCanvasElement>('.hero-contorno')!
  const x = Math.floor(c.width * de)
  const w = Math.floor(c.width * (ate - de))
  const px = c.getContext('2d')!.getImageData(x, 0, w, c.height).data
  let n = 0
  for (let i = 3; i < px.length; i += 4) if (px[i]! > 128) n += 1
  return n / (px.length / 4)
}

test('o contorno dos prédios some do meio pras pontas e volta', async ({ app }) => {
  test.slow()
  const reduzido = test.info().project.name.includes('reduced-motion')
  const ir = (p: number) =>
    app.evaluate((v) => window.__LEOVOX_HARNESS__!.setProgress('hero', v), p)
  const meio = () => app.evaluate(contorno, [0.4, 0.6] as [number, number])
  const ponta = () => app.evaluate(contorno, [0, 0.1] as [number, number])
  if (reduzido) {
    expect(await app.evaluate(contorno, [0, 1] as [number, number])).toBe(0)
    return
  }
  // sem barra de rolagem, o navegador de teste perde 15 px reservados na
  // abertura: a ida e volta remede a tela antes da comparação
  await ir(0.05)
  await ir(0)
  await expect.poll(meio).toBeGreaterThan(0.01)
  await expect.poll(ponta).toBeGreaterThan(0.01)
  // a linha ainda entra por alguns quadros: a medida vale quando assenta
  let inteira = -1
  await expect
    .poll(async () => {
      const antes = inteira
      inteira = await ponta()
      return inteira === antes
    })
    .toBe(true)

  await ir(0.15)
  await expect.poll(meio, { timeout: 4000 }).toBe(0)
  expect(await ponta()).toBeGreaterThan(inteira * 0.9)

  await ir(0.3)
  await expect.poll(ponta, { timeout: 4000 }).toBe(0)

  await ir(0)
  await expect.poll(ponta, { timeout: 4000 }).toBeCloseTo(inteira, 4)
})

test('o recorte recua e as duas fitas assentam e descolam com o scroll', async ({ app }) => {
  test.skip(
    test.info().project.name.includes('reduced-motion'),
    'Sem movimento, a foto já está colada',
  )
  const ir = (p: number) =>
    app.evaluate((v) => window.__LEOVOX_HARNESS__!.setProgress('hero', v), p)

  await ir(0.65)
  const inicio = await app.evaluate(montagem)
  // a foto cobre a tela com folga: a margem fixa de 13px fica pra fora
  expect(inicio.folga).toBeGreaterThan(1)
  expect(inicio).toMatchObject({ escala: inicio.folga, borda: 13, fita: 0, fitaOposta: 0 })

  await ir(0.78)
  await expect.poll(async () => (await app.evaluate(montagem)).fita).toBeGreaterThan(0.2)
  const durante = await app.evaluate(montagem)
  expect(durante.fita).toBeLessThan(0.85)
  expect(durante.fitaOposta).toBeLessThan(durante.fita)

  await ir(0.98)
  await expect
    .poll(() => app.evaluate(montagem))
    .toMatchObject({
      canto: '0px',
      fita: 1,
      fitaOposta: 1,
      escala: expect.closeTo(0.81, 2),
      borda: expect.closeTo(13, 1),
    })
  const final = await app.evaluate(montagem)
  expect(final.recorte).toMatch(/^polygon\(/)
  expect(durante.angulo).toBeLessThan(final.angulo)
  await expect(app.locator('.hero-tape')).toHaveCount(2)
  await expect(app.locator('.hero-tape--top')).toBeInViewport()
  await expect(app.locator('.hero-tape--bottom')).toBeInViewport()

  await ir(0.65)
  await expect
    .poll(() => app.evaluate(montagem))
    .toMatchObject({ escala: inicio.folga, borda: 13, canto: '0px', fita: 0, fitaOposta: 0 })
})

test('a palavra troca no lugar, em branco, sem empurrar a frase', async ({ app }) => {
  test.skip(
    test.info().project.name.includes('reduced-motion'),
    'Sem movimento, a palavra não troca',
  )
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('hero', 0.45))
  await expect(app.locator('[data-harness-scene="hero"]')).toHaveClass(/is-assentado/, {
    timeout: 4000,
  })
  // a classe chega antes do último suspiro do scrub: só mede com a caixa parada
  // por 15 quadros desenhados. Contar tempo engana: sem placa de vídeo o
  // Firefox congela, e a caixa congelada parece parada
  const caixa = () => app.locator('.headline-ghost .hl-b').boundingBox()
  await expect
    .poll(
      async () => {
        const uma = JSON.stringify(await caixa())
        await app.evaluate(async () => {
          for (let i = 0; i < 15; i += 1) await new Promise(requestAnimationFrame)
        })
        return uma === JSON.stringify(await caixa())
      },
      { timeout: 10_000 },
    )
    .toBe(true)
  const antes = await caixa()
  await expect
    .poll(() => app.evaluate(palavra), { timeout: 6000, intervals: [100] })
    .not.toBe('SONHOS.')
  await expect.poll(() => app.evaluate(palavra), { timeout: 2000 }).toMatch(/^[A-ZÓ.]+$/)
  expect(PALAVRAS).toContain(await app.evaluate(palavra))

  const troca = app.locator('.headline-ghost .hl-troca')
  expect(await troca.evaluate((el) => getComputedStyle(el).color)).toBe('rgb(251, 251, 251)')
  expect(await troca.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Extenda')
  // a medida segura a linha: a troca não mexe na caixa de SEUS
  expect(await caixa()).toEqual(antes)
  // o leitor de tela lê sempre a frase original
  await expect(app.locator('.headline-ghost .hl-medida')).toHaveText('SONHOS.')
})

test('com reduced motion, o Hero tem foto colada e assinatura, sem pin', async ({ app }) => {
  test.skip(
    !test.info().project.name.includes('reduced-motion'),
    'Só o projeto de movimento reduzido',
  )
  await expect(app.locator('[data-harness-scene="hero"]')).toHaveClass(/is-assentado/)
  expect(await app.evaluate(tinta)).toMatchObject({ visiveis: 25, cheio: 1 })
  expect(await app.evaluate(montagem)).toMatchObject({
    borda: 13,
    canto: '0px',
    fita: 1,
    fitaOposta: 1,
  })
  await expect(app.locator('.pin-spacer > .hero')).toHaveCount(0)
  await app.waitForTimeout(3000)
  expect(await app.evaluate(palavra)).toBe('SONHOS.')
})
