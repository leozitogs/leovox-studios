// As 3 frentes oficiais e a tira de trabalhos (briefing v4, "A tira").
// Os projetos reais entram um a um, escolhidos pelo PO. Quem ainda não tem
// `midia` é placeholder; preencher a mídia já tira o aviso do painel.

export type Frente = 'identidade' | 'digital' | 'tecnologia'

export type FrenteInfo = {
  readonly id: Frente
  readonly numero: string
  readonly nome: string
  readonly ancora: string
  /** O que a frente entrega, escrito à mão no canto da capa. */
  readonly entregas: readonly string[]
}

export type Midia = {
  readonly kind: 'image' | 'video'
  readonly src: string
  readonly poster?: string
  /** O mesmo vídeo em 800 px, com metade do peso. */
  readonly celular?: string
  readonly alt: string
  /** Prancha com várias cenas: aparece inteira, sem a sobra do paralaxe. */
  readonly inteira?: boolean
}

export type Trabalho = {
  readonly id: string
  readonly frente: Frente
  readonly titulo: string
  readonly tipo: string
  readonly ano: string
  readonly formato: 'paisagem' | 'retrato'
  readonly anotacao?: string
  readonly midia?: Midia
  /** Repositório no GitHub: a peça e a ficha levam pra ele, em nova aba. */
  readonly repositorio?: string
}

export const FRENTES: readonly FrenteInfo[] = [
  {
    id: 'identidade',
    numero: '01',
    nome: 'Identidade & Design',
    ancora: 'CARA.',
    entregas: ['identidade visual', 'camisa e apparel'],
  },
  {
    id: 'digital',
    numero: '02',
    nome: 'Presença Digital',
    ancora: 'PALCO.',
    entregas: ['site', 'conteúdo e vídeo'],
  },
  {
    id: 'tecnologia',
    numero: '03',
    nome: 'Tecnologia & Automação',
    ancora: 'MOTOR.',
    entregas: ['automação', 'produto digital'],
  },
]

export const TRABALHOS: readonly Trabalho[] = [
  {
    id: 'identidade-01',
    frente: 'identidade',
    titulo: 'Moto Burguer',
    tipo: 'Identidade visual',
    ano: '2026',
    formato: 'paisagem',
    anotacao: 'da logo até a sacola',
    midia: {
      kind: 'image',
      src: '/works/pilares/moto-burguer.webp',
      alt: 'Seis aplicações da marca Moto Burguer: potes de molho, sacola no guidão de uma moto, uniformes, caixas com lanche, letreiro e combo com batata e copo',
      inteira: true,
    },
  },
  {
    id: 'identidade-02',
    frente: 'identidade',
    titulo: 'Camisa Olympus',
    tipo: 'Apparel',
    ano: '2026',
    formato: 'retrato',
    anotacao: 'frente, costas e mangas',
    midia: {
      kind: 'image',
      src: '/works/pilares/camisa-olympus.webp',
      alt: 'Camisa Olympus em amarelo, com um arqueiro grego em traço preto no peito e chamas azuis e pretas subindo pela lateral e pela barra',
      inteira: true,
    },
  },
  {
    id: 'digital-01',
    frente: 'digital',
    titulo: 'Amaranthos',
    tipo: 'Site e vídeo',
    ano: '2026',
    formato: 'paisagem',
    anotacao: 'flores que não murcham',
    midia: {
      kind: 'video',
      src: '/works/pilares/amaranthos.mp4',
      celular: '/works/pilares/amaranthos-celular.mp4',
      poster: '/works/pilares/amaranthos-poster.webp',
      alt: 'Site da Amaranthos gravado em uso: a câmera entra por um portal de flores, chega a um buquê lilás na floresta e volta',
      inteira: true,
    },
  },
  {
    id: 'digital-02',
    frente: 'digital',
    titulo: 'Leovox',
    tipo: 'Site',
    ano: '2026',
    formato: 'paisagem',
    anotacao: 'você está nele',
    midia: {
      kind: 'video',
      src: '/works/pilares/leovox-site.mp4',
      celular: '/works/pilares/leovox-site-celular.mp4',
      poster: '/works/pilares/leovox-site-poster.webp',
      alt: 'Este site gravado em uso: a escolha do som no disco de vinil, a abertura com o mascote, o manifesto, os trabalhos e o contato',
      inteira: true,
    },
  },
  {
    id: 'tecnologia-01',
    frente: 'tecnologia',
    titulo: 'Image Pipelines',
    tipo: 'Automação',
    ano: '2026',
    formato: 'paisagem',
    anotacao: 'reprova antes de mostrar',
    midia: {
      kind: 'video',
      src: '/works/pilares/image-pipelines.mp4',
      celular: '/works/pilares/image-pipelines-celular.mp4',
      poster: '/works/pilares/image-pipelines-poster.webp',
      alt: 'Motor de flyers em ação: cada imagem recebe nota em nove critérios, volta para conserto quando reprova e só sai aprovada. Foram 20 tentativas, 11 reprovadas e 9 aprovadas',
      inteira: true,
    },
    // sem `repositorio` até existir a versão pública: o atual é privado e o
    // link levaria o visitante a um 404 do GitHub (decisão 166)
  },
  {
    id: 'tecnologia-02',
    frente: 'tecnologia',
    titulo: 'Analista agêntico',
    tipo: 'IA e dados',
    ano: '2026',
    formato: 'paisagem',
    anotacao: 'pergunta quando não sabe',
    midia: {
      kind: 'video',
      src: '/works/pilares/analista-agentico.mp4',
      celular: '/works/pilares/analista-agentico-celular.mp4',
      poster: '/works/pilares/analista-agentico-poster.webp',
      alt: 'Modelo de IA que transforma pergunta em português em consulta ao banco de dados. Antes do treino acertava 18 de 44 consultas, depois passou a acertar 32. Quando a pergunta é ambígua, ele pede esclarecimento',
      inteira: true,
    },
    repositorio: 'https://github.com/leozitogs/analista-agentico',
  },
]

export type Painel =
  | { readonly kind: 'cartaz'; readonly id: 'cartaz' }
  | { readonly kind: 'capa'; readonly id: string; readonly frente: FrenteInfo }
  | {
      readonly kind: 'trabalho'
      readonly id: string
      readonly frente: FrenteInfo
      readonly trabalho: Trabalho
      readonly indice: number
      readonly ordem: string
    }
  | { readonly kind: 'fecho'; readonly id: 'fecho' }

/** A tira na ordem de leitura: cartaz, cada frente com capa e trabalhos, fecho. */
export function montarTira(
  frentes: readonly FrenteInfo[] = FRENTES,
  trabalhos: readonly Trabalho[] = TRABALHOS,
): Painel[] {
  const tira: Painel[] = [{ kind: 'cartaz', id: 'cartaz' }]
  let indice = 0
  for (const frente of frentes) {
    tira.push({ kind: 'capa', id: `capa-${frente.id}`, frente })
    trabalhos
      .filter((t) => t.frente === frente.id)
      .forEach((trabalho, i) => {
        tira.push({
          kind: 'trabalho',
          id: trabalho.id,
          frente,
          trabalho,
          indice,
          ordem: `${frente.numero}.${i + 1}`,
        })
        indice += 1
      })
  }
  tira.push({ kind: 'fecho', id: 'fecho' })
  return tira
}

export const TIRA = montarTira()
export const TOTAL_TRABALHOS = TIRA.filter((p) => p.kind === 'trabalho').length
