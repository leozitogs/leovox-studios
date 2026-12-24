import { describe, expect, it } from 'vitest'
import { estende, lugares, type Ponta, PONTOS, puxaFio } from '../src/desplugou/cabo'

const ponta: Ponta = { x: 600, y: 700, dx: -0.8, dy: 0.6 }
const roda = (f: ReturnType<typeof estende>, p: Ponta, quadros: number, chao = 860) => {
  for (let i = 0; i < quadros; i++) puxaFio(f, p, -180, 790, chao, 1 / 60)
}

describe('o cabo da tomada', () => {
  it('fica preso nas duas pontas e nunca fura o chão', () => {
    const f = estende(ponta.x, ponta.y, -180, 790, 1.2)
    roda(f, ponta, 400)
    expect(f.x[0]).toBeCloseTo(600, 0)
    expect(f.y[PONTOS - 1]).toBeCloseTo(790, 0)
    for (const y of f.y.slice(0, -1)) expect(y).toBeLessThanOrEqual(861)
  })

  it('assenta: parado, não treme', () => {
    const f = estende(ponta.x, ponta.y, -180, 790, 1.2)
    roda(f, ponta, 600)
    const antes = f.y.slice()
    roda(f, ponta, 1)
    antes.forEach((y, i) => expect(Math.abs(f.y[i]! - y)).toBeLessThan(0.6))
  })

  it('aguenta um puxão sem explodir', () => {
    const f = estende(ponta.x, ponta.y, -180, 790, 1.2)
    roda(f, { ...ponta, x: 1700, y: 60 }, 60)
    roda(f, { ...ponta, x: 500, y: 700 }, 120)
    for (const v of [...f.x, ...f.y]) {
      expect(Number.isFinite(v)).toBe(true)
      expect(Math.abs(v)).toBeLessThan(4000)
    }
  })
})

describe('o lugar das peças', () => {
  it.each([
    [1846, 883],
    [1366, 768],
    [390, 844],
    [768, 1024],
    [844, 390],
    [667, 320],
  ])('em %ix%i o plugue e a tomada cabem sem se tocar', (w, h) => {
    const { k, tomada, plugue } = lugares(w, h)
    expect(tomada[0]! - plugue[0]!).toBeGreaterThan(k * 1.1)
    for (const [x, y] of [tomada, plugue] as [number, number][]) {
      expect(x - k).toBeGreaterThan(0)
      expect(x + k).toBeLessThan(w)
      expect(y + k).toBeLessThan(h)
    }
  })
})
