import { useSyncExternalStore } from 'react'

export const CELULAR = '(max-width: 767px)'

export const ehCelular = () => window.matchMedia(CELULAR).matches

const ouvir = (avisar: () => void) => {
  const mq = window.matchMedia(CELULAR)
  mq.addEventListener('change', avisar)
  return () => mq.removeEventListener('change', avisar)
}

/** Tela de celular, refeito quando a janela muda. */
export const useCelular = () => useSyncExternalStore(ouvir, ehCelular)
