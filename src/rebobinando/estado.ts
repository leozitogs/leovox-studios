// A ponte entre a página (botão, aviso) e o 3D (bobina, película): girar com
// a mão e apertar o play terminam no mesmo lugar, a película toda dentro.

export type Fase =
  /** a película solta, esperando a mão */
  | 'solta'
  /** o play puxa tudo de volta */
  | 'puxando'
  /** tudo dentro: conferindo se o site abriu */
  | 'dentro'
  /** ainda não: a película escapa de novo */
  | 'escapou'
  /** o site abriu */
  | 'voltou'

type Ouvinte = (fase: Fase) => void

let fase: Fase = 'solta'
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

/** O que muda a cada quadro não passa pelo React. `giro` é o que a mão andou
 *  desde o último quadro, em radianos, horário positivo. */
export const mao = { ativa: false, giro: 0 }

/** Quem quer saber quanto da película já voltou: a palavra anda junto. */
export const volta: { mostra: (p: number) => void } = { mostra: () => {} }

/** Fechado pra manutenção, o site responde 503 em qualquer página. */
export async function siteAbriu(): Promise<boolean> {
  try {
    const r = await fetch('/', {
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    return r.ok
  } catch {
    return false
  }
}
