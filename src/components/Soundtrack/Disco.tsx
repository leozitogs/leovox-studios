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
import type { Pouso } from '../../lib/som'
import { FAIXAS } from './faixas'

// o centro do disco e o pivô do braço, no viewBox 0 0 64 64
const CENTRO = `${(29 / 64) * 100}% ${(35 / 64) * 100}%`
const PIVO = '55 9'
/** o braço fora do disco, em graus */
const BRACO_FORA = -20
/** uma volta a 33⅓ rpm */
const VOLTA_S = 1.8

interface DiscoProps {
  tocando: boolean
  calmo: boolean
  pouso: Pouso
}

export function Disco({ tocando, calmo, pouso }: DiscoProps) {
  const discoRef = useRef<HTMLSpanElement>(null)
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
      transformOrigin: CENTRO,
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
    const g = giro.current
    if (!g) return
    // o primeiro estado é o de partida: nada a animar
    if (primeira.current) {
      primeira.current = false
      if (!tocando) return
    }
    velocidade.current?.kill()
    velocidade.current = null

    if (calmo) {
      g.pause()
      return
    }

    if (tocando) {
      // o braço encosta e o prato pega velocidade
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
    }
  }, [tocando, calmo])

  // o braço: na abertura ele espera o disco 3D pousar e brota do pivô
  const escondido = useRef(pouso !== 'pronto')
  useEffect(() => {
    const braco = bracoRef.current
    if (!braco) return
    gsap.killTweensOf(braco)
    if (pouso !== 'pronto') {
      escondido.current = true
      gsap.set(braco, { rotation: BRACO_FORA, scale: 0, svgOrigin: PIVO })
      return
    }
    const rotation = tocando ? 0 : BRACO_FORA
    if (calmo) {
      gsap.set(braco, { rotation, scale: 1, svgOrigin: PIVO })
      return
    }
    const brota = escondido.current ? 0.26 : 0
    escondido.current = false
    if (brota) gsap.to(braco, { scale: 1, svgOrigin: PIVO, duration: brota, ease: 'back.out(2)' })
    gsap.to(braco, {
      rotation,
      svgOrigin: PIVO,
      duration: tocando ? 0.45 : 0.5,
      delay: tocando ? brota : 0.1,
      ease: 'power2.inOut',
      overwrite: false,
    })
  }, [tocando, calmo, pouso])

  return (
    // o prato gira numa camada só dele: girando dentro do desenho, o navegador
    // refazia o ícone inteiro a cada quadro, em todas as cenas
    <span className="disco" aria-hidden="true">
      <span ref={discoRef} className="disco-prato">
        <svg viewBox="0 0 64 64" focusable="false">
          <circle className="disco-vinil" cx="29" cy="35" r="23" />
          <circle className="disco-sulco" cx="29" cy="35" r="19.5" />
          <circle className="disco-sulco" cx="29" cy="35" r="16" />
          {/* a faixa ondulada, desenhada à mão: luz no vinil */}
          <path className="disco-faixa" d={FAIXAS[0]} />
          <path className="disco-faixa" d={FAIXAS[1]} />
          <circle className="disco-selo" cx="29" cy="35" r="7.5" />
          <circle className="disco-furo" cx="29" cy="35" r="1.7" />
        </svg>
      </span>
      <svg viewBox="0 0 64 64" focusable="false">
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
    </span>
  )
}
