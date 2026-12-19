// Cena 7 · Sobre · O making-of (decisões 77 a 79).
// A trajetória como prova da tese, não como biografia. A folha off-white
// sobe por cima do fecho verde dos Pilares, com os cantos arredondados e
// duas fitas cruzadas na borda (o negativo e a fita do set). Dentro dela:
// a folha de contato, em que cada tira se revela do papel ao halftone e a
// mesma mão que assina o hero circula o take que vale; a tese em pessoa;
// e o elenco secando no varal, que passa a vez ao contato. O retrato do
// fundador é uma TV de tubo 3D (src/canvas/Tv.tsx) com a foto dele na tela.

import { type CSSProperties, useRef, useState } from 'react'
import { CardElenco } from './CardElenco'
import { MiniCard } from './MiniCard'
import { ELENCO, FITA_NEGATIVO, FITA_SET, SETAS_DO_RETRATO, TIRAS, type Tira } from './conteudo'
import { useTvDoRetrato } from './useTvDoRetrato'
import { useSobre } from './useSobre'
import { useTv } from '../../lib/tv'
import './sobre.css'

// o círculo à mão: uma volta e um pouco, com o tremor de quem desenha
// rápido e a ponta passando do começo (o lápis de cera da folha de contato)
const CIRCULO = (() => {
  let d = ''
  for (let s = 0; s <= 1.1; s += 0.02) {
    const a = -2.3 + s * Math.PI * 2
    const w = 1 + Math.sin(s * 8) * 0.03
    const x = 50 + Math.cos(a) * 46 * w
    const y = 50 + Math.sin(a) * 47 * w + s * 4
    d += `${d ? ' L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return d
})()

function Fita({ tipo, termos }: { tipo: 'negativo' | 'set'; termos: readonly string[] }) {
  return (
    <div className={`sv-fita sv-fita--${tipo}`} data-dir={tipo === 'negativo' ? -1 : 1}>
      <div className="sv-fita-trilho">
        <span className="sv-fita-jogo">
          {termos.map((t) => (
            <span key={t}>
              <b>{t}</b>
              <i />
            </span>
          ))}
        </span>
      </div>
    </div>
  )
}

function TiraDeContato({ tira }: { tira: Tira }) {
  const lado = tira.escolhido === 2 ? 'esq' : 'dir'
  const primeiro = Number(/(\d+)A/.exec(tira.codigo)?.[1] ?? 0)
  return (
    <li className="sv-tira" data-ano={tira.ano}>
      <span className="sv-tira-cod" aria-hidden="true">
        {tira.codigo}
      </span>
      <p className="sv-prova-texto">
        <strong>{tira.ano}.</strong> {tira.prova}
      </p>
      <div className="sv-negativo">
        {tira.fotogramas.map((f, i) => {
          const escolhido = i === tira.escolhido
          return (
            <figure
              key={'src' in f ? f.src : f.recorte}
              className={`sv-take${escolhido ? ' is-escolhido' : ''}`}
              data-placeholder={'recorte' in f ? true : undefined}
            >
              <div className="sv-quadro">
                {'src' in f ? (
                  <img
                    className="sv-arte"
                    src={f.src}
                    alt={f.alt}
                    width={f.width}
                    height={f.height}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div
                    className="sv-foto"
                    role="img"
                    aria-label={f.alt}
                    style={{ backgroundPosition: f.recorte }}
                  />
                )}
                <div className="sv-papel-foto" aria-hidden="true" />
                <span className="sv-quadro-num" aria-hidden="true">
                  {String(primeiro + i).padStart(2, '0')}
                  {i === 0 ? 'A' : ''}
                </span>
              </div>
              {escolhido ? (
                <>
                  <svg
                    className="sv-circulo"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path pathLength={1} d={CIRCULO} />
                  </svg>
                  <figcaption className={`sv-nota sv-nota--${lado}`}>
                    <svg className="sv-seta" viewBox="0 0 120 80" aria-hidden="true">
                      <path
                        pathLength={1}
                        d="M114 6 C 74 6, 30 26, 8 70 M8 70 l 4 -22 M8 70 l 20 -9"
                      />
                    </svg>
                    <span>{tira.nota}</span>
                  </figcaption>
                </>
              ) : null}
            </figure>
          )
        })}
      </div>
      <span className="sv-tira-ano" aria-hidden="true">
        {tira.ano}
      </span>
    </li>
  )
}

export function Sobre() {
  const sectionRef = useRef<HTMLElement>(null)
  useSobre(sectionRef)
  useTvDoRetrato(sectionRef)
  const { plano, pronto, colorido } = useTv()
  // a prova aberta como card, e a polaroid de onde ela saiu
  const [card, setCard] = useState<{ i: number; origem: HTMLElement } | null>(null)

  return (
    <section
      ref={sectionRef}
      className="sobre"
      data-harness-scene="sobre"
      aria-labelledby="sobre-titulo"
    >
      <div className="sv-fitas" aria-hidden="true">
        <Fita tipo="negativo" termos={FITA_NEGATIVO} />
        <Fita tipo="set" termos={FITA_SET} />
      </div>

      <header className="sv-abre">
        <div>
          <p className="sv-rot">
            <b>Sobre</b> · o estúdio
          </p>
          <h2 id="sobre-titulo" className="sv-titulo">
            Como a Leovox
            <br />
            foi feita.
          </h2>
        </div>
        <p className="sv-abre-texto">
          A trajetória como prova, não como biografia. Cada take que entra precisa provar o mesmo:
          criativo e técnico ao mesmo tempo. A mão que assina o começo do filme circula o take que
          vale.
        </p>
      </header>

      <div className="sv-folha">
        <div className="sv-folha-cab" aria-hidden="true">
          <span>Folha de contato · Leovox 400</span>
          <span>
            {TIRAS.length} tiras · {TIRAS.length * 3} takes
          </span>
        </div>
        <ol className="sv-tiras">
          {TIRAS.map((t) => (
            <TiraDeContato key={t.ano} tira={t} />
          ))}
        </ol>
        <p className="sv-ph-legenda">Alguns fotogramas ainda são provisórios</p>
      </div>

      <div className="sv-tese">
        <div className="sv-tese-texto">
          <h3 className="sv-tese-frase">
            Designer que
            <br />
            programa.
            <br />
            Engenheiro que
            <br />
            <span className="sv-sublinha">
              desenha.
              <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                <path pathLength={1} d="M1 6 C 20 3, 45 8, 70 4 S 92 5, 99 3" />
              </svg>
            </span>
          </h3>
          {/* as provas anotadas à mão, fora de ordem, apontando pra TV */}
          <ul className="sv-setas" role="list">
            {SETAS_DO_RETRATO.map((s) => (
              <li key={s}>
                {s}
                <svg viewBox="0 0 120 60" aria-hidden="true">
                  <path
                    pathLength={1}
                    d="M6 42 C 38 12, 78 52, 112 22 M112 22 l -21 -1 M112 22 l -6 19"
                  />
                </svg>
              </li>
            ))}
          </ul>
        </div>
        <figure className="sv-retrato" data-placeholder="true">
          {/* a sombra da TV, impressa em retícula */}
          <span className="sv-sombra" aria-hidden="true" />
          {/* a TV de tubo é 3D, no canvas persistente; aqui fica o lugar dela.
              Enquanto o 3D não chega, e sem WebGL, a mesma TV parada. Na tela,
              a foto do fundador em retícula: o toque (ou Enter) solta a onda
              de cor e o seguinte a desfaz. Tocar o gabinete ou as setas giram.
              Sem WebGL não há o que alternar: o mesmo nó vira só imagem */}
          <button
            type="button"
            className="sv-tv"
            role={plano ? 'img' : undefined}
            tabIndex={plano ? -1 : undefined}
            aria-pressed={plano ? undefined : colorido}
            aria-disabled={!plano && !pronto ? true : undefined}
            aria-describedby={plano ? undefined : 'sv-tv-uso'}
            aria-keyshortcuts={plano ? undefined : 'ArrowLeft ArrowRight'}
            aria-label={
              plano
                ? 'Foto do fundador em retícula, preto sobre branco, na tela de uma TV de tubo coberta de stickers'
                : 'Foto do fundador em cor, na tela de uma TV de tubo coberta de stickers'
            }
          >
            {plano || !pronto ? <img src="/commons/tv.webp" alt="" draggable={false} /> : null}
          </button>
          {/* o centro do botão cai na tela da TV: Enter e clique de leitor de
              tela (sem ponto) soltam a onda do meio, nunca giram */}
          <span id="sv-tv-uso" className="sv-so-leitor">
            Enter ou espaço troca entre retícula e cor. As setas giram a TV.
          </span>
          <figcaption className="sv-ficha">
            <span>Fundador · file 01/02</span>
            <span>Recife, BR</span>
          </figcaption>
        </figure>
      </div>

      <div className="sv-varal">
        <p className="sv-rot" id="sv-elenco-rot">
          <b>Elenco</b> · as provas secando
        </p>
        <svg className="sv-fio" preserveAspectRatio="none" viewBox="0 0 100 20" aria-hidden="true">
          <path className="sv-fio-linha" d="M0 2 Q 50 12 100 2" />
        </svg>
        <ul className="sv-provas" aria-labelledby="sv-elenco-rot">
          {ELENCO.map((p, i) => (
            <li
              key={p.numero}
              className="sv-prova"
              data-placeholder={p.foto ? undefined : 'true'}
              style={{ '--i': i } as CSSProperties}
              onClick={(ev) => {
                const li = ev.currentTarget
                // arrastar a prova no varal não abre o card
                if (li.dataset.arrastou === 'true') return
                setCard({ i, origem: li })
              }}
            >
              <button
                type="button"
                className="sv-prova-abrir"
                aria-label={`Abrir o card de ${p.ficha.nome}`}
                aria-haspopup="dialog"
              />
              <MiniCard prova={p} />
            </li>
          ))}
        </ul>
      </div>
      {card ? (
        <CardElenco
          key={card.i}
          prova={ELENCO[card.i]!}
          origem={card.origem}
          aoFechar={() => setCard(null)}
        />
      ) : null}
    </section>
  )
}
