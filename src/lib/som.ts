// A escolha de quem entra: som e movimento andam juntos. Ligou a trilha, as
// animações em laço rodam; desligou, elas param (é o jeito de pausar que a
// WCAG 2.2.2 pede). Quem dá a escolha é a cena "Solta o som?", e depois
// dela o disco do canto.

import { useSyncExternalStore } from 'react'

/** O disco do canto na abertura: fora (a cena ainda está com ele), disco (o
 *  vinil que voou já é ele, sem papel), chegando (o papel cresce em volta) e
 *  pronto. */
export type Pouso = 'fora' | 'disco' | 'chegando' | 'pronto'

type Trilha = { liga: () => void; desliga: () => void }

let movimento = true
let pouso: Pouso = 'pronto'
let trilha: Trilha | null = null
const ouvintes = new Set<() => void>()
const avisa = () => ouvintes.forEach((f) => f())

export function aoMudar(f: () => void) {
  ouvintes.add(f)
  return () => {
    ouvintes.delete(f)
  }
}

export const temMovimento = () => movimento

export function mudaMovimento(m: boolean) {
  if (m === movimento) return
  movimento = m
  querem.forEach((v) => (m ? toca(v) : v.pause()))
  avisa()
}

// ---------- os vídeos em laço ----------
const querem = new Set<HTMLVideoElement>()
const toca = (v: HTMLVideoElement) => {
  // autoplay bloqueado: o pôster segura a cena
  void v.play().catch(() => {})
}

/** O WebKit às vezes pausa o vídeo na volta do laço: se ninguém pediu a
 *  pausa e ela caiu na emenda, ele segue. */
const naEmenda = (ev: Event) => {
  const v = ev.currentTarget as HTMLVideoElement
  if (!movimento || !querem.has(v)) return
  if (v.currentTime < 0.3 || v.duration - v.currentTime < 0.3) toca(v)
}

/** Pede o laço: ele roda agora ou quando o movimento voltar. */
export function tocaLaco(v: HTMLVideoElement) {
  querem.add(v)
  v.addEventListener('pause', naEmenda)
  if (movimento && v.paused) toca(v)
}

export function paraLaco(v: HTMLVideoElement) {
  querem.delete(v)
  if (!v.paused) v.pause()
}

// ---------- a trilha ----------
export function registraTrilha(t: Trilha) {
  trilha = t
  return () => {
    if (trilha === t) trilha = null
  }
}

/** Chamar dentro do clique: o navegador só libera som num gesto. */
export function escolheSom(com: boolean) {
  mudaMovimento(com)
  if (com) trilha?.liga()
  else trilha?.desliga()
}

/** O que a trilha está fazendo, pra quem mostra o botão dela. */
type Estado = { readonly tocando: boolean; readonly falhou: boolean }
let estado: Estado = { tocando: false, falhou: false }

export function contaTrilha(tocando: boolean, falhou: boolean) {
  if (estado.tocando === tocando && estado.falhou === falhou) return
  estado = { tocando, falhou }
  avisa()
}

export const useTrilha = () => useSyncExternalStore(aoMudar, () => estado)

// ---------- o disco do canto ----------
export function mudaPouso(p: Pouso) {
  if (p === pouso) return
  pouso = p
  avisa()
}

export const usePouso = () => useSyncExternalStore(aoMudar, () => pouso)
