// Footer · Obrigado. A faixa preta na base do cartaz do Contato: a
// despedida, o endereço e o caminho de volta pra primeira tomada. O braço
// que segura o megafone sai de trás dela.

import type { MouseEvent } from 'react'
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
        <p>Obrigado por assistir até aqui.</p>
        <p>
          <a href="mailto:contato@leovox.com.br">contato@leovox.com.br</a>
        </p>
        <p>© {new Date().getFullYear()} Leovox Studios</p>
      </div>
      <a className="rd-topo" href="#topo" onClick={voltar}>
        <span>Voltar ao início</span>
      </a>
    </footer>
  )
}
