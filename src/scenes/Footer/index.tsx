// Footer · a faixa preta na base do Contato: a marca, o e-mail, os
// direitos e o caminho de volta ao topo. O braço que segura o megafone sai
// de trás dela.

import type { MouseEvent } from 'react'
import { EMAIL } from '../../lib/contato'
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
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <span>Recife, Brasil</span>
        </p>
        <p className="rd-direitos">
          © {new Date().getFullYear()} Leovox Studios. Todos os direitos reservados.
        </p>
      </div>
      <a className="rd-topo" href="#topo" onClick={voltar}>
        Voltar ao topo
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" />
        </svg>
      </a>
    </footer>
  )
}
