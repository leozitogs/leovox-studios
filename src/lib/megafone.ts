// O megafone vive no canvas persistente; a cena Contato vive no DOM. Este
// módulo é a ponte entre os dois, sem que um importe o outro: a cena diz
// onde a boca do megafone fica (a âncora), onde está a mão e quando ele
// grita; o canvas lê isso a cada quadro.

import { useSyncExternalStore } from 'react'

/** Largura da âncora em px da arte de referência (735 x 413). */
export const ANCORA = 300
/** Do centro da boca até o eixo do giro, no meio da corneta (px da arte, y pra cima). */
export const EIXO_DO_GIRO = { x: 100, y: -70 } as const

type Estado = {
  /** a cena está chegando: hora de baixar e montar o 3D */
  readonly perto: boolean
  /** a cena está à mostra: o canvas renderiza */
  readonly ativo: boolean
  /** o modelo está desenhado na tela */
  readonly pronto: boolean
  /** sem WebGL ou com falha no 3D, entra a imagem parada */
  readonly plano: boolean
}

let estado: Estado = { perto: false, ativo: false, pronto: false, plano: false }
const ouvintes = new Set<() => void>()

export function mudarMegafone(parcial: Partial<Estado>): void {
  const novo = { ...estado, ...parcial }
  const igual = (Object.keys(novo) as (keyof Estado)[]).every((k) => novo[k] === estado[k])
  if (igual) return
  estado = novo
  ouvintes.forEach((f) => f())
}

/** Chama quando o modelo já estiver na tela; devolve o cancelamento. */
export function quandoPronto(f: () => void): () => void {
  const olhar = () => {
    if (!estado.pronto) return
    ouvintes.delete(olhar)
    f()
  }
  ouvintes.add(olhar)
  olhar()
  return () => ouvintes.delete(olhar)
}

export function useMegafone(): Estado {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => estado,
  )
}

/** O que muda a cada quadro não passa pelo React. */
export const mao = {
  ancora: null as HTMLElement | null,
  /** cursor em px da janela; null quando não há cursor */
  x: null as number | null,
  y: null as number | null,
  /** quanto a mão já girou o megafone, em radianos */
  giroX: 0,
  giroY: 0,
  arrastando: false,
  /** performance.now() do último grito */
  grito: -Infinity,
}

const limitar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** O quanto a boca se volta pro cursor: curto e com teto, nunca um giro livre. */
export function mira(distancia: number, vao: number, teto: number): number {
  return limitar(distancia / Math.max(1, vao), -1, 1) * teto
}

/** Arrasto com elástico: anda livre no começo e endurece perto do limite. */
export function elastico(valor: number, limite: number): number {
  return limite * Math.tanh(valor / limite)
}

/** Escala do raio depois do grito (s): some, estoura e assenta em 1. */
export function golpe(t: number): number {
  if (t < 0 || t > 0.6) return 1
  if (t < 0.07) return 0.001
  return 1 + 0.34 * Math.exp(-9 * (t - 0.07)) * Math.cos(26 * (t - 0.07))
}

/** Tremor do corpo depois do grito (s), de -1 a 1, morrendo sozinho. */
export function tremor(t: number): number {
  return t < 0 || t > 1.2 ? 0 : Math.exp(-5 * t) * Math.sin(44 * t)
}

/** Quanto do balanço solto ainda resta, tantos segundos depois do grito. Morre
 *  em menos de 5s: movimento sem fim, ao lado do texto, cansa quem lê. */
export function folego(t: number): number {
  return t < 0 ? 0 : limitar((4.6 - t) / 1.6, 0, 1)
}

export type Mola = { x: number; v: number }

/** Mola amortecida, em passos curtos pra não explodir em quadro longo. */
export function molar(m: Mola, alvo: number, rigidez: number, atrito: number, dt: number): Mola {
  let { x, v } = m
  const passos = Math.max(1, Math.ceil(dt / (1 / 120)))
  const h = dt / passos
  for (let i = 0; i < passos; i += 1) {
    v += ((alvo - x) * rigidez - v * atrito) * h
    x += v * h
  }
  return { x, v }
}
