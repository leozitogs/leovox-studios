// A bobina e a película solta. Câmera ortográfica em pixels, como no canvas
// do site. O giro e a película são a mesma conta: o que o disco anda na
// borda do rolo é o que a tira anda na tela.

import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useNitidez } from '../hooks/useNitidez'
import { type BufferAttribute, Euler, Quaternion, Vector3 } from 'three'
import { molar, type Mola } from '../lib/megafone'
import { agora, mao, muda, volta as palavra } from './estado'
import { comuns, giro, GOMOS, montaBobina, montaPelicula, VAO } from './modelo'
import { type Caminho, caminho, lugar, ponto, rolo } from './pelicula'

/** De três quartos: a face inteira e a espessura do lado direito. */
const POSE = new Euler(0.3, -0.52, 0.06)
const EIXO_Z = new Vector3(0, 0, 1)

function Cena({ reduzido }: { reduzido: boolean }) {
  const { size, gl } = useThree()
  const pecas = useMemo(() => ({ ...montaBobina(), pelicula: montaPelicula() }), [])
  const vivo = useRef({
    /** quanto da película já voltou, 0 solta e 1 toda dentro */
    p: { x: reduzido ? 0 : 0.92, v: 0 } as Mola,
    giro: 0,
    baque: { x: 0, v: 0 } as Mola,
    fase: agora(),
    desde: 0,
    entrou: reduzido,
    trilho: null as Caminho | null,
    chave: '',
    pose: new Quaternion().setFromEuler(POSE),
    q: new Quaternion(),
    a: new Vector3(),
    b: new Vector3(),
    eixo: new Vector3(),
    t: { x: 0, y: 0, z: 0 },
    u: { x: 0, y: 0, z: 0 },
  })

  useFrame((_, delta) => {
    const e = vivo.current
    const dt = Math.min(delta, 0.05)
    const { width: w, height: h } = size
    const l = lugar(w, h)
    const fase = agora()
    if (fase !== e.fase) {
      e.fase = fase
      e.desde = 0
      if (fase === 'dentro') e.baque.v = reduzido ? 0 : 5
      if (fase === 'escapou' && !reduzido) e.baque.v = -7
    }
    e.desde += dt

    // ---------- quanto falta voltar ----------
    const antes = e.p.x
    const volta = (e.trilho?.total ?? 3000) / (rolo(e.p.x) * l.r) // radianos pra puxar tudo
    if (reduzido) {
      e.p = { x: fase === 'dentro' || fase === 'voltou' ? 1 : 0, v: 0 }
      if (fase === 'puxando') muda('dentro')
      if (fase === 'escapou') muda('solta')
    } else if (fase === 'puxando') {
      e.p.v += (1.15 - e.p.v) * Math.min(1, dt * 5)
      e.p.x += e.p.v * dt
      if (e.p.x >= 1) muda('dentro')
    } else if (fase === 'dentro' || fase === 'voltou') {
      e.p = molar(e.p, 1, 260, 26, dt)
    } else if (!e.entrou || fase === 'escapou') {
      // a película escapa: a mola passa do ponto e assenta
      e.p = molar(e.p, 0, 26, 7.5, dt)
      if (mao.ativa || e.desde > 1.7) {
        e.entrou = true
        if (fase === 'escapou') muda('solta')
      }
    } else if (mao.ativa) {
      const anda = mao.giro / volta
      e.p.x = Math.max(-0.03, e.p.x + anda)
      e.p.v = e.p.v * 0.7 + (anda / Math.max(dt, 1 / 240)) * 0.3
      if (e.p.x >= 1) muda('dentro')
    } else {
      // solta com embalo, ela segue girando e para sozinha
      e.p.v *= Math.exp(-dt * 1.5)
      if (e.p.x < 0) e.p.v += (-e.p.x * 60 - e.p.v * 8) * dt
      e.p.x += e.p.v * dt
      if (e.p.x >= 1) muda('dentro')
    }
    mao.giro = 0
    e.giro += (e.p.x - antes) * volta
    palavra.mostra(e.p.x)
    if (fase === 'voltou' && !reduzido) e.giro += dt * 16
    e.baque = reduzido ? { x: 0, v: 0 } : molar(e.baque, 0, 190, 11, dt)

    // ---------- a bobina ----------
    const { grupo, roda, rolo: miolo, pelicula } = pecas
    grupo.position.set(l.cx - w / 2, h / 2 - l.cy, 0)
    e.q.setFromAxisAngle(EIXO_Z, -e.baque.x * 0.5)
    grupo.quaternion.copy(e.q).multiply(e.pose)
    grupo.scale.setScalar(l.r * (1 + e.baque.x * 0.12))
    roda.rotation.set(0, 0, -e.giro)
    giro.value = -e.giro
    const rr = rolo(e.p.x)
    miolo.scale.set(rr, rr, 1)

    // ---------- a película ----------
    const saida = e.a.set(0, rr * l.r, 0).applyQuaternion(e.pose)
    const chave = `${w}x${h}:${rr.toFixed(3)}`
    if (e.chave !== chave) {
      e.chave = chave
      const dir = e.b.set(-1, 0, 0).applyQuaternion(e.pose)
      e.trilho = caminho(w, l, [l.cx + saida.x, l.cy - saida.y, saida.z], [dir.x, -dir.y, dir.z])
    }
    const trilho = e.trilho!
    const larg = VAO * l.r * 0.94
    const solto = Math.max(0, trilho.total * (1 - e.p.x))
    const eixo = e.eixo.copy(EIXO_Z).applyQuaternion(e.pose)
    const pos = pelicula.geometry.getAttribute('position') as BufferAttribute
    const uv = pelicula.geometry.getAttribute('uv') as BufferAttribute
    pelicula.geometry.setDrawRange(0, solto > 2 ? Infinity : 0)
    const onda = Math.min(1, Math.abs(e.p.v) * 1.6) * l.r * 0.06
    for (let i = 0; i <= GOMOS; i++) {
      const s = (i / GOMOS) * solto
      ponto(trilho, s, e.t)
      ponto(trilho, s + 6, e.u)
      const tang = e.b.set(e.u.x - e.t.x, e.t.y - e.u.y, e.u.z - e.t.z)
      if (tang.lengthSq() < 1e-6) tang.set(-1, 0, 0)
      tang.normalize()
      // a largura nasce no eixo da bobina e vai torcendo pelo caminho
      const longe = s / l.r
      const torce = 0.55 + 0.75 * Math.sin(longe * 0.72 - 0.5)
      const k = Math.min(1, Math.max(0, (longe - 1.05) / 1.5))
      const m = k * k * (3 - 2 * k)
      const cx = -tang.y * Math.cos(torce)
      const cy = tang.x * Math.cos(torce)
      const cz = Math.sin(torce)
      let wx = eixo.x + (-cx - eixo.x) * m
      let wy = eixo.y + (-cy - eixo.y) * m
      let wz = eixo.z + (cz - eixo.z) * m
      const d = wx * tang.x + wy * tang.y + wz * tang.z
      wx -= d * tang.x
      wy -= d * tang.y
      wz -= d * tang.z
      const n = (larg / 2) * (1 / (Math.hypot(wx, wy, wz) || 1))
      const x = e.t.x - w / 2
      const y = h / 2 - e.t.y + Math.sin(longe * 3.4 - e.giro * 1.5) * onda * m
      pos.setXYZ(i * 2, x - wx * n, y - wy * n, e.t.z - wz * n)
      pos.setXYZ(i * 2 + 1, x + wx * n, y + wy * n, e.t.z + wz * n)
      // o desenho é preso na película: anda junto com ela
      const u = (solto - s) / larg
      uv.setXY(i * 2, u, 0)
      uv.setXY(i * 2 + 1, u, 1)
    }
    pos.needsUpdate = uv.needsUpdate = true

    const ppp = gl.getPixelRatio()
    comuns.uCelula.value = Math.max(3.6, l.r * 0.03) * ppp
    comuns.uTraco.value = Math.max(3, l.r * 0.026) * ppp
    comuns.uTela.value.set(w * ppp, h * ppp)
    comuns.uAncora.value.set(l.cx * ppp, (h - l.cy) * ppp)
  })

  return (
    <>
      <primitive object={pecas.pelicula} />
      <primitive object={pecas.grupo} />
    </>
  )
}

export default function Bobina3D({ reduzido, aoCair }: { reduzido: boolean; aoCair: () => void }) {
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
