// O contorno dos prédios do hero: some do meio pras pontas, sem degrau.

import { describe, expect, it } from 'vitest'
import { bordaDeFora, espessura } from '../src/scenes/Hero/contorno'
import { TINTA_ABRE, TINTA_FECHA, TRAVA, VAO, passagem } from '../src/scenes/Contato/passagem'

const linha = [0, 0.1, 0.25, 0.5, 0.75, 1]

describe('contorno do hero', () => {
  it('começa inteiro e termina sem nada', () => {
    for (const d of linha) {
      expect(espessura(d, 0)).toBe(1)
      expect(espessura(d, 1)).toBe(0)
    }
  })

  it('o meio some antes da ponta', () => {
    for (let p = 0; p <= 1; p += 0.05) {
      const k = linha.map((d) => espessura(d, p))
      for (let i = 1; i < k.length; i += 1) expect(k[i]!).toBeGreaterThanOrEqual(k[i - 1]!)
    }
    expect(espessura(0, 0.5)).toBe(0)
    expect(espessura(1, 0.5)).toBe(1)
  })

  it('é o mesmo recorte toda vez', () => {
    expect(bordaDeFora(0.3, 1280)).toEqual(bordaDeFora(0.3, 1280))
  })
})

describe('passagem do Sobre pro Contato', () => {
  it('a folha para enquanto as provas caem e depois volta a rolar', () => {
    expect(passagem(1 + VAO + TRAVA + 0.2)).toEqual({ trava: 0, queda: 0, tinta: 0 })
    expect(passagem(1 + VAO).queda).toBeCloseTo(1, 9)
    expect(passagem(1 + VAO).trava).toBeCloseTo(TRAVA, 9)
    // solta: a folha guarda o que ficou parada e segue com a página
    expect(passagem(0.4).trava).toBeCloseTo(TRAVA, 9)
  })

  it('o verde só cresce enquanto se desce, sem salto, e fecha antes do quadro final', () => {
    let antes = 0
    // o verde só começa quando a última prova já cai
    expect(TINTA_ABRE).toBeLessThan(1 + VAO + TRAVA / 2)
    for (let b = 1 + VAO + TRAVA; b >= 0; b -= 0.01) {
      const { tinta } = passagem(b)
      expect(tinta).toBeGreaterThanOrEqual(antes)
      expect(tinta - antes).toBeLessThan(0.03)
      antes = tinta
    }
    expect(passagem(TINTA_FECHA).tinta).toBe(1)
  })
})
