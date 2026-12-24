// O mesmo plugue sem 3D, pra quando o navegador não tem WebGL.

const FIO_A = 'M-40 330 C160 390 260 90 430 130 S560 330 700 220'
const FIO_B = 'M1900 90 C1740 50 1660 330 1500 290 S1330 140 1210 192'

export function TomadaPlana() {
  return (
    <svg className="dp-plana" viewBox="0 0 1846 400" preserveAspectRatio="xMidYMax slice">
      <g fill="none" stroke="#000" strokeWidth="38" strokeLinecap="round">
        <path d={FIO_A} />
        <path d={FIO_B} />
      </g>
      <g className="dp-plana-plugue">
        <g transform="translate(700 220) rotate(-24)" stroke="#000" strokeWidth="9">
          <path d="M150-34h92v20h-92ZM150 16h92v20h-92Z" fill="#fbfbfb" />
          <path d="M-20-26 40-72H150V74H40L-20 28Z" fill="#d8cec5" strokeLinejoin="round" />
          <path d="M62-46V48M88-46V48M114-46V48" />
        </g>
      </g>
      <g transform="translate(1210 192) rotate(-26)" stroke="#000" strokeWidth="9">
        <path d="M20-26-40-76H-170V78H-40L20 28Z" fill="#c5f49d" strokeLinejoin="round" />
        <path d="M-62-48V50M-88-48V50M-114-48V50" />
        <path d="M-184-88h34V90h-34Z" fill="#c5f49d" />
      </g>
    </svg>
  )
}
