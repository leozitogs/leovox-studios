// A cordinha do porta-card, em Verlet puro (sem Three: testável no Node).
//
// O card é uma chapa rígida de dois pontos: H, o furo, e B, o meio da borda
// de baixo. A cordinha é uma alça fechada por um fecho no topo: desce pela
// frente da chapa, atravessa o furo (o ponto do meio da corda É o furo) e
// sobe por trás. Fora do furo, cada ponto da corda colide com a chapa e fica
// do lado de onde veio: a corda nunca atravessa o acrílico, só o furo.
// O giro em torno do eixo vertical (virar o card) é uma mola à parte.
//
// O card pesa muito mais que a corda, e a corda não estica: cada gomo fica
// preso ao fecho por uma amarra de alcance máximo (a distância ao longo da
// corda). Sem a amarra, o peso do card estica o Verlet e ele quica como mola.

export type V3 = [number, number, number]

/** As medidas do card, no espaço do mundo (1 unidade ~ 3,5 cm). */
export const CARD = {
  largura: 2,
  altura: 3,
  espessura: 0.08,
  /** o centro do furo, medido do centro do card pra cima */
  furoY: 1.3,
  furoRaio: 0.1,
} as const

export type Opcoes = {
  /** pontos por perna da alça */
  readonly gomos: number
  /** comprimento de cada perna */
  readonly perna: number
  /** meia distância entre as duas pontas presas no fecho */
  readonly fecho: number
  /** raio da corda (colisão com a chapa) */
  readonly raio: number
}

export const PADRAO: Opcoes = { gomos: 20, perna: 3, fecho: 0.42, raio: 0.04 }

export type Pendurado = {
  readonly op: Opcoes
  /** a alça: 2 * gomos + 1 pontos; o do meio é sempre o furo */
  p: V3[]
  q: V3[]
  /** o meio da borda de baixo do card */
  b: V3
  bq: V3
  /** o giro do card em torno do eixo vertical, em radianos */
  giro: number
  giroV: number
  giroAlvo: number
  /** o fecho, onde a mão segura a alça */
  ancora: V3
}

const GRAVIDADE = -22
/** massa inversa do card frente a um gomo da corda (1): o card pesa mais */
const LEVE_CARD = 0.04
/** o ar segura o balanço: perde cerca de metade da velocidade por segundo */
const AMORTECE = 0.9945
/** o atrito do furo na corda: o card para de balançar em volta dele */
const ATRITO_FURO = 0.982
/** do furo até a borda de baixo */
export const FURO_BASE = CARD.altura / 2 + CARD.furoY

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const soma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const vez = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const ponto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cruz = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const tamanho = (a: V3) => Math.hypot(a[0], a[1], a[2])
const unidade = (a: V3): V3 => {
  const t = tamanho(a) || 1
  return [a[0] / t, a[1] / t, a[2] / t]
}

/** O card pendurado em repouso, com o centro na origem. */
export function pendurar(op: Opcoes = PADRAO): Pendurado {
  const furo: V3 = [0, CARD.furoY, 0]
  const ancora: V3 = [0, CARD.furoY + Math.sqrt(op.perna ** 2 - op.fecho ** 2) * 0.995, 0]
  const p: V3[] = []
  for (let i = 0; i <= op.gomos * 2; i++) {
    const t = i <= op.gomos ? i / op.gomos : (op.gomos * 2 - i) / op.gomos
    const lado = i <= op.gomos ? -1 : 1
    const z = i === op.gomos ? 0 : (i < op.gomos ? 1 : -1) * (CARD.espessura / 2 + op.raio)
    p.push([lado * op.fecho * (1 - t), ancora[1] + (furo[1] - ancora[1]) * t, t > 0.75 ? z : 0])
  }
  const b: V3 = [0, -CARD.altura / 2, 0]
  return {
    op,
    p,
    q: p.map((v) => [...v] as V3),
    b,
    bq: [...b] as V3,
    giro: 0,
    giroV: 0,
    giroAlvo: 0,
    ancora,
  }
}

/** O referencial do card: centro, direita, cima e normal (a frente). */
export function referencial(s: Pendurado) {
  const furo = s.p[s.op.gomos]!
  const cima = unidade(sub(furo, s.b))
  const normal0: V3 = [Math.sin(s.giro), 0, Math.cos(s.giro)]
  let direita = cruz(cima, normal0)
  // o card deitado de lado (cima paralelo à normal): mantém o x do mundo
  direita = tamanho(direita) < 1e-4 ? [1, 0, 0] : unidade(direita)
  const normal = cruz(direita, cima)
  const centro = soma(s.b, vez(cima, CARD.altura / 2))
  return { centro, direita, cima, normal, furo }
}

// distância: corrige os dois pontos na proporção da massa inversa
function distancia(a: V3, b: V3, alvo: number, wa: number, wb: number) {
  const d = sub(b, a)
  const t = tamanho(d)
  if (t < 1e-9 || wa + wb === 0) return
  const k = (t - alvo) / t / (wa + wb)
  a[0] += d[0] * k * wa
  a[1] += d[1] * k * wa
  a[2] += d[2] * k * wa
  b[0] -= d[0] * k * wb
  b[1] -= d[1] * k * wb
  b[2] -= d[2] * k * wb
}

// a corda não entra na chapa: cada perna fica do seu lado perto do furo e,
// longe dele, do lado em que já está
function colidir(s: Pendurado, reage = true) {
  const { centro, direita, cima, normal } = referencial(s)
  const { gomos, raio } = s.op
  const meiaL = CARD.largura / 2 + raio
  const meiaA = CARD.altura / 2 + raio
  const meiaE = CARD.espessura / 2 + raio
  for (let i = 1; i < gomos * 2; i++) {
    if (i === gomos) continue
    const v = s.p[i]!
    const rel = sub(v, centro)
    const x = ponto(rel, direita)
    const y = ponto(rel, cima)
    const z = ponto(rel, normal)
    if (Math.abs(x) >= meiaL || Math.abs(y) >= meiaA || Math.abs(z) >= meiaE) continue
    const dFuro = Math.hypot(x, y - CARD.furoY)
    // dentro do furo a corda passa
    if (dFuro < CARD.furoRaio - raio * 0.5) continue
    const perna = i < gomos ? 1 : -1
    const lado = dFuro < 0.45 ? perna : Math.sign(z) || perna
    // ação e reação: a corda sai da chapa e a chapa recua na mesma medida
    // (pesada, recua pouco). Sem a reação, a perna da frente arrasta o furo
    // pra frente, a chapa inclina e empurra a corda de novo: o card dispara
    const fundo = lado * meiaE - z
    const corda = reage ? 1 / (1 + LEVE_CARD) : 1
    const chapa = reage ? LEVE_CARD / (1 + LEVE_CARD) : 0
    v[0] += normal[0] * fundo * corda
    v[1] += normal[1] * fundo * corda
    v[2] += normal[2] * fundo * corda
    // o recuo se divide entre o furo e a borda de baixo, pela alavanca
    const t = Math.min(1, Math.max(0, (y + CARD.altura / 2) / FURO_BASE))
    const furo = s.p[gomos]!
    for (const [alvo, parte] of [
      [furo, t],
      [s.b, 1 - t],
    ] as const) {
      alvo[0] -= normal[0] * fundo * chapa * parte
      alvo[1] -= normal[1] * fundo * chapa * parte
      alvo[2] -= normal[2] * fundo * chapa * parte
    }
  }
}

export type Pega = {
  /** pra onde a mão leva o ponto pego */
  readonly alvo: V3
  /** onde o card foi pego, ao longo do eixo: 0 no furo, 1 na borda de baixo */
  readonly t: number
}

export type Mao = {
  /** pra onde o fecho vai (a mão segura a alça) */
  readonly ancora?: V3
  /** a mão arrasta o card pelo ponto onde pegou */
  readonly puxa?: Pega | null
}

/** Onde fica, no eixo do card, um ponto pego a uma altura y do centro. */
export function alturaDaPega(y: number) {
  return Math.min(1, Math.max(0, (CARD.furoY - y) / FURO_BASE))
}

// a amarra: um gomo nunca fica mais longe do fecho do que a corda alcança
function amarrar(s: Pendurado, seg: number) {
  const { gomos } = s.op
  const a = s.p[0]!
  const z = s.p[gomos * 2]!
  for (let i = 1; i <= gomos; i++) {
    for (const [v, ponta] of [
      [s.p[i]!, a],
      [s.p[gomos * 2 - i]!, z],
    ] as const) {
      const d = sub(v, ponta)
      const t = tamanho(d)
      const max = i * seg
      if (t <= max) continue
      const k = max / t
      v[0] = ponta[0] + d[0] * k
      v[1] = ponta[1] + d[1] * k
      v[2] = ponta[2] + d[2] * k
    }
  }
}

/** Um passo da simulação. dt em segundos (cortado em subpassos). */
export function passo(s: Pendurado, dt: number, mao: Mao = {}): Pendurado {
  const sub_ = Math.min(4, Math.max(1, Math.ceil(dt / (1 / 120))))
  const h = Math.min(dt, 1 / 20) / sub_
  if (mao.ancora) s.ancora = mao.ancora
  const { gomos, perna, fecho } = s.op
  const seg = perna / gomos
  for (let k = 0; k < sub_; k++) {
    // inércia e gravidade (o furo carrega o peso do card, junto com B)
    const integra = (v: V3, w: V3) => {
      const vx = (v[0] - w[0]) * AMORTECE
      const vy = (v[1] - w[1]) * AMORTECE
      const vz = (v[2] - w[2]) * AMORTECE
      w[0] = v[0]
      w[1] = v[1]
      w[2] = v[2]
      v[0] += vx
      v[1] += vy + GRAVIDADE * h * h
      v[2] += vz
    }
    for (let i = 1; i < gomos * 2; i++) integra(s.p[i]!, s.q[i]!)
    integra(s.b, s.bq)
    {
      const furo = s.p[gomos]!
      const fq = s.q[gomos]!
      for (let e = 0; e < 3; e++) {
        const rel = s.b[e]! - s.bq[e]! - (furo[e]! - fq[e]!)
        s.bq[e]! += rel * (1 - ATRITO_FURO)
      }
    }
    if (mao.puxa) {
      // a mão é uma mola firme no ponto pego: o furo e a borda dividem o
      // puxão pela alavanca, e o card gira em volta da mão
      const { alvo, t } = mao.puxa
      const furo = s.p[gomos]!
      const k_ = Math.min(1, 10 * h)
      const d = sub(alvo, soma(furo, vez(sub(s.b, furo), t)))
      for (const [v, parte] of [
        [furo, 1 - t],
        [s.b, t],
      ] as const) {
        v[0] += d[0] * k_ * parte
        v[1] += d[1] * k_ * parte
        v[2] += d[2] * k_ * parte
      }
    }
    // a mola do giro (antes da colisão, que usa o giro novo): passa um
    // pouco do alvo e volta, como o acrílico de verdade
    s.giroV += (38 * (s.giroAlvo - s.giro) - 7.5 * s.giroV) * h
    s.giro += s.giroV * h
    for (let it = 0; it < 16; it++) {
      const a = s.p[0]!
      const z = s.p[gomos * 2]!
      a[0] = s.ancora[0] - fecho
      a[1] = s.ancora[1]
      a[2] = s.ancora[2]
      z[0] = s.ancora[0] + fecho
      z[1] = s.ancora[1]
      z[2] = s.ancora[2]
      // alterna o sentido a cada volta: sem isso a correção puxa pra um lado
      for (let j = 0; j < gomos * 2; j++) {
        const i = it % 2 === 0 ? j : gomos * 2 - 1 - j
        const wa = i === 0 ? 0 : i === gomos ? LEVE_CARD : 1
        const wb = i + 1 === gomos * 2 ? 0 : i + 1 === gomos ? LEVE_CARD : 1
        distancia(s.p[i]!, s.p[i + 1]!, seg, wa, wb)
      }
      // a chapa é rígida: o furo e a borda de baixo
      distancia(s.p[gomos]!, s.b, FURO_BASE, LEVE_CARD, LEVE_CARD)
      colidir(s)
      amarrar(s, seg)
    }
    // a corda não estica e a chapa não deforma: o furo fica onde a amarra
    // deixou e a borda de baixo acompanha
    distancia(s.p[gomos]!, s.b, FURO_BASE, 0, 1)
    // a última palavra é da chapa: nenhum gomo termina o passo dentro dela
    colidir(s, false)
  }
  return s
}

/** Vira o card meia volta (frente e verso). */
export function virar(s: Pendurado, verso: boolean) {
  s.giroAlvo = verso ? Math.PI : 0
}

/** Pula a mola do giro (menos movimento): o card já fica no lado pedido. */
export function assentarGiro(s: Pendurado) {
  s.giro = s.giroAlvo
  s.giroV = 0
}

/** Reamostra a corda em passos iguais: as bolinhas da corrente. */
export function amostrar(pontos: readonly V3[], espaco: number): V3[] {
  const fora: V3[] = [pontos[0]!]
  let sobra = 0
  for (let i = 0; i < pontos.length - 1; i++) {
    const a = pontos[i]!
    const b = pontos[i + 1]!
    const d = tamanho(sub(b, a))
    let t = espaco - sobra
    while (t <= d) {
      fora.push(soma(a, vez(sub(b, a), t / d)))
      t += espaco
    }
    sobra = d - (t - espaco)
  }
  return fora
}

/** O quanto um ponto da corda está dentro da chapa (0 se fora): pra teste. */
export function penetracao(s: Pendurado, v: V3) {
  const { centro, direita, cima, normal } = referencial(s)
  const rel = sub(v, centro)
  const x = ponto(rel, direita)
  const y = ponto(rel, cima)
  const z = ponto(rel, normal)
  if (Math.hypot(x, y - CARD.furoY) < CARD.furoRaio) return 0
  if (Math.abs(x) >= CARD.largura / 2 || Math.abs(y) >= CARD.altura / 2) return 0
  return Math.max(0, CARD.espessura / 2 - Math.abs(z))
}
