// Cena 8 · Contato · o motor da cena.
// 1. CÂMERA: a folha do Sobre sobe e revela o cartaz. É só CSS (sticky),
//    então ida e volta são o próprio scroll.
// 2. GESTOS em tempo real: o megafone mira o cursor, gira na mão e grita.
//    O grito sai no clique, no Enter e uma vez quando o cartaz fica livre.
// Com reduced motion o megafone fica parado e o grito cola um sticker na
// boca dele, sem voo.

import { type RefObject, useEffect } from 'react'
import { gsap } from '../../lib/gsap'
import { ANCORA, mao, mudarMegafone, quandoPronto } from '../../lib/megafone'
import { irPara, pedirQuadroLivre, registrarDestino } from '../../lib/navegar'

export const STICKERS = [
  'paz',
  'raio',
  'urso',
  'estouro',
  'fita',
  'hang',
  'fogo',
  'oculos',
  'globo',
  'exclamacao',
] as const

const POR_GRITO = 5
// quanto do cartaz precisa estar livre pra gritar sozinho, e pra rearmar
const GRITA = 0.9
const REARMA = 0.3
const CLIQUE_PX = 6
// o giro de cada seta, em radianos: o bastante pra mostrar os stickers
const GIRO_SETA = 1.1

export function useContato(sectionRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const section = sectionRef.current
    const botao = section?.querySelector<HTMLButtonElement>('.ct-megafone')
    const sentinela = section?.querySelector<HTMLElement>('.ct-sentinela')
    const onda = section?.querySelector<HTMLElement>('.ct-onda-grito')
    if (!section || !botao || !sentinela || !onda) return

    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const figuras = Array.from(section.querySelectorAll<HTMLImageElement>('.ct-chuva img'))
    mao.ancora = botao

    // o descanso da cena é o cartaz inteiro livre: o fim da seção
    const offDestino = registrarDestino(
      'contato',
      () => window.scrollY + section.getBoundingClientRect().bottom - window.innerHeight,
    )

    // ---------- o grito ----------
    let vez = 0
    const chuva = new Set<gsap.core.Timeline>()

    const gritar = () => {
      mao.grito = performance.now()
      const r = botao.getBoundingClientRect()
      const palco = section.querySelector('.ct-frente')!.getBoundingClientRect()
      const u = r.width / ANCORA
      const x0 = r.left - palco.left + r.width * 0.44
      const y0 = r.top - palco.top + r.height * 0.5
      const leva = reduzido ? 1 : POR_GRITO

      for (let i = 0; i < leva; i += 1) {
        const el = figuras[vez % figuras.length]
        vez += 1
        if (!el) continue
        gsap.killTweensOf(el)
        if (reduzido) {
          gsap.set(el, { x: x0 - 45 * u, y: y0 + 22 * u, rotation: -8, scale: 1, autoAlpha: 1 })
          gsap.delayedCall(1.6, () => gsap.set(el, { autoAlpha: 0 }))
          continue
        }
        // sai da boca em leque, sobe um pouco, cai pra fora do quadro. Na
        // horizontal a velocidade é constante, como em qualquer arremesso
        const leque = i / (leva - 1) - 0.5
        const longe = (150 + Math.random() * 190) * u
        const sobe = (52 + Math.random() * 40 - leque * 60) * u
        const dur = 1.25 + Math.random() * 0.35
        const giro = (Math.random() - 0.5) * 420
        const tl = gsap.timeline({ onComplete: () => chuva.delete(tl) })
        chuva.add(tl)
        tl.fromTo(
          el,
          { x: x0, rotation: 0, scale: 0.2, autoAlpha: 1 },
          { x: x0 - longe, rotation: giro, duration: dur, ease: 'none' },
          i * 0.035,
        )
          .fromTo(el, { scale: 0.2 }, { scale: 1, duration: 0.28, ease: 'back.out(2)' }, i * 0.035)
          .fromTo(
            el,
            { y: y0 },
            { y: y0 - sobe, duration: dur * 0.34, ease: 'power2.out' },
            i * 0.035,
          )
          .fromTo(
            el,
            { y: y0 - sobe },
            {
              y: palco.height + 90 * u,
              duration: dur * 0.66,
              ease: 'power2.in',
              immediateRender: false,
            },
            i * 0.035 + dur * 0.34,
          )
          .set(el, { autoAlpha: 0 })
      }

      if (!reduzido) {
        gsap.fromTo(
          onda,
          { scale: 0.3, autoAlpha: 1 },
          { scale: 3.2, autoAlpha: 0, duration: 1.1, ease: 'power2.out', overwrite: true },
        )
      }
    }

    // ---------- a chegada ----------
    let armado = true
    let desistir = () => {}
    let livre = false
    const chega = new IntersectionObserver(
      ([e]) => e?.isIntersecting && mudarMegafone({ perto: true }),
      { rootMargin: '250% 0px' },
    )
    const mostra = new IntersectionObserver(
      ([e]) => {
        if (!e) return
        mudarMegafone({ ativo: e.isIntersecting })
        section.classList.toggle('is-ativa', e.isIntersecting)
        livre = e.intersectionRatio >= GRITA
        pedirQuadroLivre(livre)
        if (e.intersectionRatio >= GRITA && armado) {
          armado = false
          // num salto do menu o modelo ainda pode estar baixando
          if (!reduzido) desistir = quandoPronto(gritar)
        } else if (e.intersectionRatio < REARMA) {
          armado = true
          desistir()
        }
      },
      { threshold: [0, REARMA, GRITA] },
    )
    chega.observe(sentinela)
    mostra.observe(sentinela)

    // quem chega pelo Tab foca algo que ainda está atrás da folha: a câmera
    // corta direto pro cartaz, pra o foco nunca ficar coberto
    const onFoco = (ev: FocusEvent) => {
      if (!livre && (ev.target as HTMLElement).matches(':focus-visible')) {
        void irPara('contato', true)
      }
    }
    section.addEventListener('focusin', onFoco)

    // ---------- a mão ----------
    let pega: { id: number; x: number; y: number; gx: number; gy: number; andou: number } | null =
      null
    let engolirClique = false

    const onMove = (ev: PointerEvent) => {
      if (ev.pointerType !== 'touch') {
        mao.x = ev.clientX
        mao.y = ev.clientY
      }
      if (!pega || ev.pointerId !== pega.id) return
      const dx = ev.clientX - pega.x
      const dy = ev.clientY - pega.y
      pega.andou = Math.max(pega.andou, Math.hypot(dx, dy))
      if (pega.andou < CLIQUE_PX) return
      mao.arrastando = true
      botao.classList.add('is-pega')
      mao.giroY = pega.gy + dx * 0.0065
      mao.giroX = pega.gx + dy * 0.005
    }
    const onSai = () => {
      mao.x = null
      mao.y = null
    }
    const onDown = (ev: PointerEvent) => {
      if (pega || ev.button !== 0) return
      engolirClique = false
      pega = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, gx: 0, gy: 0, andou: 0 }
      botao.setPointerCapture(ev.pointerId)
    }
    const soltar = () => {
      if (!pega) return
      engolirClique = pega.andou >= CLIQUE_PX
      pega = null
      mao.arrastando = false
      mao.giroX = 0
      mao.giroY = 0
      botao.classList.remove('is-pega')
    }
    const onUp = (ev: PointerEvent) => {
      if (ev.pointerId === pega?.id) soltar()
    }
    const onClick = () => {
      // quem girou não quis gritar
      if (engolirClique) {
        engolirClique = false
        return
      }
      gritar()
    }

    // as setas fazem o que o arrasto faz: segurou, gira; soltou, volta
    const onTecla = (ev: KeyboardEvent) => {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight') return
      ev.preventDefault()
      mao.giroY = ev.key === 'ArrowLeft' ? -GIRO_SETA : GIRO_SETA
    }
    const onSoltaTecla = () => {
      if (!pega) mao.giroY = 0
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    botao.addEventListener('keydown', onTecla)
    botao.addEventListener('keyup', onSoltaTecla)
    botao.addEventListener('blur', onSoltaTecla)
    document.documentElement.addEventListener('pointerleave', onSai)
    botao.addEventListener('pointerdown', onDown)
    botao.addEventListener('pointerup', onUp)
    botao.addEventListener('pointercancel', onUp)
    botao.addEventListener('lostpointercapture', onUp)
    botao.addEventListener('click', onClick)

    return () => {
      offDestino()
      chega.disconnect()
      mostra.disconnect()
      desistir()
      section.removeEventListener('focusin', onFoco)
      window.removeEventListener('pointermove', onMove)
      botao.removeEventListener('keydown', onTecla)
      botao.removeEventListener('keyup', onSoltaTecla)
      botao.removeEventListener('blur', onSoltaTecla)
      document.documentElement.removeEventListener('pointerleave', onSai)
      botao.removeEventListener('pointerdown', onDown)
      botao.removeEventListener('pointerup', onUp)
      botao.removeEventListener('pointercancel', onUp)
      botao.removeEventListener('lostpointercapture', onUp)
      botao.removeEventListener('click', onClick)
      soltar()
      chuva.forEach((tl) => tl.kill())
      gsap.killTweensOf(onda)
      mao.ancora = null
      mudarMegafone({ ativo: false })
    }
  }, [sectionRef])
}
