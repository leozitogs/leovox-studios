import { describe, expect, it } from 'vitest'
import { caminho, GORDO, lugar, MAGRO, ponto, rolo } from '../src/rebobinando/pelicula'
import porteiro, { ehPagina } from '../worker/manutencao'

const JANELAS = [
  [1846, 883],
  [1366, 768],
  [390, 844],
  [768, 1024],
  [844, 390],
  [667, 320],
] as const

describe('a bobina', () => {
  it('engorda de magro a gordo, sem voltar atrás', () => {
    expect(rolo(0)).toBeCloseTo(MAGRO)
    expect(rolo(1)).toBeCloseTo(GORDO)
    for (let p = 0.05; p <= 1; p += 0.05) expect(rolo(p)).toBeGreaterThan(rolo(p - 0.05))
    expect(rolo(-3)).toBeCloseTo(MAGRO)
  })

  it.each(JANELAS)('cabe inteira em %ix%i', (w, h) => {
    const l = lugar(w, h)
    expect(l.cx - l.r).toBeGreaterThan(0)
    expect(l.cx + l.r).toBeLessThan(w)
    expect(l.cy + l.r).toBeLessThan(h)
  })
})

describe('a película solta', () => {
  it.each(JANELAS)('sai da bobina e some pela esquerda em %ix%i', (w, h) => {
    const l = lugar(w, h)
    const c = caminho(w, l, [l.cx, l.cy - l.r * MAGRO, 0], [-0.87, 0, -0.5])
    const p = { x: 0, y: 0, z: 0 }
    ponto(c, 0, p)
    expect(p.x).toBeCloseTo(l.cx, 0)
    ponto(c, c.total, p)
    expect(p.x).toBeLessThan(0)
    // sem salto: cada passo de 10 px anda 10 px
    let antes = { ...p }
    ponto(c, 0, antes)
    for (let s = 10; s < c.total; s += 10) {
      ponto(c, s, p)
      expect(Math.hypot(p.x - antes.x, p.y - antes.y, p.z - antes.z)).toBeLessThan(11)
      antes = { ...p }
    }
  })
})

describe('o porteiro da manutenção', () => {
  const pedidos: string[] = []
  const env = {
    ASSETS: {
      fetch: async (r: Request) => {
        const { pathname } = new URL(r.url)
        pedidos.push(pathname)
        return new Response(pathname === '/manutencao' ? 'Rebobinando' : 'arquivo', {
          headers: { 'Content-Type': 'text/x', ETag: '"a"', 'X-Robots-Tag': 'noindex' },
        })
      },
    },
  }
  const pede = (caminho: string, method = 'GET') =>
    porteiro.fetch(new Request(`https://exemplo.test${caminho}`, { method }), env)

  it('separa página de arquivo', () => {
    expect(['/', '/trabalhos', '/404.html'].every(ehPagina)).toBe(true)
    expect(['/assets/a-B1.js', '/fonts/Anton/Anton-Regular.woff2'].some(ehPagina)).toBe(false)
  })

  it('qualquer página responde 503 com a tela, sem cache', async () => {
    for (const c of ['/', '/qualquer/coisa', '/index.html']) {
      const r = await pede(c)
      expect(r.status).toBe(503)
      expect(await r.text()).toBe('Rebobinando')
      expect(r.headers.get('Cache-Control')).toBe('no-store')
      expect(r.headers.get('Retry-After')).toBeTruthy()
      expect(r.headers.get('ETag')).toBeNull()
      expect(r.headers.get('X-Robots-Tag')).toBe('noindex')
    }
  })

  it('o HEAD da própria tela também recebe 503, e os arquivos passam', async () => {
    const h = await pede('/', 'HEAD')
    expect(h.status).toBe(503)
    expect(await h.text()).toBe('')
    const a = await pede('/assets/manutencao-x.js')
    expect(a.status).toBe(200)
    expect(pedidos.at(-1)).toBe('/assets/manutencao-x.js')
  })
})
