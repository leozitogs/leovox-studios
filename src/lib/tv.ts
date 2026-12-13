// A TV de tubo vive no canvas persistente; o retrato do fundador vive no
// DOM da cena Sobre. Este módulo é a ponte entre os dois, como o do
// megafone: a cena diz onde a TV fica (a âncora) e onde está a mão; o
// canvas lê isso a cada quadro.

import { useSyncExternalStore } from 'react'

type Estado = {
  /** o retrato está chegando: hora de baixar e montar o 3D */
  readonly perto: boolean
  /** o retrato está à mostra: o canvas renderiza */
  readonly ativo: boolean
  /** o modelo está desenhado na tela */
  readonly pronto: boolean
  /** sem WebGL ou com falha no 3D, entra a imagem parada */
  readonly plano: boolean
  /** a foto da tela está em cor (o toque troca) */
  readonly colorido: boolean
}

let estado: Estado = { perto: false, ativo: false, pronto: false, plano: false, colorido: false }
const ouvintes = new Set<() => void>()

export function mudarTv(parcial: Partial<Estado>): void {
  const novo = { ...estado, ...parcial }
  const igual = (Object.keys(novo) as (keyof Estado)[]).every((k) => novo[k] === estado[k])
  if (igual) return
  estado = novo
  ouvintes.forEach((f) => f())
}

/** A TV 3D está na tela e responde: sem isso, toque e teclado não fazem nada. */
export function tvViva(): boolean {
  return estado.pronto && !estado.plano
}

export function useTv(): Estado {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => estado,
  )
}

/** O que muda a cada quadro não passa pelo React. */
export const controle = {
  ancora: null as HTMLElement | null,
  /** cursor em px da janela; null quando não há cursor */
  x: null as number | null,
  y: null as number | null,
  /** quanto a mão já girou a TV, em radianos */
  giroX: 0,
  giroY: 0,
  arrastando: false,
  /** o giro que fica: clique no gabinete ou as setas viram a TV */
  passo: 0,
  /** o último toque ainda não lido pelo canvas, em px da janela; null no
   *  centro da tela (Enter e espaço) */
  toque: undefined as { x: number; y: number } | null | undefined,
}

/** Um toque: na tela, a onda de cor; no gabinete, a TV vira. */
export function tocarTv(ponto: { x: number; y: number } | null): void {
  // antes do 3D na tela não há onda: o toque não fica guardado pra depois
  if (!tvViva()) return
  controle.toque = ponto
}

const PASSO = 0.3
const PASSO_MAX = 0.9

/** Clique ou Enter: mostra o lado dos stickers e volta. */
export function virarTv(): void {
  controle.passo = controle.passo === 0 ? 0.6 : 0
}

/** As setas do teclado: um passo pra cada lado, com teto. */
export function passoTv(lado: -1 | 1): void {
  const novo = Math.round((controle.passo + lado * PASSO) * 10) / 10
  controle.passo = Math.max(-PASSO_MAX, Math.min(PASSO_MAX, novo))
}
