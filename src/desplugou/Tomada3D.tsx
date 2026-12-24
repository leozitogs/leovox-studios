// O plugue, a tomada e os dois cabos. Câmera ortográfica em pixels, como no
// canvas do site: uma unidade do mundo é um pixel da janela.
//
// Gesto em tempo real, por mola: a mão arrasta o plugue, a tomada puxa quando
// ele chega perto e os pinos entram. Com movimento reduzido nada balança:
// solto ou encaixado, sem o caminho no meio.

import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useNitidez } from '../hooks/useNitidez'
import { BufferAttribute, BufferGeometry, Euler, Group, Mesh, Quaternion, Vector3 } from 'three'
import { molar, type Mola } from '../lib/megafone'
import { medidaDoPonto } from '../lib/ponto'
import { papelMaterial } from '../canvas/tintaMaterial'
import { alisa, estende, type Fio, lugares, PONTOS, puxaFio } from './cabo'
import { agora, mao, muda, plugueNaTela } from './estado'
import { comuns, montaPlugue, montaTomada, PINO, RABO, RAIO_CABO } from './modelo'

/** De três quartos: dá pra ver os furos da tomada e as costas do plugue. */
const PAR = new Euler(0.3, 0.6, -0.16)
/** Solto, o plugue descansa torto. */
const TORTO = new Euler(0.42, 0.5, 0.34)
const LADOS = 9

/** O tubo do cabo, reescrito a cada quadro em cima do fio. */
function tubo() {
  const g = new BufferGeometry()
  const n = PONTOS * LADOS
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3), 3))
  const faces: number[] = []
  for (let i = 0; i + 1 < PONTOS; i++)
    for (let j = 0; j < LADOS; j++) {
      const a = i * LADOS + j
      const b = i * LADOS + ((j + 1) % LADOS)
      faces.push(a, b, a + LADOS, b, b + LADOS, a + LADOS)
    }
  g.setIndex(faces)
  return g
}

const sx = new Float32Array(PONTOS)
const sy = new Float32Array(PONTOS)

function vesteTubo(g: BufferGeometry, f: Fio, raio: number, w: number, h: number) {
  alisa(f, sx, sy)
  const pos = g.getAttribute('position') as BufferAttribute
  const nor = g.getAttribute('normal') as BufferAttribute
  for (let i = 0; i < PONTOS; i++) {
    const a = Math.max(0, i - 1)
    const b = Math.min(PONTOS - 1, i + 1)
    let tx = sx[b]! - sx[a]!
    let ty = -(sy[b]! - sy[a]!)
    const t = Math.hypot(tx, ty) || 1
    tx /= t
    ty /= t
    for (let j = 0; j < LADOS; j++) {
      const ang = (j / LADOS) * Math.PI * 2
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      const k = i * LADOS + j
      nor.setXYZ(k, -ty * c, tx * c, s)
      pos.setXYZ(k, sx[i]! - w / 2 - ty * c * raio, h / 2 - sy[i]! + tx * c * raio, s * raio)
    }
  }
  pos.needsUpdate = nor.needsUpdate = true
}

function Cena({ reduzido }: { reduzido: boolean }) {
  const { size, gl } = useThree()

  const pecas = useMemo(() => {
    const plugue = new Group()
    plugue.add(montaPlugue())
    const tomada = new Group()
    tomada.add(montaTomada())
    // preto com um fio de luz: quase tudo é tinta, só o topo pega o papel
    const borracha = papelMaterial([0.86, 0.97], [-0.2, 0.8, 0.55], comuns, '#fbfbfb')
    const cabos = [tubo(), tubo()].map((g) => {
      const m = new Mesh(g, borracha)
      m.frustumCulled = false
      return m
    })
    return { plugue, tomada, cabos }
  }, [])

  const vivo = useRef({
    x: { x: 0, v: 0 } as Mola,
    y: { x: 0, v: 0 } as Mola,
    /** 0 torto e solto, 1 alinhado com a tomada */
    mira: { x: 0, v: 0 } as Mola,
    /** recuo da tomada na batida */
    baque: { x: 0, v: 0 } as Mola,
    fios: null as [Fio, Fio] | null,
    largura: 0,
    altura: 0,
    fase: agora(),
    desde: 0,
    pegou: false,
    dx: 0,
    dy: 0,
    q: new Quaternion(),
    qPar: new Quaternion().setFromEuler(PAR),
    qTorto: new Quaternion().setFromEuler(TORTO),
    v: new Vector3(),
  })

  useFrame(({ camera }, delta) => {
    const e = vivo.current
    const dt = Math.min(delta, 0.05)
    // a física roda em px da arte; o zoom da câmera leva pra tela
    const u = medidaDoPonto(size.width, size.height)
    const w = size.width / u
    const h = size.height / u
    if (camera.zoom !== u) {
      camera.zoom = u
      camera.updateProjectionMatrix()
    }
    const mx = mao.x / u
    const my = mao.y / u
    const { k, tomada, plugue, chao } = lugares(w, h)
    const [tx, ty] = tomada as [number, number]
    const [hx, hy] = plugue as [number, number]
    const mudou = e.largura !== w || e.altura !== h
    if (mudou) {
      e.largura = w
      e.altura = h
      e.x = { x: hx, v: 0 }
      e.y = { x: hy, v: 0 }
      e.fios = null
    }
    const fase = agora()
    if (fase !== e.fase) {
      e.fase = fase
      e.desde = 0
      // a tomada cospe: sai no susto e a mola traz pro descanso
      if (fase === 'cuspido' && !reduzido) {
        e.x.v = -2600
        e.y.v = -900
        e.baque.v = 260
      }
    }
    e.desde += dt

    // o eixo do encaixe, na tela (y pra baixo)
    const eixo = e.v.set(1, 0, 0).applyQuaternion(e.qPar)
    const ex = eixo.x
    const ey = -eixo.y
    const antes = PINO * k * 1.25

    // ---------- o alvo do plugue ----------
    let ax = hx
    let ay = hy
    let mira = 0
    let dura = 90
    let freio = 15
    if (mao.ativa && (fase === 'solto' || fase === 'cuspido')) {
      if (!e.pegou) {
        e.pegou = true
        e.dx = e.x.x - mx
        e.dy = e.y.x - my
        if (fase === 'cuspido') muda('solto')
      }
      ax = mx + e.dx
      ay = my + e.dy
      dura = 520
      freio = 42
      // perto da boca, a tomada chama o plugue pro eixo dela
      const falta = Math.hypot(ax - (tx - ex * antes), ay - (ty - ey * antes))
      const puxa = Math.max(0, 1 - falta / (k * 3.4))
      mira = Math.min(1, puxa * 2)
      const ima = Math.max(0, puxa * 1.7 - 0.55)
      ax += (tx - ex * antes - ax) * Math.min(1, ima)
      ay += (ty - ey * antes - ay) * Math.min(1, ima)
      if (falta < k * 1.05 || (Math.abs(ay - ty) < k && ax > tx - k && ax < tx + k * 2))
        muda('indo')
    } else e.pegou = false

    if (fase === 'indo') {
      // primeiro alinha na frente dos furos, depois entra seco
      const naBoca = Math.hypot(e.x.x - (tx - ex * antes), e.y.x - (ty - ey * antes)) < k * 0.22
      if (naBoca && e.mira.x > 0.9) e.desde = Math.max(e.desde, 9)
      const entra = e.desde >= 9
      ax = tx - (entra ? 0 : ex * antes)
      ay = ty - (entra ? 0 : ey * antes)
      mira = 1
      dura = entra ? 900 : 150
      freio = entra ? 46 : 21
      if (reduzido || (entra && Math.hypot(e.x.x - tx, e.y.x - ty) < k * 0.09)) {
        e.baque.v = reduzido ? 0 : 420
        muda('ligado')
      }
    } else if (fase === 'ligado') {
      ax = tx
      ay = ty
      mira = 1
      dura = 900
      freio = 60
    } else if (fase === 'cuspido') {
      dura = 60
      freio = 8
      if (e.desde > 1.1) muda('solto')
    }

    if (reduzido) {
      e.x = { x: ax, v: 0 }
      e.y = { x: ay, v: 0 }
      e.mira = { x: mira, v: 0 }
      e.baque = { x: 0, v: 0 }
    } else {
      e.x = molar(e.x, ax, dura, freio, dt)
      e.y = molar(e.y, ay, dura, freio, dt)
      e.mira = molar(e.mira, mira, 170, 19, dt)
      e.baque = molar(e.baque, 0, 260, 15, dt)
    }

    // ---------- na tela ----------
    const bx = tx + ex * e.baque.x
    const by = ty + ey * e.baque.x
    pecas.tomada.position.set(bx - w / 2, h / 2 - by, 0)
    pecas.tomada.quaternion.copy(e.qPar)
    pecas.tomada.scale.setScalar(k)
    const junto = fase === 'ligado' ? e.baque.x : 0
    const px = e.x.x + ex * junto
    const py = e.y.x + ey * junto
    // o meio do corpo fica atrás da face: é ali que a mão pega
    plugueNaTela.x = (px - ex * k * 1.1) * u
    plugueNaTela.y = (py - ey * k * 1.1) * u
    plugueNaTela.raio = k * 2 * u
    // arrastado, ele inclina pro lado do puxão
    const giro = Math.max(-0.5, Math.min(0.5, e.y.v / -2600)) * (1 - e.mira.x)
    e.q.setFromEuler(new Euler(0, 0, giro))
    pecas.plugue.position.set(px - w / 2, h / 2 - py, 0)
    pecas.plugue.quaternion.copy(e.qTorto).slerp(e.qPar, Math.min(1, Math.max(0, e.mira.x)))
    pecas.plugue.quaternion.premultiply(e.q)
    pecas.plugue.scale.setScalar(k)

    // ---------- os cabos ----------
    const sai = e.v.set(-1, 0, 0).applyQuaternion(pecas.plugue.quaternion)
    const s1 = Math.hypot(sai.x, sai.y) || 1
    const p1 = {
      x: px + sai.x * RABO * k,
      y: py - sai.y * RABO * k,
      dx: sai.x / s1,
      dy: -sai.y / s1,
    }
    const p2 = { x: bx + ex * RABO * k, y: by + ey * RABO * k, dx: ex, dy: ey }
    const fim1 = h * (w < h ? 0.74 : 0.9)
    const fim2 = h * (w < h ? 0.44 : 0.62)
    if (!e.fios) {
      e.fios = [estende(p1.x, p1.y, -180, fim1, 1.2), estende(p2.x, p2.y, w + 60, fim2, 1.16)]
      // já nasce caído: ninguém vê o cabo desabar
      for (let i = 0; i < 240; i++) {
        puxaFio(e.fios[0], p1, -180, fim1, chao, 1 / 60)
        puxaFio(e.fios[1], p2, w + 60, fim2, chao, 1 / 60)
      }
    }
    puxaFio(e.fios[0], p1, -180, fim1, chao, dt)
    puxaFio(e.fios[1], p2, w + 60, fim2, chao, dt)
    e.fios.forEach((f, i) => vesteTubo(pecas.cabos[i]!.geometry, f, RAIO_CABO * k, w, h))

    const ppp = gl.getPixelRatio() * u
    comuns.uCelula.value = Math.max(3.4, k * 0.066) * ppp
    comuns.uTraco.value = Math.max(3, k * 0.055) * ppp
    comuns.uTela.value.set(w * ppp, h * ppp)
    comuns.uAncora.value.set(px * ppp, (h - py) * ppp)
  })

  return (
    <>
      {pecas.cabos.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
      <primitive object={pecas.tomada} />
      <primitive object={pecas.plugue} />
    </>
  )
}

export default function Tomada3D({ reduzido, aoCair }: { reduzido: boolean; aoCair: () => void }) {
  const nitidez = useNitidez()
  return (
    <Canvas
      flat
      orthographic
      dpr={nitidez}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 0, 4000], near: 10, far: 9000, zoom: 1 }}
      onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', aoCair)}
    >
      <Cena reduzido={reduzido} />
    </Canvas>
  )
}
