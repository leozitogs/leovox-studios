// A matemática do megafone: mira com teto, arrasto com elástico, raio que
// volta sempre ao tamanho da arte e mola que não explode em quadro longo.

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PAPEL } from '../src/canvas/tintaMaterial'
import { elastico, folego, golpe, mira, molar, tremor } from '../src/lib/megafone'

describe('megafone', () => {
  it('o creme do 3D é o mesmo do CSS', () => {
    expect(readFileSync('src/styles/tokens.css', 'utf8')).toContain(`--color-papel: ${PAPEL}`)
  })

  it('a mira acompanha o cursor e para no teto', () => {
    expect(mira(0, 800, 0.2)).toBe(0)
    expect(mira(400, 800, 0.2)).toBeCloseTo(0.1)
    expect(mira(5000, 800, 0.2)).toBe(0.2)
    expect(mira(-5000, 800, 0.2)).toBe(-0.2)
    expect(Number.isFinite(mira(10, 0, 0.2))).toBe(true)
  })

  it('o arrasto é livre no começo e nunca passa do limite', () => {
    expect(elastico(0.1, 1.25)).toBeCloseTo(0.1, 2)
    expect(elastico(50, 1.25)).toBeLessThanOrEqual(1.25)
    expect(elastico(-50, 1.25)).toBeGreaterThanOrEqual(-1.25)
  })

  it('o raio some, estoura e volta ao tamanho da arte', () => {
    expect(golpe(-1)).toBe(1)
    expect(golpe(0.03)).toBeLessThan(0.01)
    expect(golpe(0.08)).toBeGreaterThan(1.2)
    expect(golpe(0.6)).toBeCloseTo(1, 1)
    expect(golpe(Infinity)).toBe(1)
  })

  it('o tremor morre sozinho', () => {
    expect(tremor(-Infinity)).toBe(0)
    expect(Math.abs(tremor(1.19))).toBeLessThan(0.01)
    expect(tremor(Infinity)).toBe(0)
  })

  it('o balanço solto para antes de 5 segundos', () => {
    expect(folego(0)).toBe(1)
    expect(folego(4.9)).toBe(0)
    expect(folego(Infinity)).toBe(0)
  })

  it('a mola assenta no alvo mesmo com quadros longos', () => {
    let m = { x: 1.2, v: 0 }
    for (let i = 0; i < 80; i += 1) m = molar(m, 0, 420, 38, 0.05)
    expect(Math.abs(m.x)).toBeLessThan(0.001)
    expect(Math.abs(m.v)).toBeLessThan(0.01)
  })
})
