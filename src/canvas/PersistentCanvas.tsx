import { lazy, Suspense, useEffect, useState } from 'react'
import { useMegafone, mudarMegafone } from '../lib/megafone'
import { mudarTv, useTv } from '../lib/tv'
import { hasWebGL } from '../lib/webgl'

const Cena3D = lazy(() => import('./Cena3D'))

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
    if (webgl) return
    mudarMegafone({ plano: true })
    mudarTv({ plano: true })
  }, [webgl])

  return (
    <div
      className="persistent-canvas"
      aria-hidden="true"
      data-webgl={webgl ? 'on' : 'off'}
      data-ativo={ativo}
    >
      {webgl && perto ? (
        <Suspense fallback={null}>
          <Cena3D ativo={ativo} />
        </Suspense>
      ) : null}
    </div>
  )
}
