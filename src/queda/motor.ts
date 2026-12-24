// "Deu ruim!": liga a física às letras da tela. Este arquivo é empacotado
// pelo Vite direto dentro do HTML (vite.config.ts), então só importa a
// física, que também não importa nada.

import { medidaDoPonto } from '../lib/ponto'
import { arruma, avanca, corpo, type Mundo, type Pose } from './fisica'

const raiz = document.getElementById('root')!
const tela = document.getElementById('queda')!
const botao = tela.querySelector<HTMLAnchorElement>('.qd-botao')!
const pecas = [...tela.querySelectorAll<HTMLElement>('.qd-letra'), botao]

/** O defeito que derrubou o site pode derrubar isto também: na dúvida, a
 *  tela fica na pose parada, que é só CSS. */
function semMovimento() {
  try {
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return true
  }
}

const ESPERA = 520 // a palavra inteira na tela antes de despencar
const PULO_FOCO = 900
// o tranco da queda: "DEU" quase não gira, pra palavra seguir legível
const GIROS = [-0.5, 0.7, -1.6, -4.4, 4.2, -7, 2.4, 5.4, -0.6]
const PULOS = [-450, -400, -600, -1000, -1250, -1400, -760, -1200, -700]

let mundo: Mundo | null = null
/** a física roda em px da arte; `u` leva pra tela */
let u = 1
let alvos: Pose[] = []
let subindo = 0
let pedido = 0
let antes = 0
let nasceu = 0
let pulou = 0

function desenha() {
  mundo?.corpos.forEach((c, i) => {
    pecas[i]!.style.transform =
      `translate(${(c.x - c.w) * u}px, ${(c.y - c.h) * u}px) rotate(${c.a.toFixed(4)}rad)`
  })
}

function quadro(agora: number) {
  pedido = 0
  if (!mundo) return
  const dt = Math.min((agora - antes) / 1000 || 1 / 60, 1 / 20)
  antes = agora
  if (subindo) {
    const t = (agora - subindo) / 1000
    mundo.corpos.forEach((c, i) => {
      // uma letra de cada vez; o botão fecha a palavra
      if (t < i * 0.075) return
      const p = alvos[i]!
      const a = Math.round(c.a / (Math.PI * 2)) * Math.PI * 2
      const passos = 4
      for (let n = 0; n < passos; n++) {
        const h = dt / passos
        c.vx += ((p.x - c.x) * 190 - c.vx * 19) * h
        c.vy += ((p.y - c.y) * 190 - c.vy * 19) * h
        c.va += ((a - c.a) * 190 - c.va * 19) * h
        c.x += c.vx * h
        c.y += c.vy * h
        c.a += c.va * h
      }
    })
  } else if (agora - nasceu > ESPERA) avanca(mundo, dt)
  desenha()
  if (subindo || mundo.calmo < 0.5) acorda()
}

function acorda() {
  if (!pedido) pedido = requestAnimationFrame(quadro)
}

/** Põe a palavra de pé no tamanho da janela e solta. */
function monta() {
  u = medidaDoPonto()
  const W = innerWidth / u
  const H = innerHeight / u
  // sem movimento, ou sem altura pra pilha, fica a pose parada do CSS
  if (semMovimento() || H < 300) {
    mundo = null
    tela.classList.remove('is-viva')
    for (const p of pecas) p.style.transform = p.style.width = p.style.height = ''
    return
  }
  const { letras, botao: b } = arruma(W, H)
  alvos = [...letras, b]
  const tranco = Math.sqrt(alvos[0]!.h / 380)
  mundo = {
    corpos: alvos.map((p, i) => {
      const c = corpo(p.x, p.y, p.w, p.h, i === alvos.length - 1)
      c.va = GIROS[i]!
      c.vy = PULOS[i]! * tranco
      c.vx = GIROS[(i + 4) % GIROS.length]! * 22
      return c
    }),
    largura: W,
    chao: H - 4,
    mao: null,
    calmo: 0,
  }
  alvos.forEach((p, i) => {
    pecas[i]!.style.width = `${p.w * u}px`
    pecas[i]!.style.height = `${p.h * u}px`
  })
  tela.classList.add('is-viva')
  subindo = 0
  nasceu = antes = performance.now()
  desenha()
  acorda()
}

function mostra() {
  if (!tela.hidden) return
  tela.hidden = false
  // o CSS só deixa a tela aparecer com a raiz do React vazia: se o site
  // subir depois de um erro alheio (extensão, por exemplo), ela some
  if (raiz.hasChildNodes()) return
  monta()
  tela.querySelector<HTMLElement>('h1')!.focus()
}

addEventListener('quebrou', mostra)
addEventListener(
  'error',
  (e) => {
    const alvo = e.target
    const nosso = alvo === window || alvo instanceof HTMLScriptElement
    if (nosso && !raiz.hasChildNodes()) mostra()
  },
  true,
)
addEventListener('resize', () => {
  if (!tela.hidden && !subindo) monta()
})

// ---------- a mão ----------
tela.addEventListener('pointerdown', (e) => {
  const letra = (e.target as Element).closest<HTMLElement>('.qd-letra')
  if (!letra || !mundo || subindo) return
  const i = pecas.indexOf(letra)
  const c = mundo.corpos[i]!
  const x = e.clientX / u
  const y = e.clientY / u
  const dx = x - c.x
  const dy = y - c.y
  const co = Math.cos(c.a)
  const s = Math.sin(c.a)
  mundo.mao = { i, lx: dx * co + dy * s, ly: dy * co - dx * s, x, y }
  letra.setPointerCapture(e.pointerId)
  letra.classList.add('is-presa')
  nasceu = 0
  antes = performance.now()
  acorda()
})
tela.addEventListener('pointermove', (e) => {
  if (!mundo?.mao) return
  mundo.mao.x = e.clientX / u
  mundo.mao.y = e.clientY / u
})
const larga = () => {
  if (mundo) mundo.mao = null
  tela.querySelector('.is-presa')?.classList.remove('is-presa')
}
tela.addEventListener('pointerup', larga)
tela.addEventListener('pointercancel', larga)

// ---------- o botão ----------
// o cursor chega no botão e as letras ameaçam levantar
const ameaca = () => {
  const agora = performance.now()
  if (!mundo || subindo || agora - pulou < PULO_FOCO || agora - nasceu < ESPERA * 2) return
  pulou = agora
  mundo.corpos.forEach((c, i) => {
    if (c.prumo) return
    c.vy -= 420 + ((i * 97) % 5) * 40
    c.va += (i % 2 ? 1 : -1) * 0.7
  })
  mundo.calmo = 0
  antes = agora
  acorda()
}
botao.addEventListener('pointerenter', ameaca)
botao.addEventListener('focus', ameaca)
/** O Safari guarda na memória que um arquivo falhou e, ao recarregar, nem
 *  tenta de novo. Baixar cada um por fora, sem cache, limpa essa marca. */
const rebaixa = () =>
  Promise.allSettled(
    [
      ...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>(
        'script[src], link[rel="modulepreload"], link[rel="stylesheet"]',
      ),
    ].map((el) => fetch('src' in el ? el.src : el.href, { cache: 'reload' })),
  )
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

botao.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  if (subindo) return
  subindo = antes = performance.now()
  if (mundo) mundo.mao = null
  // as letras subindo são só imagem: quem não vê precisa ouvir
  tela.querySelector('.qd-aviso')!.textContent = 'Pondo de pé. O site já recarrega.'
  acorda()
  // sem as letras, a pausa é o tempo do aviso ser ouvido. Rede ruim não
  // prende ninguém: no máximo 4s
  void Promise.all([espera(mundo ? 1350 : 900), Promise.race([rebaixa(), espera(4000)])]).then(() =>
    location.reload(),
  )
})
