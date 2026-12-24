// A fita de emenda: a mesma que o montador cola pra juntar dois pedaços
// de filme. Tem perfuração nas bordas, ponta serrilhada do cortador,
// rugas, uma quina descolada e a gravação do fabricante. É o link de
// volta.

import type { RefObject } from 'react'

const FUROS = Array.from({ length: 13 }, (_, i) => 34 + i * 42.4)

/** Contorno da fita com os furos vazados (evenodd). */
const CORPO = [
  'M16 6 L586 2 L596 14 L586 27 L597 40 L587 53 L598 66 L588 79 L598 92 L588 105 L598 118 L588 131 L598 144',
  'L566 188 L14 193 L4 181 L14 168 L3 155 L13 142 L2 129 L12 116 L2 103 L12 90 L2 77 L13 64 L3 51 L14 38 L4 24 Z',
  ...FUROS.map((x) => `M${x} 13 h19 v15 h-19 Z`),
  ...FUROS.filter((x) => x < 530).map((x) => `M${x} 166 h19 v15 h-19 Z`),
].join(' ')

export function Fita({ fitaRef }: { readonly fitaRef: RefObject<HTMLAnchorElement | null> }) {
  return (
    <a ref={fitaRef} className="nf-fita" href="/">
      <span className="nf-fita-cola">
        <svg className="nf-fita-corpo" viewBox="0 0 600 196" aria-hidden="true">
          <path className="nf-fita-sombra" d={CORPO} fillRule="evenodd" />
          <path className="nf-fita-filme" d={CORPO} fillRule="evenodd" />
          {/* brilho chapado e rugas de quem colou com pressa */}
          <path className="nf-fita-brilho" d="M20 38 L582 34 L582 48 L20 53 Z" />
          <path
            className="nf-fita-ruga"
            d="M92 36 L78 88 L90 160 M103 40 L96 74 M512 34 L528 92 L514 158 M498 120 L506 160 M300 150 L340 158"
          />
          <path
            className="nf-fita-ruga nf-fita-ruga--luz"
            d="M97 36 L83 88 L95 160 M517 34 L533 92"
          />
          <text className="nf-fita-marca" transform="translate(44 146) rotate(-90)">
            SEM CORTE
          </text>
          <text className="nf-fita-marca" transform="translate(562 48) rotate(90)">
            LEOVOX 404
          </text>
          {/* a quina descolada mostra o avesso */}
          <path className="nf-fita-dobra" d="M598 144 L566 188 L556 139 Z" />
        </svg>
        <span className="nf-fita-texto">
          Emendar e voltar<span className="nf-sr"> para o início</span>
        </span>
      </span>
    </a>
  )
}
