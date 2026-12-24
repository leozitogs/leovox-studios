import { ehCelular } from '../hooks/useCelular'

/** A arte do selo do vinil; no celular ela aparece com menos de 640 px. */
export const ARTE_SELO = ehCelular()
  ? '/textures/selo-disco-celular.webp'
  : '/textures/selo-disco.webp'
