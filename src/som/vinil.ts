// O vinil da cena da música, modelado em código. Eixo em z, face pra +z.
// O brilho é gravura: as fatias de luz são feitas dos próprios sulcos, que
// engrossam no meio da fatia. Nada de degradê nem de luz difusa.

import { ARTE_SELO } from './selo'
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  NoColorSpace,
  ShaderMaterial,
  type Texture,
  TubeGeometry,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { FAIXAS } from '../components/Soundtrack/faixas'
import { contornoMaterial, criarComuns, papelMaterial } from '../canvas/tintaMaterial'

export const comuns = criarComuns()
/** O selo é grande como em disco de colecionador: a arte precisa ser lida. */
export const SELO = 0.48
const BRANCO = '#fbfbfb'
const VERDE = '#19bc00'
const LUZ: [number, number, number] = [-0.4, 0.62, 0.68]

const srgb = (hex: string) => {
  const c = new Color().setStyle(hex, 'srgb-linear')
  return new Vector3(c.r, c.g, c.b)
}
/** O miolo do disquinho: verde tocando, papel parado. */
export const MIOLO = { com: srgb(VERDE), sem: srgb(BRANCO) }

function comContorno(g: BufferGeometry, m: ShaderMaterial, traco: ShaderMaterial) {
  const liso = g.clone()
  liso.deleteAttribute('normal')
  liso.deleteAttribute('uv')
  const junto = mergeVertices(liso, 1e-3)
  junto.computeVertexNormals()
  const grupo = new Group()
  grupo.add(new Mesh(g, m), new Mesh(junto, traco))
  return grupo
}

const vertex = /* glsl */ `
  varying vec3 vN; varying vec3 vLocal; varying vec3 vFace;
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vLocal = position; vFace = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`

// O disquinho do canto (components/Soundtrack/Disco), sem o braço: no fim da
// cena o vinil vira exatamente este desenho.
const MINI = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="6 12 46 46"><rect x="6" y="12" width="46" height="46"/><g fill="none" stroke="#222" stroke-width=".8"><circle cx="29" cy="35" r="19.5"/><circle cx="29" cy="35" r="16"/></g><g fill="#fbfbfb"><path d="${FAIXAS[0]}"/><path d="${FAIXAS[1]}"/></g></svg>`

export async function carregaArtes() {
  const imagem = async (src: string) => {
    const i = new Image()
    i.src = src
    await i.decode()
    const c = document.createElement('canvas')
    c.width = i.naturalWidth
    c.height = i.naturalHeight
    c.getContext('2d')!.drawImage(i, 0, 0)
    const t = new CanvasTexture(c)
    t.colorSpace = NoColorSpace
    t.anisotropy = 16
    return t
  }
  const [selo, mini] = await Promise.all([
    imagem(ARTE_SELO),
    imagem(`data:image/svg+xml,${encodeURIComponent(MINI)}`),
  ])
  return { selo, mini }
}

export function montaVinil({ selo, mini }: { selo: Texture; mini: Texture }) {
  const u = {
    uSelo: { value: selo },
    uMini: { value: mini },
    /** até que raio o disco já existe: ele cresce em volta do selo */
    uAbre: { value: 0 },
    /** até que raio ele já virou o disquinho do canto */
    uVira: { value: 0 },
    uGiro: { value: 0 },
    uMiolo: { value: srgb(VERDE) },
  }
  const m = new ShaderMaterial({
    uniforms: u,
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSelo, uMini;
      uniform float uGiro, uAbre, uVira;
      uniform vec3 uMiolo;
      varying vec3 vN; varying vec3 vLocal; varying vec3 vFace;
      const vec3 BRANCO = vec3(0.984);
      float fatia(float a, float c, float l) {
        return max(0.0, 1.0 - abs(mod(a - c + 3.14159, 6.28318) - 3.14159) / l);
      }
      void main() {
        vec2 p = vLocal.xy;
        float r = length(p), fr = fwidth(r);
        if (r > uAbre) discard;
        vec3 cor = dot(normalize(vN), normalize(vec3(-0.4, 0.62, 0.68))) > 0.55 ? BRANCO : vec3(0.1333);
        if (vFace.z > 0.9) {
          float a = atan(p.y, p.x) + uGiro;
          float luz = max(max(fatia(a, 2.3, 0.42), fatia(a, -0.84, 0.42)), max(fatia(a, 1.45, 0.1), fatia(a, -1.69, 0.1)));
          // sulcos: linha fina de grafite, que engrossa em branco na luz
          float s = r / 0.0185, fs = fwidth(s);
          float d = abs(fract(s) - 0.5);
          float meia = 0.5 * smoothstep(0.0, 0.75, luz);
          float claro = (1.0 - smoothstep(meia - fs * 0.5, meia + fs * 0.5, d)) * step(0.02, luz);
          float fino = 1.0 - smoothstep(0.16, 0.16 + fs, d);
          cor = mix(mix(vec3(0.0), vec3(0.1333), fino), BRANCO, claro);
          // as pausas entre as faixas
          for (int i = 0; i < 3; i++) {
            float q = 0.6 + float(i) * 0.135 - float(i * i) * 0.008;
            cor = mix(vec3(0.0), cor, smoothstep(0.008, 0.008 + fr, abs(r - q)));
          }
          cor = mix(cor, vec3(0.0), smoothstep(0.955, 0.955 + fr, r));
          cor = mix(cor, vec3(0.0), 1.0 - smoothstep(${(SELO + 0.03).toFixed(3)}, ${(SELO + 0.03).toFixed(3)} + fr, r));
          cor = mix(texture2D(uSelo, p / ${(SELO * 2).toFixed(3)} + 0.5).rgb, cor, smoothstep(${SELO.toFixed(3)} - fr, ${SELO.toFixed(3)}, r));
          cor = mix(vec3(0.0), cor, smoothstep(0.034 - fr, 0.034, r));
          cor = mix(BRANCO, cor, smoothstep(0.022 - fr, 0.022, r));
          // a virada abre do miolo pra borda, com aresta dura
          vec3 peq = texture2D(uMini, p * 0.5 + 0.5).rgb;
          peq = mix(uMiolo, peq, smoothstep(0.326 - fr, 0.326, r));
          peq = mix(vec3(0.0), peq, smoothstep(0.074 - fr, 0.074, r));
          cor = mix(peq, cor, smoothstep(uVira - fr, uVira, r));
        }
        gl_FragColor = vec4(cor, 1.0);
      }`,
  })
  const g = new CylinderGeometry(1, 1, 0.045, 160)
  g.rotateX(Math.PI / 2)
  const disco = comContorno(g, m, contornoMaterial(comuns, BRANCO))
  return { disco, contorno: disco.children[1]!, u }
}

/** O braço: pivô na origem, agulha em (ax, ay), altura em z. */
export function montaBraco(ax: number, ay: number) {
  const traco = contornoMaterial(comuns)
  const papel = papelMaterial([-0.25, 0.62], LUZ, comuns)
  const branco = papelMaterial([-0.6, 0.0], LUZ, comuns, BRANCO)
  const verde = papelMaterial([-0.25, 0.5], LUZ, comuns, VERDE)
  const grupo = new Group()
  const base = new CylinderGeometry(0.17, 0.19, 0.12, 64)
  base.rotateX(Math.PI / 2)
  const b = comContorno(base, papel, traco)
  const topo = new CylinderGeometry(0.085, 0.085, 0.12, 48)
  topo.rotateX(Math.PI / 2)
  const t = comContorno(topo, verde, traco)
  t.position.z = 0.12
  const d = new Vector3(ax, ay, 0)
  const u = d.clone().normalize()
  const l = new Vector3(-u.y, u.x, 0)
  const em = (k: number, s: number, z: number) =>
    d.clone().multiplyScalar(k).addScaledVector(l, s).setZ(z)
  const curva = new CatmullRomCurve3([
    em(-0.3, 0, 0.19),
    em(0, 0, 0.19),
    em(0.45, 0.05, 0.19),
    em(0.8, 0.05, 0.16),
    em(0.92, 0, 0.12),
  ])
  const tubo = comContorno(new TubeGeometry(curva, 90, 0.02, 20), branco, traco)
  const peso = new CylinderGeometry(0.075, 0.075, 0.17, 48)
  const p = comContorno(peso, papel, traco)
  p.position.copy(em(-0.24, 0, 0.19))
  p.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), u)
  const cab = comContorno(new BoxGeometry(0.1, 0.2, 0.05), verde, traco)
  cab.position.copy(em(1, -0.02, 0.09))
  cab.rotation.z = Math.atan2(u.y, u.x) - Math.PI / 2 + 0.2
  grupo.add(b, t, tubo, p, cab)
  return grupo
}
