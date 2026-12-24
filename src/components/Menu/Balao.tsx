// Os dois balões, recortados à tesoura: papel branco na borda, tinta preta
// grossa, sombra dura, lascas verdes nas quinas e a coroa de pontas em cima.

const CORPO = 'M14 46 L45 35 L70 42 L108 36 L115 94 L78 97 L57 125 L54 99 L7 97 L14 71 Z'
const COROA = 'M31 39 L22 20 L41 27 L50 5 L62 24 L80 9 L79 35 L70 38 L46 31 Z'
const SELO = 'M88 9 L113 5 L134 21 L131 48 L107 57 L84 43 Z'

export function BalaoPequeno({ fechar = false }: { fechar?: boolean }) {
  return (
    <span className="balao" aria-hidden="true">
      <svg viewBox="0 0 140 132" focusable="false">
        <g className="balao-papel">
          <path d={COROA} />
          <path d={CORPO} />
          <path d={CORPO} transform="translate(5 5)" />
          {fechar ? null : <path d={SELO} />}
        </g>
        <path className="balao-coroa" d={COROA} />
        <path className="balao-sombra" d={CORPO} transform="translate(5 5)" />
        <path className="balao-corpo" d={CORPO} />
        <path className="balao-lasca" d="M17 49 L43 39.5 L27 52 L17 66 Z" />
        <path className="balao-lasca" d="M109 60 L112 91 L86 93.5 L104 82 Z" />
        {fechar ? (
          <path className="balao-x" d="M42 52 L79 83 M79 51 L43 85" />
        ) : (
          <>
            <path className="balao-sombra" d={SELO} transform="translate(3 4)" />
            <path className="balao-selo" d={SELO} />
          </>
        )}
      </svg>
      {/* os pontos dançam por cima, cada um na sua camada: dentro do desenho,
          o balão inteiro se refazia a cada quadro */}
      {fechar ? null : (
        <span className="balao-pontos">
          <i />
          <i />
          <i />
        </span>
      )}
    </span>
  )
}

/** Estica com a tela: as pontas acompanham, a espessura da tinta não. */
export function BalaoGrande() {
  const corpo = 'M5 9 L38 3 L64 7 L97 2 L99 40 L95 90 L88 91 L90 100 L70 92 L3 95 L6 60 L1 34 Z'
  const coroa = 'M8 8 L5 -2.5 L17 1.5 L24 -6.5 L33 0.5 L46 -5 L45 5 L38 4 Z'
  return (
    <svg
      className="balao balao-grande"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <g className="balao-papel">
        <path d={coroa} />
        <path d={corpo} />
      </g>
      <path className="balao-coroa" d={coroa} />
      <path className="balao-corpo" d={corpo} />
      <path className="balao-lasca" d="M6.4 10 L30 5.4 L10.5 11.4 L4 28 Z" />
      <path className="balao-lasca" d="M97.4 56 L93.8 88.8 L72 90.4 L91.5 85.5 Z" />
    </svg>
  )
}
