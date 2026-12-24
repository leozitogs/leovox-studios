// A cena entre o load e o site: quem entra decide se é com som. Fundo preto,
// o mesmo do load; a marca verde do load vira o selo do vinil. A escolha
// vale pra trilha e pras animações em laço (lib/som).

import {
  type CSSProperties,
  type PointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'
import { gsap } from '../lib/gsap'
import { escolheSom, mudaPouso } from '../lib/som'
import { hasWebGL } from '../lib/webgl'
import type { Palco } from './palco'
import { ARTE_SELO } from './selo'
import './som.css'

/** Rede lenta ou 3D que não veio: a pergunta entra sem o disco 3D. */
const ESPERA_MS = 3500
/** As letras já assentaram e nada se mexe: hora de desenhar o site. */
const PREPARA_MS = 1400

interface Props {
  marcaRef: RefObject<HTMLDivElement | null>
  /** o site pode subir: a mesma saída que o load sempre teve */
  segue: () => void
  /** desenha o site fora da tela, pra ele subir sem travar */
  prepara?: () => void
  /** o site já assentou */
  assentou: boolean
  aoFim: () => void
}

const calmoAgora = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function SoltaOSom({ marcaRef, segue, prepara, assentou, aoFim }: Props) {
  const raiz = useRef<HTMLElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const palco = useRef<Palco | null>(null)
  const [plano, setPlano] = useState(false)
  const [fase, setFase] = useState<'monta' | 'pede' | 'vai'>('monta')
  const [pegando, setPegando] = useState(false)
  const decidiu = useRef(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let vivo = true
    mudaPouso('fora')
    const calmo = calmoAgora()

    const pede = () => {
      if (!vivo) return
      setFase('pede')
      // quem usa leitor de tela ou teclado chega na pergunta
      raiz.current?.focus({ preventScroll: true })
    }
    const semDisco = () => {
      if (!vivo || decidiu.current) return
      palco.current?.destroi()
      palco.current = null
      if (marcaRef.current) gsap.set(marcaRef.current, { autoAlpha: 0 })
      setPlano(true)
      pede()
    }

    let desistiu = false
    const prazo = window.setTimeout(() => {
      desistiu = true
      semDisco()
    }, ESPERA_MS)
    const chega = hasWebGL()
      ? import('./palco').then((m) => m.montaPalco(el, calmo, semDisco))
      : Promise.reject(new Error('sem webgl'))
    chega.then(
      (p) => {
        window.clearTimeout(prazo)
        if (!vivo || desistiu) {
          p.destroi()
          return
        }
        palco.current = p
        p.entra(marcaRef.current)
        // as palavras entram com o disco ainda assentando
        gsap.delayedCall(calmo ? 0 : 1.35, pede)
      },
      () => {
        window.clearTimeout(prazo)
        if (!desistiu) semDisco()
      },
    )

    return () => {
      vivo = false
      window.clearTimeout(prazo)
      palco.current?.destroi()
      palco.current = null
      mudaPouso('pronto')
    }
  }, [marcaRef])

  useEffect(() => {
    if (fase !== 'pede' || !prepara) return
    const t = window.setTimeout(prepara, PREPARA_MS)
    return () => window.clearTimeout(t)
  }, [fase, prepara])

  // o site assentou: o disco já é o do canto, e o papel cresce em volta dele
  useEffect(() => {
    if (!assentou) return
    if (!palco.current || calmoAgora()) {
      aoFim()
      return
    }
    palco.current.pousa()
    mudaPouso('chegando')
    const fim = window.setTimeout(aoFim, 420)
    return () => window.clearTimeout(fim)
  }, [assentou, aoFim])

  function escolhe(com: boolean) {
    if (decidiu.current || fase !== 'pede') return
    decidiu.current = true
    // dentro do gesto: fora dele o navegador não libera o som
    escolheSom(com)
    setFase('vai')
    setPegando(false)
    if (palco.current) palco.current.sai(com, segue)
    else segue()
  }

  const solta = (ev: PointerEvent) => {
    if (!pegando) return
    ev.currentTarget.releasePointerCapture(ev.pointerId)
    setPegando(false)
    if (palco.current?.solta()) escolhe(true)
  }

  const dica = (para: 'com' | 'sem' | null) => palco.current?.dica(para)

  return (
    <>
      <section
        ref={raiz}
        className="som"
        data-fase={fase}
        data-plano={plano}
        data-pegando={pegando}
        aria-labelledby="som-titulo"
        aria-describedby="som-nota"
        tabIndex={-1}
        onPointerMove={(ev) => {
          palco.current?.cursor(ev.clientX, ev.clientY)
          palco.current?.leva(ev.clientX)
        }}
        onPointerDown={(ev) => {
          if (fase !== 'pede' || (ev.target as Element).closest('button')) return
          if (!palco.current?.pega(ev.clientX, ev.clientY)) return
          ev.currentTarget.setPointerCapture(ev.pointerId)
          setPegando(true)
        }}
        onPointerUp={solta}
        onPointerCancel={() => {
          palco.current?.solta()
          setPegando(false)
        }}
      >
        <div className="som-quadro">
          <h2 id="som-titulo" className="som-sr">
            Solta o som?
          </h2>
          <Palavra texto="SOLTA" vem="cima" />
          <Palavra texto="O SOM?" vem="baixo" />
          <div className="som-acoes">
            <button
              type="button"
              className="som-com"
              onClick={() => escolhe(true)}
              onPointerEnter={() => dica('com')}
              onPointerLeave={() => dica(null)}
              onFocus={() => dica('com')}
              onBlur={() => dica(null)}
            >
              <Recorte de="com" />
              <Barras />
              <span>Entrar com som</span>
            </button>
            <button
              type="button"
              className="som-sem"
              onClick={() => escolhe(false)}
              onPointerEnter={() => dica('sem')}
              onPointerLeave={() => dica(null)}
              onFocus={() => dica('sem')}
              onBlur={() => dica(null)}
            >
              <Recorte de="sem" />
              <Barras />
              <span>Entrar sem som</span>
            </button>
            <p id="som-nota" className="som-nota">
              Sem som, as animações param.{' '}
              <span className="som-no-disco">
                Dá pra trocar no disco do canto.
                <span className="som-sr"> É o botão Trilha sonora e animações.</span>
              </span>
              <span className="som-no-menu">Dá pra trocar no menu.</span>
            </p>
          </div>
          {plano ? (
            <div className="som-plano" aria-hidden="true">
              <img src={ARTE_SELO} alt="" />
            </div>
          ) : null}
        </div>
      </section>
      <div ref={host} className="som-palco" aria-hidden="true" />
    </>
  )
}

/** Largura de cada letra na Anton a 100 px: a palavra enche a caixa. */
const ANTON: Record<string, number> = {
  S: 46.1,
  O: 48.6,
  L: 39.8,
  T: 39.6,
  A: 48.5,
  M: 74.6,
  '?': 49.2,
  ' ': 23.4,
}

/** Letreiro letra por letra: cada uma espera fora da tela, em qualquer
 *  tamanho (a conta está no som.css), e cai no lugar na sua vez. */
function Palavra({ texto, vem }: { texto: string; vem: 'cima' | 'baixo' }) {
  const larguras = [...texto].map((l) => ANTON[l]!)
  const total = larguras.reduce((a, l) => a + l, 0)
  return (
    <span className="som-palavra" data-vem={vem} aria-hidden="true">
      {[...texto].map((letra, i) => {
        if (letra === ' ') return null
        const antes = larguras.slice(0, i).reduce((a, l) => a + l, 0)
        const estilo = {
          left: `${(antes / total) * 100}%`,
          width: `${(larguras[i]! / total) * 100}%`,
          '--i': i,
          '--torce': `${i % 2 ? 11 : -9}deg`,
        } as CSSProperties
        return (
          <svg
            key={i}
            className="som-letra"
            style={estilo}
            viewBox={`0 0 ${larguras[i]} 86.5`}
            preserveAspectRatio="none"
          >
            <text y="86.5">{letra}</text>
          </svg>
        )
      })}
    </span>
  )
}

const RECORTE = {
  com: 'M1.5 12 L31 3 L64 9 L98.5 1 L100 80 L71 90 L37 86 L3 99 Z',
  sem: 'M1 9 L44 1 L99 11 L97 93 L55 99 L3 89 Z',
}

/** O papel do botão, cortado à tesoura como o balão do menu. A sombra é
 *  uma folha à parte, que fica parada quando o papel sobe e afunda. */
function Recorte({ de }: { de: 'com' | 'sem' }) {
  const quadro = {
    viewBox: '0 0 100 100',
    preserveAspectRatio: 'none',
    'aria-hidden': true,
    focusable: false,
  } as const
  return (
    <>
      <svg className="som-recorte som-recorte-sombra" {...quadro}>
        <path d={RECORTE[de]} />
      </svg>
      <svg className="som-recorte som-recorte-frente" {...quadro}>
        <path className="som-recorte-papel" d={RECORTE[de]} />
        <path className="som-recorte-tinta" d={RECORTE[de]} />
      </svg>
    </>
  )
}

/** O som em cinco barras: de pé com som, no chão sem ele. */
function Barras() {
  return (
    <span className="som-barras" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
