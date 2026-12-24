// A pauta da folha, uma só pro filme inteiro: o palco do Hero (onde a
// foto fica colada) e o Manifesto desenham as mesmas linhas, no mesmo
// passo e na mesma fase, então a folha continua de uma cena pra outra sem
// emenda. As linhas são tinta preta de opacidade baixa e cedem ao cursor.

export const PAUTA = {
  cor: 'rgba(0, 0, 0, 0.1)',
  /** distância entre linhas, em centésimos da largura da arte (`--arte`) */
  passoL: 2.5,
  /** primeira linha do Manifesto, em `--arte` a partir do topo da seção */
  origemL: 9,
  /** alcance do cursor, em px da arte */
  raio: 170,
  /** quanto a linha cede no centro do cursor, em px da arte */
  empurrao: 14,
} as const

export interface Cursor {
  x: number
  y: number
  /** presença do cursor, de 0 a 1 */
  a: number
}

/** Traça a pauta num canvas de w por h (px CSS, transformação já
 *  aplicada). `origem` é o y de uma linha qualquer da grade, em px do
 *  canvas: as outras ficam a cada `passo` px pra cima e pra baixo. `ponto`
 *  é quantos px vale um px da arte (src/lib/ponto.ts). */
export function tracarPauta(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  origem: number,
  passo: number,
  cur: Cursor,
  ponto = 1,
): void {
  const raio = PAUTA.raio * ponto
  const empurrao = PAUTA.empurrao * ponto
  ctx.strokeStyle = PAUTA.cor
  ctx.lineWidth = ponto
  ctx.beginPath()
  const k0 = Math.ceil((-2 - origem) / passo)
  for (let k = k0; ; k += 1) {
    const y = origem + k * passo
    if (y > h + 2) break
    const perto = cur.a > 0.01 && Math.abs(y - cur.y) < raio
    if (!perto) {
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      continue
    }
    const lado = y < cur.y ? -1 : 1
    const x0 = Math.max(0, cur.x - raio * 1.5)
    const x1 = Math.min(w, cur.x + raio * 1.5)
    ctx.moveTo(0, y)
    ctx.lineTo(x0, y)
    for (let x = x0; x <= x1; x += 8 * ponto) {
      const d2 = ((x - cur.x) ** 2 + (y - cur.y) ** 2) / (raio * raio)
      ctx.lineTo(x, y + lado * empurrao * cur.a * Math.exp(-d2 * 3))
    }
    ctx.lineTo(w, y)
  }
  ctx.stroke()
}

/** Cursor suavizado: segue o mouse (nunca o dedo, que rola a página)
 *  com lerp 0,12. Devolve o estado e a limpeza dos ouvintes. */
export function seguirCursor(ativo: boolean): {
  cur: Cursor
  passo: () => void
  soltar: () => void
} {
  const alvo = { x: -9999, y: -9999, a: 0 }
  const cur: Cursor = { x: -9999, y: -9999, a: 0 }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    alvo.x = e.clientX
    alvo.y = e.clientY
    alvo.a = 1
    if (cur.a < 0.01) {
      cur.x = alvo.x
      cur.y = alvo.y
    }
  }
  const onSai = () => {
    alvo.a = 0
  }
  if (ativo) {
    window.addEventListener('pointermove', onMove)
    document.documentElement.addEventListener('pointerleave', onSai)
  }
  return {
    cur,
    passo: () => {
      cur.x += (alvo.x - cur.x) * 0.12
      cur.y += (alvo.y - cur.y) * 0.12
      cur.a += (alvo.a - cur.a) * 0.12
    },
    soltar: () => {
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onSai)
    },
  }
}
