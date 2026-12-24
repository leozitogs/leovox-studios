// Capa de capítulo: uma folha off-white de papel rasgado pendurada por
// uma fita sobre o palco escuro. Composição de cartaz: o número da
// frente em tinta cheia, grande o bastante pra vazar do papel, o nome
// no alto, a retícula entrando por duas quinas e, no canto de baixo, o
// que a frente entrega anotado à mão. A folha é solta: o cursor e a
// câmera a balançam (física em useFolhas).

import type { FrenteInfo } from '../frentes'
import { rasgo } from '../rasgo'

type Props = { readonly frente: FrenteInfo; readonly semente: number }

export function Capa({ frente, semente }: Props) {
  return (
    <section
      className="pl-painel tr-capa"
      data-panel-kind="capa"
      data-panel-id={`capa-${frente.id}`}
      data-frente={frente.id}
      aria-labelledby={`tr-capa-${frente.id}`}
    >
      <div className="tr-capa-folha" data-folha="capa">
        <span className="tr-sombra" aria-hidden="true" />
        <div className="tr-capa-papel" style={{ clipPath: rasgo(semente) }}>
          <span className="tr-capa-num" aria-hidden="true">
            {frente.numero}
          </span>
          <p className="tr-capa-kicker">Frente {frente.numero} de 03</p>
          <h3 className="tr-capa-nome" id={`tr-capa-${frente.id}`}>
            {frente.nome}
          </h3>
          <ul className="tr-capa-entregas" role="list">
            {frente.entregas.map((entrega) => (
              <li key={entrega}>
                <svg viewBox="0 0 30 24" aria-hidden="true">
                  <path d="M2 13c9-1 16-1 25-2M18 3c3 3 6 5 9 8-4 3-7 6-9 10" />
                </svg>
                {entrega}
              </li>
            ))}
          </ul>
        </div>
        <span className="tr-fita tr-fita--capa" aria-hidden="true" />
      </div>
    </section>
  )
}
