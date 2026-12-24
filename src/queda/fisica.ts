// O peso das letras da "Deu ruim!": caixas rígidas que caem, batem, tombam
// e param. Sem DOM, pra rodar no teste, e sem import, porque vai inteira
// dentro do HTML (a tela existe justamente pra quando nada mais baixa).

export type Corpo = {
  x: number
  y: number
  /** ângulo, em radianos */
  a: number
  vx: number
  vy: number
  va: number
  /** meia largura e meia altura */
  w: number
  h: number
  /** inverso da massa e da inércia */
  im: number
  ii: number
  /** João-bobo: volta sozinho pra posição de leitura */
  prumo: boolean
}

export type Mundo = {
  corpos: Corpo[]
  largura: number
  chao: number
  /** a mão: qual corpo, onde pegou (no corpo) e pra onde puxa */
  mao: { i: number; lx: number; ly: number; x: number; y: number } | null
  /** segundos seguidos sem quase nada se mexer */
  calmo: number
}

type Contato = {
  a: Corpo
  b: Corpo | null
  nx: number
  ny: number
  x: number
  y: number
  fundo: number
  jn: number
  jt: number
  quique: number
}

export const GRAVIDADE = 3200
const ATRITO = 0.55
const PASSOS = 5
const VOLTAS = 8
const FOLGA = 0.6

export function corpo(x: number, y: number, larg: number, alt: number, prumo = false): Corpo {
  const m = larg * alt
  return {
    x,
    y,
    a: 0,
    vx: 0,
    vy: 0,
    va: 0,
    w: larg / 2,
    h: alt / 2,
    im: 1 / m,
    ii: 12 / (m * (larg * larg + alt * alt)),
    prumo,
  }
}

type Ponto = [number, number]

/** Os quatro cantos, no sentido horário a partir do de cima à esquerda. */
export function cantos(c: Corpo): Ponto[] {
  const co = Math.cos(c.a)
  const s = Math.sin(c.a)
  const lados: Ponto[] = [
    [-c.w, -c.h],
    [c.w, -c.h],
    [c.w, c.h],
    [-c.w, c.h],
  ]
  return lados.map(([x, y]) => [c.x + x * co - y * s, c.y + x * s + y * co])
}

/** Corta o segmento pelo plano n·p <= limite. */
function corta(seg: Ponto[], nx: number, ny: number, limite: number): Ponto[] {
  const [p, q] = seg
  if (!p || !q) return []
  const dp = p[0] * nx + p[1] * ny - limite
  const dq = q[0] * nx + q[1] * ny - limite
  const sai: Ponto[] = []
  if (dp <= 0) sai.push(p)
  if (dq <= 0) sai.push(q)
  if (dp * dq < 0) {
    const t = dp / (dp - dq)
    sai.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t])
  }
  return sai
}

/** O quanto b fica longe de a, medido pelas quatro faces de a. */
function faces(a: Corpo, pb: Ponto[]) {
  const co = Math.cos(a.a)
  const s = Math.sin(a.a)
  const eixos = [
    [co, s, a.w, a.h],
    [-s, co, a.h, a.w],
    [-co, -s, a.w, a.h],
    [s, -co, a.h, a.w],
  ] as const
  let melhor = { d: -Infinity, nx: 0, ny: 0, m: 0, meio: 0 }
  for (const [nx, ny, m, meio] of eixos) {
    let d = Infinity
    for (const [x, y] of pb) d = Math.min(d, (x - a.x) * nx + (y - a.y) * ny - m)
    if (d > melhor.d) melhor = { d, nx, ny, m, meio }
  }
  return melhor
}

function encosta(a: Corpo, b: Corpo): Contato[] {
  const raio = Math.hypot(a.w, a.h) + Math.hypot(b.w, b.h)
  if (Math.hypot(a.x - b.x, a.y - b.y) > raio) return []
  const pa = cantos(a)
  const pb = cantos(b)
  const fa = faces(a, pb)
  if (fa.d > 0) return []
  const fb = faces(b, pa)
  if (fb.d > 0) return []
  // a face de referência é a que menos entrou
  const vira = fb.d > fa.d + 0.05
  const f = vira ? fb : fa
  const r = vira ? b : a
  const outra = vira ? pa : pb
  // a face do outro corpo que mais encara a de referência
  let k = 0
  let pior = Infinity
  for (let i = 0; i < 4; i++) {
    const p = outra[i]!
    const q = outra[(i + 1) % 4]!
    const t = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const e = ((q[1] - p[1]) / t) * f.nx - ((q[0] - p[0]) / t) * f.ny
    if (e < pior) {
      pior = e
      k = i
    }
  }
  const tx = -f.ny
  const ty = f.nx
  const c = r.x * tx + r.y * ty
  let seg = corta([outra[k]!, outra[(k + 1) % 4]!], tx, ty, c + f.meio)
  seg = corta(seg, -tx, -ty, -c + f.meio)
  const sinal = vira ? -1 : 1
  return seg.flatMap(([x, y]) => {
    const d = (x - r.x) * f.nx + (y - r.y) * f.ny - f.m
    if (d > 0) return []
    return [novo(a, b, f.nx * sinal, f.ny * sinal, x, y, -d)]
  })
}

/** A normal sai de a e entra em b; b nulo é parede. */
function novo(
  a: Corpo,
  b: Corpo | null,
  nx: number,
  ny: number,
  x: number,
  y: number,
  fundo: number,
): Contato {
  const c: Contato = { a, b, nx, ny, x, y, fundo, jn: 0, jt: 0, quique: 0 }
  const [vx, vy] = relativa(c)
  const vn = vx * nx + vy * ny
  if (vn < -260) c.quique = -vn * 0.16
  return c
}

function relativa(c: Contato): Ponto {
  const { a, b, x, y } = c
  const ax = a.vx - a.va * (y - a.y)
  const ay = a.vy + a.va * (x - a.x)
  if (!b) return [-ax, -ay]
  return [b.vx - b.va * (y - b.y) - ax, b.vy + b.va * (x - b.x) - ay]
}

function empurra(c: Corpo, jx: number, jy: number, x: number, y: number) {
  c.vx += jx * c.im
  c.vy += jy * c.im
  c.va += ((x - c.x) * jy - (y - c.y) * jx) * c.ii
}

function massa(c: Contato, nx: number, ny: number) {
  let k = 0
  for (const o of [c.a, c.b]) {
    if (!o) continue
    const r = (c.x - o.x) * ny - (c.y - o.y) * nx
    k += o.im + r * r * o.ii
  }
  return k
}

function resolve(c: Contato, h: number) {
  const { a, b, nx, ny, x, y } = c
  let [vx, vy] = relativa(c)
  const volta = Math.max(c.quique, Math.min((Math.max(0, c.fundo - FOLGA) * 0.2) / h, 900))
  const jn = Math.max(0, c.jn + (volta - (vx * nx + vy * ny)) / massa(c, nx, ny))
  const dn = jn - c.jn
  c.jn = jn
  empurra(a, -nx * dn, -ny * dn, x, y)
  if (b) empurra(b, nx * dn, ny * dn, x, y)
  ;[vx, vy] = relativa(c)
  const teto = ATRITO * c.jn
  const jt = Math.max(-teto, Math.min(teto, c.jt - (-vx * ny + vy * nx) / massa(c, -ny, nx)))
  const dt = jt - c.jt
  c.jt = jt
  empurra(a, ny * dt, -nx * dt, x, y)
  if (b) empurra(b, -ny * dt, nx * dt, x, y)
}

function puxa(m: Mundo, h: number) {
  const mao = m.mao
  const c = mao && m.corpos[mao.i]
  if (!mao || !c) return
  const co = Math.cos(c.a)
  const s = Math.sin(c.a)
  const rx = mao.lx * co - mao.ly * s
  const ry = mao.lx * s + mao.ly * co
  const alvo = (falta: number, v: number) => Math.max(-3800, Math.min(3800, falta * 16)) - v
  const vx = alvo(mao.x - c.x - rx, c.vx - c.va * ry)
  const vy = alvo(mao.y - c.y - ry, c.vy + c.va * rx)
  // a massa vista do ponto onde a mão segura
  const kxx = c.im + ry * ry * c.ii
  const kyy = c.im + rx * rx * c.ii
  const kxy = -rx * ry * c.ii
  const det = kxx * kyy - kxy * kxy
  // a mão tem força, mas não atravessa a pilha
  const forca = (26000 * h) / c.im
  let jx = ((kyy * vx - kxy * vy) / det) * 0.7
  let jy = ((kxx * vy - kxy * vx) / det) * 0.7
  const j = Math.hypot(jx, jy)
  if (j > forca) {
    jx *= forca / j
    jy *= forca / j
  }
  empurra(c, jx, jy, c.x + rx, c.y + ry)
  c.va *= 1 - 3 * h
}

export function avanca(m: Mundo, dt: number) {
  const h = Math.min(dt, 1 / 30) / PASSOS
  for (let n = 0; n < PASSOS; n++) {
    for (const c of m.corpos) {
      c.vy += GRAVIDADE * h
      if (c.prumo) c.va += (-90 * Math.sin(c.a) - 7 * c.va) * h
    }
    puxa(m, h)
    const contatos: Contato[] = []
    m.corpos.forEach((a, i) => {
      for (const [x, y] of cantos(a)) {
        if (y > m.chao) contatos.push(novo(a, null, 0, 1, x, y, y - m.chao))
        if (x < 0) contatos.push(novo(a, null, -1, 0, x, y, -x))
        if (x > m.largura) contatos.push(novo(a, null, 1, 0, x, y, x - m.largura))
      }
      for (let k = i + 1; k < m.corpos.length; k++) contatos.push(...encosta(a, m.corpos[k]!))
    })
    for (let v = 0; v < VOLTAS; v++) for (const c of contatos) resolve(c, h)
    for (const c of m.corpos) {
      c.vx *= 1 - 0.25 * h
      c.va *= 1 - 0.9 * h
      c.x += c.vx * h
      c.y += c.vy * h
      c.a += c.va * h
    }
  }
  const mexe = m.corpos.some(
    (c) => Math.hypot(c.vx, c.vy) > 14 || Math.abs(c.va) * Math.hypot(c.w, c.h) > 14,
  )
  m.calmo = mexe || m.mao ? 0 : m.calmo + dt
}

// ---------- a palavra ----------

/** Cada letra da Anton em milésimos da altura: largura, altura, avanço e o
 *  respiro da esquerda. A última é a haste do "!", sem o ponto. */
export const LETRAS = [
  { t: 'D', w: 492, h: 1000, av: 574, lsb: 44 },
  { t: 'E', w: 413, h: 1000, av: 479, lsb: 44 },
  { t: 'U', w: 486, h: 1009, av: 551, lsb: 32 },
  { t: 'R', w: 489, h: 1000, av: 555, lsb: 44 },
  { t: 'U', w: 486, h: 1009, av: 551, lsb: 32 },
  { t: 'I', w: 193, h: 1000, av: 264, lsb: 35 },
  { t: 'M', w: 780, h: 1000, av: 868, lsb: 44 },
  { t: '!', w: 203, h: 728, av: 266, lsb: 31 },
] as const
const ESPACO = 210

export type Pose = { x: number; y: number; w: number; h: number }

/** A palavra de pé: o centro e o tamanho de cada letra, e o botão, que é o
 *  ponto da exclamação. Tela em pé quebra em duas linhas. */
export function arruma(largura: number, altura: number): { letras: Pose[]; botao: Pose } {
  const emPe = largura < altura
  const bw = Math.max(196, Math.min(260, largura * (emPe ? 0.34 : 0.13)))
  const bh = bw * 0.56
  const linhas = emPe ? [LETRAS.slice(0, 3), LETRAS.slice(3)] : [LETRAS.slice()]
  const util = largura * 0.92
  const u = emPe
    ? Math.min(util / 2510, (altura * 0.3) / 1000)
    : Math.min((util - bw) / 4320, (altura * 0.52) / 1000)
  const alto = u * 1000
  const topo = emPe ? altura * 0.16 : (altura - alto) * 0.42
  const letras: Pose[] = []
  let botao: Pose = { x: 0, y: 0, w: bw, h: bh }
  linhas.forEach((linha, l) => {
    const base = topo + alto * (l + 1) + (l ? alto * 0.12 : 0)
    const total = emPe
      ? linha.reduce((s, g) => s + g.av, 0) * u
      : linha.reduce((s, g) => s + g.av, 0) * u + ESPACO * u - 266 * u + bw
    let x = emPe ? largura * 0.04 : (largura - total) / 2
    linha.forEach((g, i) => {
      if (!emPe && i === 3) x += ESPACO * u
      const haste = g.t === '!'
      const cx = haste && !emPe ? x + bw / 2 : x + (g.lsb + g.w / 2) * u
      const h = (haste && emPe ? 1000 : g.h) * u
      // de lado, a haste sobe pra caber o botão embaixo dela
      const y = haste
        ? base - alto + h / 2 - (emPe ? 0 : Math.max(0, bh - alto * 0.24))
        : base - h / 2
      letras.push({ x: cx, y, w: g.w * u, h })
      if (haste)
        botao = emPe
          ? { x: largura / 2, y: Math.min(base + bh * 1.4, altura - bh), w: bw, h: bh }
          : { x: cx, y: base - bh / 2, w: bw, h: bh }
      x += g.av * u
    })
  })
  return { letras, botao }
}
