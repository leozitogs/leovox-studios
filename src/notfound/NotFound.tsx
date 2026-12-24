// Cena 9 · 404 · Corta!
// A única cena cortada de um site sem corte. A folha cai inteira, a
// lâmina passa, as metades abrem e o mascote sobe do rasgo. A fita de
// emenda é o caminho de volta: ela puxa as metades, a folha fecha e a
// câmera entra na tinta preta do C, que é o preto da abertura da home.

import { useRef } from 'react'
import { METADE_BAIXO, METADE_CIMA, TRACO, alturaDoCorte } from './corte'
import { Fita } from './Fita'
import { useCorta } from './useCorta'
import './notfound.css'

const MASCOTE_X = 76

/** O que está impresso na folha: igual nas duas metades. */
function Impresso() {
  return (
    <>
      <svg
        className="nf-corta"
        viewBox="0 -688 1626 704"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <text>CORTA!</text>
      </svg>
      <p className="nf-kicker">Cena 404, tomada que não existe</p>
    </>
  )
}

export function NotFound() {
  const rootRef = useRef<HTMLElement>(null)
  const fitaRef = useRef<HTMLAnchorElement>(null)
  useCorta(rootRef, fitaRef)

  return (
    <main ref={rootRef} className="nf">
      {/* nf-404 é o marcador estável que o smoke confere */}
      <h1 className="nf-sr nf-404">Erro 404. Corta! Esta cena não existe.</h1>

      <div className="nf-palco">
        <div className="nf-fundo" aria-hidden="true" />

        <div className="nf-metade nf-metade--cima" aria-hidden="true">
          <div className="nf-sombra" style={{ clipPath: METADE_CIMA }} />
          <div className="nf-folha" style={{ clipPath: METADE_CIMA }}>
            <Impresso />
          </div>
        </div>

        <div className="nf-metade nf-metade--baixo">
          <div className="nf-folha" style={{ clipPath: METADE_BAIXO }}>
            <Impresso />
            <p className="nf-nota">
              a única cena cortada
              <br />
              de um site sem corte.
            </p>
          </div>
          <div
            className="nf-mascote"
            aria-hidden="true"
            style={{
              left: `${MASCOTE_X}%`,
              top: `${alturaDoCorte(MASCOTE_X)}%`,
            }}
          >
            {/* WebP animado: transparência também no Safari, e o ciclo fecha
                sozinho. Receita em public/animation/README.md */}
            <picture>
              <source
                media="(prefers-reduced-motion: reduce)"
                srcSet="/animation/mascote-404-parado.webp"
              />
              <img src="/animation/mascote-404.webp" alt="" draggable={false} />
            </picture>
          </div>
        </div>

        <svg
          className="nf-lamina"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline points={TRACO} />
        </svg>

        <Fita fitaRef={fitaRef} />
      </div>
      <div className="nf-tinta" aria-hidden="true" />
    </main>
  )
}
