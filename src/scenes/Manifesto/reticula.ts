// O 081 de Recife em retícula: o número é desenhado em Extenda 30 num
// canvas fora da tela e reconstruído só com pontos de serigrafia numa
// grade hexagonal, como cartaz impresso. O ponto cresce com a tinta que
// cobre a célula e com a sombra da retícula (mais cheio embaixo), e
// incha perto do cursor até fechar em chapado. Tudo aqui é matemática
// pura: o componente só pinta.

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

export interface PontoRet {
  x: number
  y: number
  /** raio de repouso, em px */
  r: number
  /** ordem de entrada, de 0 a 1 (varre da esquerda pra direita, de cima
   *  pra baixo, com um tremor de mão) */
  ordem: number
}

export interface Reticula {
  pontos: PontoRet[]
  celula: number
}

/** Quantas células cabem na largura do número. */
export const COLUNAS = 46

/** Monta a grade sobre a máscara de tinta (alfa de 0 a 255, w por h,
 *  uma amostra por px). Só nascem pontos onde há tinta. */
export function montarReticula(alfa: ArrayLike<number>, w: number, h: number): Reticula {
  const celula = w / COLUNAS
  const passoY = celula * 0.866
  const pontos: PontoRet[] = []
  const amostras = 4
  let linha = 0
  for (let y = passoY / 2; y < h; y += passoY, linha += 1) {
    const desloca = linha % 2 ? celula / 2 : 0
    for (let x = celula / 2 + desloca; x < w; x += celula) {
      let soma = 0
      for (let i = 0; i < amostras; i += 1) {
        for (let j = 0; j < amostras; j += 1) {
          const sx = Math.round(x + ((i + 0.5) / amostras - 0.5) * celula)
          const sy = Math.round(y + ((j + 0.5) / amostras - 0.5) * celula)
          if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue
          soma += alfa[sy * w + sx] ?? 0
        }
      }
      const cobertura = soma / (amostras * amostras * 255)
      if (cobertura < 0.06) continue
      const sombra = 0.62 + 0.38 * Math.pow(y / h, 0.8)
      const tremor = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
      pontos.push({
        x,
        y,
        r: (celula / 2) * 0.9 * Math.sqrt(cobertura) * sombra,
        ordem: clamp01((x / w) * 0.62 + (y / h) * 0.3 + Math.abs(tremor) * 0.08),
      })
    }
  }
  return { pontos, celula }
}

/** Escala de entrada de um ponto: o carimbo passa pela grade em `t` de 0
 *  a 1 e cada ponto estoura com um leve repique. */
export function escalaEntrada(t: number, ordem: number): number {
  const local = clamp01((t - ordem * 0.7) / 0.3)
  if (local <= 0) return 0
  const c = 1.9
  const u = local - 1
  return 1 + (c + 1) * u * u * u + c * u * u
}

/** Raio com a lente do cursor: perto dele o ponto incha até encostar
 *  nos vizinhos (chapado); `presenca` é o cursor entrando e saindo. */
export function raioComLente(
  r: number,
  distancia: number,
  alcance: number,
  celula: number,
  presenca: number,
): number {
  const u = clamp01(1 - distancia / alcance)
  const k = u * u * (3 - 2 * u) * presenca
  const cheio = celula * 0.6
  return r + Math.max(0, cheio - r) * k
}
