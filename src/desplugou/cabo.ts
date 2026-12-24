// O cabo da tomada, em Verlet puro (sem Three: testável no Node). Um fio de
// pontos em pixels da tela, y pra baixo: uma ponta sai do rabo do plugue, a
// outra some pela lateral. O meio pesa e deita no chão da janela.

export type Fio = {
  x: Float32Array
  y: Float32Array
  /** a posição do passo anterior: a velocidade mora aqui */
  px: Float32Array
  py: Float32Array
  /** comprimento de cada gomo */
  gomo: number
}

export const PONTOS = 34
const PESO = 2600
const AMORTECE = 0.985

/** Estica o fio de a até b, com folga pra fazer barriga. */
export function estende(ax: number, ay: number, bx: number, by: number, folga: number): Fio {
  const x = new Float32Array(PONTOS)
  const y = new Float32Array(PONTOS)
  for (let i = 0; i < PONTOS; i++) {
    const t = i / (PONTOS - 1)
    x[i] = ax + (bx - ax) * t
    y[i] = ay + (by - ay) * t + Math.sin(t * Math.PI) * 60
  }
  const gomo = (Math.hypot(bx - ax, by - ay) * folga) / (PONTOS - 1)
  return { x, y, px: x.slice(), py: y.slice(), gomo }
}

export type Ponta = {
  x: number
  y: number
  /** pra onde o fio sai (unitário): o começo é duro, feito o de verdade */
  dx: number
  dy: number
}

/** Um passo: a ponta 0 presa em `ponta`, a última em (bx, by). */
export function puxaFio(f: Fio, ponta: Ponta, bx: number, by: number, chao: number, dt: number) {
  const n = PONTOS - 1
  const { x, y, px, py, gomo } = f
  const h = Math.min(dt, 1 / 30) / 2
  for (let s = 0; s < 2; s++) {
    for (let i = 1; i < n; i++) {
      const vx = (x[i]! - px[i]!) * AMORTECE
      const vy = (y[i]! - py[i]!) * AMORTECE
      px[i] = x[i]!
      py[i] = y[i]!
      x[i] = x[i]! + vx
      y[i] = y[i]! + vy + PESO * h * h
    }
    for (let k = 0; k < 14; k++) {
      x[0] = ponta.x
      y[0] = ponta.y
      x[n] = bx
      y[n] = by
      for (let i = 0; i < n; i++) {
        const dx = x[i + 1]! - x[i]!
        const dy = y[i + 1]! - y[i]!
        const d = Math.hypot(dx, dy) || 1
        const e = (d - gomo) / d
        const a = i === 0 ? 0 : i + 1 === n ? 1 : 0.5
        const b = i + 1 === n ? 0 : i === 0 ? 1 : 0.5
        x[i] = x[i]! + dx * e * a
        y[i] = y[i]! + dy * e * a
        x[i + 1] = x[i + 1]! - dx * e * b
        y[i + 1] = y[i + 1]! - dy * e * b
      }
      // borracha não faz quina: três pontos seguidos nunca dobram demais
      for (let i = 0; i + 2 <= n; i++) {
        const dx = x[i + 2]! - x[i]!
        const dy = y[i + 2]! - y[i]!
        const d = Math.hypot(dx, dy) || 1
        const minimo = gomo * 1.86
        if (d >= minimo) continue
        const e = ((d - minimo) / d) * 0.3
        if (i > 0) {
          x[i] = x[i]! + dx * e
          y[i] = y[i]! + dy * e
        }
        if (i + 2 < n) {
          x[i + 2] = x[i + 2]! - dx * e
          y[i + 2] = y[i + 2]! - dy * e
        }
      }
      // os três primeiros gomos seguem o plugue
      for (let i = 1; i <= 3; i++) {
        const duro = 0.5 / i
        x[i] = x[i]! + (ponta.x + ponta.dx * gomo * i - x[i]!) * duro
        y[i] = y[i]! + (ponta.y + ponta.dy * gomo * i - y[i]!) * duro
      }
      for (let i = 1; i < n; i++)
        if (y[i]! > chao) {
          y[i] = chao
          // o chão segura: o cabo arrasta, não escorrega
          px[i] = px[i]! + (x[i]! - px[i]!) * 0.06
        }
    }
  }
}

/** O traço que vai pra tela: a média com os vizinhos tira a tremida. */
export function alisa(f: Fio, sx: Float32Array, sy: Float32Array) {
  sx.set(f.x)
  sy.set(f.y)
  for (let v = 0; v < 4; v++)
    for (let i = 1; i < PONTOS - 1; i++) {
      sx[i] = sx[i]! * 0.5 + (sx[i - 1]! + sx[i + 1]!) * 0.25
      sy[i] = sy[i]! * 0.5 + (sy[i - 1]! + sy[i + 1]!) * 0.25
    }
}

/** Onde tudo mora, pela janela: escala do modelo, tomada e plugue solto. */
export function lugares(w: number, h: number) {
  const emPe = w < h
  const k = emPe ? Math.min(w * 0.13, h * 0.075) : Math.min(w * 0.062, h * 0.13)
  return emPe
    ? { k, tomada: [w * 0.66, h * 0.525], plugue: [w * 0.4, h * 0.63], chao: h * 0.8 }
    : {
        k,
        tomada: [w * 0.6, h * 0.7],
        // no celular deitado, o texto ocupa mais da esquerda
        plugue: [w * (h < 500 ? 0.42 : 0.385), h * 0.755],
        chao: h - 26,
      }
}
