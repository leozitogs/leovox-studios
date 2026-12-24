// Headline fantasma: DESENVOLVA SEUS SONHOS. em Extenda, integrada ao céu.
// Estado A: varredura de luz ocasional e revelação no hover seguindo o
// cursor. Quando o scroll assume (classe is-scrolling, via useHeroScroll),
// o hover desliga e a timeline do pin passa a dirigir o elemento.
//
// A frase vem em duas partes (decisão 77): DESENVOLVA (.hl-a) e
// SEUS SONHOS. (.hl-b), que caem pra alvos diferentes no disparo. As três
// camadas repetem a mesma marcação e recebem o mesmo transform, então
// continuam empilhadas. A palavra final troca de tempos em tempos
// (.hl-troca); a medida (.hl-medida) segura a largura de SONHOS. no fluxo,
// pra troca nunca empurrar o resto da frase.

import { type RefObject, useEffect } from 'react'
import { gsap } from '../../lib/gsap'
import { aoMudar, temMovimento } from '../../lib/som'

interface HeadlineGhostProps {
  rootRef: RefObject<HTMLDivElement | null>
}

export function HeadlineGhost({ rootRef }: HeadlineGhostProps) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('is-resolved')
      return
    }

    // quickTo no lugar de quickSetter: a luz ganha inércia e arrasta
    // levemente atrás do cursor, em vez de grudar nele.
    const moveX = gsap.quickTo(root, '--mx', { duration: 0.45, ease: 'power3.out' })
    const moveY = gsap.quickTo(root, '--my', { duration: 0.45, ease: 'power3.out' })
    let inside = false

    const onMove = (event: MouseEvent) => {
      if (root.classList.contains('is-scrolling')) return

      const rect = root.getBoundingClientRect()
      moveX(event.clientX - rect.left)
      moveY(event.clientY - rect.top)

      const isInside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom

      if (isInside !== inside) {
        inside = isInside
        gsap.to(root, {
          '--reveal': isInside ? 1 : 0,
          duration: isInside ? 0.4 : 0.55,
          ease: 'power2.out',
          overwrite: 'auto',
        })
      }
    }

    window.addEventListener('mousemove', onMove)

    const sweep = gsap.timeline({ repeat: -1, repeatDelay: 6.5, delay: 1.2 })
    sweep.fromTo(
      root,
      { '--sweep': '-30%' },
      { '--sweep': '130%', duration: 0.9, ease: 'power2.inOut' },
    )

    // sem movimento, a luz volta pro começo e espera
    const segue = () => {
      if (temMovimento()) sweep.play()
      else sweep.pause(0)
    }
    segue()
    const parou = aoMudar(segue)

    return () => {
      parou()
      window.removeEventListener('mousemove', onMove)
      sweep.kill()
      gsap.killTweensOf(root)
    }
  }, [rootRef])

  return (
    <div ref={rootRef} className="hero-headline">
      <h1 className="headline-stack">
        <span className="headline-ghost">
          <Partes />
        </span>
        <span className="headline-lit" aria-hidden="true">
          <Partes />
        </span>
        <span className="headline-sweep" aria-hidden="true">
          <Partes />
        </span>
      </h1>
    </div>
  )
}

function Partes() {
  return (
    <>
      <span className="hl-a">DESENVOLVA</span>{' '}
      <span className="hl-b">
        SEUS{' '}
        <span className="hl-palavra">
          <span className="hl-medida">SONHOS.</span>
          <span className="hl-troca" aria-hidden="true">
            SONHOS.
          </span>
        </span>
      </span>
    </>
  )
}
