import { useEffect, useRef, useState, type RefObject } from 'react'
import './soundtrack.css'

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
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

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
    if (!audio.paused) {
      audio.pause()
      return
    }

    if (audio.error) audio.load()
    if (!startedRef.current) {
      const mascot = mascotRef.current
      if (mascot && !mascot.paused) audio.currentTime = mascot.currentTime
    }

    alignOnStartRef.current = true
    void audio.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setPlaying(false)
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
        onPlay={() => setPlaying(true)}
        onPlaying={(event) => {
          startedRef.current = true
          if (!alignOnStartRef.current) return
          alignOnStartRef.current = false
          alignMascot(mascotRef.current, event.currentTarget)
        }}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false)
          setFailed(true)
        }}
      />
      <button
        type="button"
        className="soundtrack-toggle"
        aria-label="Trilha sonora"
        aria-pressed={playing}
        onClick={toggle}
      >
        <span aria-hidden="true" className="soundtrack-indicator" />
        Trilha
      </button>
      {failed && (
        <span className="soundtrack-status" role="status">
          Trilha indisponível. Tente de novo.
        </span>
      )}
    </div>
  )
}
