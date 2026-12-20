import { useEffect, useRef, useState, type RefObject } from 'react'
import { gsap } from '../../lib/gsap'
import { Disco } from './Disco'
import './soundtrack.css'

/** o volume sobe junto com o prato pegando velocidade, e desce com ele */
const SOBE_S = 1.1
const DESCE_S = 0.9

function useMovimentoCalmo() {
  const [calmo, setCalmo] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mudou = () => setCalmo(mq.matches)
    mq.addEventListener('change', mudou)
    return () => mq.removeEventListener('change', mudou)
  }, [])
  return calmo
}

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

  useEffect(() => {
    const mascot = mascotRef.current
    if (!mascot) return

    const align = () => alignMascot(mascot, audioRef.current)
    mascot.addEventListener('play', align)
    return () => mascot.removeEventListener('play', align)
  }, [mascotRef])

  function toggle() {
    const audio = audioRef.current
    if (!audio) return

    setFailed(false)
    gsap.killTweensOf(audio)
    if (ligado) {
      setLigado(false)
      gsap.to(audio, {
        volume: 0,
        duration: DESCE_S,
        ease: 'power2.out',
        onComplete: () => audio.pause(),
      })
      return
    }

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
      setLigado(false)
      setFailed(true)
    })
  }

  return (
    <div className="soundtrack">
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
        onError={() => {
          setLigado(false)
          setFailed(true)
        }}
      />
      <button
        type="button"
        className="soundtrack-toggle"
        aria-label="Trilha sonora"
        aria-pressed={ligado}
        onClick={toggle}
      >
        <Disco tocando={ligado} calmo={calmo} />
        <span className="soundtrack-nota" aria-hidden="true">
          {ligado ? 'desliga o som' : 'liga o som'}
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
