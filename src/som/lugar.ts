// As contas da cena "Solta o som?", puras: onde o disco fica e quando a
// agulha está em cima dele.

/** O quadro em que a cena foi desenhada, deitado e em pé. */
const DEITADO = { w: 1846, h: 883, cx: 1178, cy: 491, r: 428 }
const EM_PE = { w: 900, h: 1600, cx: 398, cy: 905, r: 336 }

export function lugar(w: number, h: number) {
  const q = w / h < 1.05 ? EM_PE : DEITADO
  const u = Math.min(w / q.w, h / q.h)
  return {
    emPe: q === EM_PE,
    u,
    cx: w / 2 + (q.cx - q.w / 2) * u,
    cy: h / 2 + (q.cy - q.h / 2) * u,
    r: q.r * u,
  }
}

/** O braço, em radianos: solto do lado de fora e com a agulha no sulco. */
export const BRACO = { fora: 0.42, perto: 0.2, longe: 0.6, sulco: 0.02, some: 1.7 }

/** Quanto o arrasto (em raios do disco) leva o braço. */
export function arrasta(de: number, anda: number) {
  return Math.min(0.62, Math.max(0, de + anda * 0.95))
}

/** Soltou aqui, a agulha cai no disco. */
export const noDisco = (braco: number) => braco < 0.22

/** O giro inteiro mais perto, pra parar com o desenho em pé. */
export const voltaInteira = (a: number) => Math.round(a / (Math.PI * 2)) * Math.PI * 2
