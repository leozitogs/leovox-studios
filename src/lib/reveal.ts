// Barramento da abertura: o loader dispara o reveal quando a tela
// oficial assenta; quem precisa reagir (entrada do hero, Lenis) escuta
// por aqui, sem acoplamento entre componentes.

export const REVEAL_EVENT = 'leovox:reveal'

/** Antes da subida: quem tem imagem pesada já se desenha, fora da tela. */
export const PREPARA_EVENT = 'leovox:prepara'

export function dispatchPrepara(): void {
  window.dispatchEvent(new CustomEvent(PREPARA_EVENT))
}

export function onPrepara(callback: () => void): () => void {
  window.addEventListener(PREPARA_EVENT, callback, { once: true })
  return () => window.removeEventListener(PREPARA_EVENT, callback)
}

export function dispatchReveal(): void {
  window.dispatchEvent(new CustomEvent(REVEAL_EVENT))
}

export function onReveal(callback: () => void): () => void {
  window.addEventListener(REVEAL_EVENT, callback, { once: true })
  return () => window.removeEventListener(REVEAL_EVENT, callback)
}
