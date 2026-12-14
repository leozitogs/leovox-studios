// Cena 8 · Contato.
// No fim do Sobre as provas caem do varal e o papel fica verde aos poucos
// com a rolagem; por cima dele sobem o convite, o megafone e a faixa do Footer,
// cada um no seu tempo. O megafone é um objeto 3D no canvas persistente;
// aqui ficam o texto, o botão e a área da mão.

import { type ReactNode, useRef } from 'react'
import { WHATSAPP } from '../../lib/contato'
import { useMegafone } from '../../lib/megafone'
import { STICKERS, useContato } from './useContato'
import './contato.css'

export function Contato({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const { plano } = useMegafone()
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
            Conte no WhatsApp o que você quer construir.
          </p>
          <a
            className="ct-cta"
            href={WHATSAPP}
            target="_blank"
            rel="noopener"
            aria-label="Iniciar um projeto pelo WhatsApp, abre em nova aba"
          >
            <span className="ct-cta-texto">Iniciar um projeto</span>
            <span className="ct-cta-seta" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M4 12h15M12.5 5.5 19 12l-6.5 6.5" />
              </svg>
            </span>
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
          {plano ? <img src="/commons/megafone.webp" alt="" draggable={false} /> : null}
        </button>

        <audio className="ct-audio" src="/audio/megafone-walkie.mp3" preload="auto" />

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

        {children}
      </div>
    </section>
  )
}
