// Sem conexão · "Desplugou". A tela que o site guarda no navegador na
// primeira visita (src/desplugou/guarda.sw.ts) e mostra quando a internet
// cai. Arrastar o plugue até a tomada ou apertar a chave faz a mesma coisa:
// liga, confere o sinal e volta pro site. Quando volta, o DES cai e sobra
// PLUGOU.

import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Seguro } from '../components/ErrorBoundary/Seguro'
import { hasWebGL } from '../lib/webgl'
import { agora, emCimaDoPlugue, type Fase, mao, muda, ouve, temSinal } from './estado'
import { TomadaPlana } from './TomadaPlana'
import './desplugou.css'

const Tomada3D = lazy(() => import('./Tomada3D'))

const AVISOS = {
  conferindo: 'Encaixou. Conferindo a internet.',
  nada: 'Ainda sem internet. Dá um tempo e religa.',
  voltou: 'Voltou! Abrindo o site.',
} as const

const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

/** O navegador fica no endereço que a pessoa pediu, então recarregar já é
 *  tentar de novo. Só quem abriu esta página direto vai pra home. */
function voltaProSite() {
  if (/^\/sem-conexao(\.html)?$/.test(location.pathname)) location.assign('/')
  else location.reload()
}

export function Desplugou() {
  const palco = useRef<HTMLDivElement>(null)
  const [reduzido] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [plano, setPlano] = useState(() => !hasWebGL())
  const [fase, setFase] = useState<Fase>(agora)
  const [aviso, setAviso] = useState('')
  const [voltou, setVoltou] = useState(false)

  useEffect(() => ouve(setFase), [])

  // sem o 3D ninguém leva o plugue até a tomada: ele já chega ligado
  useEffect(() => {
    if (plano && fase === 'indo') muda('ligado')
    if (plano && fase === 'cuspido') muda('solto')
  }, [plano, fase])

  useEffect(() => {
    if (fase !== 'ligado') return
    let vale = true
    void (async () => {
      setAviso(AVISOS.conferindo)
      const [sinal] = await Promise.all([temSinal(), espera(700)])
      if (!vale) return
      if (!sinal) {
        setAviso(AVISOS.nada)
        muda('cuspido')
        return
      }
      setVoltou(true)
      setAviso(AVISOS.voltou)
      await espera(1250)
      if (vale) voltaProSite()
    })()
    return () => {
      vale = false
    }
  }, [fase])

  // a internet voltou sozinha: o plugue também
  useEffect(() => {
    const religa = () => muda('indo')
    window.addEventListener('online', religa)
    return () => window.removeEventListener('online', religa)
  }, [])

  // a mão: o plugue é desenho, então quem ouve é o palco inteiro
  useEffect(() => {
    const el = palco.current
    if (!el || plano) return
    const anda = (e: PointerEvent) => {
      mao.x = e.clientX
      mao.y = e.clientY
      if (!mao.ativa) el.classList.toggle('pode-pegar', emCimaDoPlugue(e.clientX, e.clientY))
    }
    const pega = (e: PointerEvent) => {
      if (!emCimaDoPlugue(e.clientX, e.clientY)) return
      anda(e)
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
  }, [plano])

  const ligando = fase === 'indo' || fase === 'ligado'

  return (
    <main className="dp" data-fase={fase} data-voltou={voltou}>
      <h1 className="dp-sr">Desplugou. Você está sem internet.</h1>
      <p className="dp-palavra" aria-hidden="true">
        <span className="dp-des">Des</span>
        <span className="dp-plugou">plugou</span>
      </p>

      <div ref={palco} className="dp-palco" aria-hidden="true">
        {plano ? (
          <TomadaPlana />
        ) : (
          <Seguro aoCair={() => setPlano(true)}>
            <Suspense fallback={null}>
              <Tomada3D reduzido={reduzido} aoCair={() => setPlano(true)} />
            </Suspense>
          </Seguro>
        )}
      </div>

      <div className="dp-texto">
        <p>
          a sua internet caiu.
          <br />o site continua aqui.
        </p>
        <p className="dp-aviso" role="status">
          {aviso}
        </p>
      </div>

      <button
        type="button"
        className="dp-chave"
        aria-disabled={ligando}
        onClick={() => {
          if (!ligando) muda('indo')
        }}
      >
        <span className="dp-parafuso" aria-hidden="true" />
        <span className="dp-tecla">
          <span className="dp-face">Religar</span>
        </span>
        <span className="dp-parafuso dp-parafuso--b" aria-hidden="true" />
      </button>
    </main>
  )
}
