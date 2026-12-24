import { readFileSync, readdirSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { centesimo, medidaDoPonto, nitidez } from '../src/lib/ponto'

const QUADRO_4K = 3840 * 2160

describe('Ponto · a arte escala com a tela', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('vale 1 até o Full HD e acompanha 2K, 4K, 8K e 16K', () => {
    const casos: [number, number, number][] = [
      [390, 844, 1],
      [1366, 768, 1],
      [1920, 1080, 1],
      [2560, 1440, 4 / 3],
      [3840, 2160, 2],
      [7680, 4320, 4],
      [15360, 8640, 8],
    ]
    for (const [w, h, u] of casos) expect(medidaDoPonto(w, h)).toBeCloseTo(u, 5)
  })

  it('no ultrawide quem manda é a altura', () => {
    expect(medidaDoPonto(5120, 1440)).toBeCloseTo(4 / 3, 5)
    expect(centesimo(5120, 1440) * 100).toBe(3240)
    expect(centesimo(3440, 1440) * 100).toBe(3240)
    // 16:9, 16:10, notebook baixo e celular deitado seguem a tela inteira
    for (const [w, h] of [
      [1920, 1080],
      [1440, 900],
      [1536, 730],
      [844, 390],
    ] as const)
      expect(centesimo(w, h) * 100).toBeCloseTo(w, 5)
  })

  it('nenhum canvas de tela cheia passa de um quadro 4K', () => {
    for (const dpr of [1, 1.5, 2, 3])
      for (const [w, h] of [
        [1920, 1080],
        [3840, 2160],
        [5120, 1440],
        [7680, 4320],
        [15360, 8640],
      ] as const) {
        vi.stubGlobal('window', { devicePixelRatio: dpr, innerWidth: w, innerHeight: h })
        const d = nitidez(w, h)
        expect(w * d * (h * d)).toBeLessThanOrEqual(QUADRO_4K * 1.001)
        expect(d).toBeLessThanOrEqual(2)
      }
  })
})

// A tela de quebra não pode depender do CSS do site: ela repete a regra.
describe('CSS · a letra do navegador vale em tela grande', () => {
  it('a raiz soma a escala ao tamanho escolhido, no site e na tela de quebra', () => {
    for (const arquivo of ['src/styles/global.css', 'src/queda/queda.html']) {
      const css = readFileSync(arquivo, 'utf8')
      expect(css).toContain('--ponto: max(1px, min(100vw / 1920, 100vh / 1080));')
      expect(css).toContain('font-size: calc(100% + 16 * (var(--ponto) - 1px));')
    }
  })
})

// px solto não escala: em 4K a peça sai com metade do tamanho. Fora do celular
// (media query com teto de largura ou tela em pé), a medida é calc(N * var(--ponto)).
describe('CSS · px solto fora do celular', () => {
  // só existem no celular, ou são o visor de erro do desenvolvimento
  const FORA = /menu\.css|errorhud\.css|global\.css|tokens\.css/
  // unidade interna de SVG (o viewBox já escala) e mínimos de segurança
  const CONHECIDOS = [
    /^desplugou.*translate\(172px, -10px\)$/,
    /^notfound.*(font-size: (1000|19)px|translate\(5px, 8px\)|origin: 577px 163px)$/,
    /^som.*(400 100px |max\([359]px, calc\(var\(--u\))/,
    /^scenes.Hero.*font-size: 250px$/,
    /^scenes.Sobre.*(stroke-width: (4\.5|5|6|13)px|origin: 40px 30px|font-size: (10|46)px|letter-spacing: 2\.6px)$/,
  ]
  it('as cenas medem em --ponto', () => {
    const soltos = (readdirSync('src', { recursive: true }) as string[])
      .filter((arquivo) => arquivo.endsWith('.css') && !FORA.test(arquivo))
      .flatMap((arquivo) => {
        const css = readFileSync(`src/${arquivo}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
        const achados: string[] = []
        const pilha: string[] = []
        let trecho = ''
        for (const c of css) {
          if (c === '{') {
            pilha.push(trecho.trim())
            trecho = ''
          } else if (c === '}' || c === ';') {
            const estreita = pilha.some(
              (p) => p.startsWith('@media') && /max-(width|height|aspect-ratio)|portrait/.test(p),
            )
            const valor = trecho.replace(/url\([^)]*\)/g, '')
            // 0px é unidade obrigatória dentro de calc, e @property pede px
            const px = [...valor.matchAll(/(\d*\.?\d+)px\b/g)].filter((m) => Number(m[1]) >= 2)
            if (!estreita && px.length) achados.push(`${arquivo} ${trecho.trim()}`)
            trecho = ''
            if (c === '}') pilha.pop()
          } else trecho += c
        }
        return achados
      })
    expect(soltos.filter((s) => !CONHECIDOS.some((c) => c.test(s)))).toEqual([])
  })
})
