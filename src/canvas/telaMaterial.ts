// A tela da TV do retrato: a foto do fundador em retícula preta sobre o
// branco, como serigrafia. Um toque solta uma onda de dentro do vidro, do
// ponto tocado pra fora, e o que ela cobre vira a foto em cor; o toque
// seguinte devolve a retícula do mesmo jeito. Antes do toque, o cursor
// sobre o vidro abre uma lente que mostra o outro estado embaixo dele: o
// convite pro clique (QA de 2026-12-14: o toque não era intuitivo).
//
// Tudo em unidades do modelo (a tela mede TELA_W x TELA_H, como em
// scripts/blender/tv.py), então a onda é redonda e os cantos batem com a
// moldura. A cor é a da foto, sem filtro: nada de brilho nem scanline.

import { Color, ShaderMaterial, type Texture, Vector2 } from 'three'

export const TELA_W = 3.08
export const TELA_H = 2.24
/** a onda cobre a tela toda a partir de qualquer canto */
export const ONDA_MAX = Math.hypot(TELA_W, TELA_H) + 0.2

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragment = /* glsl */ `
  uniform sampler2D uFoto;
  uniform vec2 uTam;      // a tela, em unidades do modelo
  uniform float uCelulas; // pontos de retícula na largura
  uniform vec2 uOrigem;   // de onde a onda sai, em unidades do modelo
  uniform float uRaio;    // a frente da onda; 0 é sem onda
  uniform float uForca;   // 1 no começo da onda, 0 no fim
  uniform float uBase;    // 0 retícula, 1 cor: o que está fora da onda
  uniform vec2 uMira;     // o cursor sobre o vidro, em unidades do modelo
  uniform float uMiraR;   // o raio da lente; 0 é sem lente
  uniform vec3 uPapel;
  uniform vec3 uTinta;
  varying vec2 vUv;

  float caixa(vec2 p, vec2 meio, float r) {
    vec2 q = abs(p) - meio + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  float luz(vec2 uv) {
    vec3 c = texture2D(uFoto, uv).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    // a foto é escura (parede e camisa pretas): o meio-tom sobe, senão a
    // retícula vira uma mancha de tinta
    return pow(smoothstep(0.03, 0.78, l), 0.85);
  }

  void main() {
    // o ponto na tela, em unidades do modelo, com o meio na origem (o UV
    // do glTF já casa com a textura sem flipY)
    vec2 p = (vUv - 0.5) * uTam;

    // ---------- a onda ----------
    vec2 rumo = p - uOrigem;
    float dist = length(rumo);
    vec2 dir = dist > 1e-4 ? rumo / dist : vec2(0.0);
    float atras = uRaio - dist; // > 0: a onda já passou por aqui
    float dentro = uRaio > 0.0 ? smoothstep(-0.012, 0.012, atras) : 0.0;
    // o vidro ondula atrás da frente, e a ondulação morre com o tempo
    float ondula = atras > 0.0 ? sin(atras * 26.0) * exp(-atras * 2.6) : 0.0;
    vec2 desvio = dir * ondula * 0.045 * uForca;
    vec2 uv = (p + desvio) / uTam + 0.5;

    // ---------- a retícula ----------
    float lado = uTam.x / uCelulas;
    mat2 gira = mat2(0.7071, -0.7071, 0.7071, 0.7071);
    vec2 g = gira * (p + desvio) / lado;
    vec2 centro = floor(g) + 0.5;
    vec2 cp = transpose(gira) * centro * lado;
    float l = luz(cp / uTam + 0.5);
    float raio = sqrt(1.0 - l) * 0.72;
    float d = length(g - centro) - raio;
    float aa = fwidth(d);
    float ponto = 1.0 - smoothstep(-aa, aa, d);
    vec3 reticula = mix(uPapel, uTinta, ponto);

    // ---------- a lente do cursor ----------
    float dm = length(p - uMira) - uMiraR;
    float aam = fwidth(dm);
    float lente = uMiraR > 0.001 ? 1.0 - smoothstep(-aam, aam, dm) : 0.0;

    // ---------- a mistura ----------
    float cor = mix(uBase, 1.0 - uBase, max(dentro, lente));
    vec3 c = mix(reticula, texture2D(uFoto, uv).rgb, cor);

    // a lente tem a borda de tinta, como um recorte de papel
    float aro = 1.0 - smoothstep(0.0, 0.016 + aam, abs(dm));
    c = mix(c, uTinta, aro * step(0.001, uMiraR));

    // a frente da onda é um fio de tinta, que some junto com a força
    float fio = 1.0 - smoothstep(0.0, 0.014 + fwidth(dist), abs(atras));
    c = mix(c, uTinta, fio * uForca * step(0.001, uRaio));

    // os cantos redondos do vidro, em tinta, como a moldura
    float borda = caixa(p, uTam * 0.5, 0.26);
    c = mix(c, uTinta, smoothstep(-fwidth(borda), fwidth(borda), borda));

    gl_FragColor = vec4(c, 1.0);
  }
`

/** O estado da onda, uma TV só: a TV escreve a cada quadro. */
export const onda = {
  uOrigem: { value: new Vector2() },
  uRaio: { value: 0 },
  uForca: { value: 0 },
  uBase: { value: 0 },
  uMira: { value: new Vector2() },
  uMiraR: { value: 0 },
}

export function telaMaterial(foto: Texture) {
  return new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      ...onda,
      uFoto: { value: foto },
      uTam: { value: new Vector2(TELA_W, TELA_H) },
      uCelulas: { value: 92 },
      // cores cruas, como o resto da tinta: o canvas é flat
      uPapel: { value: new Color().setRGB(0xfb / 255, 0xfb / 255, 0xfb / 255) },
      uTinta: { value: new Color(0, 0, 0) },
    },
  })
}
