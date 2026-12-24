// A bobina e a película, modeladas em código. Alumínio impresso em tinta
// chapada, no creme da casa; o verde fica no miolo e na película: o brilho é um recorte branco de borda dura, a sombra é retícula.
// Nada de degradê nem de luz difusa. Eixo da bobina em z, face pra +z.

import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Path,
  ShaderMaterial,
  Shape,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { contornoMaterial, criarComuns, PAPEL, papelMaterial, TINTA } from '../canvas/tintaMaterial'

export const comuns = criarComuns()

/** Vão entre os discos, em raios: é a largura da película. */
export const VAO = 0.4
const DISCO = 0.07
export const GOMOS = 340

const VERDE = '#19bc00'
const BRANCO = '#fbfbfb'
const PASTEL = '#c5f49d'
const LUZ: [number, number, number] = [-0.4, 0.62, 0.68]

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

/** O disco: o brilho fica parado no lugar enquanto o disco gira, como num
 *  CD na mão. */
export const giro = { value: 0 }
function metal() {
  return new ShaderMaterial({
    uniforms: {
      uCor: { value: rgb(PAPEL) },
      uClaro: { value: rgb(BRANCO) },
      uBrilho: { value: rgb(BRANCO) },
      uLuz: { value: new Vector3(...LUZ) },
      uGiro: giro,
      uCelula: comuns.uCelula,
      uAncora: comuns.uAncora,
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vLocal; varying float vFace;
      void main() {
        vN = normalize(mat3(modelMatrix) * normal);
        vLocal = position;
        vFace = normal.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCor, uClaro, uBrilho, uLuz;
      uniform float uGiro, uCelula;
      uniform vec2 uAncora;
      varying vec3 vN; varying vec3 vLocal; varying float vFace;
      float ponto(float raio) {
        vec2 p = (gl_FragCoord.xy - uAncora) / uCelula;
        p = mat2(0.866, 0.5, -0.5, 0.866) * p;
        float b = 0.75 / uCelula;
        return 1.0 - smoothstep(raio - b, raio + b, length(fract(p) - 0.5));
      }
      // fatia de luz de borda dura, centrada em a, com meia largura l
      float fatia(float ang, float a, float l) {
        float d = abs(mod(ang - a + 3.14159, 6.28318) - 3.14159);
        float f = fwidth(d);
        return 1.0 - smoothstep(l - f, l + f, d);
      }
      void main() {
        vec3 cor = uCor;
        if (vFace > 0.9) {
          float r = length(vLocal.xy);
          float ang = atan(vLocal.y, vLocal.x) + uGiro;
          float claro = max(fatia(ang, 2.25, 0.36), fatia(ang, -0.89, 0.3));
          float branco = max(fatia(ang, 2.33, 0.17), fatia(ang, 1.72, 0.045));
          branco = max(branco, fatia(ang, -0.8, 0.1));
          cor = mix(cor, uClaro, claro);
          cor = mix(cor, uBrilho, branco);
          // a sombra fica do lado de lá da luz
          float s = smoothstep(0.35, 1.0, cos(ang + 0.1)) * smoothstep(0.3, 1.0, r);
          cor = mix(cor, vec3(0.0), ponto(s * 0.4) * step(0.02, s) * (1.0 - branco));
        } else {
          float luz = dot(normalize(vN), normalize(uLuz));
          cor = luz > 0.72 ? uBrilho : luz > 0.45 ? uClaro : uCor;
          cor = mix(cor, vec3(0.0), 1.0 - smoothstep(0.0, 0.04, luz));
        }
        gl_FragColor = vec4(cor, 1.0);
      }`,
  })
}

/** O rolo de película visto de lado: preto, com as voltas riscadas. */
function voltas() {
  return new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vP; varying float vFace;
      void main() {
        vP = position.xy * length(modelMatrix[0].xyz);
        vFace = normal.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vP; varying float vFace;
      uniform float uPasso;
      void main() {
        float d = abs(fract(length(vP) / uPasso) - 0.5) * uPasso;
        float risco = vFace > 0.5 ? 1.0 - smoothstep(0.5, 1.5, d) : 0.0;
        gl_FragColor = vec4(mix(vec3(0.0), vec3(${(0xc5 / 255).toFixed(4)}, ${(0xf4 / 255).toFixed(4)}, ${(0x9d / 255).toFixed(4)}), risco), 1.0);
      }`,
    uniforms: { uPasso: { value: 11 } },
  })
}

function comContorno(g: BufferGeometry, m: Mesh['material'], traco: Mesh['material']) {
  const liso = g.clone()
  liso.deleteAttribute('normal')
  liso.deleteAttribute('uv')
  const junto = mergeVertices(liso, 1e-3)
  junto.computeVertexNormals()
  const grupo = new Group()
  grupo.add(new Mesh(g, m), new Mesh(junto, traco))
  return grupo
}

function disco() {
  const s = new Shape()
  s.absarc(0, 0, 0.98, 0, Math.PI * 2, false)
  // cinco janelas em gota, gordas pra fora
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3
    const f = new Path()
    const N = 40
    for (let k = 0; k < N; k++) {
      const t = (k / N) * Math.PI * 2
      const raio = 0.61 + 0.2 * Math.cos(t)
      const larg = 0.205 * Math.sin(t) * (1 + 0.3 * Math.cos(t))
      const x = Math.cos(a) * raio - Math.sin(a) * larg
      const y = Math.sin(a) * raio + Math.cos(a) * larg
      if (k === 0) f.moveTo(x, y)
      else f.lineTo(x, y)
    }
    s.holes.push(f)
  }
  return new ExtrudeGeometry(s, {
    depth: DISCO * 0.4,
    bevelEnabled: true,
    bevelThickness: DISCO * 0.3,
    bevelSize: 0.02,
    bevelSegments: 4,
    curveSegments: 72,
  })
}

/** O furo do eixo, com os três dentes que o projetor agarra. */
function encaixe(raio: number) {
  const s = new Shape()
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2
    const [de, ate] = [a + 0.34, a + (Math.PI * 2) / 3 - 0.34]
    const p = (r: number, t: number) => [Math.cos(t) * r, Math.sin(t) * r] as const
    if (i === 0) s.moveTo(...p(raio * 0.5, a - 0.34))
    s.lineTo(...p(raio * 0.5, a + 0.6))
    s.lineTo(...p(raio, de))
    s.absarc(0, 0, raio, de, ate, false)
  }
  return new ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 14 })
}

export type Bobina = { grupo: Group; roda: Group; rolo: Mesh }

export function montaBobina(): Bobina {
  const traco = contornoMaterial(comuns)
  const metalico = metal()
  const grupo = new Group()
  const roda = new Group()
  const g = disco()
  for (const z of [VAO / 2, -VAO / 2 - DISCO]) {
    const d = comContorno(g, metalico, traco)
    d.position.z = z + DISCO * 0.3
    roda.add(d)
  }
  const cil = new CylinderGeometry(1, 1, VAO, 96)
  cil.rotateX(Math.PI / 2)
  const rolo = new Mesh(cil, voltas())
  roda.add(rolo)

  const cubo = new CylinderGeometry(0.24, 0.27, 0.16, 48)
  cubo.rotateX(Math.PI / 2)
  const miolo = comContorno(cubo, papelMaterial([-0.3, 0.3], LUZ, comuns, VERDE), traco)
  miolo.position.z = VAO / 2 + DISCO + 0.04
  roda.add(miolo)
  const e = new Mesh(encaixe(0.15), new MeshBasicMaterial({ color: TINTA }))
  e.position.z = VAO / 2 + DISCO + 0.125
  roda.add(e)
  grupo.add(roda)
  return { grupo, roda, rolo }
}

/** A tira da película: dois vértices por gomo, reescritos a cada quadro. */
export function montaPelicula() {
  const g = new BufferGeometry()
  const n = (GOMOS + 1) * 2
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(n * 2), 2))
  const f: number[] = []
  for (let i = 0; i < GOMOS; i++) {
    const a = i * 2
    f.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
  }
  g.setIndex(f)
  const m = new ShaderMaterial({
    side: DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    // u em larguras de película, contado da ponta solta; v de borda a borda
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec3 uVerde, uPastel, uBranco;
      float caixa(vec2 p, vec2 meia, float r) {
        vec2 q = abs(p) - meia + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }
      void main() {
        float v = vUv.y - 0.5;
        // os furos furam mesmo: dá pra ver o fundo por eles
        vec2 furo = vec2((fract(vUv.x * 4.0) - 0.5) / 4.0, abs(v) - 0.39);
        if (caixa(furo, vec2(0.062, 0.043), 0.02) < 0.0) discard;
        float passo = 1.1;
        float n = floor(vUv.x / passo);
        vec2 q = vec2((fract(vUv.x / passo) - 0.5) * passo, v);
        float d = caixa(q, vec2(0.47, 0.29), 0.07);
        float f = fwidth(d);
        float dentro = 1.0 - smoothstep(-f, f, d);
        float m = mod(n, 3.0);
        vec3 quadro = m < 0.5 ? uVerde : m < 1.5 ? uBranco : uPastel;
        // o quadro é uma chapa de retícula, fechando pra baixo
        vec2 c = vec2(q.x, q.y) / 0.052;
        c = mat2(0.866, 0.5, -0.5, 0.866) * c;
        float raio = 0.62 * smoothstep(0.16, -0.3, q.y);
        float g = length(fract(c) - 0.5);
        float fg = max(fwidth(c.x), 0.001);
        quadro = mix(quadro, vec3(0.0), (1.0 - smoothstep(raio - fg, raio + fg, g)) * step(0.02, raio));
        // no avesso, a película é só preta com o risco do quadro
        float risco = 1.0 - smoothstep(0.012, 0.012 + f, abs(d));
        vec3 base = vec3(0.1333);
        vec3 cor = gl_FrontFacing ? mix(base, quadro, dentro) : mix(base, uPastel, risco);
        // o fio da borda separa a película do fundo preto
        float fio = fwidth(vUv.y);
        cor = mix(cor, uBranco, smoothstep(0.478 - fio, 0.478 + fio, abs(v)));
        gl_FragColor = vec4(cor, 1.0);
      }`,
    uniforms: {
      uVerde: { value: rgb(VERDE) },
      uPastel: { value: rgb(PASTEL) },
      uBranco: { value: rgb(BRANCO) },
    },
  })
  const malha = new Mesh(g, m)
  malha.frustumCulled = false
  return malha
}
