// O plugue e a tomada, modelados em código no padrão brasileiro: corpo
// sextavado e dois pinos redondos. Mesma tinta do megafone e da TV: cor
// chapada, sombra em retícula e contorno grosso. Eixo do plugue em +x, com a
// face dos pinos na origem; a tomada olha pra ele, com a face também na origem.

import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
  ShapeGeometry,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { contornoMaterial, criarComuns, PAPEL, papelMaterial, TINTA } from '../canvas/tintaMaterial'

export const comuns = criarComuns()

/** Comprimento dos pinos: o quanto o plugue anda pra encaixar. */
export const PINO = 0.95
/** Do meio da face até o rabo, de onde sai o cabo. */
export const RABO = 3.05
export const RAIO_CABO = 0.17

const LUZ: [number, number, number] = [-0.35, 0.62, 0.7]
const PINO_Y = 0.5

/** O sextavado alongado, no plano yz: seis lados, quinas chanfradas. */
const CONTORNO: ReadonlyArray<readonly [number, number]> = [
  [0.66, 0.5],
  [0.74, 0.42],
  [1.1, 0.07],
  [1.1, -0.07],
  [0.74, -0.42],
  [0.66, -0.5],
  [-0.66, -0.5],
  [-0.74, -0.42],
  [-1.1, -0.07],
  [-1.1, 0.07],
  [-0.74, 0.42],
  [-0.66, 0.5],
]

type Secao = readonly [x: number, escalaY: number, escalaZ: number]

/** Costura as seções numa casca fechada nas duas pontas. */
function casca(desenho: readonly Secao[]): BufferGeometry {
  // sempre do menor x pro maior, senão as faces nascem viradas pra dentro
  const secoes = [...desenho].sort((a, b) => a[0] - b[0])
  const p: number[] = []
  const n = CONTORNO.length
  const v = ([x, sy, sz]: Secao, i: number) => {
    const [y, z] = CONTORNO[i % n]!
    return [x, y * sy, z * sz] as const
  }
  const tri = (...pts: ReadonlyArray<readonly [number, number, number]>) =>
    pts.forEach((q) => p.push(...q))
  for (let s = 0; s + 1 < secoes.length; s++) {
    const a = secoes[s]!
    const b = secoes[s + 1]!
    for (let i = 0; i < n; i++) {
      tri(v(a, i), v(b, i), v(b, i + 1))
      tri(v(a, i), v(b, i + 1), v(a, i + 1))
    }
  }
  const tampa = (s: Secao, frente: boolean) => {
    for (let i = 0; i < n; i++) {
      const c = [s[0], 0, 0] as const
      if (frente) tri(c, v(s, i + 1), v(s, i))
      else tri(c, v(s, i), v(s, i + 1))
    }
  }
  tampa(secoes[0]!, true)
  tampa(secoes.at(-1)!, false)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.computeVertexNormals()
  return g
}

/** A malha e o seu contorno. O contorno usa a normal média das quinas: com a
 *  normal de cada face ele abriria nas arestas. */
function peca(g: BufferGeometry, material: Mesh['material'], traco: Mesh['material']): Group {
  const liso = g.clone()
  liso.deleteAttribute('normal')
  liso.deleteAttribute('uv')
  const junto = mergeVertices(liso, 1e-4)
  junto.computeVertexNormals()
  const grupo = new Group()
  grupo.add(new Mesh(g, material), new Mesh(junto, traco))
  return grupo
}

function cilindro(raio: number, x0: number, x1: number, y: number, topo = raio) {
  const g = new CylinderGeometry(topo, raio, x1 - x0, 28)
  g.rotateZ(-Math.PI / 2)
  g.translate((x0 + x1) / 2, y, 0)
  return g
}

function placa(escala: number, x: number): BufferGeometry {
  const s = new Shape()
  CONTORNO.forEach(([y, z], i) => {
    if (i === 0) s.moveTo(z * escala, y * escala)
    else s.lineTo(z * escala, y * escala)
  })
  const g = new ShapeGeometry(s)
  g.rotateY(-Math.PI / 2)
  g.translate(x, 0, 0)
  return g
}

export function montaPlugue(): Group {
  const papel = papelMaterial([-0.35, 0.34], LUZ, comuns, PAPEL)
  const metal = papelMaterial([-0.1, 0.45], LUZ, comuns, '#fbfbfb')
  const tinta = new MeshBasicMaterial({ color: TINTA })
  const traco = contornoMaterial(comuns)
  const g = new Group()
  // da face pro rabo, com a cintura onde o dedo pega
  g.add(
    peca(
      casca([
        [0, 1, 1],
        [-0.16, 1.04, 1.06],
        [-0.62, 1.04, 1.06],
        [-0.86, 0.86, 0.94],
        [-1.7, 0.74, 0.88],
        [-2.05, 0.44, 0.66],
        [-2.2, 0.36, 0.6],
      ]),
      papel,
      traco,
    ),
  )
  for (let i = 0; i < 3; i++) {
    const x = -1.02 - i * 0.22
    const e = 0.86 - i * 0.03
    g.add(
      new Mesh(
        casca([
          [x + 0.05, e, 0.98],
          [x - 0.05, e, 0.98],
        ]),
        tinta,
      ),
    )
  }
  // o alívio do cabo: anéis que afinam
  for (let i = 0; i < 4; i++) {
    const r = 0.3 - i * 0.03
    g.add(new Mesh(cilindro(r, -2.36 - i * 0.2, -2.24 - i * 0.2, 0), tinta))
  }
  g.add(new Mesh(cilindro(0.19, -RABO, -2.1, 0), tinta))
  for (const y of [PINO_Y, -PINO_Y]) {
    // a capa preta na base do pino, como manda a norma
    g.add(new Mesh(cilindro(0.15, -0.05, PINO * 0.42, y), tinta))
    g.add(peca(cilindro(0.125, PINO * 0.42, PINO, y, 0.105), metal, traco))
  }
  return g
}

export function montaTomada(): Group {
  const corpo = papelMaterial([-0.35, 0.34], LUZ, comuns, '#c5f49d')
  const tinta = new MeshBasicMaterial({ color: TINTA })
  const miolo = new MeshBasicMaterial({ color: PAPEL })
  const traco = contornoMaterial(comuns)
  const g = new Group()
  g.add(
    peca(
      casca([
        [0, 1.16, 1.24],
        [0.7, 1.16, 1.24],
        [0.94, 0.94, 1.02],
        [1.75, 0.8, 0.9],
        [2.05, 0.44, 0.66],
        [2.2, 0.36, 0.6],
      ]),
      corpo,
      traco,
    ),
  )
  // o rebaixo sextavado e os dois furos
  g.add(new Mesh(placa(1.02, -0.012), tinta))
  g.add(new Mesh(placa(0.86, -0.024), miolo))
  for (const y of [PINO_Y, -PINO_Y]) g.add(new Mesh(cilindro(0.17, -0.036, -0.03, y), tinta))
  for (let i = 0; i < 3; i++) {
    const x = 1.1 + i * 0.22
    const e = 0.95 - i * 0.03
    g.add(
      new Mesh(
        casca([
          [x - 0.05, e, 1.03],
          [x + 0.05, e, 1.03],
        ]),
        tinta,
      ),
    )
  }
  for (let i = 0; i < 4; i++) {
    const r = 0.3 - i * 0.03
    g.add(new Mesh(cilindro(r, 2.24 + i * 0.2, 2.36 + i * 0.2, 0), tinta))
  }
  g.add(new Mesh(cilindro(0.19, 2.1, RABO, 0), tinta))
  return g
}
