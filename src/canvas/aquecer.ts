// Adianta o download do 3D: o pacote do canvas e, na ordem em que aparecem
// no filme, a TV do retrato e o megafone. Na chegada já está tudo aqui.

import { useLoader } from '@react-three/fiber'
import { TextureLoader } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ARTES_MEGAFONE, ARTES_TV, MODELO_MEGAFONE, MODELO_TV } from './artes'

/** Baixa os arquivos pro cache do navegador; diz se vieram todos. */
async function baixou(arquivos: readonly string[]): Promise<boolean> {
  try {
    await Promise.all(
      arquivos.map(async (arquivo) => {
        const r = await fetch(arquivo)
        if (!r.ok) throw new Error(arquivo)
        await r.arrayBuffer()
      }),
    )
    return true
  } catch {
    return false
  }
}

/**
 * O `preload` guarda o erro pra sempre: uma queda de rede aqui deixaria a
 * cena sem 3D até recarregar a página. Por isso ele só recebe o que já
 * chegou; o que falhou, a cena baixa na hora dela.
 */
export async function aquecer(): Promise<void> {
  void import('./Cena3D').catch(() => {})
  const artesTv = Object.values(ARTES_TV)
  const artesMegafone = Object.values(ARTES_MEGAFONE)
  await Promise.all([
    baixou([MODELO_TV]).then((ok) => ok && useLoader.preload(GLTFLoader, MODELO_TV)),
    baixou(artesTv).then((ok) => ok && useLoader.preload(TextureLoader, artesTv)),
    baixou([MODELO_MEGAFONE]).then((ok) => ok && useLoader.preload(GLTFLoader, MODELO_MEGAFONE)),
    baixou(artesMegafone).then((ok) => ok && useLoader.preload(TextureLoader, artesMegafone)),
  ])
}
