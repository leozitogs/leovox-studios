// A tinta dos objetos 3D (o megafone, a TV): cor chapada, sombra em retícula de pontos e uma
// segunda passada que engorda a malha e vira o contorno. Nada de luz
// difusa nem degradê: cada pixel é papel ou tinta, como na serigrafia.

import { BackSide, Color, FrontSide, ShaderMaterial, Vector2, Vector3 } from 'three'

/** O creme (--color-papel nos tokens) e o preto da tinta, em sRGB direto. */
export const PAPEL = '#d8cec5'
export const TINTA = '#000000'

const srgb = (hex: string) => {
  const c = new Color().setStyle(hex, 'srgb-linear')
  return new Vector3(c.r, c.g, c.b)
}

/** Os uniformes de um objeto, atualizados por ele uma vez por quadro: cada
 *  um tem a sua grade de retícula, presa a ele. */
export function criarComuns() {
  return {
    uCelula: { value: 10 },
    uAncora: { value: new Vector2() },
    uTela: { value: new Vector2(1, 1) },
    uTraco: { value: 6 },
  }
}
export type Comuns = ReturnType<typeof criarComuns>

/** Os do megafone. */
export const comuns = criarComuns()

const vertex = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// uSombra: x = onde vira tinta cheia, y = onde a retícula para (luz cheia)
const fragment = /* glsl */ `
  uniform vec3 uPapel;
  uniform vec3 uTinta;
  uniform vec3 uLuz;
  uniform vec2 uSombra;
  uniform float uCelula;
  uniform vec2 uAncora;
  varying vec3 vNormal;

  float reticula(float raio) {
    // a grade anda com o objeto, então os pontos não escorrem no giro
    vec2 p = (gl_FragCoord.xy - uAncora) / uCelula;
    const float a = 0.5236;
    p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
    float d = length(fract(p) - 0.5);
    float borda = 0.75 / uCelula;
    return 1.0 - smoothstep(raio - borda, raio + borda, d);
  }

  void main() {
    float luz = dot(normalize(vNormal), normalize(uLuz));
    float escuro = clamp((uSombra.y - luz) / (uSombra.y - uSombra.x), 0.0, 1.0);
    // nasce na beira da luz, fica igual no meio e fecha na sombra
    float beira = smoothstep(0.0, 0.05, uSombra.y - luz);
    float raio = 0.12 * step(0.0, uSombra.y - luz) + 0.15 * beira + 0.5 * smoothstep(0.72, 1.0, escuro);
    float tinta = escuro <= 0.0 ? 0.0 : reticula(raio);
    gl_FragColor = vec4(mix(uPapel, uTinta, tinta), 1.0);
  }
`

export function papelMaterial(
  sombra: [number, number],
  luz: [number, number, number],
  c: Comuns = comuns,
  papel: string = PAPEL,
) {
  return new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    side: FrontSide,
    uniforms: {
      uPapel: { value: srgb(papel) },
      uTinta: { value: srgb(TINTA) },
      uLuz: { value: new Vector3(...luz) },
      uSombra: { value: new Vector2(...sombra) },
      uCelula: c.uCelula,
      uAncora: c.uAncora,
    },
  })
}

/** O contorno: casca virada do avesso, engordada em pixels de tela. */
export function contornoMaterial(c: Comuns = comuns, tinta: string = TINTA) {
  return new ShaderMaterial({
    side: BackSide,
    uniforms: {
      uTinta: { value: srgb(tinta) },
      uTela: c.uTela,
      uTraco: c.uTraco,
    },
    vertexShader: /* glsl */ `
      uniform vec2 uTela;
      uniform float uTraco;
      void main() {
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 n = (projectionMatrix * vec4(normalMatrix * normal, 0.0)).xy * uTela;
        p.xy += normalize(n + 1e-6) * uTraco * 2.0 / uTela * p.w;
        gl_Position = p;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTinta;
      void main() { gl_FragColor = vec4(uTinta, 1.0); }
    `,
  })
}
