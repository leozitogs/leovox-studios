import { lazy, Suspense, useEffect, useState } from 'react'
import { Seguro } from '../components/ErrorBoundary/Seguro'
import { useMegafone, mudarMegafone } from '../lib/megafone'
import { onReveal } from '../lib/reveal'
import { mudarTv, useTv } from '../lib/tv'
import { hasWebGL } from '../lib/webgl'

const Cena3D = lazy(() => import('./Cena3D'))

/** Quanto esperar depois da abertura, se ninguém rolar antes. */
const ESPERA_MS = 2500

// O 3D começa a baixar cedo, com o site já aberto e o navegador folgado:
// quem chega ao Contato rolando rápido (ou pelo menu) já encontra o modelo.
// Com economia de dados ligada, só baixa quando a cena se aproxima.
function aquecerCedo(): () => void {
  const rede = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (rede?.saveData) return () => {}
  let relogio = 0
  let feito = false
  const aquecer = () => {
    if (feito) return
    feito = true
    window.clearTimeout(relogio)
    window.removeEventListener('scroll', aquecer)
    // falhou aqui, a cena tenta de novo na hora dela
    const baixar = () =>
      void import('./aquecer').then(
        (m) => m.aquecer(),
        () => {},
      )
    if ('requestIdleCallback' in window) window.requestIdleCallback(baixar, { timeout: 2000 })
    else setTimeout(baixar, 200)
  }
  const soltar = onReveal(() => {
    relogio = window.setTimeout(aquecer, ESPERA_MS)
    window.addEventListener('scroll', aquecer, { passive: true })
  })
  return () => {
    feito = true
    soltar()
    window.clearTimeout(relogio)
    window.removeEventListener('scroll', aquecer)
  }
}

const semCanvas = () => {
  mudarMegafone({ plano: true })
  mudarTv({ plano: true })
}

// Canvas R3F único e fixo (Seção 2 do contexto).
// Vive fora do container de rotas do Barba e sobrevive às transições.
// O contêiner está sempre no DOM; o canvas nasce quando a primeira cena
// com 3D se aproxima e, dali em diante, não desmonta mais: fora de cena
// ele só para de renderizar.
// Sem WebGL, o canvas simplesmente não nasce e a cena mostra a imagem.
export function PersistentCanvas() {
  const [webgl] = useState(hasWebGL)
  const megafone = useMegafone()
  const tv = useTv()
  // um canvas só pros dois objetos: nasce quando o primeiro se aproxima e
  // desenha enquanto qualquer um estiver à mostra
  const perto = megafone.perto || tv.perto
  const ativo = megafone.ativo || tv.ativo

  useEffect(() => {
    if (!webgl) return semCanvas()
    return aquecerCedo()
  }, [webgl])

  return (
    <div
      className="persistent-canvas"
      aria-hidden="true"
      data-webgl={webgl ? 'on' : 'off'}
      data-ativo={ativo}
    >
      {webgl && perto ? (
        // o pacote do 3D pode não baixar (rede, ou aba aberta antes de uma
        // publicação nova): as cenas ficam com a imagem
        <Seguro aoCair={semCanvas}>
          <Suspense fallback={null}>
            <Cena3D ativo={ativo} />
          </Suspense>
        </Seguro>
      ) : null}
    </div>
  )
}
