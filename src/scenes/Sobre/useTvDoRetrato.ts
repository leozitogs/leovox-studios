// A TV de tubo do retrato do fundador: a âncora no DOM, o nascer e o
// desenhar do canvas, o cursor e o arrasto. O modelo e a tinta moram em
// src/canvas/Tv.tsx; este hook só conta onde a TV fica e o que a mão faz.

import { type RefObject, useEffect } from 'react'
import { controle, mudarTv, passoTv, tocarTv, tvViva } from '../../lib/tv'

const CLIQUE_PX = 6

export function useTvDoRetrato(sectionRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const ancora = sectionRef.current?.querySelector<HTMLElement>('.sv-tv')
    if (!ancora) return
    controle.ancora = ancora

    // o 3D baixa bem antes do retrato chegar e só desenha com ele à mostra
    const chega = new IntersectionObserver(([e]) => e?.isIntersecting && mudarTv({ perto: true }), {
      rootMargin: '200% 0px',
    })
    // desenha enquanto qualquer pedaço da TV estiver na tela: o canvas
    // apagado some, e não há imagem parada por baixo do 3D
    const mostra = new IntersectionObserver(([e]) => e && mudarTv({ ativo: e.isIntersecting }))
    chega.observe(ancora)
    mostra.observe(ancora)

    let pega: { id: number; x: number; y: number; andou: number } | null = null
    // o clique que fecha um arrasto não é clique: não vira a TV
    let arrastou = false
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerType !== 'touch') {
        controle.x = ev.clientX
        controle.y = ev.clientY
      }
      if (!pega || ev.pointerId !== pega.id) return
      const dx = ev.clientX - pega.x
      const dy = ev.clientY - pega.y
      pega.andou = Math.max(pega.andou, Math.hypot(dx, dy))
      if (pega.andou < CLIQUE_PX) return
      controle.arrastando = true
      arrastou = true
      ancora.classList.add('is-pega')
      controle.giroY = dx * 0.0065
      controle.giroX = dy * 0.005
    }
    const onSai = () => {
      controle.x = null
      controle.y = null
    }
    const onDown = (ev: PointerEvent) => {
      if (pega || ev.button !== 0) return
      arrastou = false
      pega = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, andou: 0 }
      ancora.setPointerCapture(ev.pointerId)
    }
    const soltar = (ev?: PointerEvent) => {
      if (!pega || (ev && ev.pointerId !== pega.id)) return
      pega = null
      controle.arrastando = false
      controle.giroX = 0
      controle.giroY = 0
      ancora.classList.remove('is-pega')
    }

    // o toque: na tela solta a onda de cor, no gabinete vira a TV (o canvas
    // decide, pelo ponto). Enter e espaço chegam como clique sem ponto e
    // soltam a onda do meio da tela; as setas giram um passo de cada vez
    const onClick = (ev: MouseEvent) => {
      if (arrastou) {
        arrastou = false
        return
      }
      tocarTv(ev.detail === 0 ? null : { x: ev.clientX, y: ev.clientY })
    }
    const onKey = (ev: KeyboardEvent) => {
      // Enter segurado repete o clique: a tela inteira trocaria de cor várias
      // vezes por segundo (WCAG 2.3.1)
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.repeat) {
        ev.preventDefault()
        return
      }
      // sem a TV viva as setas voltam a rolar a página
      if ((ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') || !tvViva()) return
      ev.preventDefault()
      passoTv(ev.key === 'ArrowLeft' ? -1 : 1)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    ancora.addEventListener('click', onClick)
    ancora.addEventListener('keydown', onKey)
    document.documentElement.addEventListener('pointerleave', onSai)
    ancora.addEventListener('pointerdown', onDown)
    ancora.addEventListener('pointerup', soltar)
    ancora.addEventListener('pointercancel', soltar)
    ancora.addEventListener('lostpointercapture', soltar)

    return () => {
      chega.disconnect()
      mostra.disconnect()
      window.removeEventListener('pointermove', onMove)
      ancora.removeEventListener('click', onClick)
      ancora.removeEventListener('keydown', onKey)
      controle.passo = 0
      document.documentElement.removeEventListener('pointerleave', onSai)
      ancora.removeEventListener('pointerdown', onDown)
      ancora.removeEventListener('pointerup', soltar)
      ancora.removeEventListener('pointercancel', soltar)
      ancora.removeEventListener('lostpointercapture', soltar)
      soltar()
      if (controle.ancora === ancora) controle.ancora = null
      mudarTv({ ativo: false })
    }
  }, [sectionRef])
}
