// Cena 8 · Contato.
// No fim do Sobre as provas caem do varal e o papel fica verde aos poucos
// com a rolagem; por cima dele sobem o convite, o megafone e a faixa do Footer,
// cada um no seu tempo. O megafone é um objeto 3D no canvas persistente;
// aqui ficam o texto, o botão e a área da mão.

import { type MouseEvent, type ReactNode, useRef } from 'react'
import { WHATSAPP } from '../../lib/contato'
import { useMegafone } from '../../lib/megafone'
import { STICKERS, useContato } from './useContato'
import './contato.css'

// o clique na placa do grito: reinicia a batida e o repique (contato.css)
function gritarBotao(ev: MouseEvent<HTMLAnchorElement>) {
  const el = ev.currentTarget
  el.classList.remove('is-grito')
  void el.offsetWidth
  el.classList.add('is-grito')
}

export function Contato({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const { plano, pronto } = useMegafone()
  useContato(ref)

  return (
    <section
      ref={ref}
      id="contato"
      className="contato"
      data-harness-scene="contato"
      aria-labelledby="ct-titulo"
    >
      <i className="ct-sentinela" aria-hidden="true" />

      <div className="ct-fundo" aria-hidden="true">
        <div className="ct-ondas">
          <i />
          <i />
          <i />
          <i />
        </div>
        <i className="ct-onda-grito" />
      </div>
      <i className="ct-faixa" aria-hidden="true" />

      <div className="ct-frente">
        <div className="ct-convite">
          <h2 id="ct-titulo" className="ct-titulo">
            Fale com
            <br />a Leovox.
          </h2>
          <p className="ct-texto">
            Identidade, presença digital e automação.
            <br />
            Conte o que você quer construir.
          </p>
          <a
            className="ct-cta"
            href={WHATSAPP}
            target="_blank"
            rel="noopener"
            aria-label="Iniciar um projeto pelo WhatsApp, abre em nova aba"
            onClick={gritarBotao}
            onAnimationEnd={(ev) => {
              if (ev.target === ev.currentTarget) ev.currentTarget.classList.remove('is-grito')
            }}
          >
            {/* a placa do grito (direção D do PO, 2026-12-14): balão torto e
                chanfrado, sem canto redondo, com a sombra de impressão e o
                rabo em ponta. O texto é HTML; a placa, a sombra, os riscos de
                som e a seta são desenho */}
            <svg
              className="ct-cta-sombra"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon points="4,14 95,3 98,70 31,76 22,100 22.5,77 2,79" />
            </svg>
            <svg
              className="ct-cta-placa"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                points="4,14 95,3 98,70 31,76 22,100 22.5,77 2,79"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <svg className="ct-cta-som" viewBox="0 0 120 50" aria-hidden="true">
              <polygon points="14,46 2,8 14,6 24,44" />
              <polygon points="54,44 56,0 68,2 64,44" />
              <polygon points="96,46 112,10 122,16 104,48" />
            </svg>
            <span className="ct-cta-texto">Iniciar um projeto</span>
            <svg className="ct-cta-seta" viewBox="0 0 74 68" aria-hidden="true">
              <polygon points="4,20 40,18 40,3 71,34 40,65 40,50 4,52" />
            </svg>
          </a>
        </div>

        <span id="ct-dica" hidden>
          Arraste ou segure as setas pros lados pra girar.
        </span>
        <button
          type="button"
          className="ct-megafone"
          aria-label="Gritar no megafone"
          aria-describedby="ct-dica"
        >
          {/* o desenho parado segura o lugar até o 3D entrar (ou fica, se
              ele não vier): o cartaz nunca aparece sem o megafone */}
          {plano || !pronto ? <img src="/commons/megafone.webp" alt="" draggable={false} /> : null}
        </button>

        {children}
      </div>

      {/* a chuva fica fora da frente, por cima do canvas: as figurinhas saem
          da boca e passam na frente do megafone */}
      <div className="ct-chuva" aria-hidden="true">
        {STICKERS.map((nome) => (
          <img
            key={nome}
            src={`/commons/stickers/${nome}.webp`}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        ))}
      </div>
    </section>
  )
}
