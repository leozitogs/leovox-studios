// Em pé, a TV fica embaixo das anotações: cada frase solta um arco à mão que
// sai do fim dela, passa por fora das de baixo e pousa no alto do gabinete.
// Os três se encaixam (a primeira frase faz o arco de fora). O traço é medido
// na tela, então acompanha a largura e a letra do aparelho. No desktop a TV
// fica ao lado e valem as setas de cada linha (sobre.css).

import { type RefObject, useEffect } from 'react'

const EM_PE = '(max-width: 1199px) and (orientation: portrait)'

/** Onde cada arco pousa, em fração da largura do texto. */
const POUSO = [0.95, 0.81, 0.66]
/** O alto do gabinete cai pra direita: fração da altura por fração da largura. */
const QUEDA_DO_TETO = 0.12

export function useArcosDaTv(sectionRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const tese = sectionRef.current?.querySelector<HTMLElement>('.sv-tese')
    const lista = tese?.querySelector<HTMLElement>('.sv-setas')
    const retrato = tese?.querySelector<HTMLElement>('.sv-retrato')
    const arcos = Array.from(tese?.querySelectorAll<SVGPathElement>('.sv-arcos path') ?? [])
    if (!tese || !lista || !retrato) return

    const mq = window.matchMedia(EM_PE)
    const desenhar = () => {
      if (!mq.matches) return
      const largura = tese.offsetWidth
      Array.from(lista.children).forEach((li, i) => {
        const arco = arcos[i]
        if (!(li instanceof HTMLElement) || !arco) return
        const estilo = getComputedStyle(li)
        const giro = ((Number.parseFloat(estilo.rotate) || 0) * Math.PI) / 180
        const linha = Number.parseFloat(estilo.lineHeight) || 30
        // o fim da última linha, já com o giro da frase
        const texto = document.createRange()
        texto.selectNodeContents(li)
        const linhas = texto.getClientRects()
        const fim = linhas[linhas.length - 1]
        const ate = fim ? fim.right - li.getBoundingClientRect().left : li.offsetWidth
        const x0 = li.offsetLeft + ate + 7
        const y0 =
          li.offsetTop + li.offsetHeight - linha * 0.5 + (ate - li.offsetWidth / 2) * Math.sin(giro)
        const x1 = Math.min(largura - 8, Math.max(x0 + 22, largura * (POUSO[i] ?? 0.8)))
        const fracao = (x1 - retrato.offsetLeft) / retrato.offsetWidth
        const y1 =
          retrato.offsetTop + retrato.offsetHeight * QUEDA_DO_TETO * Math.max(0, fracao - 0.15) - 12
        const dx = x1 - x0
        const dy = y1 - y0
        const p = (n: number) => n.toFixed(1)
        arco.setAttribute(
          'd',
          `M${p(x0)} ${p(y0)} C ${p(x0 + dx * 0.7)} ${p(y0 - 7)}, ${p(x1 + 7)} ${p(y0 + dy * 0.3)}, ${p(x1)} ${p(y1)}` +
            ` M${p(x1)} ${p(y1)} l -10 -12 M${p(x1)} ${p(y1)} l 10 -13`,
        )
      })
    }

    const vigia = new ResizeObserver(desenhar)
    vigia.observe(tese)
    vigia.observe(lista)
    mq.addEventListener('change', desenhar)
    void document.fonts.ready.then(desenhar)
    return () => {
      vigia.disconnect()
      mq.removeEventListener('change', desenhar)
    }
  }, [sectionRef])
}
