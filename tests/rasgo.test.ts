import { describe, expect, it } from 'vitest'
import { rasgoEmVolta } from '../src/scenes/Pilares/rasgo'

const pontos = (poligono: string) =>
  [...poligono.matchAll(/([\d.]+)% ([\d.]+)%/g)].map((m) => [Number(m[1]), Number(m[2])] as const)

describe('a folha rasgada em volta', () => {
  it('rasga sempre igual com a mesma semente e diferente com outra', () => {
    expect(rasgoEmVolta(5, 1.6)).toBe(rasgoEmVolta(5, 1.6))
    expect(rasgoEmVolta(5, 1.6)).not.toBe(rasgoEmVolta(22, 1.6))
  })

  it('morde só a margem, nunca a impressão', () => {
    for (const proporcao of [1.6, 0.8]) {
      for (const [x, y] of pontos(rasgoEmVolta(5, proporcao))) {
        const naBorda = Math.min(x, 100 - x) <= 0.75 || Math.min(y, 100 - y) <= 0.75 * proporcao
        expect(naBorda).toBe(true)
      }
    }
  })
})
