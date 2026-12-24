// A ponte entre a página (texto, chave, foco) e o 3D (plugue, cabo): quem
// aperta e quem arrasta pedem a mesma coisa, ligar.

export type Fase =
  /** solto, esperando a mão */
  | 'solto'
  /** andando sozinho até a tomada */
  | 'indo'
  /** encaixado, conferindo a internet */
  | 'ligado'
  /** sem internet: a tomada cospe o plugue */
  | 'cuspido'

type Ouvinte = (fase: Fase) => void

let fase: Fase = 'solto'
const ouvintes = new Set<Ouvinte>()

export const agora = () => fase

export function muda(nova: Fase) {
  if (nova === fase) return
  fase = nova
  ouvintes.forEach((f) => f(nova))
}

export function ouve(f: Ouvinte): () => void {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

/** O que muda a cada quadro não passa pelo React. */
export const mao = { x: 0, y: 0, ativa: false }
export const plugueNaTela = { x: 0, y: 0, raio: 0 }

export const emCimaDoPlugue = (x: number, y: number) =>
  Math.hypot(x - plugueNaTela.x, y - plugueNaTela.y) < plugueNaTela.raio

/** Tem internet de verdade? O navegador jura que sim até em rede sem saída,
 *  então quem responde é o próprio site. */
export async function temSinal(): Promise<boolean> {
  try {
    const r = await fetch(`/favicon/favicon.svg?sinal=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    return r.ok
  } catch {
    return false
  }
}
