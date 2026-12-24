// O contorno dos prédios: uma faixa de verde chapado, cortada à mão, que
// acompanha o topo da foto. Some do meio pras pontas enquanto a frase cai:
// cada trecho afina até virar nada, sem transparência. Função pura do
// progresso, então a volta é a ida ao contrário.

import { nitidez } from '../../lib/ponto'
import { FOTO, SILHUETA } from './silhueta'

const PASSO = 5 // px da foto entre amostras
const ALTURA = 46 // quanto a faixa sobe acima do prédio
const LADO = 30 // quanto ela sai pros lados nas quinas
const ONDA = 0.5 // largura da onda que apaga, em fração da meia tela
const SOBRA = 60 // a faixa passa da borda da foto

const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** Espessura (1 a 0) num ponto: d é a distância do meio (0) à ponta (1). */
export function espessura(d: number, progresso: number): number {
  const frente = limitar(progresso) * (1 + ONDA)
  const t = limitar((d - frente + ONDA) / ONDA)
  return t * t * (3 - 2 * t)
}

// ruído determinístico: o recorte é irregular, mas é sempre o mesmo
const sorte = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}
const ruido = (v: number) => {
  const i = Math.floor(v)
  const f = v - i
  return sorte(i) + (sorte(i + 1) - sorte(i)) * f * f * (3 - 2 * f)
}

// a silhueta em amostras regulares, com sobra dos dois lados
const N = Math.ceil((FOTO.largura + SOBRA * 2) / PASSO) + 1
const TOPO = (() => {
  const saida = new Float32Array(N)
  let j = 0
  for (let i = 0; i < N; i += 1) {
    const x = limitar(i * PASSO - SOBRA, 0, FOTO.largura - 1)
    while (j < SILHUETA.length - 4 && SILHUETA[j + 2]! < x) j += 2
    const [x0, y0, x1, y1] = [SILHUETA[j]!, SILHUETA[j + 1]!, SILHUETA[j + 2]!, SILHUETA[j + 3]!]
    saida[i] = y0 + (y1 - y0) * limitar((x - x0) / Math.max(1, x1 - x0))
  }
  return saida
})()

/** A borda de fora da faixa, em px da foto, pares x, y. */
export function bordaDeFora(progresso: number, meia: number): number[] {
  const pontos: number[] = []
  let ax = 0
  let ay = 0
  for (let i = 0; i < N; i += 1) {
    const x = i * PASSO - SOBRA
    const k = espessura(Math.abs(x - FOTO.largura / 2) / meia, progresso)
    let y = TOPO[i]!
    if (k > 0) {
      const alcance = Math.round((LADO * k) / PASSO)
      for (let d = -alcance; d <= alcance; d += 1) y = Math.min(y, TOPO[limitar(i + d, 0, N - 1)]!)
      // largo e lento no grosso da faixa, curto e seco no corte
      y -= ALTURA * k * (0.62 + 0.75 * ruido(x / 210 + 3)) + 9 * k * (ruido(x / 34) - 0.5)
    }
    // quina reta demais entrega o computador: a parede ganha tremor
    const partes = i ? Math.max(1, Math.ceil(Math.abs(y - ay) / 12)) : 1
    for (let p = 1; p <= partes; p += 1) {
      const qy = i ? ay + ((y - ay) * p) / partes : y
      const qx = i ? ax + ((x - ax) * p) / partes : x
      const tremor = partes > 1 ? 11 * k * (ruido(qy / 26 + 50) - 0.5) : 0
      pontos.push(qx + tremor, qy)
    }
    ax = x
    ay = y
  }
  return pontos
}

/** Pinta a faixa no canvas, no mesmo enquadramento de `cover` da foto. */
export function pintarContorno(canvas: HTMLCanvasElement, progresso: number): void {
  const largura = canvas.offsetWidth
  const altura = canvas.offsetHeight
  const c = canvas.getContext('2d')
  if (!c || !largura || !altura) return
  const ppp = nitidez(largura, altura)
  const w = Math.round(largura * ppp)
  const h = Math.round(altura * ppp)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, h)
  if (progresso >= 1) return

  const escala = Math.max(w / FOTO.largura, h / FOTO.altura)
  c.setTransform(
    escala,
    0,
    0,
    escala,
    (w - FOTO.largura * escala) / 2,
    (h - FOTO.altura * escala) / 2,
  )
  const pontos = bordaDeFora(progresso, w / escala / 2)
  c.fillStyle = getComputedStyle(canvas).color
  c.beginPath()
  for (let i = 0; i < pontos.length; i += 2) c.lineTo(pontos[i]!, pontos[i + 1]!)
  // a borda de dentro é o próprio prédio, com 2px por baixo pra não abrir fresta
  for (let i = N - 1; i >= 0; i -= 1) {
    const x = i * PASSO - SOBRA
    const k = espessura(Math.abs(x - FOTO.largura / 2) / (w / escala / 2), progresso)
    c.lineTo(x, TOPO[i]! + (k > 0 ? 2 : 0))
  }
  c.fill()
}
