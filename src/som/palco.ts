// O palco 3D da cena "Solta o som?": o vinil, o braço e o voo até o canto.
// Three.js direto, sem o canvas do site: ele nasce no fim do load, vive uns
// segundos e é destruído quando o disquinho do canto assume.
// Movimento em tempo real, por gatilho; nada aqui é ligado ao scroll.

import { Group, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { gsap } from '../lib/gsap'
import { nitidez } from '../lib/ponto'
import { mudaPouso } from '../lib/som'
import { arrasta, BRACO, lugar, noDisco, voltaInteira } from './lugar'
import { carregaArtes, comuns, MIOLO, montaBraco, montaVinil, SELO } from './vinil'

/** Um pixel do quadro desenhado, em unidades da cena no plano do disco. */
const PX = 2.1436 / 883
const DISTANCIA = 4
const POSE = { rx: -0.62, ry: -0.3, rz: 0.02 }
/** O desenho do selo fica um pouco torto, como disco largado no prato. */
const TORTO = 0.2
/** O prato do disquinho, em radianos por segundo (33⅓ rpm). */
const PRATO = (Math.PI * 2) / 1.8
/** Quanto o vinil leva pra casar o giro com o do disquinho. */
const CASA_S = 0.8

export interface Palco {
  entra: (marca: Element | null) => gsap.core.Timeline
  sai: (com: boolean, sobe: () => void) => void
  /** o braço reage ao botão que está em foco */
  dica: (para: 'com' | 'sem' | null) => void
  pega: (x: number, y: number) => boolean
  leva: (x: number) => void
  solta: () => boolean
  /** o site assentou: o disco do canto já tem que ser o de verdade */
  pousa: () => void
  cursor: (x: number, y: number) => void
  destroi: () => void
}

export async function montaPalco(
  host: HTMLElement,
  calmo: boolean,
  aoCair: () => void,
): Promise<Palco> {
  const artes = await carregaArtes()
  const gl = new WebGLRenderer({ alpha: true, antialias: true })
  host.append(gl.domElement)
  gl.domElement.addEventListener('webglcontextlost', aoCair)

  const cena = new Scene()
  const camera = new PerspectiveCamera(30, 1, 0.1, 50)
  camera.position.z = DISTANCIA
  const { disco, contorno, u } = montaVinil(artes)
  const prato = new Group()
  prato.add(disco)
  const braco = montaBraco(-0.5, -1.02)
  const grupo = new Group()
  grupo.add(prato, braco)
  cena.add(grupo)

  let w = 1
  let h = 1
  let l = lugar(1, 1)
  const mede = () => {
    // sem a barra de rolagem: o canto do disquinho conta a partir dela
    w = host.clientWidth
    h = window.innerHeight
    l = lugar(w, h)
    gl.setPixelRatio(nitidez(w, h))
    gl.setSize(w, h)
    camera.aspect = w / h
    camera.fov = (2 * Math.atan((PX * h) / l.u / (2 * DISTANCIA)) * 180) / Math.PI
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', mede)
  mede()

  // tudo que se mexe: os tweens escrevem aqui, o quadro lê
  const e = {
    abre: 0,
    posa: 0, // 0 no meio da tela, de frente; 1 no toca-discos
    voa: 0, // 0 no toca-discos; 1 no canto
    vira: 0,
    casa: 0, // 0 no giro do voo; 1 no giro do disquinho
    giro: 0,
    embalo: 0,
    braco: BRACO.some as number,
  }
  let alvo = BRACO.fora as number
  let livre = false
  let puxa: { x: number; de: number } | null = null
  let escolheu: boolean | null = null
  let tl: gsap.core.Timeline | null = null
  let entregue = false
  let falta: number | null = null
  const rato = { x: 0, y: 0, sx: 0, sy: 0 }
  const v = new Vector3()

  // o disquinho de verdade: a medida e o giro saem dele, quadro a quadro
  // (no desktop, o botão do canto; no celular, o selo do balão do menu)
  const disquinho = () =>
    [
      ...document.querySelectorAll<SVGSVGElement>('.soundtrack-toggle .disco, .menu-botao .disco'),
    ].find((el) => el.getClientRects().length > 0)
  const site = document.querySelector<HTMLElement>('.site')
  /** o que falta pro site chegar no topo da tela */
  const subida = () =>
    site?.classList.contains('is-riding') ? site.getBoundingClientRect().top : 0
  const cantoAgora = () => {
    const r = disquinho()?.getBoundingClientRect()
    if (!r?.width) return { x: w - 60, y: 56, r: 16 }
    // enquanto o site sobe, o botão sobe junto: o voo mira onde ele para
    const sobe = subida()
    // no desenho de 64, o vinil tem centro em 29, 35 e raio 23. Medir o
    // próprio vinil não serve: girando, a caixa dele cresce
    const p = r.width / 64
    return { x: r.left + 29 * p, y: r.top - sobe + 35 * p, r: 23 * p }
  }

  // o vinil pousou: some o 3D e quem está ali passa a ser o disco do canto. O
  // site ainda sobe os últimos pixels, e ele compensa pra ficar parado
  const segura = () => {
    const y = subida()
    const el = disquinho()
    if (el) el.style.translate = y ? `0 ${-y}px` : ''
  }
  const entrega = () => {
    if (entregue) return
    entregue = true
    segura()
    mudaPouso('disco')
    // um quadro com os dois no mesmo lugar: a troca nunca pisca
    requestAnimationFrame(() => (gl.domElement.style.display = 'none'))
  }

  /** O ângulo do disquinho. Tocando, ele ainda está escondido: começa a
   *  casar no ponto em que o vinil só precisa desacelerar até ele. */
  const casaGiro = (giro: number) => {
    const prato2 = disquinho()?.querySelector('.disco-prato')
    if (!prato2) return giro
    const volta = Math.PI * 2
    const dele = () => (-Number(gsap.getProperty(prato2, 'rotation')) * Math.PI) / 180
    if (falta === null) {
      falta = gsap.utils.wrap(-Math.PI, Math.PI, giro - dele())
      if (escolheu) {
        falta = ((e.embalo - PRATO) * CASA_S) / 2
        gsap.getTweensOf(prato2)[0]?.progress(gsap.utils.wrap(0, 1, -(giro - falta) / volta))
      }
    }
    return dele() + falta * (1 - e.casa)
  }

  const quadro = (_: number, ms: number) => {
    if (entregue) {
      segura()
      return
    }
    const dt = Math.min(ms / 1000, 0.05)
    const segue = (n: number) => 1 - Math.exp(-dt * n)
    rato.sx += (rato.x - rato.sx) * segue(6)
    rato.sy += (rato.y - rato.sy) * segue(6)
    if (livre) {
      e.braco += (alvo - e.braco) * segue(puxa ? 24 : 9)
      // com a agulha em cima, o prato já ameaça girar
      const quer = puxa && noDisco(e.braco) ? 1.6 : 0
      e.embalo += (quer - e.embalo) * segue(4)
    }
    e.giro -= e.embalo * dt

    const c = cantoAgora()
    const mistura = (a: number, b: number, k: number) => a + (b - a) * k
    const cx = mistura(mistura(w / 2, l.cx, e.posa), c.x, e.voa)
    const cy = mistura(mistura(h / 2, l.cy, e.posa), c.y, e.voa)
    const r = mistura(mistura(Math.min(w, h) * 0.42, l.r, e.posa), c.r, e.voa)
    const k = PX / l.u
    const pose = e.posa * (1 - e.voa)
    const vivo = calmo ? 0 : pose
    grupo.position.set((cx - w / 2) * k, (h / 2 - cy) * k, 0)
    grupo.scale.setScalar(r * k)
    grupo.rotation.set(
      POSE.rx * pose + rato.sy * 0.1 * vivo,
      POSE.ry * pose + rato.sx * 0.14 * vivo,
      POSE.rz * pose,
    )

    let giro = TORTO * (1 - e.voa) + e.giro
    // chegando, ele entra no giro do disco do canto
    if (e.casa > 0) giro = casaGiro(giro)
    prato.rotation.z = giro
    u.uGiro.value = giro + 0.5
    u.uAbre.value = e.abre * 1.01
    u.uVira.value = e.vira * 1.01
    disco.visible = e.abre > 0.01
    contorno.visible = e.vira < 1
    contorno.scale.set(e.abre || 1e-3, e.abre || 1e-3, 1)

    const fora = Math.max(0, e.braco - BRACO.fora)
    braco.visible = e.braco < BRACO.some - 0.1
    braco.rotation.z = e.braco
    braco.position.set(
      1.2 + fora * 1.6,
      0.62 + fora * 0.5,
      0.06 + 0.05 * Math.min(1, Math.max(0, e.braco * 4)),
    )

    const ppp = gl.getPixelRatio()
    comuns.uTela.value.set(w * ppp, h * ppp)
    comuns.uTraco.value = Math.max(1.2, (r / 428) * 4.5) * (1 - e.vira) * ppp
    comuns.uCelula.value = Math.max(3.6, r * 0.0165) * ppp
    v.copy(grupo.position).project(camera)
    comuns.uAncora.value.set(((v.x + 1) / 2) * w * ppp, ((v.y + 1) / 2) * h * ppp)
    gl.render(cena, camera)
    // parado no canto, e o site já passou por trás dele: a troca
    if (e.voa >= 1 && e.vira >= 1 && e.casa >= 1 && subida() < c.y - c.r - 2) entrega()
  }
  gsap.ticker.add(quadro)

  return {
    entra(marca) {
      tl = gsap.timeline({
        onComplete: () => {
          livre = true
        },
      })
      if (calmo) {
        Object.assign(e, { abre: 1, posa: 1, braco: BRACO.fora })
        if (marca) tl.set(marca, { autoAlpha: 0 })
        return tl
      }
      // a marca do load encolhe e o selo nasce em volta dela
      if (marca) {
        tl.to(marca, { scale: 0.3, duration: 0.4, ease: 'power3.in' }, 0.1)
        tl.set(marca, { autoAlpha: 0 }, 0.5)
      }
      tl.fromTo(e, { abre: 0 }, { abre: SELO, duration: 0.3, ease: 'back.out(2)' }, 0.4)
      tl.fromTo(
        e,
        { abre: SELO },
        { abre: 1, duration: 0.75, ease: 'power4.inOut', immediateRender: false },
        0.66,
      )
      tl.fromTo(e, { giro: 5 }, { giro: 0, duration: 1.5, ease: 'power3.out' }, 0.4)
      tl.fromTo(e, { posa: 0 }, { posa: 1, duration: 0.95, ease: 'back.inOut(1.2)' }, 1.15)
      tl.fromTo(
        e,
        { braco: BRACO.some },
        { braco: BRACO.fora, duration: 0.8, ease: 'back.out(1.6)' },
        1.7,
      )
      return tl
    },

    sai(com, sobe) {
      if (escolheu !== null) return
      escolheu = com
      livre = false
      puxa = null
      tl?.kill()
      u.uMiolo.value.copy(com ? MIOLO.com : MIOLO.sem)
      if (calmo) {
        sobe()
        return
      }
      tl = gsap.timeline()
      let t = 0
      if (com) {
        // a agulha cai e o prato pega velocidade
        tl.to(e, { braco: BRACO.sulco, duration: 0.36, ease: 'power2.inOut' }, 0)
        tl.to(e, { embalo: 7.5, duration: 1.1, ease: 'power2.in' }, 0.3)
        t = 1.35
      }
      tl.to(e, { braco: BRACO.some, duration: 0.5, ease: 'back.in(1.4)' }, t)
      tl.call(sobe, [], t + 0.2)
      tl.to(e, { voa: 1, duration: 1.05, ease: 'power4.inOut' }, t + 0.25)
      // no meio do voo o miolo abre e o vinil vira o disquinho do canto
      tl.to(e, { vira: 1, duration: 0.42, ease: 'power2.inOut' }, t + 0.62)
      tl.to(e, { casa: 1, duration: CASA_S, ease: 'power1.out' }, t + 0.5)
      if (!com) {
        tl.to(e, { embalo: 0, duration: 0.3, ease: 'power2.out' }, 0)
        tl.to(e, { giro: () => voltaInteira(e.giro), duration: 0.8, ease: 'power2.inOut' }, 0.3)
      }
    },

    dica(para) {
      if (livre && !puxa)
        alvo = para === 'com' ? BRACO.perto : para === 'sem' ? BRACO.longe : BRACO.fora
    },

    pega(x, y) {
      // o braço inteiro é a pega, com folga pro dedo
      const dx = (x - l.cx) / l.r
      const dy = (l.cy - y) / l.r
      const perto = livre && dx > 0.62 && dx < 1.55 && dy > -0.75 && dy < 1.1
      if (perto) puxa = { x, de: e.braco }
      return perto
    },

    leva(x) {
      if (puxa) alvo = arrasta(puxa.de, (x - puxa.x) / l.r)
    },

    solta() {
      if (!puxa) return false
      puxa = null
      if (noDisco(alvo)) return true
      alvo = BRACO.fora
      return false
    },

    pousa() {
      tl?.progress(1)
      entrega()
    },

    cursor(x, y) {
      rato.x = (x / w) * 2 - 1
      rato.y = (y / h) * 2 - 1
    },

    destroi() {
      tl?.kill()
      gsap.ticker.remove(quadro)
      const el = disquinho()
      if (el) el.style.translate = ''
      window.removeEventListener('resize', mede)
      gl.domElement.removeEventListener('webglcontextlost', aoCair)
      artes.selo.dispose()
      artes.mini.dispose()
      gl.dispose()
      gl.forceContextLoss()
      gl.domElement.remove()
    },
  }
}
