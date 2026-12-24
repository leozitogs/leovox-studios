import type { Page } from 'playwright/test'
import { TRAVA, VAO } from '../../src/scenes/Contato/passagem'
import { expect, test } from './fixtures'

const WHATSAPP = /^https:\/\/wa\.me\/5581984539741\?text=/
const DESKTOP = ['chromium-desktop', 'chromium-compact', 'firefox-desktop']

// põe o topo da tela final a `telas` do topo da janela: 0 é o quadro final.
// O alvo se mede pelo layout do Contato (offsetTop): a caixa visível anda
// com a passagem e a altura da página muda quando as provas caem pra fora
// da folha, então medir por elas fazia a volta cair noutro ponto no celular
const irBase = (app: Page, telas: number) =>
  app.evaluate((b) => {
    const el = document.querySelector<HTMLElement>('.contato')!
    const vh = window.innerHeight
    let base = 0
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) {
      base += n.offsetTop
    }
    const fim = base + el.offsetHeight - vh
    const topo = window.scrollY + el.getBoundingClientRect().top
    const curso = Math.max(1, el.offsetHeight - vh)
    return window.__LEOVOX_HARNESS__!.setProgress('contato', (fim - b * vh - topo) / curso)
  }, telas)

const quadro = (app: Page) =>
  app.evaluate(() => {
    const provas = [...document.querySelectorAll<HTMLElement>('.sv-prova')]
    return {
      folha: document.querySelector('.sobre')!.getBoundingClientRect().bottom / window.innerHeight,
      // o quanto cada prova já caiu do varal, em telas. Lido do translate,
      // que é a queda; a caixa da foto balança com a física do varal
      queda: provas.map(
        (p) => parseFloat(getComputedStyle(p).translate.split(' ')[1] ?? '0') / window.innerHeight,
      ),
      verde: Number(document.querySelector<HTMLElement>('.contato')!.dataset.verde),
      titulo:
        document.querySelector('.ct-titulo')!.getBoundingClientRect().top / window.innerHeight,
      cartaz:
        document.querySelector('.ct-frente')!.getBoundingClientRect().top / window.innerHeight,
    }
  })

test('as provas caem do varal com a folha parada, e depois o papel esverdeia', async ({ app }) => {
  test.skip(test.info().project.name.includes('reduced-motion'), 'Sem queda em reduced motion')
  // a folha para entre 1 + VAO + TRAVA e 1 + VAO
  const parada = 1 + VAO + TRAVA / 2
  const ida = []
  // 0.3 e não 0.35 (TINTA_FECHA): no celular o scroll arredonda o pixel e
  // a borda exata do verde cai em 0,998
  for (const b of [1.2 + VAO + TRAVA, parada, 1 + VAO, 1, 0.3, 0]) {
    await irBase(app, b)
    ida.push(await quadro(app))
  }
  // a folha para na base da tela enquanto as provas caem
  expect(ida[1]!.folha).toBeCloseTo(1, 1)
  expect(ida[2]!.folha).toBeCloseTo(1, 1)
  for (let i = 0; i < 3; i += 1) expect(ida[2]!.queda[i]!).toBeGreaterThan(ida[0]!.queda[i]! + 0.5)
  // a primeira cai antes da última
  expect(ida[1]!.queda[0]! - ida[0]!.queda[0]!).toBeGreaterThan(
    ida[1]!.queda[2]! - ida[0]!.queda[2]!,
  )
  // depois a página volta a rolar, com um vão de board liso até o cartaz
  expect(ida[3]!.folha).toBeLessThan(1 - VAO / 2)
  expect(ida[3]!.cartaz - ida[3]!.folha).toBeCloseTo(VAO, 1)
  // e o verde cresce até completar
  expect(ida[1]!.verde).toBe(0)
  expect(ida[3]!.verde).toBeGreaterThan(ida[2]!.verde)
  expect(ida[3]!.verde).toBeLessThan(1)
  expect(ida[4]!.verde).toBe(1)
  // o convite sobe com a rolagem
  expect(ida[3]!.titulo).toBeGreaterThan(ida[5]!.titulo)

  // a volta é a ida ao contrário: as provas sobem de volta pro varal
  await irBase(app, parada)
  const volta = await quadro(app)
  expect(volta.verde).toBe(0)
  // 1 casa: no celular a volta assenta uns 12px longe da ida (a altura da
  // página muda com as provas fora da folha), o que dá 0,015 de queda
  for (let i = 0; i < 3; i += 1) expect(volta.queda[i]!).toBeCloseTo(ida[1]!.queda[i]!, 1)
})

test('com reduced motion, as provas ficam no varal e o papel esverdeia', async ({ app }) => {
  test.skip(!test.info().project.name.includes('reduced-motion'), 'Só em reduced motion')
  await irBase(app, 1.2 + VAO + TRAVA)
  const antes = await quadro(app)
  await irBase(app, 1)
  const depois = await quadro(app)
  for (let i = 0; i < 3; i += 1) expect(depois.queda[i]!).toBeCloseTo(antes.queda[i]!, 2)
  expect(depois.verde).toBeGreaterThan(0)
})

test('o papel fica verde aos poucos, sem pontos, e a folha e o fundo andam juntos', async ({
  app,
}) => {
  const cor = () =>
    app.evaluate(() => {
      const ler = (sel: string) => getComputedStyle(document.querySelector(sel)!).backgroundColor
      return { folha: ler('.sobre'), fundo: ler('.ct-fundo') }
    })
  await irBase(app, 1.2 + VAO + TRAVA)
  const papel = await cor()
  await irBase(app, 1)
  const meio = await cor()
  await irBase(app, 0)
  const verde = await cor()
  // a mesma cor na folha e no fundo: não existe borda entre os dois
  expect(meio.folha).toBe(meio.fundo)
  expect(meio.folha).not.toBe(papel.folha)
  expect(meio.folha).not.toBe(verde.folha)
  // nada de retícula nem camada por cima
  await expect(app.locator('.contato canvas')).toHaveCount(0)
})

test('o megafone começa a ser desenhado antes do quadro final entrar', async ({ app }) => {
  // a boca passa da borda de cima do quadro: com o quadro ainda abaixo da
  // tela, o canvas já desenha, pra ela subir da borda e não surgir no meio
  await irBase(app, 1.2)
  await expect(app.locator('.persistent-canvas')).toHaveAttribute('data-ativo', 'true')
  await expect(app.locator('.contato')).toHaveClass(/\bis-ativa\b/)
  // com a folha parada no varal o megafone ainda não desenha (o canvas pode
  // seguir aceso pela TV do retrato, que encosta na borda de cima)
  await irBase(app, 1 + VAO + TRAVA)
  await expect(app.locator('.contato')).not.toHaveClass(/\bis-ativa\b/)
})

test('na chegada ao quadro final o megafone solta as figurinhas', async ({ app }) => {
  test.skip(test.info().project.name.includes('reduced-motion'), 'Sem grito sozinho')
  test.slow()
  await irBase(app, 0.6)
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  const voando = () =>
    app
      .locator('.ct-chuva img')
      .evaluateAll((l) => l.filter((i) => getComputedStyle(i).visibility === 'visible').length)
  await expect.poll(voando, { timeout: 20000, intervals: [50] }).toBeGreaterThan(0)
})

test('o Sobre termina no varal, sem créditos nem frase de passagem', async ({ app }) => {
  const texto = await app.evaluate(() => document.querySelector('.sobre')!.textContent)
  expect(texto).not.toMatch(/direção e código|a próxima cena é a sua/i)
})

test('a tela final não tem selo nem número de cena', async ({ app }) => {
  const texto = await app.evaluate(() => document.querySelector('.ct-frente')!.textContent)
  expect(texto).not.toMatch(/cena|tomada/i)
  await expect(
    app.locator('.sv-abre, .sv-fitas').filter({ hasText: /cena 0?\d|\(0\d\)/i }),
  ).toHaveCount(0)
})

test('o convite, o endereço, os direitos e a volta ao topo estão no mesmo quadro', async ({
  app,
}) => {
  // o megafone 3D sem placa de vídeo deixa o WebKit de teste lento
  test.slow()
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await expect(app.getByRole('heading', { name: /fale com a leovox/i })).toBeInViewport()
  const convite = app.getByRole('link', { name: /iniciar um projeto/i })
  await expect(convite).toBeInViewport()
  await expect(convite).toHaveAttribute('href', WHATSAPP)
  await expect(convite).toHaveAttribute('target', '_blank')
  const rodape = app.getByRole('contentinfo')
  await expect(rodape).toBeInViewport()
  await expect(rodape).toContainText(/© \d{4} Leovox Studios\. Todos os direitos reservados\./)
  // o e-mail abre o Gmail já escrevendo pra Leovox, em nova aba
  const email = app.getByRole('link', { name: /^studiosleovox@gmail\.com/ })
  await expect(email).toBeVisible()
  await expect(email).toHaveAttribute(
    'href',
    'https://mail.google.com/mail/?view=cm&fs=1&to=studiosleovox%40gmail.com',
  )
  await expect(email).toHaveAttribute('target', '_blank')

  await app.getByRole('link', { name: 'Voltar ao topo', exact: true }).click()
  await expect.poll(() => app.evaluate(() => window.scrollY), { timeout: 8000 }).toBeLessThan(5)
})

test('o megafone grita no clique e no Enter, e girar não é gritar', async ({ app }) => {
  test.skip(!DESKTOP.includes(test.info().project.name), 'Gesto de mouse')
  // três gritos com figurinhas, cada um esperando o anterior assentar, no
  // 3D desenhado sem placa de vídeo, passam dos 30s do padrão
  test.slow()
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

// o skip vem antes da página abrir: nos outros perfis nada carrega, e um
// navegador com o 3D aceso não fica fechando à toa sob carga
test.describe('giro pelo teclado', () => {
  test.skip(
    ({ contextOptions, browserName }) =>
      contextOptions.reducedMotion !== 'reduce' || browserName !== 'chromium',
    'O giro é direto, sem mola',
  )

  test('as setas giram o megafone sem gritar', async ({ app }) => {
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

test('o Contato do menu abre o WhatsApp e a pill se recolhe no quadro final', async ({ app }) => {
  test.skip(!DESKTOP.includes(test.info().project.name), 'Navbar de laptop primeiro')
  // termina com o 3D aceso: sem placa de vídeo, fechar a página pode passar dos 30s
  test.slow()
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('hero', 1))
  const pill = app.locator('.nav-pill')
  await expect(pill).toHaveClass(/is-open/, { timeout: 6000 })
  // só confere o destino: o teste não abre conversa de verdade
  const contato = app.getByRole('link', { name: /contato pelo whatsapp/i })
  await expect(contato).toHaveAttribute('href', WHATSAPP)
  await expect(contato).toHaveAttribute('target', '_blank')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await app.mouse.move(400, 600)
  const topo = () => pill.evaluate((el) => el.getBoundingClientRect().bottom)
  await expect.poll(topo, { timeout: 4000 }).toBeLessThan(0)
  // a pill volta quando o cursor descansa na faixa dela, não em qualquer
  // ida ao topo da tela
  const meio = await pill.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return r.left + r.width / 2
  })
  await app.mouse.move(meio, 20, { steps: 4 })
  await expect.poll(topo, { timeout: 4000 }).toBeGreaterThan(0)
})

test('o foco do teclado leva ao quadro final', async ({ app }) => {
  test.skip(!DESKTOP.includes(test.info().project.name), 'Teclado no desktop')
  // termina com o 3D aceso: sem placa de vídeo, fechar a página pode passar dos 30s
  test.slow()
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
  // sem placa de vídeo, fechar a página com o 3D aceso pode passar dos 30s
  test.slow()
  const canvas = app.locator('.persistent-canvas')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('contato', 1))
  await expect(canvas).toHaveAttribute('data-ativo', 'true')
  await app.evaluate(() => window.__LEOVOX_HARNESS__!.setProgress('hero', 0))
  await expect(canvas).toHaveAttribute('data-ativo', 'false')
  await expect(canvas).toBeHidden()
})
