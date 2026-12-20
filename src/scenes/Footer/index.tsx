// Footer · a faixa preta na base do Contato: a marca, o e-mail, os
// direitos e a placa de volta ao topo. O megafone e o braço passam por
// cima dela (global.css, canvas com o megafone em cena).

import type { MouseEvent } from 'react'
import { EMAIL, GMAIL } from '../../lib/contato'
import { irPara } from '../../lib/navegar'
import './footer.css'

export function Footer() {
  const voltar = (ev: MouseEvent<HTMLAnchorElement>) => {
    ev.preventDefault()
    void irPara('topo')
  }

  return (
    <footer className="rodape" role="contentinfo">
      <img
        className="rd-logo"
        src="/branding/typography/tipografia-leovox-verde.svg"
        alt="Leovox"
        draggable={false}
      />
      <div className="rd-texto">
        <p className="rd-contato">
          {/* o e-mail abre o Gmail já escrevendo pra Leovox */}
          <a
            href={GMAIL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${EMAIL}, escrever no Gmail, abre em nova aba`}
          >
            {EMAIL}
          </a>
          <span>Recife, Brasil</span>
        </p>
        <p className="rd-direitos">
          © {new Date().getFullYear()} Leovox Studios. Todos os direitos reservados.
        </p>
      </div>
      {/* a placa de volta: chapa verde de canto cortado, sombra dura de papel
          e a seta riscada; sobe no hover e bate na folha no clique */}
      <a className="rd-topo" href="#topo" onClick={voltar}>
        <svg
          className="rd-topo-sombra"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="0,0 86,0 100,26 100,100 0,100" />
        </svg>
        <svg
          className="rd-topo-placa"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="0,0 86,0 100,26 100,100 0,100" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="rd-topo-texto">Voltar ao topo</span>
        <svg className="rd-topo-seta" viewBox="0 0 40 48" aria-hidden="true">
          <polygon points="20,2 38,22 27,22 27,46 13,46 13,22 2,22" />
        </svg>
      </a>
    </footer>
  )
}
