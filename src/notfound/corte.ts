// A lâmina da 404 e a mola que abre a folha. Tudo aqui é conta pura,
// sem DOM: a cena, o rasgo desenhado e os testes leem do mesmo lugar.

/** Pontos do corte, em % da folha, da esquerda pra direita. O trecho
 *  entre 62 e 90 é reto de propósito: é onde o mascote apoia as mãos. */
export const CORTE: readonly (readonly [number, number])[] = [
  [0, 57.2],
  [9, 55.4],
  [17, 54.9],
  [26, 52.6],
  [35, 51.4],
  [43, 50.1],
  [52, 48.4],
  [62, 46.6],
  [90, 42.4],
  [94, 41.4],
  [100, 40.6],
]

const pontos = (lista: readonly (readonly [number, number])[]) =>
  lista.map(([x, y]) => `${x}% ${y}%`).join(', ')

/** A metade de cima: do topo da folha até a lâmina, com um fio a mais
 *  que a de baixo cobre: emendada, a folha não deixa fresta. */
export const METADE_CIMA = `polygon(0% 0%, 100% 0%, ${pontos([...CORTE].reverse().map(([x, y]) => [x, y + 0.3] as const))})`

/** A metade de baixo: da lâmina até o pé da folha. */
export const METADE_BAIXO = `polygon(${pontos(CORTE)}, 100% 100%, 0% 100%)`

/** O traço da lâmina, pra um viewBox de 100 por 100. */
export const TRACO = CORTE.map(([x, y]) => `${x},${y}`).join(' ')

/** Altura da lâmina (em % da folha) numa posição horizontal. */
export function alturaDoCorte(x: number): number {
  const fim = CORTE.findIndex(([px]) => px >= x)
  if (fim <= 0) return CORTE[fim === 0 ? 0 : CORTE.length - 1]![1]
  const [x0, y0] = CORTE[fim - 1]!
  const [x1, y1] = CORTE[fim]!
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}

export type Mola = { readonly x: number; readonly v: number }

/** Um passo de mola amortecida. O passo é fatiado: numa aba que volta
 *  do fundo o intervalo vem enorme e a conta explodiria. */
export function passoDaMola(
  mola: Mola,
  alvo: number,
  dt: number,
  rigidez: number,
  atrito: number,
): Mola {
  let { x, v } = mola
  const total = Math.min(Math.max(dt, 0), 0.1)
  const fatias = Math.max(1, Math.ceil(total / 0.008))
  const h = total / fatias
  for (let i = 0; i < fatias; i += 1) {
    v += (rigidez * (alvo - x) - atrito * v) * h
    x += v * h
  }
  return { x, v }
}

/** Quanto a folha quer abrir: 0 emendada, 1 aberta. A mão na fita puxa
 *  as metades; o cursor perto do rasgo abre um pouco mais. */
export function alvoDaFolha(estado: {
  readonly cortada: boolean
  readonly emendando: boolean
  readonly naFita: boolean
  readonly proximidade: number
}): number {
  if (!estado.cortada || estado.emendando) return 0
  if (estado.naFita) return 0.45
  return 1 + 0.2 * Math.min(Math.max(estado.proximidade, 0), 1)
}

/** Inclinação do trecho reto da lâmina, em graus, numa folha de
 *  108% x 112% da janela. É nela que o mascote se deita. */
export function anguloDoApoio(largura: number, altura: number) {
  const [a, b] = [CORTE[7]!, CORTE[8]!]
  return (Math.atan2((b[1] - a[1]) * 1.12 * altura, (b[0] - a[0]) * 1.08 * largura) * 180) / Math.PI
}
