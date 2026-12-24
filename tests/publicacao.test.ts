// public/.assetsignore tira os originais do site publicado. Se um arquivo em
// uso cair na lista, a página quebra só no ar: este teste pega antes.

import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = join(__dirname, '..')

// o git lê a lista, que tem o formato do .gitignore
const foraDoAr = (lista: string[]) =>
  spawnSync(
    'git',
    [
      '-c',
      `core.excludesFile=${join(RAIZ, 'public/.assetsignore').replaceAll('\\', '/')}`,
      'check-ignore',
      '--no-index',
      '--stdin',
      '-z',
    ],
    { cwd: RAIZ, input: lista.join('\0'), encoding: 'utf-8' },
  )
    .stdout.split('\0')
    .filter(Boolean)

const arquivos = (dir: string): string[] =>
  readdirSync(dir).flatMap((nome) => {
    const p = join(dir, nome)
    return statSync(p).isDirectory() ? arquivos(p) : [p]
  })

const PAGINAS = ['vite.config.ts', ...readdirSync(RAIZ).filter((n) => n.endsWith('.html'))]

const citados = [...arquivos(join(RAIZ, 'src')), ...PAGINAS.map((n) => join(RAIZ, n))]
  .filter((f) => /\.(tsx?|css|html)$/.test(f))
  .flatMap((f) => [
    ...readFileSync(f, 'utf-8').matchAll(
      /['"`(]\/((?:animation|background|branding|commons|components|fonts|models|textures|works)\/[^'"`)$]+\.\w+)/g,
    ),
  ])
  .map((m) => decodeURIComponent(m[1]))

describe('o que vai para o ar', () => {
  it('nenhum arquivo em uso fica de fora da publicação', () => {
    expect(citados.length).toBeGreaterThan(40)
    expect(foraDoAr([...new Set(citados)])).toEqual([])
  })

  it('os originais pesados ficam de fora', () => {
    const originais = ['textures/texture-paper.png', 'fonts/Anton/Anton-Regular.ttf']
    expect(foraDoAr(originais)).toEqual(originais)
  })
})
