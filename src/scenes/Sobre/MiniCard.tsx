// A miniatura do porta-card no varal: a frente impressa no acrílico (pintada
// pela mesma arte do card aberto) pendurada no fio pela sua própria corda.
// Tudo em preto e branco: a cor só aparece quando o card abre.
//
// A corda é um laço de verdade, em duas camadas: a perna da frente sai do
// furo, sobe pela frente do card e do fio e dobra por cima dele; a perna de
// trás desce por trás do fio e do card e volta pelo furo (o furo é vazado, e
// ela aparece através dele). Um pedaço do fio é redesenhado entre as duas
// camadas, girando ao contrário do balanço da prova, pra continuar no lugar
// do fio de verdade: é ele que esconde a perna de trás no cruzamento.

import { useEffect, useMemo, useRef } from 'react'
import type { Prova, Tema } from './conteudo'
import { miniatura } from './card3d/arte'

type P = readonly [number, number]

// o SVG da corda, em px: o fio em y = FIO, o furo do card em y = FURO
const MEIO = 40
const FIO = 30
const FURO = 108
/** do centro do furo até onde a corda se apoia, na borda de baixo */
const APOIO = 5
/** onde começa o card (a sombra da perna da frente cai dele pra baixo) */
const CARD = 92
const ABRE: Record<Tema['corda'], number> = { bolinhas: 8, cordao: 7, trancado: 6 }
const GROSSO: Record<Tema['corda'], number> = { bolinhas: 2.5, cordao: 2.1, trancado: 2.4 }

function bezier(a: P, b: P, c: P, d: P, t: number): P {
  const u = 1 - t
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ]
}

// o laço, como duas linhas de pontos: a frente e o fundo
function laco(tipo: Tema['corda']) {
  const s = ABRE[tipo]
  const r = GROSSO[tipo]
  const esq: P = [MEIO - s / 2, FIO + 1]
  const dir: P = [MEIO + s / 2, FIO + 1]
  const alto = FIO - r - s * 0.7
  // a dobra por cima do fio: a frente vai até o alto do outro lado, onde
  // a corda passa pra trás dele
  const dobra = Array.from({ length: 13 }, (_, i) =>
    bezier(esq, [esq[0], alto], [dir[0], alto], dir, (i / 12) * 0.82),
  )
  // a corda desce pelo furo e se apoia na borda de baixo dele (é ali que o
  // peso do card pendura): a perna da frente chega até essa borda
  const frente: P[] = [[MEIO, FURO + APOIO], esq, ...dobra]
  const atras = dobra[dobra.length - 1]!
  const fundo: P[] = [
    atras,
    bezier(esq, [esq[0], alto], [dir[0], alto], dir, 1),
    [MEIO, FURO + APOIO],
  ]
  return { frente, fundo }
}

const caminho = (pts: readonly P[]) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')

// pontos em passo igual ao longo de uma linha
function passo(pts: readonly P[], espaco: number) {
  const fora: P[] = [pts[0]!]
  let sobra = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i]!
    const [bx, by] = pts[i + 1]!
    const d = Math.hypot(bx - ax, by - ay)
    let t = espaco - sobra
    while (t <= d) {
      fora.push([ax + ((bx - ax) * t) / d, ay + ((by - ay) * t) / d])
      t += espaco
    }
    sobra = d - (t - espaco)
  }
  return fora
}

// a sombra da perna da frente no acrílico: só onde ela passa sobre o card
function sombra(frente: readonly P[]): P[] {
  const [h, topo] = [frente[0]!, frente[1]!]
  const t = (CARD - h[1]) / (topo[1] - h[1])
  return [
    [h[0] + 1.6, h[1] + 1],
    [h[0] + (topo[0] - h[0]) * t + 1.6, CARD],
  ]
}

function Linha({
  tipo,
  pts,
  lado,
}: {
  tipo: Tema['corda']
  pts: readonly P[]
  lado: 'frente' | 'fundo'
}) {
  if (tipo === 'bolinhas') {
    const r = GROSSO.bolinhas
    return (
      <g className={`sv-contas sv-contas--${lado}`}>
        {passo(pts, r * 2.05).map(([x, y], i) => (
          <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
            <circle r={r} />
            <circle className="sv-conta-luz" r={r * 0.36} cx={-r * 0.34} cy={-r * 0.38} />
          </g>
        ))}
      </g>
    )
  }
  const d = caminho(pts)
  return (
    <g className={`sv-cordel sv-cordel--${tipo} sv-cordel--${lado}`}>
      <path className="sv-cordel-traco" d={d} />
      <path className="sv-cordel-miolo" d={d} />
      {tipo === 'trancado' ? (
        <>
          <path className="sv-cordel-trama" d={d} transform="translate(-0.9 0)" />
          <path className="sv-cordel-trama" d={d} transform="translate(0.9 0)" />
        </>
      ) : null}
      {tipo === 'cordao' && lado === 'frente' ? <path className="sv-cordel-brilho" d={d} /> : null}
    </g>
  )
}

function Corda({ tipo }: { tipo: Tema['corda'] }) {
  const { frente, fundo } = useMemo(() => laco(tipo), [tipo])
  const caiNoCard = useMemo(() => caminho(sombra(frente)), [frente])
  return (
    <>
      {/* atrás do card: a perna que desce por trás e aparece pelo furo */}
      <svg className="sv-corda sv-corda--fundo" viewBox="0 0 80 120" aria-hidden="true">
        <Linha tipo={tipo} pts={fundo} lado="fundo" />
      </svg>
      {/* na frente do card: o pedaço do fio e a perna que dobra por cima */}
      <svg className="sv-corda sv-corda--frente" viewBox="0 0 80 120" aria-hidden="true">
        <path className="sv-corda-sombra" d={caiNoCard} />
        <line className="sv-corda-fio" x1="24" y1={FIO} x2="56" y2={FIO} />
        <Linha tipo={tipo} pts={frente} lado="frente" />
      </svg>
    </>
  )
}

export function MiniCard({ prova }: { prova: Prova }) {
  const tela = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = tela.current
    if (!c) return
    // se a arte não carregar, fica a chapa vazia: a prova continua clicável
    miniatura(prova, c).catch(() => undefined)
  }, [prova])
  return (
    <>
      <Corda tipo={prova.tema.corda} />
      <canvas
        ref={tela}
        className={`sv-mini${prova.foto ? ' is-real' : ''}`}
        width={480}
        height={720}
        aria-hidden="true"
      />
    </>
  )
}
