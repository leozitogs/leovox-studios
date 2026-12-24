import { describe, expect, it } from 'vitest'
import {
  CORTE,
  METADE_BAIXO,
  METADE_CIMA,
  alturaDoCorte,
  alvoDaFolha,
  anguloDoApoio,
  passoDaMola,
  type Mola,
} from '../src/notfound/corte'

describe('404 · a lâmina', () => {
  it('atravessa a folha inteira, sempre da esquerda pra direita', () => {
    expect(CORTE[0]![0]).toBe(0)
    expect(CORTE.at(-1)![0]).toBe(100)
    CORTE.slice(1).forEach(([x], i) => expect(x).toBeGreaterThan(CORTE[i]![0]))
  })

  it('dá a altura certa nos pontos e no meio deles', () => {
    for (const [x, y] of CORTE) expect(alturaDoCorte(x)).toBeCloseTo(y)
    expect(alturaDoCorte(76)).toBeCloseTo(44.5)
  })

  it('a metade de cima passa um fio da de baixo, pra emenda não ter fresta', () => {
    expect(METADE_BAIXO).toContain('0% 57.2%')
    expect(METADE_CIMA).toContain('0% 57.5%')
  })
})

describe('404 · o apoio do mascote', () => {
  it('deita na subida do corte e inclina mais em tela alta', () => {
    expect(anguloDoApoio(1846, 883)).toBeLessThan(0)
    expect(anguloDoApoio(390, 844)).toBeLessThan(anguloDoApoio(1846, 883))
  })
})

describe('404 · a mola da folha', () => {
  const roda = (de: Mola, alvo: number, rigidez: number, atrito: number, s = 3) => {
    let m = de
    for (let t = 0; t < s; t += 1 / 60) m = passoDaMola(m, alvo, 1 / 60, rigidez, atrito)
    return m
  }

  it('abre, passa um pouco do ponto e assenta', () => {
    let m: Mola = { x: 0, v: 0 }
    let pico = 0
    for (let t = 0; t < 3; t += 1 / 60) {
      m = passoDaMola(m, 1, 1 / 60, 150, 13)
      pico = Math.max(pico, m.x)
    }
    expect(pico).toBeGreaterThan(1.05)
    expect(m.x).toBeCloseTo(1, 2)
  })

  it('na emenda fecha dentro do tempo que a câmera espera', () => {
    expect(Math.abs(roda({ x: 1, v: 0 }, 0, 260, 26, 0.64).x)).toBeLessThan(0.02)
  })

  it('não explode quando a aba volta do fundo', () => {
    const m = passoDaMola({ x: 0, v: 0 }, 1, 30, 150, 13)
    expect(Math.abs(m.x)).toBeLessThan(2)
  })

  it('a fita puxa as metades e o cursor no rasgo abre mais', () => {
    const base = { cortada: true, emendando: false, naFita: false, proximidade: 0 }
    expect(alvoDaFolha(base)).toBe(1)
    expect(alvoDaFolha({ ...base, proximidade: 5 })).toBeCloseTo(1.2)
    expect(alvoDaFolha({ ...base, naFita: true })).toBeLessThan(0.6)
    expect(alvoDaFolha({ ...base, emendando: true })).toBe(0)
    expect(alvoDaFolha({ ...base, cortada: false })).toBe(0)
  })
})
