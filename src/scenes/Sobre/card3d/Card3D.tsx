// O porta-card de acrílico em 3D: a chapa com espessura e furo de verdade, a
// arte impressa por dentro do acrílico, o reflexo de luz por cima dela e a
// cordinha que passa pelo furo, simulada a cada quadro (cordaFisica). Canvas
// próprio, montado só com o card aberto: o diálogo modal fica acima do canvas
// persistente.
//
// O reflexo é o que diz "acrílico": uma faixa de luz de borda dura que corre
// na diagonal e desliza quando o card gira, com a borda em retícula (sem
// degradê de brilho), mais a quina da chapa acesa. A corda é chapada com
// contorno preto, como a TV: nada de verde sombreado.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useNitidez } from '../../../hooks/useNitidez'
import { Environment, Lightformer } from '@react-three/drei'
import {
  BackSide,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  type Group,
  type InstancedMesh,
  Matrix4,
  type Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Path,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Prova, Tema } from '../conteudo'
import { pintar, recortar } from './arte'
import {
  CARD,
  PADRAO,
  alturaDaPega,
  amostrar,
  assentarGiro,
  passo,
  pendurar,
  referencial,
  virar,
  type Opcoes,
  type Pendurado,
  type V3,
} from './cordaFisica'

export type Props = {
  readonly prova: Prova
  readonly verso: boolean
  /** clique sem arrasto no card: vira */
  readonly aoVirar: () => void
  /** clique fora do card: fecha */
  readonly aoFora: () => void
  readonly saindo: boolean
  readonly aoSair: () => void
  readonly calmo: boolean
}

const COR = {
  verde: '#19BC00',
  preto: '#000000',
  grafite: '#222222',
  pastel: '#C5F49D',
  papel: '#FBFBFB',
}

// cada corda tem a sua grossura (a colisão usa o mesmo raio)
const CORDAS: Record<Tema['corda'], Opcoes> = {
  bolinhas: { ...PADRAO, raio: 0.05 },
  cordao: { ...PADRAO, raio: 0.045, perna: 3.15 },
  trancado: { ...PADRAO, raio: 0.05, perna: 2.9, fecho: 0.3 },
}

/** quanto o contorno preto da corda passa do raio */
const TRACO = 0.016
/** o card entra de cima: a corda desce do alto da tela */
const QUEDA = 4
const ENTRA_S = 0.9
const SAI_S = 0.7

function contorno(recorte: Tema['recorte']) {
  const s = new Shape()
  recortar(s, recorte)
  const furo = new Path()
  furo.absarc(0, CARD.furoY, CARD.furoRaio, 0, Math.PI * 2, true)
  s.holes.push(furo)
  return s
}

// a impressão e o reflexo: a mesma forma do acrílico, com UV no retângulo
function geometriaPlana(forma: Shape) {
  const g = new ShapeGeometry(forma, 24)
  const pos = g.getAttribute('position')
  const uv: number[] = []
  for (let i = 0; i < pos.count; i++) {
    uv.push(
      (pos.getX(i) + CARD.largura / 2) / CARD.largura,
      (pos.getY(i) + CARD.altura / 2) / CARD.altura,
    )
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}

// o trançado: listras diagonais que correm pela corda
function texturaTrancada() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')!
  ctx.fillStyle = COR.pastel
  ctx.fillRect(0, 0, 64, 64)
  ctx.strokeStyle = COR.preto
  ctx.lineWidth = 9
  for (let i = -64; i < 128; i += 22) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 64, 64)
    ctx.stroke()
  }
  const t = new CanvasTexture(c)
  t.wrapS = RepeatWrapping
  t.wrapT = RepeatWrapping
  t.repeat.set(60, 1)
  t.colorSpace = SRGBColorSpace
  return t
}

// o reflexo do acrílico: luz branca chapada, nunca halo
function reflexoMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {},
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vMundo;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vec4 m = modelMatrix * vec4(position, 1.0);
        vMundo = m.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * m;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vMundo;
      varying vec3 vNormal;

      // uma faixa de borda dura, com o serrilhado tirado no pixel
      float faixa(float d, float largura) {
        float aa = fwidth(d) * 1.2;
        return 1.0 - smoothstep(largura - aa, largura + aa, d);
      }

      void main() {
        vec3 v = normalize(cameraPosition - vMundo);
        vec3 n = normalize(vNormal);
        if (!gl_FrontFacing) n = -n;
        vec3 r = reflect(-v, n);
        // a faixa corre na diagonal e desliza com o giro e a inclinação
        float s = vUv.x * 0.9 - vUv.y * 0.6 + r.x * 2.4 + r.y * 1.2;
        float d = abs(s - 0.32);
        float cheia = faixa(d, 0.045);
        float fio = faixa(abs(s - 0.52), 0.012);
        // a borda da faixa se desfaz em retícula (pontos que encolhem)
        vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * (vUv * vec2(2.0, 3.0) * 30.0);
        vec2 c = fract(g) - 0.5;
        float raio = 0.46 * (1.0 - smoothstep(0.045, 0.16, d));
        float l = length(c);
        float aa = fwidth(l);
        float ponto = raio > 0.02 ? 1.0 - smoothstep(raio - aa, raio + aa, l) : 0.0;
        float luz = max(max(cheia, ponto), fio) * 0.4;
        // o acrílico de lado acende inteiro: a borda do vidro
        float rasante = pow(1.0 - abs(dot(n, v)), 3.0) * 0.32;
        gl_FragColor = vec4(1.0, 1.0, 1.0, clamp(luz + rasante, 0.0, 1.0));
      }
    `,
  })
}

/** a posição inicial: em repouso, ou lá em cima pra cair (entrada) */
function comecar(op: Opcoes, cai: boolean) {
  const s = pendurar(op)
  if (cai) {
    s.ancora = [s.ancora[0], s.ancora[1] + QUEDA, 0]
    for (const v of [...s.p, ...s.q, s.b, s.bq]) v[1] += QUEDA
    // um pouco de lado: o card chega balançando
    s.b[0] += 0.3
    s.bq[0] += 0.3
  }
  return s
}

const sai = (t: number) => t * t * t
const entra = (t: number) => 1 - (1 - t) ** 3

// a câmera recua em tela estreita: o card sempre cabe inteiro
function Enquadra() {
  const { camera, size } = useThree()
  useEffect(() => {
    const aspecto = size.width / size.height
    camera.position.set(0, 0.2, aspecto < 0.72 ? (9.5 * 0.72) / aspecto : 9.5)
  }, [camera, size])
  return null
}

function Pendurado({ prova, verso, aoVirar, aoFora, saindo, aoSair, calmo }: Props) {
  const { tema } = prova
  const op = CORDAS[tema.corda]
  // a simulação nasce uma vez: mudar a preferência de movimento não a refaz
  const [sim] = useState<Pendurado>(() => comecar(op, !calmo))
  const pouso = useMemo(() => pendurar(op).ancora, [op])
  const card = useRef<Group>(null)
  const corda = useRef<Mesh>(null)
  const cordaTraco = useRef<Mesh>(null)
  const bolinhas = useRef<InstancedMesh>(null)
  const bolinhasTraco = useRef<InstancedMesh>(null)
  const { camera, gl } = useThree()
  const [faces, setFaces] = useState<{ frente: CanvasTexture; verso: CanvasTexture } | null>(null)
  const mao = useRef({
    x: 0,
    puxa: null as { alvo: V3; t: number } | null,
    offset: [0, 0, 0] as V3,
    sx: 0,
    sy: 0,
    longe: false,
  })
  const tempo = useRef({ entrada: calmo ? ENTRA_S : 0, saida: 0, saiu: false })

  const forma = useMemo(() => contorno(tema.recorte), [tema.recorte])
  const chapa = useMemo(() => {
    const g = new ExtrudeGeometry(forma, {
      depth: CARD.espessura,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
      curveSegments: 24,
    })
    g.translate(0, 0, -CARD.espessura / 2)
    return g
  }, [forma])
  const plana = useMemo(() => geometriaPlana(forma), [forma])
  // as faces do acrílico quase somem; a quina (os lados) acende
  const acrilico = useMemo(
    () => [
      new MeshPhysicalMaterial({
        color: new Color('#ffffff'),
        transparent: true,
        opacity: 0.06,
        roughness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        depthWrite: false,
      }),
      new MeshStandardMaterial({
        color: new Color(COR.papel),
        transparent: true,
        opacity: 0.78,
        roughness: 0.18,
        envMapIntensity: 1.6,
        depthWrite: false,
      }),
    ],
    [],
  )
  const reflexo = useMemo(() => reflexoMaterial(), [])
  const materialCorda = useMemo(() => {
    if (tema.corda === 'trancado') return new MeshBasicMaterial({ map: texturaTrancada() })
    if (tema.corda === 'cordao') return new MeshBasicMaterial({ color: COR.papel })
    return new MeshBasicMaterial({ color: COR.verde })
  }, [tema.corda])
  const tinta = useMemo(() => new MeshBasicMaterial({ color: COR.preto, side: BackSide }), [])
  const bola = useMemo(() => new SphereGeometry(op.raio, 14, 10), [op.raio])
  const bolaTraco = useMemo(() => new SphereGeometry(op.raio + TRACO, 14, 10), [op.raio])

  // o que foi criado aqui sai daqui
  useEffect(
    () => () => {
      chapa.dispose()
      plana.dispose()
      for (const m of acrilico) m.dispose()
      reflexo.dispose()
      materialCorda.map?.dispose()
      materialCorda.dispose()
      tinta.dispose()
      bola.dispose()
      bolaTraco.dispose()
    },
    [chapa, plana, acrilico, reflexo, materialCorda, tinta, bola, bolaTraco],
  )

  // a arte impressa chega quando as fontes e as fotos estiverem prontas
  useEffect(() => {
    let vivo = true
    let feitas: CanvasTexture[] = []
    pintar(prova).then(({ frente, verso }) => {
      if (!vivo) return
      const f = new CanvasTexture(frente)
      const v = new CanvasTexture(verso)
      for (const t of [f, v]) {
        t.colorSpace = SRGBColorSpace
        t.anisotropy = 8
      }
      feitas = [f, v]
      setFaces({ frente: f, verso: v })
    })
    return () => {
      vivo = false
      for (const t of feitas) t.dispose()
    }
  }, [prova])

  useEffect(() => {
    virar(sim, verso)
    if (calmo) assentarGiro(sim)
  }, [verso, sim, calmo])

  useEffect(() => {
    if (calmo) mao.current.x = 0
  }, [calmo])

  // a mão: arrastar puxa o card pelo ponto pego; clique sem arrasto vira;
  // clique fora do card fecha
  useEffect(() => {
    const el = gl.domElement
    const alvo = new Vector3()
    const raio = new Vector3()
    const noMundo = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const nx = ((ev.clientX - r.left) / r.width) * 2 - 1
      const ny = -((ev.clientY - r.top) / r.height) * 2 + 1
      raio.set(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize()
      // o plano do card (z = 0): o card mal sai dele
      const t = -camera.position.z / raio.z
      alvo.copy(camera.position).addScaledVector(raio, t)
      return { nx, alvo }
    }
    const fino = window.matchMedia('(hover: hover) and (pointer: fine)')
    const onMove = (ev: PointerEvent) => {
      const m = mao.current
      const { nx, alvo: a } = noMundo(ev)
      if (fino.matches && !calmo) m.x = nx * 0.5
      if (m.puxa) {
        if (Math.hypot(ev.clientX - m.sx, ev.clientY - m.sy) > 6) m.longe = true
        m.puxa = { alvo: [a.x + m.offset[0], a.y + m.offset[1], 0.3], t: m.puxa.t }
      }
    }
    const onDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return
      const { alvo: a } = noMundo(ev)
      const { centro, direita, cima, furo } = referencial(sim)
      const rel: V3 = [a.x - centro[0], a.y - centro[1], a.z - centro[2]]
      const x = rel[0] * direita[0] + rel[1] * direita[1] + rel[2] * direita[2]
      const y = rel[0] * cima[0] + rel[1] * cima[1] + rel[2] * cima[2]
      if (Math.abs(x) > CARD.largura / 2 + 0.08 || Math.abs(y) > CARD.altura / 2 + 0.08) {
        aoFora()
        return
      }
      const t = alturaDaPega(y)
      const eixo: V3 = [
        furo[0] + (sim.b[0] - furo[0]) * t,
        furo[1] + (sim.b[1] - furo[1]) * t,
        furo[2] + (sim.b[2] - furo[2]) * t,
      ]
      const m = mao.current
      m.sx = ev.clientX
      m.sy = ev.clientY
      m.longe = false
      m.offset = [eixo[0] - a.x, eixo[1] - a.y, 0]
      m.puxa = { alvo: eixo, t }
      el.setPointerCapture(ev.pointerId)
    }
    const solta = (ev: PointerEvent) => {
      const m = mao.current
      if (!m.puxa) return false
      m.puxa = null
      if (el.hasPointerCapture(ev.pointerId)) el.releasePointerCapture(ev.pointerId)
      return true
    }
    const onUp = (ev: PointerEvent) => {
      if (solta(ev) && !mao.current.longe) aoVirar()
    }
    // cancelado pelo sistema: só solta, nunca vira
    const onCancel = (ev: PointerEvent) => void solta(ev)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
    }
  }, [gl, camera, sim, aoVirar, aoFora, calmo])

  const base = useMemo(() => new Matrix4(), [])
  const boneco = useMemo(() => new Object3D(), [])
  const eixoX = useMemo(() => new Vector3(), [])
  const eixoY = useMemo(() => new Vector3(), [])
  const eixoZ = useMemo(() => new Vector3(), [])

  useFrame((_, dt) => {
    const m = mao.current
    const tp = tempo.current
    // o fecho fica fora da tela, lá em cima: desce na entrada, sobe na saída
    let y = pouso[1]
    if (saindo) {
      tp.saida += dt
      y += sai(Math.min(1, tp.saida / SAI_S)) * QUEDA * 1.8
      if (tp.saida >= SAI_S && !tp.saiu) {
        tp.saiu = true
        aoSair()
      }
    } else if (tp.entrada < ENTRA_S) {
      tp.entrada += dt
      y += (1 - entra(Math.min(1, tp.entrada / ENTRA_S))) * QUEDA
    }
    const k = Math.min(1, dt * 4)
    const ancora: V3 = [sim.ancora[0] + (pouso[0] + m.x - sim.ancora[0]) * k, y, 0]
    passo(sim, dt, { ancora, puxa: m.puxa })

    const { centro, direita, cima, normal } = referencial(sim)
    if (card.current) {
      eixoX.set(...direita)
      eixoY.set(...cima)
      eixoZ.set(...normal)
      base.makeBasis(eixoX, eixoY, eixoZ).setPosition(centro[0], centro[1], centro[2])
      card.current.matrix.copy(base)
      card.current.matrixWorldNeedsUpdate = true
    }

    // a corda: bolinhas em passo igual ou um tubo pela curva dos gomos
    const contas = bolinhas.current
    const contasTraco = bolinhasTraco.current
    if (contas && contasTraco) {
      const pts = amostrar(sim.p, op.raio * 2.2)
      for (let i = 0; i < contas.count; i++) {
        const p = pts[i]
        boneco.position.set(p ? p[0] : 0, p ? p[1] : -99, p ? p[2] : 0)
        boneco.updateMatrix()
        contas.setMatrixAt(i, boneco.matrix)
        contasTraco.setMatrixAt(i, boneco.matrix)
      }
      contas.instanceMatrix.needsUpdate = true
      contasTraco.instanceMatrix.needsUpdate = true
    }
    if (corda.current && cordaTraco.current) {
      const curva = new CatmullRomCurve3(
        sim.p.map((v) => new Vector3(...v)),
        false,
        'centripetal',
      )
      for (const [malha, r] of [
        [corda.current, op.raio],
        [cordaTraco.current, op.raio + TRACO],
      ] as const) {
        const nova = new TubeGeometry(curva, 120, r, 8, false)
        malha.geometry.dispose()
        malha.geometry = nova
      }
    }
  })

  const meiaE = CARD.espessura / 2
  return (
    <>
      <group ref={card} matrixAutoUpdate={false}>
        {/* a impressão fica por dentro do acrílico, nas duas faces */}
        {faces ? (
          <>
            <mesh geometry={plana} position={[0, 0, meiaE - 0.006]} renderOrder={0}>
              <meshBasicMaterial
                map={faces.frente}
                transparent
                alphaTest={0.02}
                toneMapped={false}
              />
            </mesh>
            <mesh
              geometry={plana}
              position={[0, 0, -meiaE + 0.006]}
              rotation={[0, Math.PI, 0]}
              renderOrder={0}
            >
              <meshBasicMaterial
                map={faces.verso}
                transparent
                alphaTest={0.02}
                toneMapped={false}
              />
            </mesh>
          </>
        ) : null}
        <mesh geometry={chapa} material={acrilico} renderOrder={2} />
        {/* o reflexo, por cima do acrílico, nas duas faces */}
        <mesh
          geometry={plana}
          material={reflexo}
          position={[0, 0, meiaE + 0.016]}
          renderOrder={3}
        />
        <mesh
          geometry={plana}
          material={reflexo}
          position={[0, 0, -meiaE - 0.016]}
          rotation={[0, Math.PI, 0]}
          renderOrder={3}
        />
      </group>
      {tema.corda === 'bolinhas' ? (
        <>
          <instancedMesh ref={bolinhasTraco} args={[bolaTraco, tinta, 160]} />
          <instancedMesh ref={bolinhas} args={[bola, materialCorda, 160]} />
        </>
      ) : (
        <>
          <mesh ref={cordaTraco} material={tinta}>
            <tubeGeometry />
          </mesh>
          <mesh ref={corda} material={materialCorda}>
            <tubeGeometry />
          </mesh>
        </>
      )}
    </>
  )
}

export default function Card3D(props: Props) {
  const nitidez = useNitidez()
  return (
    <Canvas
      className="ce3-canvas"
      dpr={nitidez}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 0.2, 9.5], fov: 30, near: 0.1, far: 60 }}
      aria-hidden="true"
    >
      <Enquadra />
      {/* a quina do acrílico reflete janelas retangulares: sem HDR de fora */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4} position={[-4, 3, 5]} scale={[5, 1.2, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[4, -1, 4]} scale={[1.2, 6, 1]} />
        <Lightformer form="rect" intensity={1.5} position={[0, 6, -3]} scale={[8, 1, 1]} />
      </Environment>
      <Pendurado {...props} />
    </Canvas>
  )
}
