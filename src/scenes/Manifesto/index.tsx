// Cena 2 · Manifesto · A Leovox fala.
// O caderno (direção do PO, 2026-07-05; redesenho de 2026-12-13): UMA
// página longa de scroll natural. Os 4 atos empilham em fluxo normal
// sobre a mesma folha pautada em que o Hero cola a foto (textura e pauta
// em tinta preta fraca, que continuam do palco do Hero sem emenda). A
// palavra-script ("recusa.", "feio.") tem contorno de tinta irregular;
// o Ato 3 fecha com o 081 de Recife escrito a mão em retícula e o Ato 4
// com ISSO É LEOVOX. ao lado de SONHOS. As entradas de cada ato são CSS
// puro disparado pela classe is-on quando o ato entra em quadro.

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { medidaDoPonto } from '../../lib/ponto'
import { Caderno } from './Caderno'
import { Reticula081 } from './Reticula081'
import { useManifestoScroll } from './useManifestoScroll'
import './manifesto.css'

// Jitter de DIVISÃO: rotação e baseline próprias por letra, no span
// interno, pra não brigar com o transform da entrada. Metade do antigo.
const JITTER: Array<[number, number]> = [
  [-1.75, 3],
  [1, -2.5],
  [-0.75, 2],
  [1.75, -3],
  [-1.5, 2.5],
  [1.25, -1],
  [-1, 3.5],
  [1.5, -2],
]

const ACT_LABELS = ['Recusa', 'Diagnóstico', 'Solução', 'Assinatura']

function Letters({ text, jitter = false }: { text: string; jitter?: boolean }) {
  return (
    <>
      {[...text].map((c, i) =>
        c === ' ' ? (
          <span key={i} className="mf-sp" />
        ) : (
          <span key={i} className="mf-ch" style={{ '--i': i } as CSSProperties}>
            <span
              className="mf-chi"
              style={
                jitter
                  ? ({
                      '--jr': `${JITTER[i % JITTER.length][0]}deg`,
                      '--jy': `calc(${JITTER[i % JITTER.length][1]} * var(--ponto))`,
                    } as CSSProperties)
                  : undefined
              }
            >
              {c}
            </span>
          </span>
        ),
      )}
    </>
  )
}

// Letras do wordmark do ato 4: spans limpos que a fisica do cursor
// transforma em tempo real (o transform e 100% do rAF, sem brigar
// com a entrada, que anima a linha inteira por fora).
function WLetters({ text }: { text: string }) {
  return (
    <>
      {[...text].map((c, i) =>
        c === ' ' ? (
          <span key={i} className="mf-wsp" />
        ) : (
          <span key={i} className="mf-wch">
            {c}
          </span>
        ),
      )}
    </>
  )
}

// Kicker do ato, como o cabeçalho de página de caderno.
function Kicker({ n }: { n: number }) {
  return (
    <p className="mf-kicker mf-in">
      ATO {String(n).padStart(2, '0')} · {ACT_LABELS[n - 1].toUpperCase()}
    </p>
  )
}

// Linha de título: o texto nasce de uma máscara, de baixo pra cima.
function Linha({
  i,
  children,
  className = '',
}: {
  i: number
  children: ReactNode
  className?: string
}) {
  return (
    <span className={`mf-linha ${className}`} style={{ '--l': i } as CSSProperties}>
      <span className="mf-linha-in">{children}</span>
    </span>
  )
}

// O contorno da palavra-script: a mesma palavra em tinta preta, por trás
// do verde, com a borda deslocada pelo filtro #mf-borda-irregular, como
// tinta que vazou da tela da serigrafia. Fica fora da árvore de acesso.
function Borda({ children }: { children: string }) {
  return (
    <span className="mf-borda" aria-hidden="true">
      {children}
    </span>
  )
}

// Sticker colado no caderno com um pedaço de fita.
function Sticker({ nome, className, r }: { nome: string; className: string; r: number }) {
  return (
    <span
      className={`mf-st ${className}`}
      style={{ '--r': `${r}deg` } as CSSProperties}
      aria-hidden="true"
    >
      <img
        src={`/commons/stickers/${nome}.webp`}
        width={512}
        height={512}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </span>
  )
}

export function Manifesto() {
  const sectionRef = useRef<HTMLElement>(null)
  useManifestoScroll(sectionRef)

  // O wordmark do ato 4 reage ao cursor (referencia Field Day): cada
  // letra perto dele abre caminho com fisica de mola e volta deslizando
  // quando o cursor sai. Gesto em tempo real, fora do scroll, rodando
  // somente com o ato em cena.
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ato = section.querySelector<HTMLElement>('.mf-ato-4')
    if (!ato) return
    const chars = Array.from(ato.querySelectorAll<HTMLElement>('.mf-wch'))
    if (chars.length === 0) return
    const state = chars.map(() => ({ x: 0, y: 0, r: 0 }))

    let mx = -9999
    let my = -9999
    // só o mouse de verdade: o toque emite um mousemove no fim do gesto, e
    // as letras ficariam abertas depois de o dedo sair
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      mx = event.clientX
      my = event.clientY
    }
    // no toque quem encosta é o dedo, inclusive enquanto a página rola
    const onToque = (event: TouchEvent) => {
      const dedo = event.touches[0]
      mx = dedo ? dedo.clientX : -9999
      my = dedo ? dedo.clientY : -9999
    }
    const TOQUES = ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const
    window.addEventListener('pointermove', onMove)
    TOQUES.forEach((t) => window.addEventListener(t, onToque, { passive: true }))

    let raf = 0
    // o retângulo de cada letra é lido antes de qualquer escrita: ler e
    // escrever intercalado recalcula o estilo da página uma vez por letra
    const centros = chars.map(() => ({ x: 0, y: 0 }))
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (!ato.classList.contains('is-on')) return
      // longe do cursor e tudo assentado: nada a ler nem a escrever
      const parado = state.every((s) => Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.r) < 0.05)
      const longe = 240 * medidaDoPonto()
      if (parado) {
        const r = ato.getBoundingClientRect()
        const fora =
          mx < r.left - longe || mx > r.right + longe || my < r.top - longe || my > r.bottom + longe
        if (fora) return
      }
      for (let i = 0; i < chars.length; i += 1) {
        const rect = chars[i]!.getBoundingClientRect()
        centros[i]!.x = rect.left + rect.width / 2
        centros[i]!.y = rect.top + rect.height / 2
      }
      // na tela estreita as letras são menores: o alcance encolhe junto
      const alcance = Math.min(longe, window.innerWidth * 0.3)
      const empurrao = 52 * (alcance / 240)
      for (let i = 0; i < chars.length; i += 1) {
        const dx = centros[i]!.x - mx
        const dy = centros[i]!.y - my
        const dist = Math.hypot(dx, dy) || 1
        const force = Math.max(0, 1 - dist / alcance)
        const s = state[i]!
        s.x += ((dx / dist) * force * empurrao - s.x) * 0.14
        s.y += ((dy / dist) * force * empurrao - s.y) * 0.14
        s.r += ((dx > 0 ? 1 : -1) * force * 8 - s.r) * 0.14
        chars[i]!.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg)`
      }
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      TOQUES.forEach((t) => window.removeEventListener(t, onToque))
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      className="manifesto"
      aria-label="Manifesto Leovox"
      data-harness-scene="manifesto"
    >
      <nav className="mf-act-nav" aria-label="Atos do Manifesto" aria-hidden="true" inert>
        {ACT_LABELS.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`mf-act-nav-btn ${index === 0 ? 'is-active' : ''}`}
            data-manifesto-act={index + 1}
            aria-label={`Ir para o ato ${index + 1}: ${label}`}
            aria-current={index === 0 ? 'step' : undefined}
            style={{ '--act-i': index } as CSSProperties}
          >
            <span className="mf-act-nav-track" aria-hidden="true" />
          </button>
        ))}
      </nav>

      {/* o filtro da borda irregular das palavras-script */}
      <svg className="mf-filtros" aria-hidden="true" focusable="false">
        <filter id="mf-borda-irregular" x="-10%" y="-20%" width="120%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="7" />
          <feDisplacementMap
            in="SourceGraphic"
            scale="9"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>

      {/* a folha pautada em sticky: as linhas num canvas de um viewport que
          acompanha a rolagem da página inteira */}
      <div className="mf-bg" aria-hidden="true">
        <Caderno />
      </div>

      {/* Ato 1 · Recusa · a frase enorme empilhada e as três recusas */}
      <section
        id="manifesto-ato-1"
        className="mf-ato mf-ato-1"
        aria-labelledby="manifesto-titulo-1"
      >
        <Kicker n={1} />
        {/* o título leva a coluna de stickers do respiro: hang loose, claquete
            e paz medidos em em do título, no desenho do PO (2026-12-14) */}
        <div className="mf-titulo-1">
          <h2 id="manifesto-titulo-1" className="mf-title mf-title-1">
            <Linha i={0}>A LEOVOX</Linha> <Linha i={1}>NASCEU DE</Linha>{' '}
            <Linha i={2}>
              UMA{' '}
              <em className="mf-script mf-stamp-in">
                <Borda>recusa.</Borda>
                recusa.
              </em>
            </Linha>
          </h2>
          <Sticker nome="hang" className="mf-st-hang" r={-10} />
          <Sticker nome="claquete" className="mf-st-claquete" r={6} />
          <Sticker nome="paz" className="mf-st-paz" r={9} />
        </div>
        <ol className="mf-recusas" role="list">
          <li className="mf-in d3">
            <span className="mf-num" aria-hidden="true">
              01
            </span>
            A recusa de <span className="mf-risco">se encaixar</span>.
          </li>
          <li className="mf-in d4">
            <span className="mf-num" aria-hidden="true">
              02
            </span>
            A recusa de escolher entre criativo ou técnico.
          </li>
          <li className="mf-in d5">
            <span className="mf-num" aria-hidden="true">
              03
            </span>
            A recusa de achar que marca boa é{' '}
            <span className="mf-rabisco">
              só logo bonito <span className="mf-note">sério?</span>
            </span>
            .
          </li>
        </ol>
        <Sticker nome="urso" className="mf-st-urso" r={-7} />
        <Sticker nome="estouro" className="mf-st-estouro" r={14} />
      </section>

      {/* Ato 2 · Diagnóstico · o erro e a exclamação do tamanho da frase */}
      <section
        id="manifesto-ato-2"
        className="mf-ato mf-ato-2"
        aria-labelledby="manifesto-titulo-2"
      >
        <Kicker n={2} />
        <Sticker nome="rec" className="mf-st-rec" r={-8} />
        <div className="mf-diag">
          <h2 id="manifesto-titulo-2" className="mf-title mf-title-2">
            <Linha i={0}>O MERCADO</Linha>{' '}
            <Linha i={1}>
              ERROU{' '}
              <em className="mf-script mf-stamp-in">
                <Borda>feio.</Borda>
                feio.
              </em>
            </Linha>
          </h2>
          {/* a exclamação da altura da frase inteira, colada ao lado */}
          <Sticker nome="exclamacao" className="mf-st-exclamacao" r={8} />
        </div>
      </section>

      {/* Ato 3 · Solução · a tese e o 081 de Recife */}
      <section
        id="manifesto-ato-3"
        className="mf-ato mf-ato-3"
        aria-labelledby="manifesto-titulo-3"
      >
        <div className="mf-ht" aria-hidden="true" />
        <Kicker n={3} />
        <h2
          id="manifesto-titulo-3"
          className="mf-tese"
          aria-label="A LEOVOX É O QUE ACONTECE QUANDO VOCÊ IGNORA ESSA DIVISÃO."
        >
          <span aria-hidden="true">
            <Linha i={0} className="mf-t1">
              A LEOVOX É O QUE ACONTECE
            </Linha>
            <Linha i={1} className="mf-t2">
              QUANDO VOCÊ <span className="mf-sticker">IGNORA</span>
            </Linha>
            <Linha i={2} className="mf-t3">
              <span className="mf-essa">ESSA</span>
              <span className="mf-divisao-l">
                <Letters text="DIVISÃO." jitter />
              </span>
            </Linha>
          </span>
        </h2>
        {/* o 081 de Recife em retícula verde, no canto alto da página */}
        <div className="mf-081r" aria-hidden="true">
          <Reticula081 />
          <span className="mf-081r-k">Recife, PE</span>
        </div>
      </section>

      {/* Ato 4 · Assinatura · a frase larga, o wordmark vivo e o selo */}
      <section
        id="manifesto-ato-4"
        className="mf-ato mf-ato-4"
        aria-labelledby="manifesto-titulo-4"
      >
        <Kicker n={4} />
        <h2 id="manifesto-titulo-4" className="mf-aqui">
          <span className="mf-aq mf-aq-t1">AQUI SE FAZ COM</span>{' '}
          <span className="mf-junto">
            <span className="mf-marca mf-marca-1">INTENÇÃO</span>
            <span className="mf-aq mf-aq-t2">, COM</span>
          </span>{' '}
          <span className="mf-marca mf-marca-2">TÉCNICA</span>{' '}
          <span className="mf-aq mf-aq-t3">E COM</span>{' '}
          <span className="mf-junto">
            <span className="mf-marca mf-marca-3">AUTENTICIDADE</span>
            <span className="mf-aq mf-aq-t4">.</span>
          </span>
        </h2>
        <div className="mf-wordmark">
          <span className="mf-sr">DESENVOLVA SEUS SONHOS.</span>
          <span aria-hidden="true">
            <span className="mf-wl mf-w1">
              <WLetters text="DESENVOLVA" />
            </span>
            <span className="mf-wl mf-w2">
              <WLetters text="SEUS SONHOS." />
            </span>
          </span>
          {/* o bilhete a lápis: chama pras letras, e a seta faz a curva
              até o fim de DESENVOLVA */}
          <span className="mf-encosta" aria-hidden="true">
            <span className="mf-enc-1">ei, psiu!</span>
            <span className="mf-enc-2">encosta nas letras aí</span>
          </span>
          <svg className="mf-enc-arrow" viewBox="0 0 160 120" aria-hidden="true">
            <path
              className="mf-enc-corpo"
              d="M150,8 C150,46 118,52 98,40 C82,30 96,12 110,26 C124,42 96,86 18,96"
              pathLength="1"
            />
            <path className="mf-enc-ponta" d="M40,80 L16,97 L42,108" pathLength="1" />
          </svg>
          {/* o fecho no respiro embaixo do bilhete, ao lado de SONHOS. */}
          <div className="mf-fecho">
            <p className="mf-selo">
              ISSO É <span className="mf-selo-leovox">LEOVOX.</span>
            </p>
          </div>
        </div>
      </section>
    </section>
  )
}
