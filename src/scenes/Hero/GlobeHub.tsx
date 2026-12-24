// O globo do canto do hero é a porta pros projetos. A palavra corre num arco
// paralelo ao topo do globo, à mão (Schoolbell), como anotação em volta de
// um carimbo. O clique leva aos trabalhos dos Pilares pelo mesmo caminho do
// menu (lib/navegar), por dentro do Lenis.

import { type MouseEvent, useCallback } from 'react'
import { useCelular } from '../../hooks/useCelular'
import { irPara } from '../../lib/navegar'

// a arte do globo (component-globe.webp, 1674 x 1184) é uma elipse com o
// meio em (837, 592); o arco do texto corre por fora dela
const CX = 837
const CY = 592
const RX = 880
const RY = 672
const ARCO = `M ${CX - RX} ${CY} A ${RX} ${RY} 0 0 1 ${CX + RX} ${CY}`

export function GlobeHub() {
  const celular = useCelular()
  const aoClicar = useCallback((ev: MouseEvent<HTMLAnchorElement>) => {
    ev.preventDefault()
    void irPara('pilares:identidade-01')
  }, [])

  // no celular quem leva aos trabalhos é o balão do menu
  if (celular) return null

  return (
    <a className="globe-hub" href="#pilares" onClick={aoClicar} aria-label="Ver o portfólio">
      <svg className="globe-svg" viewBox="-60 -330 1794 1530" aria-hidden="true" focusable="false">
        <defs>
          <path id="globe-arco" d={ARCO} />
        </defs>
        <image
          className="globe-img"
          href="/components/component-globe.webp"
          width="1674"
          height="1184"
        />
        <text className="globe-label">
          <textPath href="#globe-arco" startOffset="50%" textAnchor="middle">
            portfólio
          </textPath>
        </text>
      </svg>
    </a>
  )
}
