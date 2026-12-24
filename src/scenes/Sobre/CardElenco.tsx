// O card do elenco · a prova clicada no varal vira um porta-card de acrílico
// pendurado na sua cordinha, num diálogo modal. Com WebGL, o card é 3D de
// verdade (card3d/Card3D): chapa com espessura, a corda passando pelo furo
// com física, e cada pessoa com o seu recorte, a sua chapa e a sua corda.
// Sem WebGL, entra o card plano em SVG, que vira por CSS 3D.
// A ficha está sempre no DOM pra quem usa leitor de tela.

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Seguro } from '../../components/ErrorBoundary/Seguro'
import { gsap } from '../../lib/gsap'
import { getLenis, startLenis, stopLenis } from '../../lib/lenis'
import type { Prova } from './conteudo'

const Card3D = lazy(() => import('./card3d/Card3D'))

type Props = {
  readonly prova: Prova
  /** a polaroid de onde o card sai: o foco volta pra ela */
  readonly origem: HTMLElement
  readonly aoFechar: () => void
}

let webgl: boolean | null = null
function temWebgl() {
  if (webgl === null) {
    try {
      const c = document.createElement('canvas')
      webgl = !!(c.getContext('webgl2') ?? c.getContext('webgl'))
    } catch {
      webgl = false
    }
  }
  return webgl
}

const reduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- o card plano (sem WebGL) ----------

const CHAPA = 'M16 0 H184 L200 16 V284 L184 300 H16 L0 284 V16 Z'
const FURO = 'M100 9 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z'
const JANELA =
  'M24 44 L70 38 L76 30 L98 36 L150 32 L178 46 L171 72 L181 98 L169 122 L177 160 L167 196 L175 222 L121 216 L104 227 L86 214 L30 220 L36 186 L22 150 L32 118 L20 86 L30 64 Z'

function CardPlano({
  prova,
  verso,
  aoVirar,
}: {
  prova: Prova
  verso: boolean
  aoVirar: () => void
}) {
  const card = useRef<HTMLDivElement>(null)
  const { ficha, tema, numero } = prova
  useEffect(() => {
    gsap.to(card.current, {
      rotationY: verso ? 180 : 0,
      duration: reduzido() ? 0 : 0.8,
      ease: 'back.out(1.4)',
      overwrite: true,
    })
  }, [verso])
  const corpo = { fontSize: ficha.letreiro.length > 5 ? '34px' : '46px' }
  return (
    <div className="ce-palco" aria-hidden="true">
      <div ref={card} className="ce-card" onClick={aoVirar}>
        <div className="ce-face ce-frente">
          <svg className="ce-arte" viewBox="0 0 200 300">
            <defs>
              <clipPath id={`ce-janela-${numero}`}>
                <path d={JANELA} />
              </clipPath>
            </defs>
            <path d={CHAPA + ' ' + FURO} fill="#000" fillRule="evenodd" />
            <rect
              x="14"
              y="26"
              width="172"
              height="206"
              className="ce-janela-fundo"
              clipPath={`url(#ce-janela-${numero})`}
            />
            <image
              href={prova.janela}
              x="14"
              y="26"
              width="172"
              height="206"
              preserveAspectRatio="xMidYMin slice"
              clipPath={`url(#ce-janela-${numero})`}
              className="ce-foto"
            />
            <path d={JANELA} className="ce-borda" />
            <g className="ce-letreiro">
              <text x="100" y="267" className="ce-letreiro-fora" style={corpo}>
                {ficha.letreiro}
              </text>
              <text x="100" y="267" className="ce-letreiro-dentro" style={corpo}>
                {ficha.letreiro}
              </text>
              <text x="100" y="287" className="ce-letreiro-assina">
                Leovox Studios · {numero}
              </text>
            </g>
          </svg>
          <img
            className="ce-st ce-st--1"
            src={`/commons/stickers/${tema.stickers[0]}.webp`}
            alt=""
          />
          <img
            className="ce-st ce-st--2"
            src={`/commons/stickers/${tema.stickers[1]}.webp`}
            alt=""
          />
          <span className="ce-tag ce-tag--quem">{tema.etiquetas[0]}</span>
        </div>
        <div className="ce-face ce-verso">
          <svg className="ce-arte" viewBox="0 0 200 300">
            <path d={CHAPA + ' ' + FURO} fill="#19BC00" fillRule="evenodd" />
            <rect x="24" y="34" width="152" height="232" fill="#000" />
          </svg>
          <div className="ce-ficha">
            <p className="ce-ficha-kicker">Elenco · prova {numero}</p>
            <p className="ce-ficha-nome">{ficha.nome}</p>
            <p className="ce-ficha-funcao">{ficha.funcao}</p>
            <ul className="ce-ficha-linhas">
              {ficha.linhas.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p className="ce-ficha-frase">{ficha.frase}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------- o diálogo ----------

export function CardElenco({ prova, origem, aoFechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const fundo = useRef<HTMLDivElement>(null)
  const [verso, setVerso] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [tres, setTres] = useState(temWebgl)
  const [calmo, setCalmo] = useState(reduzido)
  const { ficha } = prova
  const id = `ce-nome-${prova.numero}`

  useLayoutEffect(() => {
    dialogo.current!.showModal()
    stopLenis()
    if (!reduzido())
      gsap.fromTo(fundo.current, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' })
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const muda = () => setCalmo(mq.matches)
    mq.addEventListener('change', muda)
    return () => {
      mq.removeEventListener('change', muda)
      startLenis()
      getLenis()?.resize()
    }
  }, [])

  const virar = () => {
    if (!saindo) setVerso((v) => !v)
  }

  const acabou = useRef(false)
  const terminar = () => {
    if (acabou.current) return
    acabou.current = true
    dialogo.current?.close()
    origem.querySelector<HTMLElement>('.sv-prova-abrir')?.focus({ preventScroll: true })
    aoFechar()
  }

  const fechar = () => {
    // pedir de novo durante a saída encerra na hora
    if (saindo) return terminar()
    setSaindo(true)
    if (reduzido()) return terminar()
    gsap.to(fundo.current, { opacity: 0, duration: 0.5, delay: 0.15, ease: 'power2.in' })
    // sem 3D, o card plano só some com o fundo. Com 3D, o card sobe e avisa;
    // se o quadro parar (contexto perdido), o relógio fecha mesmo assim
    gsap.delayedCall(tres ? 1.2 : 0.65, terminar)
  }

  return (
    <dialog
      ref={dialogo}
      className={`ce${tres ? ' is-3d' : ''}`}
      aria-labelledby={id}
      data-tema={prova.tema.frente}
      onCancel={(ev) => {
        ev.preventDefault()
        fechar()
      }}
    >
      <div ref={fundo} className="ce-fundo" onClick={fechar} aria-hidden="true" />
      {tres ? (
        <div className="ce3" aria-hidden="true">
          {/* o pacote do card pode não baixar: entra o card plano */}
          <Seguro aoCair={() => setTres(false)}>
            <Suspense fallback={null}>
              <Card3D
                prova={prova}
                verso={verso}
                aoVirar={virar}
                aoFora={fechar}
                saindo={saindo}
                aoSair={terminar}
                calmo={calmo}
              />
            </Suspense>
          </Seguro>
        </div>
      ) : (
        <CardPlano prova={prova} verso={verso} aoVirar={virar} />
      )}

      {/* a ficha, pra quem lê com leitor de tela: a mesma do verso */}
      <div className="sv-so-leitor">
        <h2 id={id}>{ficha.nome}</h2>
        <p>
          {ficha.funcao}, prova {prova.numero} do elenco.
        </p>
        <ul role="list">
          {ficha.linhas.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p>{ficha.frase}</p>
      </div>

      <div className="ce-controles" inert={saindo}>
        <button type="button" className="ce-botao" aria-pressed={verso} onClick={virar}>
          Virar o card
        </button>
        <button type="button" className="ce-botao ce-botao--fechar" onClick={fechar}>
          Fechar
        </button>
      </div>
    </dialog>
  )
}
