// A folha pautada do Manifesto: as mesmas linhas do palco do Hero (onde a
// foto fica colada), em tinta preta de opacidade baixa, num canvas de um
// viewport que fica em sticky atrás dos atos. A fase vertical é a rolagem
// da seção, lida no mesmo tick do GSAP em que o Lenis rola (o ticker roda
// o Lenis primeiro), então a pauta parece impressa no papel e nunca
// desliza sob o texto. As linhas cedem ao cursor e voltam deslizando. Com
// reduced motion, sem deflexão.

import { useEffect, useRef } from 'react'
import { PAUTA, seguirCursor, tracarPauta } from '../../components/Pauta/pauta'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { centesimo, medidaDoPonto, nitidez } from '../../lib/ponto'

export function Caderno() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const secao = canvas?.closest<HTMLElement>('.manifesto')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !secao || !ctx) return
    const estatico = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const mao = seguirCursor(!estatico)

    let w = 0
    let h = 0
    let dpr = 1
    let ultimo = Number.NaN
    // a geometria da seção é lida só no resize e no refresh do
    // ScrollTrigger (o Manifesto não pina, então ela não muda com a
    // rolagem): ler retângulos a cada quadro forçava o layout da página
    // depois das escritas do scroll
    let topoSecao = 0
    let alturaSecao = 0
    let topoNatural = 0
    let esquerda = 0
    let folgaBase = 0
    const medir = () => {
      const r = canvas.getBoundingClientRect()
      const rs = secao.getBoundingClientRect()
      w = r.width
      h = r.height
      dpr = nitidez(w, h)
      canvas.width = Math.ceil(w * dpr)
      canvas.height = Math.ceil(h * dpr)
      topoSecao = rs.top + window.scrollY
      alturaSecao = rs.height
      esquerda = r.left
      // o offsetTop de um sticky já vem deslocado pela rolagem: a posição
      // natural é lida com o sticky desligado por um instante (só aqui)
      const fundo = canvas.parentElement
      if (fundo) {
        const antes = fundo.style.position
        fundo.style.position = 'relative'
        topoNatural = fundo.offsetTop + canvas.offsetTop
        // com a margem negativa, o sticky segue até o fim da seção
        folgaBase = h + Number.parseFloat(getComputedStyle(fundo).marginBottom || '0')
        fundo.style.position = antes
      }
      ultimo = Number.NaN
    }

    let visivel = true
    const io = new IntersectionObserver(([entry]) => {
      visivel = entry.isIntersecting
    })
    io.observe(secao)

    const desenhar = () => {
      if (!visivel) return
      mao.passo()
      const { cur } = mao
      // o canvas é sticky no topo da seção: a caixa dele sai da conta
      const rsTop = topoSecao - window.scrollY
      const rsBottom = rsTop + alturaSecao
      const rcTop = Math.min(Math.max(rsTop + topoNatural, 0), rsBottom - folgaBase)
      const rc = { top: rcTop, left: esquerda }
      const rs = { top: rsTop, bottom: rsBottom }
      const fase = rs.top - rc.top
      // nada mudou: nem rolagem nem cursor em movimento
      const assinatura = fase + (rs.bottom - rs.top) * 1e-2 + cur.x * 1e-3 + cur.y * 1e-6 + cur.a
      if (Math.abs(assinatura - ultimo) < 1e-4) return
      ultimo = assinatura

      const l = centesimo()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      // a grade continua a do palco do Hero, que termina no topo da seção
      tracarPauta(
        ctx,
        w,
        h,
        fase + PAUTA.origemL * l,
        PAUTA.passoL * l,
        {
          x: cur.x - rc.left,
          y: cur.y - rc.top,
          a: cur.a,
        },
        medidaDoPonto(),
      )

      // a folha se dissolve no fim, sem borda reta, enquanto a luz dos
      // Pilares cai
      const fundo = rs.bottom - rc.top
      const some = 35 * (h / 100)
      if (fundo - some < h) {
        const g = ctx.createLinearGradient(0, fundo - some, 0, fundo)
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(1, 'rgba(0,0,0,1)')
        ctx.globalCompositeOperation = 'destination-out'
        ctx.fillStyle = g
        ctx.fillRect(0, fundo - some, w, some)
        ctx.globalCompositeOperation = 'source-over'
      }
    }

    medir()
    window.addEventListener('resize', medir)
    ScrollTrigger.addEventListener('refresh', medir)
    // a altura da seção muda quando fontes e imagens chegam
    const ro = new ResizeObserver(medir)
    ro.observe(secao)
    // o ticker roda na ordem de inscrição: este efeito roda antes do
    // efeito do App que liga o Lenis, então a inscrição espera ele
    let vivo = true
    queueMicrotask(() => {
      if (vivo) gsap.ticker.add(desenhar)
    })
    desenhar()

    return () => {
      vivo = false
      gsap.ticker.remove(desenhar)
      window.removeEventListener('resize', medir)
      ScrollTrigger.removeEventListener('refresh', medir)
      ro.disconnect()
      mao.soltar()
      io.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="mf-caderno" aria-hidden="true" />
}
