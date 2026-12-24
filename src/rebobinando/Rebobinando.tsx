// Manutenção (503) · "Rebobinando". Girar a bobina com a mão ou apertar o
// play puxa a película de volta; com ela toda dentro, a página confere se o
// site abriu. Se não abriu, a película escapa e dá pra tentar de novo. De
// tempos em tempos ela confere sozinha.

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Seguro } from '../components/ErrorBoundary/Seguro'
import { hasWebGL } from '../lib/webgl'
import { BobinaPlana } from './BobinaPlana'
import { agora, type Fase, mao, muda, ouve, siteAbriu, volta } from './estado'
import { lugar } from './pelicula'
import './rebobinando.css'

const Bobina3D = lazy(() => import('./Bobina3D'))

const RECADO = {
  mao: 'O site está em manutenção e volta logo. Gira a bobina até o fim: se ele já abriu, você entra.',
  play: 'O site está em manutenção e volta logo. Aperta o play: se ele já abriu, você entra.',
} as const

const AVISOS = {
  puxando: 'Puxando a película de volta.',
  dentro: 'Película no lugar. Vendo se o site abriu.',
  escapou: 'Ainda não abriu, e a película escapou. Tenta daqui a pouco.',
  voltou: 'Abriu. Pode entrar.',
} as const

const DE_NOVO = 45_000
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

/** O endereço continua sendo o que a pessoa pediu: recarregar já é entrar. */
function entraNoSite() {
  if (/^\/manutencao(\.html)?$/.test(location.pathname)) location.assign('/')
  else location.reload()
}

export function Rebobinando() {
  const palco = useRef<HTMLDivElement>(null)
  const palavra = useRef<HTMLDivElement>(null)
  const [janela, setJanela] = useState(() => ({ w: innerWidth, h: innerHeight }))
  const [reduzido] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [plano, setPlano] = useState(() => !hasWebGL())
  const [fase, setFase] = useState<Fase>(agora)
  const [aviso, setAviso] = useState('')
  const l = lugar(janela.w, janela.h)

  useEffect(() => ouve(setFase), [])
  // a palavra dá uma volta inteira enquanto a película volta: solta ou toda
  // dentro, ela está no lugar de ler
  useEffect(() => {
    volta.mostra = (p) =>
      palavra.current?.style.setProperty('--volta', (p - Math.floor(p)).toFixed(4))
    return () => {
      volta.mostra = () => {}
    }
  }, [])
  useEffect(() => {
    const mede = () => setJanela({ w: innerWidth, h: innerHeight })
    addEventListener('resize', mede)
    return () => removeEventListener('resize', mede)
  }, [])

  // sem o 3D ninguém puxa a película: ela já chega dentro
  useEffect(() => {
    if (plano && fase === 'puxando') muda('dentro')
    if (plano && fase === 'escapou') muda('solta')
  }, [plano, fase])

  useEffect(() => {
    if (fase !== 'dentro') return
    let vale = true
    void (async () => {
      setAviso(AVISOS.dentro)
      const [abriu] = await Promise.all([siteAbriu(), espera(800)])
      if (!vale) return
      setAviso(abriu ? AVISOS.voltou : AVISOS.escapou)
      muda(abriu ? 'voltou' : 'escapou')
    })()
    return () => {
      vale = false
    }
  }, [fase])

  useEffect(() => {
    if (fase !== 'voltou') return
    const t = setTimeout(entraNoSite, 1100)
    return () => clearTimeout(t)
  }, [fase])

  // confere sozinha, só com a página à vista e sem ninguém no meio do gesto
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden || mao.ativa || agora() !== 'solta') return
      void siteAbriu().then((abriu) => {
        if (abriu && agora() === 'solta') muda('puxando')
      })
    }, DE_NOVO)
    return () => clearInterval(t)
  }, [])

  // a mão no disco: conta o ângulo em volta do miolo
  useEffect(() => {
    const el = palco.current
    if (!el || plano || reduzido) return
    let ultimo = 0
    const noDisco = (e: PointerEvent) => {
      const c = lugar(innerWidth, innerHeight)
      return Math.hypot(e.clientX - c.cx, e.clientY - c.cy) < c.r * 1.12
    }
    const angulo = (e: PointerEvent) => {
      const c = lugar(innerWidth, innerHeight)
      return Math.atan2(e.clientY - c.cy, e.clientX - c.cx)
    }
    const anda = (e: PointerEvent) => {
      if (!mao.ativa) {
        el.classList.toggle('pode-pegar', noDisco(e))
        return
      }
      const a = angulo(e)
      let d = a - ultimo
      if (d > Math.PI) d -= Math.PI * 2
      if (d < -Math.PI) d += Math.PI * 2
      mao.giro += d
      ultimo = a
    }
    const pega = (e: PointerEvent) => {
      if (!noDisco(e) || (agora() !== 'solta' && agora() !== 'escapou')) return
      ultimo = angulo(e)
      mao.giro = 0
      mao.ativa = true
      el.setPointerCapture(e.pointerId)
      el.classList.add('is-pegando')
    }
    const solta = () => {
      mao.ativa = false
      el.classList.remove('is-pegando')
    }
    el.addEventListener('pointermove', anda)
    el.addEventListener('pointerdown', pega)
    el.addEventListener('pointerup', solta)
    el.addEventListener('pointercancel', solta)
    return () => {
      solta()
      el.removeEventListener('pointermove', anda)
      el.removeEventListener('pointerdown', pega)
      el.removeEventListener('pointerup', solta)
      el.removeEventListener('pointercancel', solta)
    }
  }, [plano, reduzido])

  const gira = !plano && !reduzido
  const ocupada = fase === 'puxando' || fase === 'dentro' || fase === 'voltou'

  return (
    <main className="rb" data-fase={fase}>
      <h1 className="rb-sr">Rebobinando. O site está em manutenção.</h1>
      {/* duas cópias em fila: a palavra corre pra trás e entra de novo */}
      <div ref={palavra} className="rb-palavra" aria-hidden="true">
        {(l.emPe ? ['Rebo', 'binando'] : ['Rebobinando']).map((t) => (
          <p key={t} className="rb-linha">
            <span>{t}</span>
            <span>{t}</span>
          </p>
        ))}
      </div>

      <div ref={palco} className="rb-palco" aria-hidden="true">
        {plano ? (
          <BobinaPlana cx={l.cx} cy={l.cy} r={l.r} />
        ) : (
          <Seguro aoCair={() => setPlano(true)}>
            <Suspense fallback={null}>
              <Bobina3D reduzido={reduzido} aoCair={() => setPlano(true)} />
            </Suspense>
          </Seguro>
        )}
      </div>

      <div className="rb-lado">
        <div className="rb-recado">
          <p className="rb-titulo">Paramos pra mexer no filme.</p>
          <p className="rb-nota" role="status">
            {aviso || (gira ? RECADO.mao : RECADO.play)}
          </p>
        </div>
        <button
          type="button"
          className="rb-play"
          aria-disabled={ocupada}
          onClick={() => {
            if (ocupada) return
            setAviso(AVISOS.puxando)
            muda('puxando')
          }}
        >
          <span className="rb-nome">Dar play</span>
          <span className="rb-canhoto" aria-hidden="true">
            <svg viewBox="0 0 30 36">
              <path d="M0 0 30 18 0 36Z" />
            </svg>
          </span>
        </button>
      </div>
    </main>
  )
}
