import { useSyncExternalStore } from 'react'
import { nitidez } from '../lib/ponto'

const ouvir = (avisar: () => void) => {
  window.addEventListener('resize', avisar)
  return () => window.removeEventListener('resize', avisar)
}

/** A densidade do canvas de tela cheia, refeita quando a janela muda. */
export function useNitidez(): number {
  return useSyncExternalStore(ouvir, () => nitidez())
}
