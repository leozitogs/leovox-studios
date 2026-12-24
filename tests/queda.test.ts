import { describe, expect, it } from 'vitest'
import { arruma, avanca, cantos, corpo, LETRAS, type Mundo } from '../src/queda/fisica'

const palavra = (largura: number, altura: number): Mundo => {
  const { letras, botao } = arruma(largura, altura)
  return {
    corpos: [...letras, botao].map((p, i, todos) => {
      const c = corpo(p.x, p.y, p.w, p.h, i === todos.length - 1)
      c.va = i % 2 ? 4 : -3
      c.vy = -900
      return c
    }),
    largura,
    chao: altura,
    mao: null,
    calmo: 0,
  }
}
const roda = (m: Mundo, segundos: number) => {
  for (let i = 0; i < segundos * 60; i++) avanca(m, 1 / 60)
}

describe('a palavra de pé', () => {
  it.each([
    [1846, 883],
    [1366, 768],
    [390, 844],
    [320, 568],
    [768, 1024],
    [844, 390],
    [667, 320],
  ])('cabe inteira em %ix%i, com o botão', (w, h) => {
    const { letras, botao } = arruma(w, h)
    expect(letras).toHaveLength(LETRAS.length)
    for (const p of [...letras, botao]) {
      expect(p.x - p.w / 2).toBeGreaterThanOrEqual(0)
      expect(p.x + p.w / 2).toBeLessThanOrEqual(w)
      expect(p.y - p.h / 2).toBeGreaterThanOrEqual(0)
      expect(p.y + p.h / 2).toBeLessThanOrEqual(h)
    }
  })
})

describe('a queda', () => {
  it.each([
    [1846, 883],
    [390, 844],
    [844, 390],
  ])('em %ix%i as letras param dentro da tela', (w, h) => {
    const m = palavra(w, h)
    roda(m, 9)
    expect(m.calmo).toBeGreaterThan(0.5)
    for (const c of m.corpos)
      for (const [x, y] of cantos(c)) {
        expect(x).toBeGreaterThan(-8)
        expect(x).toBeLessThan(w + 8)
        expect(y).toBeLessThan(h + 8)
      }
  })

  it('o botão volta sempre pra posição de leitura', () => {
    const m = palavra(1846, 883)
    const botao = m.corpos.at(-1)!
    botao.va = 9
    roda(m, 9)
    expect(Math.abs(Math.sin(botao.a))).toBeLessThan(0.2)
    expect(Math.cos(botao.a)).toBeGreaterThan(0.9)
  })

  it('a mão levanta uma letra e ela acompanha', () => {
    const m = palavra(1846, 883)
    roda(m, 6)
    m.mao = { i: 0, lx: 0, ly: 0, x: 900, y: 250 }
    roda(m, 1.5)
    expect(Math.hypot(m.corpos[0]!.x - 900, m.corpos[0]!.y - 250)).toBeLessThan(90)
  })
})
