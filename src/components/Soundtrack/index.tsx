import { useEffect, useRef, useState, type RefObject } from 'react'
import { gsap } from '../../lib/gsap'
import { contaTrilha, escolheSom, mudaMovimento, registraTrilha, usePouso } from '../../lib/som'
import { useMovimentoCalmo } from '../../hooks/useMovimentoCalmo'
import { Disco } from './Disco'
import './soundtrack.css'

/** o volume sobe junto com o prato pegando velocidade, e desce com ele */
const SOBE_S = 1.1
const DESCE_S = 0.9

interface SoundtrackProps {
  mascotRef: RefObject<HTMLVideoElement | null>
}

function alignMascot(mascot: HTMLVideoElement | null, audio: HTMLAudioElement | null) {
  if (!mascot || mascot.paused || !Number.isFinite(mascot.duration) || mascot.duration <= 0) return
  if (!audio || audio.paused || audio.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return

  mascot.currentTime = audio.currentTime % mascot.duration
}

export function Soundtrack({ mascotRef }: SoundtrackProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const startedRef = useRef(false)
  const alignOnStartRef = useRef(false)
  // ligado é a intenção de quem clicou: o disco reage na hora, mesmo
  // enquanto o volume ainda sobe ou desce
  const [ligado, setLigado] = useState(false)
  const [failed, setFailed] = useState(false)
  const calmo = useMovimentoCalmo()
  const pouso = usePouso()

  useEffect(() => {
    const mascot = mascotRef.current
    if (!mascot) return

    const align = () => alignMascot(mascot, audioRef.current)
    mascot.addEventListener('play', align)
    return () => mascot.removeEventListener('play', align)
  }, [mascotRef])

  function desliga() {
    const audio = audioRef.current
    if (!audio) return
    setFailed(false)
    gsap.killTweensOf(audio)
    setLigado(false)
    gsap.to(audio, {
      volume: 0,
      duration: DESCE_S,
      ease: 'power2.out',
      onComplete: () => audio.pause(),
    })
  }

  // disco parado é tudo parado: senão as animações ficariam sem botão
  function falhou() {
    setLigado(false)
    setFailed(true)
    mudaMovimento(false)
  }

  function liga() {
    const audio = audioRef.current
    if (!audio) return
    setFailed(false)
    gsap.killTweensOf(audio)
    setLigado(true)
    audio.volume = 0
    gsap.to(audio, { volume: 1, duration: SOBE_S, ease: 'power2.in' })

    if (audio.error) audio.load()
    if (!startedRef.current) {
      const mascot = mascotRef.current
      if (mascot && !mascot.paused) audio.currentTime = mascot.currentTime
    }

    alignOnStartRef.current = true
    void audio.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      gsap.killTweensOf(audio)
      falhou()
    })
  }

  // no celular, quem mostra e troca a trilha é o balão do menu
  useEffect(() => contaTrilha(ligado, failed), [ligado, failed])

  // a cena "Solta o som?" liga a trilha no mesmo clique da escolha
  const acoes = useRef({ liga, desliga })
  useEffect(() => {
    acoes.current = { liga, desliga }
  })
  useEffect(
    () =>
      registraTrilha({
        liga: () => acoes.current.liga(),
        desliga: () => acoes.current.desliga(),
      }),
    [],
  )

  const gesto = ligado ? 'desliga o som' : 'liga o som'

  return (
    <div className="soundtrack" data-pouso={pouso}>
      <audio
        ref={audioRef}
        src="/audio/skill-test-leovox.mp3"
        preload="none"
        loop
        // play e pause vindos de fora (fones, controle de mídia do sistema)
        // também movem o disco; o volume volta se tinha ficado no zero do fade
        onPlay={(event) => {
          setLigado(true)
          const audio = event.currentTarget
          if (!gsap.isTweening(audio) && audio.volume < 1) {
            gsap.to(audio, { volume: 1, duration: SOBE_S, ease: 'power2.in' })
          }
        }}
        onPause={() => setLigado(false)}
        onPlaying={(event) => {
          startedRef.current = true
          if (!alignOnStartRef.current) return
          alignOnStartRef.current = false
          alignMascot(mascotRef.current, event.currentTarget)
        }}
        onError={falhou}
      />
      <button
        type="button"
        className="soundtrack-toggle"
        aria-label={`Trilha sonora e animações: ${gesto}`}
        aria-pressed={ligado}
        onClick={() => escolheSom(!ligado)}
      >
        <Disco tocando={ligado} calmo={calmo} pouso={pouso} />
        <span className="soundtrack-nota" aria-hidden="true">
          {gesto}
        </span>
      </button>
      {/* a região viva fica sempre na árvore de acessibilidade (sem hidden),
          pro leitor anunciar quando o texto entra; a caixa visual é o filho */}
      <span className="soundtrack-status" role="status">
        {failed ? (
          <span className="soundtrack-aviso">Trilha indisponível. Tente de novo.</span>
        ) : null}
      </span>
    </div>
  )
}
