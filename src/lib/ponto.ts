// O pixel da arte, no JavaScript. É o mesmo `--ponto` do global.css: a arte
// nasceu em 1920 x 1080 e, acima disso, o menor eixo escala tudo junto. Quem
// anima ou desenha em px multiplica por ele.

/** Quantos px de tela vale um px da arte: 1 até o Full HD, 2 em 4K, 4 em 8K. */
function ponto(w: number, h: number): number {
  return w >= 1920 && h >= 900 ? Math.max(1, Math.min(w / 1920, h / 1080)) : 1
}

// perguntar o tamanho da janela no meio de um quadro obriga o navegador a
// refazer a conta da página. Ele só muda no resize: guarda até lá
let daJanela = 0
if (typeof window !== 'undefined')
  window.addEventListener('resize', () => (daJanela = 0), { capture: true, passive: true })

export function medidaDoPonto(w?: number, h?: number): number {
  if (w !== undefined && h !== undefined) return ponto(w, h)
  daJanela ||= ponto(window.innerWidth, window.innerHeight)
  return daJanela
}

/** O `--arte` do global.css: um centésimo da largura da arte, que no ultrawide
 *  para de crescer em 2,25 vezes a altura. */
export function centesimo(w = window.innerWidth, h = window.innerHeight): number {
  return (w >= 1200 ? Math.min(w, h * 2.25) : w) / 100
}

/** O máximo que um canvas de tela cheia desenha: um quadro 4K. */
const TETO = 3840 * 2160

/**
 * Densidade de um canvas de w por h px. Segue a da tela, até 2, mas nunca
 * passa de um quadro 4K: em 8K ou 16K o canvas inteiro pediria de 4 a 16
 * vezes mais memória de vídeo, sem diferença a olho nu.
 */
export function nitidez(w = window.innerWidth, h = window.innerHeight): number {
  const daTela = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
  return Math.min(daTela, Math.sqrt(TETO / Math.max(1, w * h)))
}
