// O megafone da cena final (Contato e Footer). O modelo nasce no Blender
// (scripts/blender/megafone.py); aqui ele ganha a tinta, a reticula e a
// mão. A posição vem da âncora no DOM (lib/megafone), então o CSS da cena
// continua dono do layout.
//
// Gesto em tempo real, por mola: a boca se volta pro cursor, a mão gira e
// solta, o grito treme. Com reduced motion, só a mão que arrasta move.

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  Euler,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import {
  ANCORA,
  EIXO_DO_GIRO,
  elastico,
  folego,
  golpe,
  mao,
  mira,
  molar,
  type Mola,
  mudarMegafone,
  tremor,
} from '../lib/megafone'
import { comuns, contornoMaterial, PAPEL, papelMaterial, TINTA } from './tintaMaterial'

const MODELO = '/models/megafone.glb'
const ARTES = {
  'sticker-estouro': '/commons/stickers/estouro.webp',
  'sticker-fogo': '/commons/stickers/fogo.webp',
  'sticker-paz': '/commons/stickers/paz.webp',
  'sticker-urso': '/commons/stickers/urso.webp',
  'sticker-exclamacao': '/commons/stickers/exclamacao.webp',
  'sticker-fita': '/commons/stickers/fita.webp',
  'sticker-hang': '/commons/stickers/hang.webp',
  'sticker-globo': '/commons/stickers/globo.webp',
  emblema: '/commons/stickers/emblema.webp',
} as const
const NOMES = Object.keys(ARTES) as (keyof typeof ARTES)[]

// A pose da arte: a elipse da boca (146 x 85 px, a 55 graus) dá o eixo da
// corneta, e o braço desce um pouco pra esquerda.
const EIXO = new Vector3(-0.667, 0.468, 0.58).normalize()
const POSE = (() => {
  const cima = new Vector3(0.3, 0.95, 0)
  cima.addScaledVector(EIXO, -cima.dot(EIXO)).normalize()
  const lado = new Vector3().crossVectors(cima, EIXO)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(lado, cima, EIXO))
})()
const PIVO = new Vector3(0, 0, -1.5) // o eixo do giro, em unidades do modelo

// Os dois raios da arte, em px, com a origem na ponta (y pra cima).
type Ponto = readonly [number, number]
const RAIOS: ReadonlyArray<{ ponta: Ponto; tinta: Ponto[]; papel: Ponto[] }> = [
  {
    ponta: [542, 110],
    tinta: [
      [290, -31],
      [221, 62],
      [351, 57.5],
      [334.5, 100.5],
      [380, 101],
      [542, 110],
      [406, 72],
      [419, 29.5],
      [380, 11],
    ],
    papel: [
      [302, -11],
      [286, 44],
      [376, 44.5],
      [361, 92],
      [380, 93],
      [492, 101.5],
      [396, 72.5],
      [402.5, 32],
      [380, 24],
    ],
  },
  {
    ponta: [554, 99.5],
    tinta: [
      [330, -41],
      [409, -1],
      [485, 37.5],
      [466, 56],
      [554, 99.5],
      [511, 58.5],
      [529, 41],
      [501, -1],
      [455, -70],
    ],
    papel: [
      [372, -30],
      [427.5, -1],
      [502.5, 38.5],
      [482.5, 58.5],
      [542, 90],
      [506, 58.5],
      [520, 40],
      [490, -1],
      [452, -58],
    ],
  },
]
const BOCA: Ponto = [522, 138]
// O ângulo da boca na tela na pose da arte: os raios foram desenhados pra ela.
const ANGULO_DA_ARTE = Math.atan2(EIXO.y, EIXO.x)
/** O quanto a boca olha pra câmera: de lado ou de costas, o grito fica dentro. */
function abertura(z: number): number {
  const t = Math.min(1, Math.max(0, (z - 0.12) / 0.34))
  return t * t * (3 - 2 * t)
}

function forma(pontos: Ponto[], [ox, oy]: Ponto): ShapeGeometry {
  const s = new Shape()
  pontos.forEach(([x, y], i) => {
    if (i === 0) s.moveTo(x - ox, oy - y)
    else s.lineTo(x - ox, oy - y)
  })
  return new ShapeGeometry(s)
}

function montarRaios(): Group[] {
  return RAIOS.map(({ ponta, tinta, papel }, i) => {
    const g = new Group()
    const camadas: Array<[Ponto[], string]> = [
      [tinta, TINTA],
      [papel, PAPEL],
    ]
    camadas.forEach(([pontos, cor], j) => {
      const m = new Mesh(
        forma(pontos, ponta),
        new MeshBasicMaterial({ color: cor, depthTest: false, transparent: true }),
      )
      m.renderOrder = 10 + i * 2 + j
      g.add(m)
    })
    return g
  })
}

/** Veste o modelo do Blender: o nome do material diz a tinta. */
function vestir(cena: Group, artes: Texture[]): Group {
  const modelo = cena.clone(true)
  const papel = papelMaterial([-0.12, 0.2], [0.5, 0.66, 0.56])
  const miolo = papelMaterial([-1.6, 0.95], [-0.02, 0.4, 0.92])
  const tinta = new MeshBasicMaterial({ color: TINTA })
  const creme = new MeshBasicMaterial({ color: PAPEL })
  const contorno = contornoMaterial()

  const malhas: Mesh[] = []
  modelo.traverse((o) => {
    if (o instanceof Mesh) malhas.push(o)
  })
  for (const m of malhas) {
    const nome = (m.material as MeshBasicMaterial).name
    const arte = NOMES.indexOf(nome as keyof typeof ARTES)
    if (arte >= 0) {
      // cópia própria: a original já subiu pra GPU com outra orientação
      const textura = artes[arte]!.clone()
      textura.colorSpace = SRGBColorSpace
      textura.flipY = false // a convenção de UV do glTF
      textura.anisotropy = 8
      textura.needsUpdate = true
      m.material = new MeshBasicMaterial({
        map: textura,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
      m.renderOrder = 2
    } else if (nome === 'papel' || m.name === 'friso') {
      m.material = nome === 'papel' ? papel : tinta
      const casca = new Mesh(m.geometry, contorno)
      casca.position.copy(m.position)
      casca.quaternion.copy(m.quaternion)
      casca.scale.copy(m.scale)
      m.parent?.add(casca)
    } else if (nome === 'miolo') m.material = miolo
    else if (nome === 'creme') m.material = creme
    else m.material = tinta
  }
  modelo.position.copy(PIVO).negate()
  return modelo
}

export function Megafone() {
  const gltf = useLoader(GLTFLoader, MODELO)
  const artes = useLoader(TextureLoader, Object.values(ARTES))
  const { gl, scene, camera } = useThree()

  const { corpo, giro, raios } = useMemo(() => {
    const giro = new Group()
    giro.add(vestir(gltf.scene, artes))
    const corpo = new Group()
    corpo.add(giro)
    return { corpo, giro, raios: montarRaios() }
  }, [gltf, artes])

  const estado = useRef({
    x: { x: 0, v: 0 } as Mola,
    y: { x: 0, v: 0 } as Mola,
    nasce: { x: 0.7, v: 0 } as Mola,
    reduzido: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    euler: new Euler(),
    boca: new Vector3(),
    eixo: new Vector3(),
  })

  // compila os shaders antes da cena aparecer: o primeiro quadro não engasga
  useEffect(() => {
    gl.compile(scene, camera)
    mudarMegafone({ pronto: true })
    return () => mudarMegafone({ pronto: false })
  }, [gl, scene, camera, corpo])

  useFrame(({ size, gl: render }, delta) => {
    const ancora = mao.ancora
    if (!ancora) return
    const vivo = estado.current
    const dt = Math.min(delta, 0.05)
    const agora = performance.now()
    const r = ancora.getBoundingClientRect()
    const u = r.width / ANCORA
    const bocaX = r.left + r.width / 2
    const bocaY = r.top + r.height / 2

    const t = vivo.reduzido ? Infinity : (agora - mao.grito) / 1000
    const vida = folego(t)

    // ---------- a mão ----------
    let alvoY = elastico(mao.giroY, 1.25)
    let alvoX = elastico(mao.giroX, 0.7)
    if (!vivo.reduzido && !mao.arrastando) {
      if (mao.x !== null && mao.y !== null) {
        alvoY += mira(mao.x - bocaX, size.width * 0.6, 0.2)
        alvoX += mira(mao.y - bocaY, size.height * 0.6, 0.15)
      }
      alvoY += Math.sin(agora / 1700) * 0.018 * vida
      alvoX += Math.sin(agora / 2300) * 0.014 * vida
    }
    // solto, ele passa do ponto e volta; na mão, acompanha colado
    const [k, c] = mao.arrastando ? [420, 38] : [70, 9]
    vivo.x = vivo.reduzido ? { x: alvoX, v: 0 } : molar(vivo.x, alvoX, k, c, dt)
    vivo.y = vivo.reduzido ? { x: alvoY, v: 0 } : molar(vivo.y, alvoY, k, c, dt)

    const treme = tremor(t)
    vivo.euler.set(vivo.x.x + treme * 0.035, vivo.y.x + treme * 0.05, treme * 0.03, 'XYZ')
    giro.quaternion.setFromEuler(vivo.euler).multiply(POSE)

    // ---------- o lugar ----------
    const escala = 100 * u
    corpo.position.set(
      bocaX + EIXO_DO_GIRO.x * u - size.width / 2,
      size.height / 2 - bocaY + EIXO_DO_GIRO.y * u,
      0,
    )
    vivo.nasce = vivo.reduzido ? { x: 1, v: 0 } : molar(vivo.nasce, 1, 130, 14, dt)
    corpo.scale.setScalar(escala * vivo.nasce.x * (1 + Math.max(0, treme) * 0.05))
    corpo.updateMatrixWorld(true)

    // a boca, depois do giro: os raios saem dela e a retícula anda com ela
    vivo.boca.copy(PIVO).negate().applyMatrix4(giro.matrixWorld)
    // os raios moram dentro da corneta: saem na direção em que a boca aponta
    // na tela e encolhem pra dentro dela quando o megafone vira de lado ou de
    // costas (QA do PO, 2026-12-14: o grito vazava do objeto girado)
    vivo.eixo.set(0, 0, 1).applyQuaternion(giro.quaternion)
    const aberto = abertura(vivo.eixo.z)
    const noPlano = Math.hypot(vivo.eixo.x, vivo.eixo.y)
    let virada = Math.atan2(vivo.eixo.y, vivo.eixo.x) - ANGULO_DA_ARTE
    virada = Math.atan2(Math.sin(virada), Math.cos(virada)) * Math.min(1, noPlano / 0.3)
    const cos = Math.cos(virada)
    const sin = Math.sin(virada)
    const fervura = vida === 0 ? 1 : Math.floor(agora / 170) % 3
    raios.forEach((raio, i) => {
      const [px, py] = RAIOS[i]!.ponta
      const dx = (px - BOCA[0]) * u
      const dy = -(py - BOCA[1]) * u
      raio.position.set(
        vivo.boca.x + dx * cos - dy * sin,
        vivo.boca.y + dx * sin + dy * cos,
        20 * escala,
      )
      const forca = golpe(t - i * 0.05) * aberto
      raio.visible = forca > 0.001
      raio.scale.setScalar(u * forca * (1 + (vida > 0 && fervura === i ? 0.012 : 0)))
      raio.rotation.z = virada + (fervura - 1) * (i === 0 ? 0.006 : -0.008)
    })

    const ppp = render.getPixelRatio()
    comuns.uCelula.value = Math.max(3.2, 4.9 * u * ppp)
    comuns.uTraco.value = 3.6 * u * ppp
    comuns.uTela.value.set(size.width * ppp, size.height * ppp)
    comuns.uAncora.value.set(
      (vivo.boca.x + size.width / 2) * ppp,
      (vivo.boca.y + size.height / 2) * ppp,
    )
  })

  return (
    <>
      <primitive object={corpo} />
      {raios.map((raio, i) => (
        <primitive key={i} object={raio} />
      ))}
    </>
  )
}
