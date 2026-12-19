// Cena 7 · Sobre · o conteúdo da folha de contato, da tese e do elenco.
// Os fotogramas usam artes do portfólio ou recortes provisórios do fundo do hero.
// Regra do briefing: só entra fato que prova "criativo e técnico ao mesmo
// tempo" e que o PO liberou como público; nada de número sem prova.

export type Fotograma = { readonly alt: string } & (
  | { readonly recorte: string }
  | { readonly src: string; readonly width: number; readonly height: number }
)

export type Tira = {
  readonly ano: string
  readonly codigo: string
  /** qual dos três fotogramas a mão circula */
  readonly escolhido: 0 | 1 | 2
  /** a anotação ao lado do círculo */
  readonly nota: string
  /** o que a tira prova, lido em ordem pelo leitor de tela */
  readonly prova: string
  readonly fotogramas: readonly [Fotograma, Fotograma, Fotograma]
}

const ph = (recorte: string, alt: string): Fotograma => ({ recorte, alt })

const arteQuadrada = (arquivo: string, alt: string): Fotograma => ({
  src: '/works/folha/' + arquivo,
  alt,
  width: 720,
  height: 720,
})

export const TIRAS: readonly Tira[] = [
  {
    ano: '2020',
    codigo: 'LEOVOX 400 · 2020 · 07A ▸ 08 ▸ 09',
    escolhido: 1,
    nota: 'O primeiro cliente',
    prova: 'Primeiras camisas e identidades, feitas como freelancer.',
    fotogramas: [
      ph('8% 62%', 'Placeholder de fotograma de 2020'),
      arteQuadrada(
        '2020-cachorros-do-mangue.webp',
        'Frente e costas da camisa Cachorros do Mangue',
      ),
      arteQuadrada(
        '2020-metal-carvalho.webp',
        'Logo da Metalúrgica Metal Carvalho com um soldador',
      ),
    ],
  },
  {
    ano: '2023',
    codigo: 'LEOVOX 400 · 2023 · 12A ▸ 13 ▸ 14',
    escolhido: 2,
    nota: 'Aprendi sozinho',
    prova: 'O primeiro código escrito sozinho e as primeiras automações.',
    fotogramas: [
      {
        src: '/works/folha/2023-saikai-banner.webp',
        alt: 'Banner do Saikai Sushi com o logotipo, nuvens brancas e vermelhas e peixes à direita',
        width: 1200,
        height: 500,
      },
      arteQuadrada('2023-saikai-post.webp', 'Post do Saikai Sushi anunciando hot roll'),
      ph('96% 52%', 'Placeholder de fotograma de 2023, o take escolhido'),
    ],
  },
  {
    ano: '2025',
    codigo: 'LEOVOX 400 · 2025 · 21A ▸ 22 ▸ 23',
    escolhido: 0,
    nota: 'Aqui virou estúdio',
    prova: 'A entrada na universidade e o nascimento da identidade Leovox.',
    fotogramas: [
      arteQuadrada('2025-leovox-banner.webp', 'Banner da Leovox com o mascote e o letreiro verde'),
      ph('42% 84%', 'Placeholder de fotograma de 2025'),
      arteQuadrada(
        '2025-prompts.webp',
        'Post da Leovox sobre prompts para imagens cinematográficas',
      ),
    ],
  },
]

/** As anotações da mão em volta do retrato, na ordem em que entram. */
export const SETAS_DO_RETRATO = ['Desenha desde 2020', 'Programa desde 2023', 'Engenharia de IA']

/** O verso do card do elenco: quem é, o que faz no set, de onde vem. */
export type Ficha = {
  readonly nome: string
  /** o letreiro da frente: uma palavra, em caixa alta */
  readonly letreiro: string
  readonly funcao: string
  readonly base?: string
  readonly linhas: readonly string[]
  /** a frase da mão, no pé do verso */
  readonly frase: string
  /** ficha ainda sem os dados reais: o card se declara em produção */
  readonly pendente?: boolean
}

/** Cada porta-card é um objeto diferente: chapa, recorte e cordinha. */
export type Tema = {
  /** a cor da chapa impressa na frente e a do verso */
  readonly frente: 'preto' | 'verde' | 'papel'
  readonly verso: 'preto' | 'verde' | 'pastel'
  /** o recorte do acrílico */
  readonly recorte: 'chanfrado' | 'redondo' | 'ingresso'
  /** o que passa pelo furo */
  readonly corda: 'bolinhas' | 'cordao' | 'trancado'
  /** os stickers colados na frente, do arquivo de stickers da marca */
  readonly stickers: readonly [string, string, string]
  /** as duas etiquetas da frente */
  readonly etiquetas: readonly [string, string]
}

export type Prova = {
  readonly rotulo: string
  readonly numero: string
  /** a foto da pessoa; sem ela, a prova é placeholder declarado */
  readonly foto?: string
  /** a imagem que a janela do card mostra */
  readonly janela: string
  readonly ficha: Ficha
  readonly tema: Tema
}

/** A silhueta de quem ainda não mandou foto: placeholder declarado. */
export const SILHUETA = '/commons/elenco/silhueta.svg'

export const ELENCO: readonly Prova[] = [
  {
    rotulo: 'Eduardo Vinícius',
    numero: '01',
    foto: '/commons/elenco/eduardo-vinicius.webp',
    janela: '/commons/elenco/eduardo-vinicius.webp',
    ficha: {
      nome: 'Eduardo Vinícius',
      letreiro: 'Eduardo',
      funcao: 'Elenco Leovox',
      linhas: ['Ficha em produção'],
      frase: 'Primeiro do elenco.',
      pendente: true,
    },
    tema: {
      frente: 'preto',
      verso: 'verde',
      recorte: 'chanfrado',
      corda: 'bolinhas',
      stickers: ['estouro', 'fogo', 'hang'],
      etiquetas: ['Quem', 'Faz o set'],
    },
  },
  {
    rotulo: 'Kauan',
    numero: '02',
    janela: SILHUETA,
    ficha: {
      nome: 'Kauan',
      letreiro: 'Kauan',
      funcao: 'Elenco Leovox',
      linhas: ['Ficha em produção'],
      frase: 'Foto e ficha a caminho.',
      pendente: true,
    },
    tema: {
      frente: 'verde',
      verso: 'preto',
      recorte: 'redondo',
      corda: 'cordao',
      stickers: ['raio', 'exclamacao', 'play'],
      etiquetas: ['No ar', 'Elenco'],
    },
  },
  {
    rotulo: 'Cauã',
    numero: '03',
    janela: SILHUETA,
    ficha: {
      nome: 'Cauã',
      letreiro: 'Cauã',
      funcao: 'Elenco Leovox',
      linhas: ['Ficha em produção'],
      frase: 'Foto e ficha a caminho.',
      pendente: true,
    },
    tema: {
      frente: 'papel',
      verso: 'pastel',
      recorte: 'ingresso',
      corda: 'trancado',
      stickers: ['rec', 'claquete', 'sonhos'],
      etiquetas: ['Tomada', 'Sem corte'],
    },
  },
]

/** O que corre nas fitas da borda: o filme e o set, não cargos. */
export const FITA_NEGATIVO = [
  'Making-of',
  'Leovox 400',
  'Leovox Studios',
  'Recife, BR',
  'Como a Leovox foi feita',
]
export const FITA_SET = ['Set de filmagem', 'Não ultrapasse', 'Equipe trabalhando']
