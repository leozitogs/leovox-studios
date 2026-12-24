// O menu do celular: um balão recortado no canto do polegar. As três bolinhas
// são a fala, e dançam enquanto a trilha toca; o selo na quina é o disquinho
// do som. O toque abre um balão grande com os destinos e a música dentro.
//
// É um <dialog> nativo: prende o foco, fecha no Esc e no voltar do Android e
// deixa o site inerte atrás. No desktop quem navega é a pill (Header).

import { type MouseEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useMovimentoCalmo } from '../../hooks/useMovimentoCalmo'
import { WHATSAPP } from '../../lib/contato'
import { startLenis, stopLenis } from '../../lib/lenis'
import { irPara } from '../../lib/navegar'
import { escolheSom, usePouso, useTrilha } from '../../lib/som'
import { NAV_ITENS, type SecaoId, secaoCorrente } from '../Header/useNav'
import { CELULAR } from '../../hooks/useCelular'
import { Disco } from '../Soundtrack/Disco'
import { BalaoGrande, BalaoPequeno } from './Balao'
import './menu.css'

const SAI_MS = 200

/** Leva o foco à seção escolhida: o leitor de tela continua de lá. */
function focaDestino(alvo: string) {
  const painel = alvo.startsWith('pilares:') ? alvo.slice('pilares:'.length) : null
  const q = painel
    ? `[data-panel-id="${painel}"]`
    : alvo === 'sobre'
      ? '#sobre-titulo'
      : '.site main'
  const el = document.querySelector<HTMLElement>(q)
  if (!el) return
  el.tabIndex = -1
  el.focus({ preventScroll: true })
}

export function Menu() {
  const caixa = useRef<HTMLDialogElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [secao, setSecao] = useState<SecaoId | null>(null)
  const { tocando, falhou } = useTrilha()
  const calmo = useMovimentoCalmo()
  const pouso = usePouso()
  const depois = useRef<(() => void) | null>(null)

  const abre = () => {
    setSecao(secaoCorrente())
    setAberto(true)
    stopLenis()
    caixa.current?.showModal()
  }

  /** Fecha o balão e, com a tela livre, faz o que foi pedido. */
  const fecha = useCallback((entao?: () => void) => {
    depois.current = entao ?? null
    setSaindo(true)
  }, [])

  useEffect(() => {
    if (!saindo) return
    const t = window.setTimeout(() => caixa.current?.close(), calmo ? 0 : SAI_MS)
    return () => window.clearTimeout(t)
  }, [saindo, calmo])

  const fechou = () => {
    setAberto(false)
    setSaindo(false)
    startLenis()
    // no Safari o toque não dá foco ao botão, e o dialog não teria pra onde voltar
    botao.current?.focus({ preventScroll: true })
    const f = depois.current
    depois.current = null
    f?.()
  }

  // virou desktop com o menu aberto: a pill assume
  useEffect(() => {
    const mq = window.matchMedia(CELULAR)
    const mudou = () => {
      if (!mq.matches && caixa.current?.open) caixa.current.close()
    }
    mq.addEventListener('change', mudou)
    return () => mq.removeEventListener('change', mudou)
  }, [])

  const vai = (ev: MouseEvent<HTMLAnchorElement>) => {
    ev.preventDefault()
    const alvo = ev.currentTarget.dataset.alvo
    if (alvo) fecha(() => void irPara(alvo).then((foi) => foi && focaDestino(alvo)))
  }

  const gesto = tocando ? 'desliga o som' : 'liga o som'

  return (
    <div className="menu" data-pouso={pouso}>
      <button
        ref={botao}
        type="button"
        className="menu-botao"
        data-tocando={tocando}
        aria-label="Abrir o menu"
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={abre}
      >
        <BalaoPequeno />
        <Disco tocando={tocando} calmo={calmo} pouso={pouso} />
      </button>

      <dialog
        ref={caixa}
        className="menu-caixa"
        aria-label="Menu"
        data-saindo={saindo}
        onCancel={(ev) => {
          ev.preventDefault()
          fecha()
        }}
        onClose={fechou}
        onClick={(ev) => {
          if (ev.target === ev.currentTarget) fecha()
        }}
      >
        <div className="menu-balao">
          <BalaoGrande />
          <div className="menu-dentro">
            <nav aria-label="Navegação principal">
              <ul className="menu-lista">
                <li>
                  <a className="menu-link" href="#topo" data-alvo="topo" onClick={vai}>
                    Início
                  </a>
                </li>
                {NAV_ITENS.map((item) => (
                  <li key={item.id}>
                    <a
                      className="menu-link"
                      href={`#${item.id}`}
                      data-alvo={item.alvo}
                      aria-current={secao === item.id ? 'location' : undefined}
                      onClick={vai}
                    >
                      {item.rotulo}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    className="menu-link menu-contato"
                    href={WHATSAPP}
                    target="_blank"
                    rel="noopener"
                    aria-label="Contato pelo WhatsApp, abre em nova aba"
                    onClick={() => fecha()}
                  >
                    Contato
                  </a>
                </li>
              </ul>
            </nav>
            <button
              type="button"
              className="menu-som"
              aria-label={`Trilha sonora e animações: ${gesto}`}
              aria-pressed={tocando}
              onClick={() => escolheSom(!tocando)}
            >
              <span className="menu-som-papel">
                <Disco tocando={tocando} calmo={calmo} pouso="pronto" />
              </span>
              <span className="menu-som-texto" aria-hidden="true">
                <strong>{gesto}</strong>
                {calmo ? null : (
                  <span>{tocando ? 'as animações param junto' : 'as animações voltam junto'}</span>
                )}
              </span>
            </button>
            <p className="menu-aviso" role="status">
              {falhou ? 'Trilha indisponível. Tente de novo.' : null}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="menu-botao menu-fechar"
          aria-label="Fechar o menu"
          onClick={() => fecha()}
        >
          <BalaoPequeno fechar />
        </button>
      </dialog>
    </div>
  )
}
