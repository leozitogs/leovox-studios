// O som do grito do megafone, por Web Audio. Um <audio> leva de 60 a
// várias centenas de ms no primeiro play, porque liga a saída de som do
// sistema na hora do clique (QA do PO, 2026-12-14: o primeiro grito
// atrasava). Aqui o arquivo é baixado e decodificado já na carga, num
// contexto offline (que não precisa de gesto), a saída liga no primeiro
// gesto da pessoa em qualquer lugar da página e o clique só dispara o
// buffer pronto. Assim até o primeiro clique, que também é o primeiro
// gesto, sai com som.

const ARQUIVO = '/audio/megafone-808.mp3'
const GESTOS = ['pointerdown', 'keydown', 'touchstart'] as const

export type SomDoGrito = {
  /** Toca o grito do começo; devolve se havia som pronto. */
  tocar: () => boolean
  /** A duração do som, em s, quando ele já está decodificado. */
  duracao: () => number | null
  desligar: () => void
}

export function criarSomDoGrito(): SomDoGrito {
  let ctx: AudioContext | null = null
  let buffer: AudioBuffer | null = null
  let fonte: AudioBufferSourceNode | null = null
  let vivo = true
  // o arquivo vem já (17 KB) e é decodificado sem esperar gesto: o buffer
  // vale em qualquer contexto
  void fetch(ARQUIVO)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((dados) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(dados))
    .then((b) => {
      if (vivo) buffer = b
    })
    .catch(() => {
      buffer = null
    })

  const ligar = () => {
    GESTOS.forEach((g) => window.removeEventListener(g, ligar, true))
    if (!vivo || ctx) return
    const Contexto = window.AudioContext
    if (!Contexto) return
    ctx = new Contexto({ latencyHint: 'interactive' })
    void ctx.resume().catch(() => {})
  }
  // o contexto só nasce num gesto: criado antes, o navegador o deixa mudo
  GESTOS.forEach((g) => window.addEventListener(g, ligar, { capture: true, passive: true }))

  return {
    tocar() {
      if (!ctx || !buffer) return false
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
      // cada toque recomeça o grito, como o <audio> com currentTime = 0
      try {
        fonte?.stop()
      } catch {
        // a fonte anterior já tinha acabado
      }
      fonte = ctx.createBufferSource()
      fonte.buffer = buffer
      fonte.connect(ctx.destination)
      fonte.start()
      return true
    },
    duracao: () => buffer?.duration ?? null,
    desligar() {
      vivo = false
      GESTOS.forEach((g) => window.removeEventListener(g, ligar, true))
      try {
        fonte?.stop()
      } catch {
        // nada tocando
      }
      void ctx?.close().catch(() => {})
      ctx = null
    },
  }
}
