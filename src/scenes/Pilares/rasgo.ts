// A borda de papel rasgado das capas e do fecho, como clip-path.
// Determinística por semente: o mesmo painel rasga sempre igual, no
// servidor de testes e no navegador. Na capa só a borda esquerda rasga;
// as outras três são corte reto de guilhotina. A folha de um trabalho
// real rasga em volta toda.

function gerador(semente: number): () => number {
  let estado = semente >>> 0 || 1
  return () => {
    // LCG clássico (Numerical Recipes): suficiente para irregularidade visual
    estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0
    return estado / 4294967296
  }
}

/**
 * Polígono com a borda esquerda rasgada. `profundidade` é o quanto o
 * rasgo entra no papel, em % da largura.
 */
export function rasgo(semente: number, dentes = 34, profundidade = 2.4): string {
  const aleatorio = gerador(semente)
  const pontos: string[] = ['100% 0%', '100% 100%']
  for (let i = dentes; i >= 0; i -= 1) {
    const y = (i / dentes) * 100
    // fibra: entradas grandes raras, pequenas frequentes
    const fundo = aleatorio() < 0.18 ? 1 : 0.45
    const x = aleatorio() * profundidade * fundo
    pontos.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`)
  }
  return `polygon(${pontos.join(', ')})`
}

/**
 * Polígono com as quatro bordas rasgadas. `fundo` é a mordida máxima em %
 * da largura; `proporcao` (largura / altura) iguala a mordida em pé e
 * deitada.
 */
export function rasgoEmVolta(semente: number, proporcao: number, fundo = 0.75): string {
  const aleatorio = gerador(semente)
  const mordida = () => aleatorio() * fundo * (aleatorio() < 0.2 ? 1 : 0.5)
  const deitada = 64
  const emPe = Math.round(deitada / proporcao)
  const pontos: string[] = []
  const ponto = (x: number, y: number) => pontos.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`)
  for (let i = 0; i < deitada; i += 1) ponto((i / deitada) * 100, mordida() * proporcao)
  for (let i = 0; i < emPe; i += 1) ponto(100 - mordida(), (i / emPe) * 100)
  for (let i = deitada; i > 0; i -= 1) ponto((i / deitada) * 100, 100 - mordida() * proporcao)
  for (let i = emPe; i > 0; i -= 1) ponto(mordida(), (i / emPe) * 100)
  return `polygon(${pontos.join(', ')})`
}
