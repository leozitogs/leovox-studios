// Progresso real da abertura: fontes, video do mascote, imagens-chave
// e o load da pagina, com pesos. Devolve uma ref (0 a 1) pra leitura
// por rAF sem re-render. Failsafe: rede lenta nunca prende a abertura
// pra sempre.

import { useEffect, useRef, type RefObject } from 'react'
import { ehCelular } from '../../hooks/useCelular'
import { fundos } from '../../lib/formatos'
import { combineMarks, type Marks } from './progressMath'

const KEY_IMAGES = [
  '/background/bg-predios-frente.webp',
  '/branding/typography/leovox-grafism.webp',
  ehCelular()
    ? '/branding/mascot/mascot-full-body/mascot-hero-fallback-celular.webp'
    : '/branding/mascot/mascot-full-body/mascot-hero-fallback.webp',
]

const FAILSAFE_MS = 9000

export function useLoadProgress(): RefObject<number> {
  const progress = useRef(0)

  useEffect(() => {
    let alive = true
    const marks: Marks = { fonts: 0, video: 0, images: 0, page: 0 }

    const update = () => {
      if (!alive) return
      progress.current = combineMarks(marks)
    }

    document.fonts.ready.then(() => {
      marks.fonts = 1
      update()
    })

    // o video do hero ja esta montado (fora de tela, atras do loader)
    const video = document.querySelector<HTMLVideoElement>('.hero video')
    if (!video || video.readyState >= 4) {
      marks.video = 1
    } else {
      const onReady = () => {
        marks.video = 1
        update()
      }
      video.addEventListener('canplaythrough', onReady, { once: true })
    }

    // os dois fundos grandes dependem do formato que o navegador abre
    let loaded = 0
    const total = KEY_IMAGES.length + 2
    const carrega = (src: string) => {
      const img = new Image()
      const done = () => {
        loaded += 1
        marks.images = loaded / total
        update()
      }
      img.onload = done
      img.onerror = done
      img.src = src
    }
    KEY_IMAGES.forEach(carrega)
    void fundos().then((srcs) => {
      if (alive) srcs.forEach(carrega)
    })

    if (document.readyState === 'complete') {
      marks.page = 1
    } else {
      window.addEventListener(
        'load',
        () => {
          marks.page = 1
          update()
        },
        { once: true },
      )
    }

    const failsafe = window.setTimeout(() => {
      marks.fonts = 1
      marks.video = 1
      marks.images = 1
      marks.page = 1
      update()
    }, FAILSAFE_MS)

    update()
    return () => {
      alive = false
      window.clearTimeout(failsafe)
    }
  }, [])

  return progress
}
