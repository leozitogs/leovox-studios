import { describe, expect, it } from 'vitest'
import { arrasta, BRACO, lugar, noDisco, voltaInteira } from '../src/som/lugar'

describe('Solta o som?: o lugar do disco', () => {
  it('cabe na largura em qualquer janela, deitada ou em pé', () => {
    for (const [w, h] of [
      [1846, 883],
      [1440, 900],
      [1024, 768],
      [844, 390],
      [390, 844],
      [320, 568],
    ] as const) {
      const l = lugar(w, h)
      expect(l.cx - l.r).toBeGreaterThan(0)
      expect(l.cx + l.r).toBeLessThan(w)
      expect(l.emPe).toBe(w < h)
    }
  })

  it('no celular o disco fica entre as palavras e os botões', () => {
    const l = lugar(390, 844)
    const topo = 844 / 2 - 800 * l.u
    expect(l.cy - l.r).toBeGreaterThan(topo + 494 * l.u)
    expect(l.cy + l.r).toBeLessThanOrEqual(topo + 1250 * l.u)
  })
})

describe('Solta o som?: a agulha', () => {
  it('solta fora do disco, não toca; levada até ele, toca', () => {
    expect(noDisco(BRACO.fora)).toBe(false)
    expect(noDisco(BRACO.sulco)).toBe(true)
    expect(noDisco(arrasta(BRACO.fora, -0.05))).toBe(false)
    expect(noDisco(arrasta(BRACO.fora, -0.4))).toBe(true)
  })

  it('o arrasto não passa do fim do curso', () => {
    expect(arrasta(BRACO.fora, -9)).toBe(0)
    expect(arrasta(BRACO.fora, 9)).toBe(0.62)
  })

  it('sem som, o disco para com o desenho em pé', () => {
    expect(voltaInteira(-6)).toBeCloseTo(-Math.PI * 2)
    expect(Math.abs(voltaInteira(0.4))).toBe(0)
  })
})
