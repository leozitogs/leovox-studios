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
import { useArcosDaTv } from './useArcosDaTv'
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
  // a impressão da borda do filme: a marca da película e o ano
  const borda = tira.codigo.split(' · ').slice(0, 2).join(' · ')
  return (
    <li className="sv-tira" data-ano={tira.ano}>
      <span className="sv-tira-ano" aria-hidden="true">
        {tira.ano}
      </span>
      <p className="sv-prova-texto">
        <strong>{tira.ano}.</strong> {tira.prova}
      </p>
      <div className="sv-negativo">
        <span className="sv-borda" aria-hidden="true">
          <span>{borda}</span>
          <span>{borda}</span>
        </span>
        {tira.fotogramas.map((f, i) => {
          const escolhido = i === tira.escolhido
          return (
            <figure
              key={f.src}
              className={`sv-take sv-take--${i}${escolhido ? ' is-escolhido' : ''}`}
            >
              <div className="sv-quadro">
                <img
                  className="sv-foto"
                  src={f.src}
                  alt={f.alt}
                  width={720}
                  height={720}
                  loading="lazy"
                />
                <div className="sv-papel-foto" aria-hidden="true" />
              </div>
              {/* o número do quadro fica na borda de baixo do filme */}
              <span className="sv-quadro-num" aria-hidden="true">
                {String(primeiro + i).padStart(2, '0')}
                {i === 0 ? 'A' : ''}
                {i < 2 ? ' ▸' : ''}
              </span>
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
                    {/* em pé: desce do meio da frase até o alto do círculo */}
                    <svg className="sv-seta sv-seta--pe" viewBox="0 0 60 90" aria-hidden="true">
                      <path
                        pathLength={1}
                        d="M56 7 C 32 6, 13 28, 14 84 M14 84 l -11 -16 M14 84 l 13 -15"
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
    </li>
  )
}

export function Sobre() {
  const sectionRef = useRef<HTMLElement>(null)
  useSobre(sectionRef)
  useTvDoRetrato(sectionRef)
  useArcosDaTv(sectionRef)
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
        {/* o texto da abertura diz o que aconteceu, em ordem, e aponta a folha
            (PO, 2026-12-14: o texto anterior soava genérico) */}
        <p className="sv-abre-texto">
          Em 2020 eram camisas e identidades feitas como freelancer. Em 2023 veio o código,
          aprendido sozinho. Em 2025 tudo isso virou estúdio. A folha abaixo guarda um take de cada
          fase.
        </p>
      </header>

      <div className="sv-folha">
        <div className="sv-folha-cab" aria-hidden="true">
          Folha de contato · Leovox 400
        </div>
        <ol className="sv-tiras" role="list">
          {TIRAS.map((t) => (
            <TiraDeContato key={t.ano} tira={t} />
          ))}
        </ol>
      </div>

      <div className="sv-tese">
        <div className="sv-tese-texto">
          {/* o kicker na letra dos atos do Manifesto (PO, 2026-12-14) */}
          <p className="sv-tese-kicker">Fundador da Leovox</p>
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
        {/* em pé, os arcos das anotações até a TV (useArcosDaTv.ts) */}
        <svg className="sv-arcos" aria-hidden="true">
          {SETAS_DO_RETRATO.map((s) => (
            <path key={s} pathLength={1} />
          ))}
        </svg>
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
                : 'Ver a foto do fundador em cor, na tela de uma TV de tubo coberta de stickers'
            }
          >
            {plano || !pronto ? (
              <img src="/commons/tv.webp" alt="" loading="lazy" draggable={false} />
            ) : null}
          </button>
          {/* o centro do botão cai na tela da TV: Enter e clique de leitor de
              tela (sem ponto) soltam a onda do meio, nunca giram */}
          <span id="sv-tv-uso" className="sv-so-leitor">
            Enter ou espaço troca entre retícula e cor. As setas, ou um toque no gabinete, giram a
            TV.
          </span>
        </figure>
      </div>

      <div className="sv-varal">
        <p className="sv-rot" id="sv-elenco-rot">
          <b>Elenco</b> · as provas secando
        </p>
        {/* o convite pro clique, à mão, na voz do set (PO, 2026-12-14) */}
        <p className="sv-convite">
          <span className="sv-no-mouse">clica</span>
          <span className="sv-no-toque">toca</span> num card,
          <br />
          ele vira. ninguém morde
          <svg className="sv-convite-seta" viewBox="0 0 90 70" aria-hidden="true">
            <path d="M84 10 C 52 4, 22 14, 14 58 M 5 46 L 14 59 L 24 47" />
          </svg>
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
