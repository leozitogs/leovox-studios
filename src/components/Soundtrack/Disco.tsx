// O ícone do som: um disco de vinil com braço de toca-discos, na linha dos
// dois desenhos do PO (o disco com braço e o disco com a faixa ondulada).
// Desligado, o braço fica fora do disco e o selo é papel. Ao ligar, o braço
// desce até o disco, o disco acelera até 33⅓ rpm e o selo fica verde
// chapado. Ao desligar, o disco perde velocidade até parar e o braço volta.
// A faixa ondulada é o que deixa o giro legível (um disco liso girando
// parece parado). O giro e o braço são gesto de elemento em tempo real
// (GSAP), nunca ligados ao scroll. Com reduced motion, os estados trocam
// sem giro.

import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'

// o centro do disco e o pivô do braço, no viewBox 0 0 64 64
const CENTRO = '29 35'
const PIVO = '55 9'
/** o braço fora do disco, em graus */
const BRACO_FORA = -20
/** uma volta a 33⅓ rpm */
const VOLTA_S = 1.8

export function Disco({ tocando, calmo }: { tocando: boolean; calmo: boolean }) {
  const discoRef = useRef<SVGGElement>(null)
  const bracoRef = useRef<SVGGElement>(null)
  const giro = useRef<gsap.core.Tween | null>(null)
  // a mudança de velocidade do prato, guardada para ser cancelada na troca
  const velocidade = useRef<gsap.core.Tween | null>(null)
  const primeira = useRef(true)

  useEffect(() => {
    const disco = discoRef.current
    const braco = bracoRef.current
    if (!disco || !braco) return
    giro.current = gsap.to(disco, {
      rotation: 360,
      svgOrigin: CENTRO,
      duration: VOLTA_S,
      ease: 'none',
      repeat: -1,
      paused: true,
    })
    gsap.set(braco, { rotation: BRACO_FORA, svgOrigin: PIVO })
    return () => {
      velocidade.current?.kill()
      giro.current?.kill()
      gsap.killTweensOf(braco)
    }
  }, [])

  useEffect(() => {
    const disco = discoRef.current
    const braco = bracoRef.current
    const g = giro.current
    if (!disco || !braco || !g) return
    // o primeiro estado é o de partida: nada a animar
    if (primeira.current) {
      primeira.current = false
      if (!tocando) return
    }
    gsap.killTweensOf(braco)
    velocidade.current?.kill()
    velocidade.current = null

    if (calmo) {
      g.pause()
      gsap.set(braco, { rotation: tocando ? 0 : BRACO_FORA, svgOrigin: PIVO })
      return
    }

    if (tocando) {
      // o braço desce, encosta e o prato pega velocidade
      gsap.to(braco, { rotation: 0, svgOrigin: PIVO, duration: 0.45, ease: 'power2.inOut' })
      g.timeScale(0.001).play()
      velocidade.current = gsap.to(g, {
        timeScale: 1,
        duration: 1.1,
        delay: 0.3,
        ease: 'power2.in',
      })
    } else {
      // o prato perde força até parar; o braço sobe logo no começo
      velocidade.current = gsap.to(g, {
        timeScale: 0.001,
        duration: 1.3,
        ease: 'power2.out',
        onComplete: () => {
          g.pause()
        },
      })
      gsap.to(braco, {
        rotation: BRACO_FORA,
        svgOrigin: PIVO,
        duration: 0.5,
        delay: 0.1,
        ease: 'power2.inOut',
      })
    }
  }, [tocando, calmo])

  return (
    <svg className="disco" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <g ref={discoRef}>
        <circle className="disco-vinil" cx="29" cy="35" r="23" />
        <circle className="disco-sulco" cx="29" cy="35" r="19.5" />
        <circle className="disco-sulco" cx="29" cy="35" r="16" />
        {/* a faixa ondulada, desenhada à mão: luz no vinil */}
        <path
          className="disco-faixa"
          d="M12.6 27.4c1.6-3.4 3.4-5.2 6-6.9 1.4 1.2 1.1 2.7 2.8 3.2 1.4.4 2.3-1.3 3.9-.9 1.1.3.8 2.1 1.9 2.6-1.8 1-3.3.4-4.8 1.6-1.2 1-.6 2.6-2.1 3.3-1.6.7-2.4-.9-4-.4-1.3.4-1.3 2-2.6 2.2-.9-1.6-1.6-3.2-1.1-4.7z"
        />
        <path
          className="disco-faixa"
          d="M45.6 43c-1.5 3.1-3.3 5-5.6 6.5-.9-1.3-.6-2.6-2-3-1.3-.4-2.1 1-3.5.7-.9-.3-.8-1.8-1.7-2.3 1.7-.9 3-.4 4.3-1.5 1.1-.9.6-2.3 1.9-3 1.5-.6 2.2.8 3.6.4 1.2-.4 1.2-1.8 2.3-2 .8 1.4 1.3 2.9.7 4.2z"
        />
        <circle className="disco-selo" cx="29" cy="35" r="7.5" />
        <circle className="disco-furo" cx="29" cy="35" r="1.7" />
      </g>
      <g ref={bracoRef} className="disco-braco">
        <path className="disco-braco-borda" d="M55 9 L55 33 L48.5 43" />
        <path className="disco-braco-haste" d="M55 9 L55 33 L48.5 43" />
        <rect
          className="disco-agulha"
          x="44.2"
          y="41.6"
          width="6.4"
          height="8.4"
          rx="1.2"
          transform="rotate(34 47.4 45.8)"
        />
        <circle className="disco-pivo" cx="55" cy="9" r="4" />
      </g>
    </svg>
  )
}
