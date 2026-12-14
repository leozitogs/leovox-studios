import { describe, expect, it } from 'vitest'
import {
  CARD,
  FURO_BASE,
  amostrar,
  passo,
  pendurar,
  penetracao,
  referencial,
  virar,
  type V3,
} from '../src/scenes/Sobre/card3d/cordaFisica'

const rodar = (s: ReturnType<typeof pendurar>, segundos: number, mao = {}) => {
  for (let t = 0; t < segundos; t += 1 / 60) passo(s, 1 / 60, mao)
  return s
}

describe('a cordinha do porta-card', () => {
  it('assenta com o card pendurado embaixo do fecho e a chapa rígida', () => {
    const s = rodar(pendurar(), 4)
    const { furo, cima } = referencial(s)
    expect(furo[1]).toBeLessThan(s.ancora[1])
    expect(Math.abs(furo[0])).toBeLessThan(0.05)
    expect(cima[1]).toBeGreaterThan(0.99)
    const d = Math.hypot(furo[0] - s.b[0], furo[1] - s.b[1], furo[2] - s.b[2])
    expect(d).toBeCloseTo(FURO_BASE, 2)
  })

  it('a corda nunca entra no acrílico: só passa pelo furo', () => {
    const s = pendurar()
    let pior = 0
    for (let f = 0; f < 360; f++) {
      // a mão sacode o fecho e arrasta o card de lado
      const ancora: V3 = [Math.sin(f / 9) * 0.6, s.ancora[1], Math.cos(f / 13) * 0.3]
      passo(s, 1 / 60, {
        ancora,
        puxa: f % 120 < 30 ? { alvo: [1.4, -1.6, 0.6], t: 1 } : null,
      })
      if (f % 90 === 0) virar(s, (f / 90) % 2 === 0)
      // as duas pontas são a mão no fecho: só os gomos livres contam
      for (const v of s.p.slice(1, -1)) pior = Math.max(pior, penetracao(s, v))
    }
    expect(pior).toBeLessThan(CARD.espessura * 0.3)
  })

  it('as duas pernas ficam uma de cada lado da chapa, perto do furo', () => {
    const s = rodar(pendurar(), 3)
    const { centro, normal } = referencial(s)
    const g = s.op.gomos
    const lado = (v: V3) =>
      (v[0] - centro[0]) * normal[0] +
      (v[1] - centro[1]) * normal[1] +
      (v[2] - centro[2]) * normal[2]
    expect(lado(s.p[g - 1]!)).toBeGreaterThan(0)
    expect(lado(s.p[g + 1]!)).toBeLessThan(0)
  })

  it('vira meia volta e assenta no verso', () => {
    const s = pendurar()
    virar(s, true)
    rodar(s, 3)
    expect(s.giro).toBeCloseTo(Math.PI, 2)
  })

  it('a mão puxa o card pelo ponto pego e ele volta quando solta', () => {
    const s = rodar(pendurar(), 2)
    rodar(s, 1, { puxa: { alvo: [1.5, -1.4, 0], t: 1 } })
    expect(s.b[0]).toBeGreaterThan(0.8)
    rodar(s, 10)
    expect(Math.abs(s.b[0])).toBeLessThan(0.1)
  })

  it('a corda não estica com o peso do card: o furo fica no alcance das pernas', () => {
    const s = pendurar()
    let pior = 0
    for (let f = 0; f < 240; f++) {
      passo(s, 1 / 60, { puxa: f < 60 ? { alvo: [0, -4, 0], t: 1 } : null })
      const furo = s.p[s.op.gomos]!
      const a = s.p[0]!
      pior = Math.max(pior, Math.hypot(furo[0] - a[0], furo[1] - a[1], furo[2] - a[2]))
    }
    expect(pior).toBeLessThan(s.op.perna * 1.01)
  })

  it('assenta sem quicar: depois de solto, o card perde o balanço', () => {
    const s = pendurar()
    rodar(s, 0.5, { puxa: { alvo: [1.8, -1.2, 0.4], t: 1 } })
    rodar(s, 6)
    const antes = [...s.b]
    rodar(s, 0.5)
    expect(Math.hypot(s.b[0] - antes[0]!, s.b[1] - antes[1]!)).toBeLessThan(0.02)
  })

  it('reamostra a corrente em bolinhas de passo igual', () => {
    const pts = amostrar(
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
      ],
      0.25,
    )
    expect(pts).toHaveLength(9)
    expect(pts[4]).toEqual([1, 0, 0])
  })
})
