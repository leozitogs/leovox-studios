import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// O compactador do build descarta rotate, scale ou translate quando a mesma
// regra declara transform depois: o localhost mostrava o papel torto e o site
// publicado sairia reto. Use translate no lugar, ou escreva transform antes.
describe('CSS · o build não perde giro', () => {
  it('nenhuma regra declara transform depois de rotate, scale ou translate', () => {
    const erradas = (readdirSync('src', { recursive: true }) as string[])
      .filter((arquivo) => arquivo.endsWith('.css'))
      .flatMap((arquivo) => {
        const css = readFileSync(`src/${arquivo}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
        return [...css.matchAll(/([^{};]+)\{([^{}]*)\}/g)]
          .filter((m) =>
            /(^|[;\s])(rotate|scale|translate)\s*:[^]*[;\s]transform\s*:/.test(m[2] ?? ''),
          )
          .map((m) => `${arquivo} ${(m[1] ?? '').trim()}`)
      })
    expect(erradas).toEqual([])
  })
})
