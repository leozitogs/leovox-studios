// A película solta: o caminho que ela faz na tela e o quanto dele ainda está
// de fora. Sem Three, pra testar no Node. Pixels da janela, y pra baixo, z
// pra quem olha.

export type Lugar = {
  /** centro da bobina */
  cx: number
  cy: number
  /** raio da bobina */
  r: number
  emPe: boolean
}

/** Abaixo desta altura, de lado, é celular deitado (igual no CSS). */
const DEITADO = 500

export function lugar(w: number, h: number): Lugar {
  const emPe = w < h
  // celular deitado: a bobina vai pra esquerda e o recado ocupa a direita
  if (!emPe && h < DEITADO)
    return { cx: w * 0.27, cy: h * 0.68, r: Math.min(h * 0.27, w * 0.14), emPe }
  return emPe
    ? { cx: w * 0.5, cy: h * 0.485, r: Math.min(w * 0.32, h * 0.155), emPe }
    : { cx: w * 0.5, cy: h * 0.66, r: Math.min(h * 0.3, w * 0.165), emPe }
}

/** O rolo engorda conforme a película volta. */
export const MAGRO = 0.4
export const GORDO = 0.84
export const rolo = (p: number) => {
  const t = Math.min(1, Math.max(0, p))
  // a área do rolo cresce por igual, então o raio cresce pela raiz
  return Math.sqrt(MAGRO * MAGRO + (GORDO * GORDO - MAGRO * MAGRO) * t)
}

export type Caminho = {
  n: number
  x: Float32Array
  y: Float32Array
  z: Float32Array
  /** distância andada até cada ponto */
  s: Float32Array
  total: number
}

type P3 = readonly [number, number, number]
const POR_TRECHO = 22

/** Catmull-Rom pelos pontos, com a distância acumulada. */
export function traca(pontos: readonly P3[]): Caminho {
  const n = (pontos.length - 1) * POR_TRECHO + 1
  const c: Caminho = {
    n,
    x: new Float32Array(n),
    y: new Float32Array(n),
    z: new Float32Array(n),
    s: new Float32Array(n),
    total: 0,
  }
  const de = (i: number) => pontos[Math.min(pontos.length - 1, Math.max(0, i))]!
  for (let k = 0; k < n; k++) {
    const i = Math.min(pontos.length - 2, Math.floor(k / POR_TRECHO))
    const t = k / POR_TRECHO - i
    const [a, b, d, e] = [de(i - 1), de(i), de(i + 1), de(i + 2)]
    const eixo = (j: 0 | 1 | 2) =>
      0.5 *
      (2 * b[j] +
        (d[j] - a[j]) * t +
        (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t +
        (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t)
    c.x[k] = eixo(0)
    c.y[k] = eixo(1)
    c.z[k] = eixo(2)
    if (k > 0)
      c.s[k] =
        c.s[k - 1]! +
        Math.hypot(c.x[k]! - c.x[k - 1]!, c.y[k]! - c.y[k - 1]!, c.z[k]! - c.z[k - 1]!)
  }
  c.total = c.s[n - 1]!
  return c
}

/** Sai por cima do rolo, entre os dois discos (`dir` é o plano deles), dá uma
 *  volta no ar e vai embora pela esquerda. */
export function caminho(w: number, l: Lugar, sai: P3, dir: P3): Caminho {
  const { cx, cy, r, emPe } = l
  const reto = (d: number): P3 => [
    sai[0] + dir[0] * r * d,
    sai[1] + dir[1] * r * d,
    sai[2] + dir[2] * r * d,
  ]
  const z = sai[2] + dir[2] * r * 1.25
  if (emPe) {
    const v = r * 0.42
    const ox = cx - r * 1.02
    const oy = cy + r * 0.82
    return traca([
      sai,
      reto(0.6),
      reto(1.12),
      [cx - r * 1.28, cy + r * 0.3, z],
      [ox - v * 0.4, oy - v * 0.2, z + r * 0.3],
      [ox + v * 0.5, oy + v * 0.75, z + r * 0.7],
      [ox + v * 1.5, oy - v * 0.1, z + r],
      [ox + v * 0.4, oy - v * 0.7, z + r * 1.3],
      [ox - v * 1.4, oy + v * 0.3, z + r * 1.6],
      [-w * 0.3, oy + v, z + r * 1.6],
      [-w * 1.6, oy + v, z + r * 1.6],
    ])
  }
  const v = r * 0.52
  const ox = cx - r * 2.35
  const oy = cy + r * 0.42
  return traca([
    sai,
    reto(0.6),
    reto(1.15),
    [cx - r * 1.72, cy + r * 0.02, z],
    [ox + v * 0.55, oy + v * 0.62, z + r * 0.2],
    [ox - v * 0.35, oy + v * 0.78, z + r * 0.4],
    [ox - v, oy, z + r * 0.7],
    [ox - v * 0.2, oy - v * 0.92, z + r],
    [ox + v * 0.85, oy - v * 0.3, z + r * 1.3],
    [ox + v * 0.1, oy + v * 0.75, z + r * 1.6],
    [ox - v * 1.9, oy + v * 0.95, z + r * 1.7],
    [-r * 0.9, oy - v * 0.1, z + r * 1.7],
    [-r * 5, oy - v * 0.1, z + r * 1.7],
  ])
}

/** O ponto a `s` pixels da bobina, escrito em `alvo`. */
export function ponto(c: Caminho, s: number, alvo: { x: number; y: number; z: number }) {
  const q = Math.min(c.total, Math.max(0, s))
  let a = 0
  let b = c.n - 1
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (c.s[m]! <= q) a = m
    else b = m
  }
  const t = (q - c.s[a]!) / (c.s[b]! - c.s[a]! || 1)
  alvo.x = c.x[a]! + (c.x[b]! - c.x[a]!) * t
  alvo.y = c.y[a]! + (c.y[b]! - c.y[a]!) * t
  alvo.z = c.z[a]! + (c.z[b]! - c.z[a]!) * t
}
