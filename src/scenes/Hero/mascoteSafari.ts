// O Safari toca o webm do mascote, mas ignora a transparência do VP8 e
// mostra uma caixa escura. Pra ele existe um mp4 com o quadro dobrado: em
// cima a cor, embaixo a máscara. Aqui as duas metades viram um desenho
// recortado num canvas. O <video> continua sendo o relógio, então a pausa
// do scroll e o compasso da trilha funcionam igual.

/** Todo navegador do iOS usa o motor da Apple, e o vendor diz isso. */
export const SEM_ALFA_NO_VIDEO =
  typeof navigator !== 'undefined' && navigator.vendor.startsWith('Apple')

const VERTICE = `
attribute vec2 p;
varying vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`

// a máscara perde o ruído nas duas pontas; o teto baixo cobre o decoder que
// entrega o branco em 235 em vez de 255
const FRAGMENTO = `
precision mediump float;
uniform sampler2D quadro;
varying vec2 uv;
void main() {
  vec3 cor = texture2D(quadro, vec2(uv.x, uv.y * 0.5)).rgb;
  float a = texture2D(quadro, vec2(uv.x, 0.5 + uv.y * 0.5)).r;
  a = clamp((a - 0.05) / 0.85, 0.0, 1.0);
  gl_FragColor = vec4(cor * a, a);
}`

/** Liga o canvas ao vídeo. Sem WebGL nada acontece e o pôster, que é o
 *  fundo do canvas, segura a cena. */
export function recortaMascote(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true })
  if (!gl) return () => {}

  const programa = gl.createProgram()
  for (const [tipo, fonte] of [
    [gl.VERTEX_SHADER, VERTICE],
    [gl.FRAGMENT_SHADER, FRAGMENTO],
  ] as const) {
    const shader = gl.createShader(tipo)
    if (!shader) return () => {}
    gl.shaderSource(shader, fonte)
    gl.compileShader(shader)
    gl.attachShader(programa, shader)
  }
  gl.linkProgram(programa)
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return () => {}
  gl.useProgram(programa)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(programa, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)

  const textura = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, textura)
  for (const [nome, valor] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ] as const)
    gl.texParameteri(gl.TEXTURE_2D, nome, valor)

  // às vezes o WebKit entrega um quadro vazio. O peito do mascote é sempre
  // opaco: se ali a máscara veio apagada, o quadro anterior continua
  const espia = gl.createFramebuffer()
  const pixel = new Uint8Array(4)
  const veioInteiro = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, espia)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textura, 0)
    const x = Math.floor(video.videoWidth * 0.5)
    const y = Math.floor(video.videoHeight * 0.875)
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return pixel[0]! > 128
  }

  let pedido = 0
  let ultimo = -1
  const desenha = () => {
    pedido = 0
    if (video.readyState >= 2 && video.currentTime !== ultimo) {
      ultimo = video.currentTime
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
      if (veioInteiro()) {
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        canvas.classList.add('is-vivo')
      }
    }
    if (!video.paused) pedido = requestAnimationFrame(desenha)
  }
  const acorda = () => {
    if (!pedido) pedido = requestAnimationFrame(desenha)
  }
  video.addEventListener('play', acorda)
  video.addEventListener('seeked', acorda)
  if (!video.paused) acorda()

  return () => {
    cancelAnimationFrame(pedido)
    video.removeEventListener('play', acorda)
    video.removeEventListener('seeked', acorda)
  }
}
