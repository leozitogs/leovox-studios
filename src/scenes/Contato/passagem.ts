// A passagem do Sobre pro Contato (decisões 100 a 102 do PO): as polaroids
// caem do varal com a folha parada; depois a página volta a rolar, um vão
// de board liso separa a folha do cartaz e o papel fica verde aos poucos,
// na mesma medida do scroll. Função pura do scroll, igual na volta.

/** Quanto a folha fica parada (em telas) enquanto as provas caem. */
export const TRAVA = 0.4
/** O board liso entre o fim da folha e o topo do cartaz, em telas: o
 *  bastante pra boca do megafone, que passa do topo do cartaz, não
 *  encostar na folha. */
export const VAO = 0.25
/** Onde o verde começa e fecha: a base da tela final, em telas. Começa
 *  quando a última prova já está caindo. */
export const TINTA_ABRE = 1 + VAO + 0.12
export const TINTA_FECHA = 0.35
/** Onde a câmera da passagem começa a ouvir: um pouco antes da trava. */
export const INICIO = 1 + VAO + TRAVA + 0.2

export const limitar = (v: number) => Math.min(1, Math.max(0, v))
const suave = (t: number) => t * t * (3 - 2 * t)

export type Passagem = {
  /** O que a folha do Sobre deixa de subir, em telas (0 a TRAVA). */
  trava: number
  /** A queda das provas (0 a 1). */
  queda: number
  /** O verde (0 a 1): quanto o papel já virou o verde da marca. */
  tinta: number
}

/**
 * base é o topo da tela final em telas a partir do topo da janela: 0 é o
 * quadro final. A base do Sobre fica VAO + TRAVA acima dela; com a trava
 * cheia, só VAO.
 */
export function passagem(base: number): Passagem {
  const solta = 1 + VAO + TRAVA - base
  return {
    trava: Math.min(TRAVA, Math.max(0, solta)),
    queda: limitar(solta / TRAVA),
    tinta: suave(limitar((TINTA_ABRE - base) / (TINTA_ABRE - TINTA_FECHA))),
  }
}
