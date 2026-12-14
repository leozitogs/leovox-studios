// A arte impressa de cada porta-card, pintada em canvas 2D com as fontes da
// página (uma SVG como imagem não enxerga as fontes). O mesmo contorno serve
// ao acrílico (THREE.Shape) e à impressão (Path2D), no espaço do card:
// x de -1 a 1, y de -1,5 a 1,5, y pra cima.

import { CARD } from './cordaFisica'
import type { Prova, Tema } from '../conteudo'

export type Caneta = {
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void
}

const L = CARD.largura / 2
const A = CARD.altura / 2

/** O recorte do acrílico, sem o furo (cada lado desenha o furo à sua moda). */
export function recortar(c: Caneta, recorte: Tema['recorte']) {
  if (recorte === 'chanfrado') {
    const k = 0.17
    c.moveTo(-L + k, A)
    c.lineTo(L - k, A)
    c.lineTo(L, A - k)
    c.lineTo(L, -A + k)
    c.lineTo(L - k, -A)
    c.lineTo(-L + k, -A)
    c.lineTo(-L, -A + k)
    c.lineTo(-L, A - k)
    c.lineTo(-L + k, A)
    return
  }
  const r = recorte === 'redondo' ? 0.3 : 0.08
  c.moveTo(-L + r, A)
  c.lineTo(L - r, A)
  c.quadraticCurveTo(L, A, L, A - r)
  if (recorte === 'ingresso') {
    // os dois picotes do ingresso, um de cada lado
    const y = -0.42
    const m = 0.15
    c.lineTo(L, y + m)
    c.quadraticCurveTo(L - m * 1.25, y + m, L - m * 1.25, y)
    c.quadraticCurveTo(L - m * 1.25, y - m, L, y - m)
  }
  c.lineTo(L, -A + r)
  c.quadraticCurveTo(L, -A, L - r, -A)
  c.lineTo(-L + r, -A)
  c.quadraticCurveTo(-L, -A, -L, -A + r)
  if (recorte === 'ingresso') {
    const y = -0.42
    const m = 0.15
    c.lineTo(-L, y - m)
    c.quadraticCurveTo(-L + m * 1.25, y - m, -L + m * 1.25, y)
    c.quadraticCurveTo(-L + m * 1.25, y + m, -L, y + m)
  }
  c.lineTo(-L, A - r)
  c.quadraticCurveTo(-L, A, -L + r, A)
}

// ---------- a pintura ----------

const S = 340 // pixels por unidade do card
export const LARGURA_PX = CARD.largura * S
export const ALTURA_PX = CARD.altura * S
const X = (x: number) => (x + L) * S
const Y = (y: number) => (A - y) * S

const COR = {
  preto: '#000000',
  grafite: '#222222',
  verde: '#19BC00',
  papel: '#FBFBFB',
  pastel: '#C5F49D',
} as const

const imagens = new Map<string, Promise<HTMLImageElement>>()
function imagem(src: string) {
  let p = imagens.get(src)
  if (!p) {
    p = new Promise((ok, falha) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => ok(img)
      img.onerror = () => falha(new Error(`LVX-CARD: arte não carregou: ${src}`))
      img.src = src
    })
    imagens.set(src, p)
  }
  return p
}

const FONTES = [
  '64px Anton',
  '32px "Bebas Neue"',
  '600 24px Montserrat',
  '700 24px Montserrat',
  '40px Schoolbell',
]

function caminho(recorte: Tema['recorte']) {
  const p = new Path2D()
  recortar(
    {
      moveTo: (x, y) => p.moveTo(X(x), Y(y)),
      lineTo: (x, y) => p.lineTo(X(x), Y(y)),
      quadraticCurveTo: (cx, cy, x, y) => p.quadraticCurveTo(X(cx), Y(cy), X(x), Y(y)),
    },
    recorte,
  )
  p.closePath()
  return p
}

function tela() {
  const c = document.createElement('canvas')
  c.width = LARGURA_PX
  c.height = ALTURA_PX
  const ctx = c.getContext('2d')!
  return { c, ctx }
}

// a margem de acrílico limpo em volta da impressão e do furo
function recortarImpressao(ctx: CanvasRenderingContext2D, recorte: Tema['recorte']) {
  ctx.translate(LARGURA_PX / 2, ALTURA_PX / 2)
  ctx.scale(0.972, 0.98)
  ctx.translate(-LARGURA_PX / 2, -ALTURA_PX / 2)
  ctx.clip(caminho(recorte))
  ctx.setTransform(1, 0, 0, 1, 0, 0)
}

function furar(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.arc(X(0), Y(CARD.furoY), (CARD.furoRaio + 0.07) * S, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

// retícula de serigrafia: pontos numa grade a 45 graus, o raio pelo tom
function reticula(
  ctx: CanvasRenderingContext2D,
  cor: string,
  passo: number,
  tom: (x: number, y: number) => number,
) {
  ctx.save()
  ctx.fillStyle = cor
  ctx.translate(LARGURA_PX / 2, ALTURA_PX / 2)
  ctx.rotate(Math.PI / 4)
  const m = Math.hypot(LARGURA_PX, ALTURA_PX) / 2
  for (let gy = -m; gy < m; gy += passo) {
    for (let gx = -m; gx < m; gx += passo) {
      const px = (gx - gy) * Math.SQRT1_2 + LARGURA_PX / 2
      const py = (gx + gy) * Math.SQRT1_2 + ALTURA_PX / 2
      if (px < -passo || px > LARGURA_PX + passo || py < -passo || py > ALTURA_PX + passo) continue
      const r = tom(px / LARGURA_PX, py / ALTURA_PX) * passo * 0.5
      if (r < 0.4) continue
      ctx.beginPath()
      ctx.arc(gx, gy, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

// texto com contorno de serigrafia: de fora pra dentro, o maior traço primeiro
function letreiro(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  tamanho: number,
  camadas: readonly (readonly [string, number])[],
  miolo: string,
) {
  ctx.save()
  ctx.font = `${tamanho}px Anton`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.lineJoin = 'round'
  for (const [cor, largura] of camadas) {
    ctx.strokeStyle = cor
    ctx.lineWidth = largura
    ctx.strokeText(texto, x, y)
  }
  ctx.fillStyle = miolo
  ctx.fillText(texto, x, y)
  ctx.restore()
}

function etiqueta(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  giro: number,
  fundo: string,
  tinta: string,
  borda: string,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((giro * Math.PI) / 180)
  ctx.font = '58px Anton'
  const w = ctx.measureText(texto.toUpperCase()).width + 34
  ctx.fillStyle = borda
  ctx.fillRect(-6, -58, w + 12, 76)
  ctx.fillStyle = fundo
  ctx.fillRect(0, -52, w, 64)
  ctx.fillStyle = tinta
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(texto.toUpperCase(), 17, 2)
  ctx.restore()
}

type Janela = readonly (readonly [number, number])[]

// a janela da foto, uma por tema
const JANELAS: Record<Tema['frente'], Janela> = {
  // rasgada, como o porta-card da referência
  preto: [
    [-0.76, 1.06],
    [-0.3, 1.12],
    [-0.24, 1.2],
    [-0.02, 1.14],
    [0.5, 1.18],
    [0.78, 1.04],
    [0.71, 0.78],
    [0.81, 0.52],
    [0.69, 0.28],
    [0.77, -0.1],
    [0.67, -0.46],
    [0.75, -0.72],
    [0.21, -0.66],
    [0.04, -0.77],
    [-0.14, -0.64],
    [-0.7, -0.7],
    [-0.64, -0.36],
    [-0.78, 0],
    [-0.68, 0.32],
    [-0.8, 0.64],
    [-0.7, 0.86],
  ],
  // recorte reto de cartaz, com uma quina mordida
  verde: [
    [-0.78, 1.0],
    [0.78, 1.0],
    [0.78, -0.62],
    [0.52, -0.78],
    [-0.78, -0.78],
  ],
  // a polaroid torta colada no ingresso
  papel: [
    [-0.74, 0.98],
    [0.7, 1.05],
    [0.76, -0.55],
    [-0.7, -0.62],
  ],
}

function poligono(j: Janela) {
  const p = new Path2D()
  j.forEach(([x, y], i) => (i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y))))
  p.closePath()
  return p
}

// a foto preenche a janela, presa pelo topo (o rosto não corta)
function foto(ctx: CanvasRenderingContext2D, img: HTMLImageElement, j: Janela) {
  const xs = j.map(([x]) => X(x))
  const ys = j.map(([, y]) => Y(y))
  const x0 = Math.min(...xs)
  const y0 = Math.min(...ys)
  const w = Math.max(...xs) - x0
  const h = Math.max(...ys) - y0
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const iw = img.naturalWidth * k
  const ih = img.naturalHeight * k
  ctx.save()
  ctx.clip(poligono(j))
  ctx.fillStyle = COR.papel
  ctx.fillRect(x0, y0, w, h)
  ctx.filter = 'grayscale(1) contrast(1.1)'
  ctx.drawImage(img, x0 + (w - iw) / 2, y0, iw, ih)
  ctx.restore()
}

function sticker(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  largura: number,
  giro: number,
) {
  const w = largura * S
  const h = (img.naturalHeight / img.naturalWidth) * w
  ctx.save()
  ctx.translate(X(x), Y(y))
  ctx.rotate((giro * Math.PI) / 180)
  ctx.drawImage(img, -w / 2, -h / 2, w, h)
  ctx.restore()
}

// onde vão os três stickers e as duas etiquetas, por tema
const LUGARES: Record<
  Tema['frente'],
  {
    stickers: readonly (readonly [number, number, number, number])[]
    etiquetas: readonly (readonly [number, number, number])[]
  }
> = {
  preto: {
    stickers: [
      [0.62, 1.08, 0.62, 12],
      [-0.82, 0.02, 0.48, -12],
      [0.76, -0.4, 0.52, 16],
    ],
    etiquetas: [
      [-0.88, 1.02, -9],
      [0.2, 0.3, 7],
    ],
  },
  verde: {
    stickers: [
      [-0.62, 1.04, 0.42, -14],
      [0.84, 0.14, 0.42, 10],
      [0.56, -0.6, 0.5, -6],
    ],
    etiquetas: [
      [0.06, 1.24, 4],
      [-0.86, -0.3, -6],
    ],
  },
  papel: {
    stickers: [
      [0.7, 1.14, 0.5, 8],
      [-0.62, -0.12, 0.5, -10],
      [0.5, 0.6, 0.56, 12],
    ],
    etiquetas: [
      [-0.9, 1.26, -4],
      [-0.2, 0.0, -3],
    ],
  },
}

async function preparar(prova: Prova) {
  await Promise.all(FONTES.map((f) => document.fonts.load(f)))
  const [janela, ...st] = await Promise.all([
    imagem(prova.janela),
    ...prova.tema.stickers.map((n) => imagem(`/commons/stickers/${n}.webp`)),
  ])
  return { janela: janela!, stickers: st }
}

function frente(prova: Prova, arte: Awaited<ReturnType<typeof preparar>>) {
  const { c, ctx } = tela()
  const { tema, ficha } = prova
  ctx.save()
  recortarImpressao(ctx, tema.recorte)
  const base = { preto: COR.preto, verde: COR.verde, papel: COR.papel }[tema.frente]
  ctx.fillStyle = base
  ctx.fillRect(0, 0, LARGURA_PX, ALTURA_PX)
  // a retícula de cada chapa
  if (tema.frente === 'preto') reticula(ctx, COR.grafite, 14, () => 0.62)
  if (tema.frente === 'verde')
    reticula(ctx, COR.preto, 16, (_x, y) => Math.max(0, (y - 0.55) * 2.1))
  if (tema.frente === 'papel')
    reticula(ctx, COR.grafite, 13, (x, y) => Math.max(0, 0.95 - Math.hypot(x - 1, y) * 1.25))

  const janela = JANELAS[tema.frente]
  // a sombra dura da polaroid, no tema papel
  if (tema.frente === 'papel') {
    ctx.save()
    ctx.translate(12, 14)
    ctx.fillStyle = COR.preto
    ctx.fill(poligono(janela))
    ctx.restore()
  }
  foto(ctx, arte.janela, janela)
  ctx.save()
  ctx.lineJoin = 'miter'
  ctx.lineWidth = tema.frente === 'verde' ? 22 : 15
  ctx.strokeStyle = tema.frente === 'verde' ? COR.preto : COR.verde
  if (tema.frente === 'papel') ctx.strokeStyle = COR.preto
  ctx.stroke(poligono(janela))
  ctx.restore()

  const lugar = LUGARES[tema.frente]
  arte.stickers.forEach((img, i) => {
    const [x, y, w, g] = lugar.stickers[i]!
    sticker(ctx, img, x, y, w, g)
  })
  const estilos = {
    preto: [
      [COR.verde, COR.preto, COR.preto],
      [COR.preto, COR.verde, COR.verde],
    ],
    verde: [
      [COR.preto, COR.papel, COR.preto],
      [COR.papel, COR.preto, COR.preto],
    ],
    papel: [
      [COR.preto, COR.papel, COR.preto],
      [COR.verde, COR.preto, COR.preto],
    ],
  }[tema.frente]
  tema.etiquetas.forEach((t, i) => {
    const [x, y, g] = lugar.etiquetas[i]!
    const [fundo, tinta, borda] = estilos[i]!
    etiqueta(ctx, t, X(x) + 30, Y(y) + 40, g, fundo!, tinta!, borda!)
  })

  // o letreiro: o nome em Anton, com contorno de serigrafia
  const nome = ficha.letreiro.toUpperCase()
  const tamanho = nome.length > 5 ? 150 : 178
  const yNome = Y(-1.16)
  if (tema.frente === 'preto')
    letreiro(
      ctx,
      nome,
      X(0),
      yNome,
      tamanho,
      [
        [COR.preto, 46],
        [COR.verde, 22],
      ],
      COR.papel,
    )
  if (tema.frente === 'verde')
    letreiro(
      ctx,
      nome,
      X(0),
      yNome,
      tamanho,
      [
        [COR.preto, 40],
        [COR.papel, 18],
      ],
      COR.preto,
    )
  if (tema.frente === 'papel')
    letreiro(ctx, nome, X(0), yNome, tamanho, [[COR.preto, 36]], COR.verde)

  ctx.font = '34px "Bebas Neue"'
  ctx.textAlign = 'center'
  ctx.fillStyle = tema.frente === 'preto' ? COR.papel : COR.preto
  ctx.letterSpacing = '8px'
  ctx.fillText('LEOVOX STUDIOS', X(0), Y(-1.36))
  ctx.restore()
  furar(ctx)
  return c
}

function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number) {
  const linhas: string[] = []
  let atual = ''
  for (const palavra of texto.split(' ')) {
    const teste = atual ? `${atual} ${palavra}` : palavra
    if (ctx.measureText(teste).width > largura && atual) {
      linhas.push(atual)
      atual = palavra
    } else atual = teste
  }
  if (atual) linhas.push(atual)
  return linhas
}

// as cores do verso saem do fundo, pelos pares de contraste da marca:
// texto sempre 4,5:1 ou mais; o destaque (fios, retícula, número) é desenho
const VERSOS: Record<
  Tema['verso'],
  { fundo: string; tinta: string; apoio: string; destaque: string; reticula: string }
> = {
  verde: {
    fundo: COR.verde,
    tinta: COR.preto,
    apoio: COR.grafite,
    destaque: COR.preto,
    reticula: COR.preto,
  },
  preto: {
    fundo: COR.preto,
    tinta: COR.papel,
    apoio: COR.pastel,
    destaque: COR.verde,
    reticula: COR.verde,
  },
  pastel: {
    fundo: COR.pastel,
    tinta: COR.preto,
    apoio: COR.grafite,
    destaque: COR.preto,
    reticula: COR.preto,
  },
}

function fio(ctx: CanvasRenderingContext2D, y: number, cor: string, grossura: number) {
  ctx.fillStyle = cor
  ctx.fillRect(X(-0.78), y - grossura / 2, X(0.78) - X(-0.78), grossura)
}

// o verso é a ficha técnica: cabeçalho, nome, função, linhas da ficha, a
// frase à mão e, no pé, a retícula de serigrafia que fecha na faixa da marca
function verso(prova: Prova) {
  const { c, ctx } = tela()
  const { tema, ficha } = prova
  const cor = VERSOS[tema.verso]
  ctx.save()
  recortarImpressao(ctx, tema.recorte)
  ctx.fillStyle = cor.fundo
  ctx.fillRect(0, 0, LARGURA_PX, ALTURA_PX)
  // a retícula sobe do pé, cada vez mais rala, até a faixa da marca
  reticula(ctx, cor.reticula, 15, (_x, y) => Math.min(1, Math.max(0, (y - 0.62) * 3.6)))
  ctx.fillStyle = cor.destaque
  ctx.fillRect(0, Y(-1.18), LARGURA_PX, ALTURA_PX - Y(-1.18))

  const x = X(-0.78)
  const direita = X(0.78)
  ctx.textBaseline = 'alphabetic'

  // o cabeçalho: de quem é a ficha e qual prova
  ctx.font = '38px "Bebas Neue"'
  ctx.letterSpacing = '6px'
  ctx.fillStyle = cor.tinta
  ctx.textAlign = 'left'
  ctx.fillText('ELENCO LEOVOX', x, Y(1.0))
  ctx.letterSpacing = '0px'
  fio(ctx, Y(0.93), cor.destaque, 7)

  // o nome
  let y = Y(0.93) + 118
  ctx.font = '112px Anton'
  ctx.fillStyle = cor.tinta
  for (const linha of quebrar(ctx, ficha.nome.toUpperCase(), direita - x)) {
    ctx.fillText(linha, x, y)
    y += 106
  }
  y -= 40
  ctx.font = '600 32px Montserrat'
  ctx.fillStyle = cor.apoio
  ctx.fillText(ficha.funcao, x, y)
  y += 30
  fio(ctx, y, cor.destaque, 3)
  y += 58

  // as linhas da ficha
  ctx.font = '42px "Bebas Neue"'
  ctx.letterSpacing = '2px'
  for (const linha of ficha.linhas) {
    ctx.fillStyle = cor.tinta
    ctx.fillText(`+ ${linha.toUpperCase()}`, x, y)
    y += 50
  }
  if (ficha.base) {
    ctx.font = '34px "Bebas Neue"'
    ctx.fillStyle = cor.apoio
    ctx.fillText(ficha.base.toUpperCase(), x, y)
  }
  ctx.letterSpacing = '0px'

  // a frase, à mão, acima da retícula
  ctx.save()
  ctx.translate(x, Math.max(Y(-0.3), y + 40))
  ctx.rotate(-0.04)
  ctx.font = '48px Schoolbell'
  ctx.fillStyle = cor.tinta
  quebrar(ctx, ficha.frase, direita - x).forEach((l, i) => ctx.fillText(l, 0, i * 52))
  ctx.restore()

  // a faixa da marca, no pé: Leovox Studios vazado na cor do fundo
  ctx.font = '46px "Bebas Neue"'
  ctx.letterSpacing = '12px'
  ctx.textAlign = 'center'
  ctx.fillStyle = cor.fundo
  ctx.fillText('LEOVOX STUDIOS', X(0) + 6, Y(-1.36))
  ctx.textAlign = 'left'
  ctx.letterSpacing = '0px'
  ctx.restore()
  furar(ctx)
  return c
}

/** As duas faces impressas de um porta-card. */
export async function pintar(prova: Prova) {
  const arte = await preparar(prova)
  return { frente: frente(prova, arte), verso: verso(prova) }
}

/**
 * A miniatura do varal: a frente impressa dentro da chapa de acrílico, com
 * a quina e um fio de reflexo. Pintada no tamanho do canvas que recebe (o
 * preto e branco fica com o CSS: a cor só aparece no card aberto).
 */
export async function miniatura(prova: Prova, alvo: HTMLCanvasElement) {
  const arte = await preparar(prova)
  const impressa = frente(prova, arte)
  const ctx = alvo.getContext('2d')
  if (!ctx) return
  const k = alvo.width / LARGURA_PX
  ctx.clearRect(0, 0, alvo.width, alvo.height)
  ctx.save()
  ctx.scale(k, k)
  const chapa = caminho(prova.tema.recorte)
  const furo = new Path2D()
  furo.arc(X(0), Y(CARD.furoY), CARD.furoRaio * S, 0, Math.PI * 2)
  // o acrílico: quase transparente, com a quina acesa
  ctx.save()
  ctx.clip(chapa)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.fillRect(0, 0, LARGURA_PX, ALTURA_PX)
  ctx.drawImage(impressa, 0, 0)
  // o reflexo: uma faixa de borda dura na diagonal
  ctx.globalAlpha = 0.32
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.moveTo(X(0.32), Y(1.5))
  ctx.lineTo(X(0.52), Y(1.5))
  ctx.lineTo(X(0.02), Y(-1.5))
  ctx.lineTo(X(-0.18), Y(-1.5))
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.restore()
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fill(furo)
  ctx.restore()
  ctx.lineWidth = 7
  ctx.strokeStyle = 'rgba(34, 34, 34, 0.55)'
  ctx.stroke(chapa)
  ctx.stroke(furo)
  ctx.restore()
}
