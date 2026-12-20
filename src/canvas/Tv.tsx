// A TV de tubo do retrato do fundador (cena Sobre). O modelo nasce no
// Blender (scripts/blender/tv.py); aqui ele ganha a tinta, a retícula, a
// tela com a foto do fundador (telaMaterial) e os stickers. A posição vem da âncora no DOM
// (lib/tv), então o CSS da cena continua dono do layout.
//
// Gesto em tempo real, por mola: a TV se volta um pouco pro cursor, a mão
// gira e solta. Com reduced motion, só a mão que arrasta move.

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import {
  Box3,
  Euler,
  Group,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Raycaster,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { elastico, mira as mirar, molar, type Mola } from '../lib/megafone'
import { controle, mudarTv, virarTv } from '../lib/tv'
import { onda, ONDA_MAX, TELA_H, TELA_W, telaMaterial } from './telaMaterial'
import { contornoMaterial, criarComuns, papelMaterial, TINTA } from './tintaMaterial'

const MODELO = '/models/tv.glb'
const ARTES = {
  tela: '/textures/tv/fundador.webp',
  grade: '/textures/tv/grade.webp',
  marca: '/textures/tv/marca.webp',
  'sticker-rec': '/commons/stickers/rec.webp',
  'sticker-no-ar': '/commons/stickers/no-ar.webp',
  'sticker-sem-corte': '/commons/stickers/sem-corte.webp',
  'sticker-play': '/commons/stickers/play.webp',
  'sticker-lvx': '/commons/stickers/lvx.webp',
  'sticker-recife': '/commons/stickers/recife.webp',
  'sticker-claquete': '/commons/stickers/claquete.webp',
  'sticker-estouro': '/commons/stickers/estouro.webp',
  'sticker-sonhos': '/commons/stickers/sonhos.webp',
} as const
const NOMES = Object.keys(ARTES) as (keyof typeof ARTES)[]

// A pose de descanso: três quartos, mostrando o lado direito e o tampo,
// onde moram os stickers do lado.
const POSE = new Quaternion().setFromEuler(new Euler(0.2, -0.42, 0, 'XYZ'))
// a luz vem de cima e da esquerda: a frente fica papel, o lado direito
// ganha a retícula
const LUZ: [number, number, number] = [-0.28, 0.5, 0.82]

const comuns = criarComuns()

/** Veste o modelo do Blender: o nome do material diz a tinta. */
function vestir(cena: Group, artes: Texture[]) {
  const modelo = cena.clone(true)
  const papel = papelMaterial([-0.2, 0.3], LUZ, comuns)
  const tinta = new MeshBasicMaterial({ color: TINTA })
  const contorno = contornoMaterial(comuns)

  let tela: Mesh | null = null
  const malhas: Mesh[] = []
  modelo.traverse((o) => {
    if (o instanceof Mesh) malhas.push(o)
  })
  for (const m of malhas) {
    const nome = (m.material as MeshBasicMaterial).name
    const arte = NOMES.indexOf(nome as keyof typeof ARTES)
    if (nome === 'tela') {
      // a foto entra crua no shader da tela, que faz a retícula e a onda
      const foto = artes[arte]!.clone()
      foto.flipY = false
      foto.anisotropy = 8
      foto.needsUpdate = true
      m.material = telaMaterial(foto)
      tela = m
    } else if (arte >= 0) {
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
        // o sticker vence a face em que cola em qualquer ângulo, até no
        // rasante; o modelo já garante que ele não passa da quina
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
        alphaTest: 0.02,
      })
      m.renderOrder = 2
    } else if (nome === 'papel') {
      m.material = papel
      const casca = new Mesh(m.geometry, contorno)
      casca.position.copy(m.position)
      casca.quaternion.copy(m.quaternion)
      casca.scale.copy(m.scale)
      m.parent?.add(casca)
    } else m.material = tinta
  }
  // o giro acontece em torno do meio da TV, antena e pés incluídos
  const meio = new Box3().setFromObject(modelo).getCenter(new Vector3())
  modelo.position.sub(meio)
  if (!tela) throw new Error('tv.glb sem a malha da tela')
  return { modelo, tela: tela as Mesh }
}

// a onda atravessa a tela em quase dois segundos: sai rápida do dedo e
// desacelera até a borda
const ONDA_S = 1.8
/** o raio da lente do cursor, em unidades do modelo (a tela mede 3,08) */
const LENTE_R = 0.46
const sai = (t: number) => 1 - Math.pow(1 - t, 2)

export function Tv() {
  const gltf = useLoader(GLTFLoader, MODELO)
  const artes = useLoader(TextureLoader, Object.values(ARTES))
  const { gl, scene, camera } = useThree()

  const { corpo, giro, tamanho, desvio, tela } = useMemo(() => {
    const giro = new Group()
    const { modelo, tela } = vestir(gltf.scene, artes)
    giro.add(modelo)
    giro.quaternion.copy(POSE)
    giro.updateMatrixWorld(true)
    // a caixa na pose de descanso decide a escala que cabe na âncora e o
    // quanto o meio dela foge do eixo do giro
    const caixa = new Box3().setFromObject(giro)
    const tamanho = caixa.getSize(new Vector3())
    const desvio = caixa.getCenter(new Vector3())
    const corpo = new Group()
    corpo.add(giro)
    return { corpo, giro, tamanho, desvio, tela }
  }, [gltf, artes])

  const estado = useRef({
    x: { x: 0, v: 0 } as Mola,
    y: { x: 0, v: 0 } as Mola,
    nasce: { x: 0.8, v: 0 } as Mola,
    reduzido: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    euler: new Euler(),
    q: new Quaternion(),
    // a onda: o instante de início (ms) e o estado final; null parada
    onda: null as { inicio: number; alvo: 0 | 1 } | null,
    base: 0 as 0 | 1,
    raio: new Raycaster(),
    ndc: new Vector2(),
    lente: { x: 0, v: 0 } as Mola,
    mira: '' as '' | 'tela' | 'gabinete',
  })

  /** Solta a onda de um ponto da tela (unidades do modelo). */
  const soltarOnda = (x: number, y: number) => {
    const vivo = estado.current
    // com uma onda correndo, o toque espera: cortar a onda inverteria a tela
    // inteira num quadro, e toques seguidos piscariam (WCAG 2.3.1)
    if (vivo.onda) return
    const alvo = vivo.base === 1 ? 0 : 1
    mudarTv({ colorido: alvo === 1 })
    const u = onda
    if (vivo.reduzido) {
      vivo.base = alvo
      vivo.onda = null
      u.uBase.value = alvo
      u.uRaio.value = 0
      return
    }
    vivo.onda = { inicio: performance.now(), alvo }
    u.uBase.value = vivo.base
    u.uOrigem.value.set(x, y)
  }

  // a preferência pode mudar com a página aberta
  useEffect(() => {
    const calma = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onCalma = () => {
      estado.current.reduzido = calma.matches
    }
    calma.addEventListener('change', onCalma)
    return () => calma.removeEventListener('change', onCalma)
  }, [])

  // compila os shaders antes da cena aparecer: o primeiro quadro não engasga
  useEffect(() => {
    gl.compile(scene, camera)
    mudarTv({ pronto: true })
    return () => mudarTv({ pronto: false })
  }, [gl, scene, camera, corpo])

  useFrame(({ size, gl: render }, delta) => {
    const ancora = controle.ancora
    if (!ancora) return
    const vivo = estado.current
    const dt = Math.min(delta, 0.05)

    // ---------- o toque ----------
    if (controle.toque !== undefined) {
      const ponto = controle.toque
      controle.toque = undefined
      if (ponto === null) soltarOnda(0, 0)
      else {
        vivo.ndc.set((ponto.x / size.width) * 2 - 1, 1 - (ponto.y / size.height) * 2)
        vivo.raio.setFromCamera(vivo.ndc, camera)
        const acerto = vivo.raio.intersectObject(tela, false)[0]
        if (acerto?.uv) {
          // o mesmo eixo do shader: o UV da tela, centrado, em unidades
          soltarOnda((acerto.uv.x - 0.5) * TELA_W, (acerto.uv.y - 0.5) * TELA_H)
        } else virarTv()
      }
    }
    if (vivo.onda) {
      const decorrido = (performance.now() - vivo.onda.inicio) / 1000
      const k = Math.min(decorrido / ONDA_S, 1)
      const u = onda
      u.uRaio.value = Math.max(0.001, sai(k) * ONDA_MAX)
      u.uForca.value = 1 - k
      if (k >= 1) {
        vivo.base = vivo.onda.alvo
        vivo.onda = null
        u.uBase.value = vivo.base
        u.uRaio.value = 0
        u.uForca.value = 0
      }
    }
    const r = ancora.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2

    // ---------- a lente: o cursor sobre o vidro mostra o outro estado ----------
    let alvoLente = 0
    let mira: '' | 'tela' | 'gabinete' = ''
    if (controle.x !== null && controle.y !== null && !controle.arrastando) {
      vivo.ndc.set((controle.x / size.width) * 2 - 1, 1 - (controle.y / size.height) * 2)
      vivo.raio.setFromCamera(vivo.ndc, camera)
      const acerto = vivo.raio.intersectObject(tela, false)[0]
      if (acerto?.uv) {
        mira = 'tela'
        onda.uMira.value.set((acerto.uv.x - 0.5) * TELA_W, (acerto.uv.y - 0.5) * TELA_H)
        // com a onda correndo, a lente fecha: a onda já é a resposta
        alvoLente = vivo.onda ? 0 : LENTE_R
      } else if (vivo.raio.intersectObject(corpo, true).length) mira = 'gabinete'
    }
    vivo.lente = vivo.reduzido ? { x: alvoLente, v: 0 } : molar(vivo.lente, alvoLente, 260, 26, dt)
    onda.uMiraR.value = Math.max(0, vivo.lente.x)
    // o cursor diz o que o clique faz: na tela, clicar; no gabinete, agarrar
    if (mira !== vivo.mira) {
      vivo.mira = mira
      if (mira) ancora.dataset.mira = mira
      else delete ancora.dataset.mira
    }

    // ---------- a mão ----------
    let alvoY = elastico(controle.giroY, 1.1) - controle.passo
    let alvoX = elastico(controle.giroX, 0.5)
    if (!vivo.reduzido && !controle.arrastando && controle.x !== null && controle.y !== null) {
      alvoY += mirar(controle.x - cx, size.width * 0.6, 0.2)
      alvoX += mirar(controle.y - cy, size.height * 0.6, 0.12)
    }
    // solta, ela passa do ponto e volta; na mão, acompanha colada
    const [k, c] = controle.arrastando ? [420, 38] : [60, 8.5]
    vivo.x = vivo.reduzido ? { x: alvoX, v: 0 } : molar(vivo.x, alvoX, k, c, dt)
    vivo.y = vivo.reduzido ? { x: alvoY, v: 0 } : molar(vivo.y, alvoY, k, c, dt)
    vivo.euler.set(vivo.x.x, vivo.y.x, 0, 'XYZ')
    giro.quaternion.copy(vivo.q.setFromEuler(vivo.euler)).multiply(POSE)

    // ---------- o lugar ----------
    const escala = Math.min(r.width / tamanho.x, r.height / tamanho.y)
    vivo.nasce = vivo.reduzido ? { x: 1, v: 0 } : molar(vivo.nasce, 1, 120, 13, dt)
    corpo.position.set(
      cx - size.width / 2 - desvio.x * escala,
      size.height / 2 - cy - desvio.y * escala,
      0,
    )
    corpo.scale.setScalar(escala * vivo.nasce.x)

    const ppp = render.getPixelRatio()
    comuns.uCelula.value = Math.max(3.2, 0.075 * escala * ppp)
    comuns.uTraco.value = 0.042 * escala * ppp
    comuns.uTela.value.set(size.width * ppp, size.height * ppp)
    comuns.uAncora.value.set(cx * ppp, (size.height - cy) * ppp)
  })

  return <primitive object={corpo} />
}
