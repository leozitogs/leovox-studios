// A pauta do palco do Hero: a mesma folha do Manifesto, que começa aqui,
// embaixo da foto colada. O canvas cobre o palco e a grade é ancorada na
// base dele, que é o topo do Manifesto: a linha que sai por baixo do Hero
// é a mesma que entra no caderno. Com reduced motion, sem deflexão.

import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/gsap'
import { centesimo, medidaDoPonto, nitidez } from '../../lib/ponto'
import { PAUTA, seguirCursor, tracarPauta } from './pauta'
import './pauta.css'

export function PautaPalco() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const estatico = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mao = seguirCursor(!estatico)

    let w = 0
    let h = 0
    let dpr = 1
    let ultimo = Number.NaN
    const medir = () => {
      const r = canvas.getBoundingClientRect()
      w = r.width
      h = r.height
      dpr = nitidez(w, h)
      canvas.width = Math.ceil(w * dpr)
      canvas.height = Math.ceil(h * dpr)
      ultimo = Number.NaN
    }

    let visivel = true
    const io = new IntersectionObserver(([entry]) => {
      visivel = entry.isIntersecting
    })
    io.observe(canvas)

    const desenhar = () => {
      if (!visivel) return
      mao.passo()
      const rc = canvas.getBoundingClientRect()
      const { cur } = mao
      const assinatura = rc.top * 1e-2 + cur.x * 1e-3 + cur.y * 1e-6 + cur.a + w
      if (Math.abs(assinatura - ultimo) < 1e-4) return
      ultimo = assinatura
      const l = centesimo()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      tracarPauta(
        ctx,
        w,
        h,
        h + PAUTA.origemL * l,
        PAUTA.passoL * l,
        {
          x: cur.x - rc.left,
          y: cur.y - rc.top,
          a: cur.a,
        },
        medidaDoPonto(),
      )
    }

    medir()
    window.addEventListener('resize', medir)
    gsap.ticker.add(desenhar)
    desenhar()
    return () => {
      gsap.ticker.remove(desenhar)
      window.removeEventListener('resize', medir)
      mao.soltar()
      io.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="pauta-palco" aria-hidden="true" />
}
