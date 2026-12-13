// Cena 8 · Contato · A próxima cena é a sua.
// O cartaz verde espera parado atrás da folha do Sobre, que sobe e o
// revela: o plano não corta. O megafone é um objeto 3D no canvas
// persistente; aqui ficam o texto, o convite e a área da mão. O Footer
// entra como filho e ocupa a faixa preta do mesmo quadro.

import { type ReactNode, useRef } from 'react'
import { useMegafone } from '../../lib/megafone'
import { STICKERS, useContato } from './useContato'
import './contato.css'

const EMAIL = 'contato@leovox.com.br'
const ASSUNTO = encodeURIComponent('Quero contar meu sonho')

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
        <i className="ct-faixa" />
      </div>

      <div className="ct-frente">
        <div className="ct-marca" aria-hidden="true">
          <img src="/branding/monogram/lvx-leovox-verde.svg" alt="" draggable={false} />
          <span className="ct-marca-nome">Leovox Studios</span>
          <span className="ct-marca-selo">Contato</span>
        </div>

        <p className="ct-etiqueta" aria-hidden="true">
          <span>Cena</span>
          <b>8</b>
          <span>Última tomada</span>
        </p>

        <div className="ct-convite">
          <h2 id="ct-titulo" className="ct-titulo">
            Conta seu
            <br />
            sonho.
          </h2>
          <a
            className="ct-cta"
            href={`mailto:${EMAIL}?subject=${ASSUNTO}`}
            aria-label={`Escrever pra Leovox, e-mail ${EMAIL}`}
          >
            <span className="ct-cta-bicho" aria-hidden="true">
              <svg viewBox="0 0 94 32">
                <path d="M22 9q-5 7 0 14M14 6q-7 10 0 20M72 9q5 7 0 14M80 6q7 10 0 20" />
              </svg>
              <i className="ct-rosto" />
            </span>
            <span className="ct-cta-elo" aria-hidden="true" />
            <span className="ct-cta-texto">Escrever pra Leovox</span>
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
