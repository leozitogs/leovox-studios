// O 081 do Ato 3 em retícula verde (a matemática mora em reticula.ts).
// A entrada é gesto em tempo real disparado pela classe is-on do ato
// (lei 1): o carimbo varre a grade e cada ponto estoura no lugar; quando
// o ato sai por baixo, a tinta some e o carimbo refaz na próxima entrada.
// Com o ato em cena, os pontos perto do cursor incham até fechar em
// chapado. Reduced motion: o número já impresso, sem lente.

import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import { medidaDoPonto, nitidez } from '../../lib/ponto'
import { seguirCursor } from '../../components/Pauta/pauta'
import { escalaEntrada, montarReticula, raioComLente, type Reticula } from './reticula'

const FONTE = 'Schoolbell'
const VERDE = '#19bc00'

export function Reticula081() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const caixa = canvas?.parentElement
    const ato = caixa?.closest<HTMLElement>('.mf-ato')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !caixa || !ato || !ctx) return

    const estatico = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cursor = seguirCursor(!estatico)
    const estado = { t: estatico ? 1 : 0 }
    let ret: Reticula | null = null
    // tudo aqui é em px da arte; `u` leva pra tela
    let u = 1
    let larga = 0
    let w = 0
    let h = 0
    let vivo = true
    let sujo = true

    const pintar = () => {
      sujo = false
      ctx.clearRect(0, 0, w, h)
      if (!ret || estado.t <= 0) return
      const box = canvas.getBoundingClientRect()
      const cx = (cursor.cur.x - box.left) / u
      const cy = (cursor.cur.y - box.top) / u
      const alcance = ret.celula * 12
      ctx.fillStyle = VERDE
      ctx.beginPath()
      for (const p of ret.pontos) {
        const s = escalaEntrada(estado.t, p.ordem)
        if (s <= 0) continue
        const r =
          raioComLente(p.r, Math.hypot(p.x - cx, p.y - cy), alcance, ret.celula, cursor.cur.a) * s
        if (r < 0.3) continue
        ctx.moveTo(p.x + r, p.y)
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
      }
      ctx.fill()
    }

    // o número na largura da caixa, com a altura que a tinta pede
    const montar = () => {
      u = medidaDoPonto()
      larga = caixa.offsetWidth
      w = Math.round(larga / u)
      if (w < 2) return
      const medida = document.createElement('canvas').getContext('2d')
      if (!medida) return
      medida.font = `100px ${FONTE}`
      const m = medida.measureText('081')
      const escala = w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)
      const sobe = m.actualBoundingBoxAscent * escala
      h = Math.ceil((m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * escala)
      caixa.style.height = `${h * u}px`

      const fora = document.createElement('canvas')
      fora.width = w
      fora.height = h
      const fctx = fora.getContext('2d', { willReadFrequently: true })
      if (!fctx) return
      fctx.font = `${100 * escala}px ${FONTE}`
      fctx.fillStyle = '#000'
      fctx.fillText('081', m.actualBoundingBoxLeft * escala, sobe)
      const dados = fctx.getImageData(0, 0, w, h).data
      const alfa = new Uint8ClampedArray(w * h)
      for (let i = 0; i < alfa.length; i += 1) alfa[i] = dados[i * 4 + 3] ?? 0
      ret = montarReticula(alfa, w, h)

      const dpr = nitidez(w * u, h * u) * u
      canvas.width = Math.ceil(w * dpr)
      canvas.height = Math.ceil(h * dpr)
      canvas.style.width = `${w * u}px`
      canvas.style.height = `${h * u}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      pintar()
    }

    void document.fonts.load(`100px ${FONTE}`).then(() => vivo && montar())
    // montar escreve a altura da própria caixa: fora do ciclo do observador,
    // e só quando a largura muda, senão ele se chama de volta
    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => vivo && caixa.offsetWidth !== larga && montar())
    })
    ro.observe(caixa)

    // a lente só repinta enquanto o cursor mexe ou está perto
    let ultimo = { x: 0, y: 0, a: 0 }
    const tick = () => {
      if (!ato.classList.contains('is-on')) return
      cursor.passo()
      const c = cursor.cur
      if (
        Math.abs(c.x - ultimo.x) > 0.3 ||
        Math.abs(c.y - ultimo.y) > 0.3 ||
        Math.abs(c.a - ultimo.a) > 0.002
      ) {
        ultimo = { x: c.x, y: c.y, a: c.a }
        sujo = true
      }
      if (sujo) pintar()
    }
    if (!estatico) gsap.ticker.add(tick)

    let tween: gsap.core.Tween | null = null
    const ligar = (on: boolean) => {
      tween?.kill()
      tween = null
      if (estatico) return
      if (on) {
        tween = gsap.fromTo(
          estado,
          { t: 0 },
          { t: 1, duration: 1.3, delay: 1.35, ease: 'power1.inOut', onUpdate: pintar },
        )
      } else {
        estado.t = 0
        pintar()
      }
    }
    let ligado = ato.classList.contains('is-on')
    if (ligado) ligar(true)
    const mo = new MutationObserver(() => {
      const agora = ato.classList.contains('is-on')
      if (agora === ligado) return
      ligado = agora
      ligar(agora)
    })
    mo.observe(ato, { attributes: true, attributeFilter: ['class'] })

    return () => {
      vivo = false
      tween?.kill()
      gsap.ticker.remove(tick)
      cursor.soltar()
      mo.disconnect()
      ro.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="mf-081r-canvas" aria-hidden="true" />
}
