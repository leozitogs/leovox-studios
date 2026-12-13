// A TV do retrato gira fora do arrasto (WCAG 2.5.7): clique e Enter viram
// e desviram, as setas dão um passo de cada vez, com teto dos dois lados.

import { afterEach, describe, expect, it } from 'vitest'
import { controle, passoTv, virarTv } from '../src/lib/tv'

describe('tv', () => {
  afterEach(() => {
    controle.passo = 0
  })

  it('o clique vira a TV e o clique seguinte desvira', () => {
    virarTv()
    expect(controle.passo).toBeGreaterThan(0)
    virarTv()
    expect(controle.passo).toBe(0)
  })

  it('as setas dão um passo de cada vez e param no teto', () => {
    passoTv(1)
    expect(controle.passo).toBeCloseTo(0.3, 9)
    passoTv(-1)
    expect(controle.passo).toBe(0)
    for (let i = 0; i < 10; i++) passoTv(1)
    expect(controle.passo).toBeCloseTo(0.9, 9)
    for (let i = 0; i < 20; i++) passoTv(-1)
    expect(controle.passo).toBeCloseTo(-0.9, 9)
  })
})
