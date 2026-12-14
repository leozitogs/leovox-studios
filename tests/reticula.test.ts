// A retícula do 081 (Ato 3 do Manifesto): os pontos só nascem onde há
// tinta, a sombra enche embaixo, a entrada termina inteira e a lente do
// cursor nunca passa do chapado.

import { describe, expect, it } from 'vitest'
import {
  COLUNAS,
  escalaEntrada,
  montarReticula,
  raioComLente,
} from '../src/scenes/Manifesto/reticula'

// máscara de teste: a metade esquerda cheia de tinta, a direita vazia
function metade(w: number, h: number): Uint8ClampedArray {
  const alfa = new Uint8ClampedArray(w * h)
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w / 2; x += 1) alfa[y * w + x] = 255
  return alfa
}

describe('retícula do 081', () => {
  const w = 300
  const h = 200
  const ret = montarReticula(metade(w, h), w, h)

  it('só põe ponto onde há tinta', () => {
    expect(ret.pontos.length).toBeGreaterThan(0)
    expect(ret.pontos.every((p) => p.x < w / 2 + ret.celula)).toBe(true)
    expect(ret.celula).toBeCloseTo(w / COLUNAS)
  })

  it('a sombra enche embaixo', () => {
    const cheios = ret.pontos.filter((p) => p.x < w / 2 - ret.celula)
    const topo = cheios.reduce((a, p) => (p.y < a.y ? p : a))
    const base = cheios.reduce((a, p) => (p.y > a.y ? p : a))
    expect(base.r).toBeGreaterThan(topo.r)
  })

  it('a ordem de entrada fica entre 0 e 1', () => {
    expect(ret.pontos.every((p) => p.ordem >= 0 && p.ordem <= 1)).toBe(true)
  })

  it('a entrada começa vazia e termina inteira', () => {
    for (const ordem of [0, 0.5, 1]) {
      expect(escalaEntrada(0, ordem)).toBe(0)
      expect(escalaEntrada(1, ordem)).toBeCloseTo(1)
    }
  })

  it('a lente incha perto do cursor e não passa do chapado', () => {
    const r = 2
    const longe = raioComLente(r, 500, 50, 10, 1)
    const perto = raioComLente(r, 0, 50, 10, 1)
    expect(longe).toBe(r)
    expect(perto).toBeCloseTo(6)
    expect(raioComLente(r, 0, 50, 10, 0)).toBe(r)
    expect(raioComLente(8, 0, 50, 10, 1)).toBe(8)
  })
})
