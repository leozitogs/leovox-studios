// Cena 1 · Hero · A primeira tomada.
// Estado A: cena em movimento com microinterações.
// Estados B e C: sequência de scroll em useHeroScroll.ts. No disparo, a
// frase cai com o muro limpo. Quando ela assenta, a mão escreve o pixo por
// cima de DESENVOLVA. No fechamento, a cena vira uma foto presa ao papel.

import { useEffect, useRef, type RefObject } from 'react'
import { ehCelular } from '../../hooks/useCelular'
import { onPrepara, onReveal } from '../../lib/reveal'
import { tocaLaco } from '../../lib/som'
import { PautaPalco } from '../../components/Pauta'
import { GlobeHub } from './GlobeHub'
import { HeadlineGhost } from './HeadlineGhost'
import { PIXO_ALTURA, PIXO_CAMINHOS, PIXO_LARGURA, PIXO_TRACO } from './pixo'
import { useHeroScroll } from './useHeroScroll'
import { SEM_ALFA_NO_VIDEO, recortaMascote } from './mascoteSafari'
import './hero.css'

interface HeroProps {
  videoRef: RefObject<HTMLVideoElement | null>
}

// no celular o mascote aparece menor: vídeo em 720p e desenho em 1920 px,
// com menos da metade do trabalho pra abrir cada quadro
const ARTE = ehCelular()
  ? {
      video: '/animation/mascote-hero-celular.webm',
      recorte: '/animation/mascote-hero-safari-celular.mp4',
      parado: '/branding/mascot/mascot-full-body/mascot-hero-fallback-celular.webp',
    }
  : {
      video: '/animation/mascote-hero.webm',
      recorte: '/animation/mascote-hero-safari.mp4',
      parado: '/branding/mascot/mascot-full-body/mascot-hero-fallback.webp',
    }

export function Hero({ videoRef }: HeroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const photoRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const headlineRef = useRef<HTMLDivElement>(null)
  const grafismRef = useRef<SVGSVGElement>(null)
  const mascoteStaticRef = useRef<HTMLImageElement>(null)
  const recorteRef = useRef<HTMLCanvasElement>(null)

  // O React não aplica o atributo muted no primeiro render (bug conhecido),
  // e sem muted o browser bloqueia o autoplay. Forçamos via DOM. O play
  // só acontece no reveal: decodificar VP8 por software durante a
  // abertura roubava CPU da dança do loader.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    video.muted = true
    video.defaultMuted = true

    const tryPlay = () => {
      tocaLaco(video)
    }

    const off = onReveal(() => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      if (video.readyState >= 2) {
        tryPlay()
      } else {
        video.addEventListener('canplay', tryPlay, { once: true })
      }
    })

    return () => {
      off()
      video.removeEventListener('canplay', tryPlay)
    }
  }, [videoRef])

  useEffect(() => {
    const video = videoRef.current
    const canvas = recorteRef.current
    if (!video || !canvas) return
    return recortaMascote(video, canvas)
  }, [videoRef])

  // Entrada da cena, em dois modos (decisão do PO): na primeira carga
  // o hero entra FORMADO dentro da folha do loader (is-instant pula os
  // keyframes; a subida da folha já é a animação). A entrada cinemática
  // fica reservada pro retorno depois de repouso: saiu da aba por mais
  // de 20s e voltou com o hero em quadro, a abertura roda de novo.
  // Tudo CSS puro (ver hero.css), sem estilo inline pro scrub capturar.
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    const show = (instant: boolean) => {
      section.classList.remove('is-entering', 'is-ready', 'is-instant')
      // reflow descarta o estado anterior e deixa os keyframes reiniciarem
      void section.offsetWidth
      if (instant) section.classList.add('is-instant')
      section.classList.add('is-ready')
    }

    const offPrepara = onPrepara(() => show(true))
    const offReveal = onReveal(() => show(true))

    let hiddenAt = 0
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now()
        return
      }
      const away = hiddenAt ? Date.now() - hiddenAt : 0
      const heroEmQuadro = window.scrollY < window.innerHeight * 0.5
      if (away > 20000 && heroEmQuadro && section.classList.contains('is-ready')) {
        show(false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      offPrepara()
      offReveal()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  useHeroScroll(
    sectionRef,
    photoRef,
    frameRef,
    headlineRef,
    grafismRef,
    videoRef,
    recorteRef,
    mascoteStaticRef,
  )

  return (
    <section
      ref={sectionRef}
      className="hero is-entering"
      data-harness-scene="hero"
      aria-label="Leovox Studios. Desenvolva seus sonhos."
    >
      {/* Palco de papel revelado pelo recuo da foto: a primeira folha do
          caderno, com a mesma pauta que continua no Manifesto */}
      <div className="hero-stage" role="presentation">
        <PautaPalco />
      </div>

      <div ref={photoRef} className="hero-photo">
        <div ref={frameRef} className="hero-frame">
          <div className="hero-bg" role="presentation" />
          <HeadlineGhost rootRef={headlineRef} />
          {/* a assinatura: a arte é revelada por uma máscara de traços que a
            mão percorre (pixo.ts); a imagem cheia fecha os últimos pontos */}
          <svg
            ref={grafismRef}
            className="hero-grafism"
            viewBox={`0 0 ${PIXO_LARGURA} ${PIXO_ALTURA}`}
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <mask
                id="hero-pixo-mao"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={PIXO_LARGURA}
                height={PIXO_ALTURA}
              >
                <g
                  fill="none"
                  stroke="#fff"
                  strokeWidth={PIXO_TRACO}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {PIXO_CAMINHOS.map((d) => (
                    <path key={d} className="pixo-traco" d={d} pathLength={1} />
                  ))}
                </g>
              </mask>
            </defs>
            <image
              href="/branding/typography/leovox-grafism.webp"
              width={PIXO_LARGURA}
              height={PIXO_ALTURA}
              mask="url(#hero-pixo-mao)"
            />
            <image
              className="pixo-cheio"
              href="/branding/typography/leovox-grafism.webp"
              width={PIXO_LARGURA}
              height={PIXO_ALTURA}
            />
          </svg>
          <div className="hero-paper" role="presentation" />
          {/* a faixa verde no topo dos prédios (contorno.ts), na frente da frase: o verde
              fica sempre chapado */}
          <canvas className="hero-contorno" aria-hidden="true" />
          {/* os prédios da frente: tudo que está pintado no muro fica atrás deles */}
          <div className="hero-predios" role="presentation" />
          <video
            ref={videoRef}
            className={SEM_ALFA_NO_VIDEO ? 'hero-mascote-fonte' : 'hero-mascote hero-mascote-vivo'}
            src={SEM_ALFA_NO_VIDEO ? ARTE.recorte : ARTE.video}
            poster={SEM_ALFA_NO_VIDEO ? undefined : ARTE.parado}
            preload="auto"
            aria-hidden="true"
            muted
            loop
            playsInline
          />
          {SEM_ALFA_NO_VIDEO && (
            <canvas
              ref={recorteRef}
              className="hero-mascote hero-mascote-vivo hero-mascote-recorte"
              width={1600}
              height={900}
              aria-hidden="true"
            />
          )}
          <img
            ref={mascoteStaticRef}
            className="hero-mascote hero-mascote-static"
            src={ARTE.parado}
            alt=""
            draggable={false}
          />
          <GlobeHub />
        </div>
        <span className="hero-tape hero-tape--top" aria-hidden="true" />
        <span className="hero-tape hero-tape--bottom" aria-hidden="true" />
      </div>
    </section>
  )
}
