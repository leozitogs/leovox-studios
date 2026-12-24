// Cena 3 · Pilares · o motor da tira (briefing v4).
// Três naturezas de movimento, cada uma na sua lei:
// 1. CHEGADA: a luz cai do off-white do manifesto pro #222222 da tira,
//    função pura do progresso (inalterada desde a decisão 59).
// 2. CÂMERA: a posição da tira é função pura do scroll dentro do pin.
//    Cada painel recebe `--pl-d` (distância ao centro, em telas) e o CSS
//    deriva dele parallax, revelação e inclinação. Parou o scroll, a
//    gravidade assenta no painel mais próximo: a tela nunca descansa
//    entre dois (decisões 35 e 47).
// 3. GESTOS: marcas do trilho e vídeo do painel ativo
//    disparam em tempo real quando um painel liga, com histerese.

import { type RefObject, useEffect } from 'react'
import { gsap, ScrollTrigger } from '../../lib/gsap'
import { paraLaco, tocaLaco } from '../../lib/som'
import { getLenis } from '../../lib/lenis'
import { medidaDoPonto } from '../../lib/ponto'
import { marcarRolagem, navegando, registrarDestino } from '../../lib/navegar'
import { escreve } from '../../lib/variaveis'
import { TIRA, TOTAL_TRABALHOS } from './frentes'
import {
  D_MAX,
  HOLD_VH,
  RATIO,
  TITULO_ON_VH,
  type TiraLayout,
  cameraX,
  clamp,
  nearestPanel,
  nearness,
  panelOffset,
  pinLength,
  railFill,
  restScroll,
  reveal,
  settleTarget,
  swipeScroll,
  swipeTarget,
  velocitySkew,
} from './tiraMath'

// Com reduced motion a tira não pina: vira página vertical.
export const STATIC_QUERY = '(prefers-reduced-motion: reduce)'

// Histerese do liga e desliga de cada painel, em telas de distância.
const LIGA = 0.38
const DESLIGA = 0.5

// quem anda com o --pl-d em pilares.css
const USA_D = [
  '.tr-capa-folha, .tr-capa-num, .tr-capa-kicker, .tr-capa-nome, .tr-capa-entregas',
  '.tr-fantasma, .tr-cartao, .tr-midia img, .tr-midia video, .tr-ph',
  '.tr-fecho-kicker, .tr-fecho-titulo span, .tr-fecho-sub',
].join(', ')

const poePoster = (painel: HTMLElement) => {
  painel.querySelectorAll<HTMLVideoElement>('video[data-poster]').forEach((v) => {
    v.poster = v.dataset.poster ?? ''
  })
}

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3)

// o que o leitor de tela ouve quando a tira assenta num painel
function rotuloDe(i: number): string {
  const painel = TIRA[i]
  if (!painel) return ''
  switch (painel.kind) {
    case 'trabalho':
      return `${painel.trabalho.titulo}, trabalho ${painel.indice + 1} de ${TOTAL_TRABALHOS}`
    case 'capa':
      return `Frente ${painel.frente.numero}, ${painel.frente.nome}`
    case 'fecho':
      return 'Um ecossistema'
    default:
      return ''
  }
}

function frenteDe(i: number): string | null {
  const painel = TIRA[i]
  if (!painel) return null
  if (painel.kind === 'capa' || painel.kind === 'trabalho') return painel.frente.id
  return null
}

export function useTira(sectionRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const track = section.querySelector<HTMLElement>('.pl-track')
    const abertura = section.querySelector<HTMLElement>('.pl-abertura')
    if (!track || !abertura) return
    const paineis = Array.from(track.children) as HTMLElement[]

    if (window.matchMedia(STATIC_QUERY).matches) {
      section.classList.add('is-static')
      paineis.forEach((el) => el.classList.add('is-on'))
      const vigia = new IntersectionObserver(
        (lista) => {
          for (const e of lista) if (e.isIntersecting) poePoster(e.target as HTMLElement)
        },
        { rootMargin: '100% 0px' },
      )
      paineis.forEach((el) => vigia.observe(el))
      // sem pin, o destino de cada painel é o topo dele na página
      const tirar = paineis.map((el, i) =>
        registrarDestino(`pilares:${TIRA[i]?.id ?? i}`, () =>
          Math.max(0, window.scrollY + el.getBoundingClientRect().top - 24),
        ),
      )
      return () => {
        tirar.forEach((t) => t())
        vigia.disconnect()
        section.classList.remove('is-static')
      }
    }

    const ids = TIRA.map((p) => p.id)
    const paper = section.closest<HTMLElement>('.story-paper')
    const signature = paper?.querySelector<HTMLElement>('.mf-ato-4')
    const header = document.querySelector<HTMLElement>('.nav-pill')
    const contadorN = section.querySelector<HTMLElement>('.tr-contador-n')
    const anuncio = section.querySelector<HTMLElement>('.tr-sr')
    const grupos = Array.from(section.querySelectorAll<HTMLElement>('.tr-regua-grupo'))
    const ticks = Array.from(section.querySelectorAll<HTMLButtonElement>('.tr-tick'))
    const navBtns = Array.from(section.querySelectorAll<HTMLButtonElement>('.pl-nav-btn'))
    const tickPanel = ticks.map((t) => ids.indexOf(t.dataset.goto ?? ''))
    const corLuz = gsap.utils.interpolate('#fbfbfb', '#222222')

    // A largura da tira sai da borda do último painel, nunca do
    // scrollWidth: texto fantasma e elementos transformados transbordam
    // os painéis e inflariam a travessia (bug provado em browser).
    const measure = (): TiraLayout => {
      const panels = paineis.map((el) => ({ left: el.offsetLeft, width: el.offsetWidth }))
      const last = panels[panels.length - 1]
      return {
        vw: window.innerWidth,
        vh: window.innerHeight,
        trackWidth: last ? last.left + last.width : 0,
        panels,
      }
    }

    let layout = measure()
    let s = 0
    let current = -1
    let arrivalProgress = 0
    let idle = 0
    const ligado = paineis.map(() => false)
    // cada valor vai só pra quem o usa em pilares.css
    const nosPaineis = paineis.map((el) => ({
      d: escreve([el, ...el.querySelectorAll<HTMLElement>(USA_D)], '--pl-d'),
      near: escreve(el.querySelectorAll<HTMLElement>('.tr-ph-legenda'), '--pl-near'),
      reveal: escreve(
        el.querySelectorAll<HTMLElement>('.tr-sombra, .tr-midia, .tr-fita'),
        '--pl-reveal',
      ),
    }))
    // o pôster só baixa quando a câmera chega a uma tela e meia do painel
    const semPoster = new Set(paineis.keys())
    const nosTicks = ticks.map((tick) => escreve([tick], '--fill'))
    const inclina = escreve(
      section.querySelectorAll<HTMLElement>('.tr-fantasma, .tr-fecho-titulo span'),
      '--pl-skew',
    )
    const no = (seletor: string, nome: string) =>
      escreve(section.querySelectorAll<HTMLElement>(seletor), nome)
    const chegada = {
      cor: escreve([paper?.querySelector<HTMLElement>('.story-paper-bg')], '--paper-color'),
      textura: escreve([paper?.querySelector<HTMLElement>('.story-paper-bg')], '--paper-texture'),
      pauta: escreve(
        paper?.querySelectorAll<HTMLElement>('.manifesto, .mf-bg') ?? [],
        '--paper-lines',
      ),
      menu: escreve([header], '--paper-menu'),
      personagem: no('.pl-personagem', '--pl-personagem-motion'),
      titulo: no('.pl-lockup', '--pl-title-motion'),
      camada: no('.pl-lockup', '--pl-title-layer'),
      verde: no('.pl-mark-star-verde', '--pl-green-motion'),
      seta: no('.pl-mark-seta', '--pl-arrow-motion'),
      branca: no('.pl-mark-star-branca, .pl-mark-pixacao', '--pl-white-motion'),
      papel: no('.pl-cartaz', '--pl-paper-reveal'),
    }
    const ultimoD = paineis.map(() => Number.NaN)

    const ramp = (p: number, start: number, end: number) => {
      const t = clamp((p - start) / (end - start))
      return t * t * (3 - 2 * t)
    }

    paper?.classList.add('has-paper-transition')

    // O menu some enquanto o cartaz ocupa a tela e continua fora durante
    // a tira: a pílula caía por cima do topo das capas. Ele volta quando o
    // cursor sobe pro topo da tela e no fecho.
    let cursorNoTopo = false
    const updateMenu = () => {
      const naTira = current > 0 && TIRA[current]?.kind !== 'fecho'
      const alpha =
        current <= 0 ? 1 - ramp(arrivalProgress, 0.12, 0.55) : naTira && !cursorNoTopo ? 0 : 1
      chegada.menu(String(alpha))
      const some = alpha < 0.01
      if (header && header.inert !== some) header.inert = some
    }
    const onPointer = (ev: PointerEvent) => {
      const noTopo = ev.clientY < 110 * medidaDoPonto()
      if (noTopo === cursorNoTopo) return
      cursorNoTopo = noTopo
      updateMenu()
    }

    const tocarMidia = (el: HTMLElement, on: boolean) => {
      el.querySelectorAll<HTMLVideoElement>('video').forEach((video) => {
        if (on) tocaLaco(video)
        else paraLaco(video)
      })
    }

    const atualizarTrilho = (i: number) => {
      section.dataset.panel = ids[i]
      section.dataset.kind = TIRA[i]?.kind ?? ''
      section.classList.toggle('has-trilho', i > 0)
      const frente = frenteDe(i)
      navBtns.forEach((btn) => {
        const ativo = frente !== null && btn.dataset.goto === `capa-${frente}`
        btn.classList.toggle('is-ativo', ativo)
        if (ativo) btn.setAttribute('aria-current', 'true')
        else btn.removeAttribute('aria-current')
      })
      grupos.forEach((g) => g.classList.toggle('is-ativo', g.dataset.frente === frente))
      // na capa, o contador já aponta o primeiro trabalho daquela frente
      const proximo = TIRA.slice(i).find((p) => p.kind === 'trabalho')
      if (contadorN && proximo?.kind === 'trabalho') {
        contadorN.textContent = String(proximo.indice + 1).padStart(2, '0')
      }
      if (anuncio) anuncio.textContent = rotuloDe(i)
      ticks.forEach((tick, j) => tick.classList.toggle('is-atual', tickPanel[j] === i))
    }

    const render = (scroll: number) => {
      s = scroll
      const x = cameraX(s, layout)
      track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`
      const aceso = s >= TITULO_ON_VH * layout.vh
      section.classList.toggle('is-aceso', aceso)

      paineis.forEach((el, i) => {
        const box = layout.panels[i]
        if (!box) return
        const d = clamp(panelOffset(box, x, layout.vw), -D_MAX, D_MAX)
        if (d !== ultimoD[i]) {
          ultimoD[i] = d
          if (Math.abs(d) < D_MAX && semPoster.delete(i)) poePoster(el)
          nosPaineis[i]?.d(d.toFixed(4))
          nosPaineis[i]?.near(nearness(d).toFixed(4))
          nosPaineis[i]?.reveal(reveal(d).toFixed(4))
        }
        const ad = Math.abs(d)
        let on = ligado[i] ? ad <= DESLIGA : ad < LIGA
        if (i === 0) on = on && aceso
        if (on !== ligado[i]) {
          ligado[i] = on
          el.classList.toggle('is-on', on)
          tocarMidia(el, on)
        }
        // fora de quadro nada recebe foco nem leitura
        const fora = ad > 0.75
        if (fora !== el.hasAttribute('inert')) el.toggleAttribute('inert', fora)
        if (i === paineis.length - 1) section.classList.toggle('is-fecho-perto', ad < 0.95)
      })

      const perto = nearestPanel(x, layout)
      if (perto !== current) {
        current = perto
        atualizarTrilho(perto)
      }
      ticks.forEach((_, j) => {
        const box = layout.panels[tickPanel[j]]
        if (box) nosTicks[j]?.(railFill(box, x, layout.vw).toFixed(3))
      })
      updateMenu()
    }

    // Assentou: a câmera parou num descanso (ou fora do pin). Só então
    // as fichas dos trabalhos saem de trás dos cartões (is-andando).
    // Se a rolagem de assentamento for interrompida e a câmera não andar
    // mais, o settle tenta de novo; depois de duas tentativas sem
    // movimento, as fichas saem assim mesmo (nunca ficam presas).
    let tentativas = 0
    let dedos = 0
    let volta = -1
    const settle = () => {
      inclina('0')
      // no meio de uma navegação deliberada (trilho, teclado, menu) a
      // gravidade espera: senão um temporizador antigo assentava no painel
      // de partida e cancelava o clique (teste do trilho instável)
      // dedo na tela: quem manda é ele, mesmo parado
      // com a rolagem pausada (um salto ainda assentando) o scrollTo do
      // Lenis é ignorado: espera ela voltar em vez de gastar a tentativa
      if (dedos > 0 || arrasto?.pego || deLado || navegando() || getLenis()?.isStopped) {
        window.clearTimeout(idle)
        idle = window.setTimeout(settle, 150)
        return
      }
      const target = naTravessia() ? settleTarget(s, layout) : null
      if (target === null || tentativas >= 2) {
        section.classList.remove('is-andando')
        return
      }
      tentativas += 1
      getLenis()?.scrollTo(st.start + target, { duration: 0.6, easing: easeOutCubic })
      window.clearTimeout(idle)
      idle = window.setTimeout(settle, 900)
    }

    // No toque o pin dura uma tela a mais: o fecho fica parado enquanto a
    // folha do Sobre sobe por cima dele (sobre.css, margin-top: -100vh).
    const noToque = window.matchMedia('(hover: none)').matches
    const cobertura = () => (noToque ? section.offsetHeight : 0)
    const naTravessia = () => st.isActive && s <= pinLength(layout) + 1

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: () => `+=${pinLength(layout) + cobertura()}`,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onRefreshInit: () => {
        layout = measure()
      },
      onUpdate: (self) => {
        section.classList.add('is-andando')
        render(self.scroll() - self.start)
        inclina(velocitySkew(self.getVelocity()).toFixed(3))
        tentativas = 0
        window.clearTimeout(idle)
        idle = window.setTimeout(settle, 150)
      },
      onRefresh: (self) => {
        render(self.scroll() - self.start)
        if (volta < 0) return
        const painel = volta
        volta = -1
        requestAnimationFrame(() => {
          getLenis()?.resize()
          getLenis()?.scrollTo(self.start + restScroll(painel, layout), {
            immediate: true,
            force: true,
          })
        })
      },
    })

    layout = measure()
    render(st.scroll() - st.start)

    const paintArrival = (p: number) => {
      arrivalProgress = p
      chegada.cor(corLuz(ramp(p, 0.2, 0.86)))
      chegada.textura(String(ramp(p, 0.02, 0.88)))
      chegada.pauta(String(1 - ramp(p, 0.05, 0.5)))
      chegada.personagem(String(1 - ramp(p, 0.35, 0.98)))
      chegada.titulo(String(1 - ramp(p, 0.39, 0.84)))
      chegada.camada(p < 0.64 ? '0' : '2')
      chegada.verde(String(1 - ramp(p, 0.3, 0.87)))
      chegada.seta(String(1 - ramp(p, 0.4, 0.94)))
      chegada.branca(String(1 - ramp(p, 0.49, 1)))
      chegada.papel(String(ramp(p, 0.4, 1)))
      updateMenu()
    }
    const arrival = signature
      ? ScrollTrigger.create({
          trigger: signature,
          start: 'top top',
          end: () => st.start + window.innerHeight * 0.25,
          onUpdate: (self) => paintArrival(self.progress),
          onRefresh: (self) => paintArrival(self.progress),
        })
      : null
    paintArrival(arrival?.progress ?? 1)

    // Navegação deliberada (trilho e teclado): rola até o descanso do painel.
    const goTo = (i: number) => {
      const alvo = Math.max(0, Math.min(paineis.length - 1, i))
      window.clearTimeout(idle)
      tentativas = 0
      marcarRolagem(0.9)
      getLenis()?.scrollTo(st.start + restScroll(alvo, layout), {
        duration: 0.9,
        easing: easeOutCubic,
      })
    }
    const onKey = (ev: KeyboardEvent) => {
      if (!naTravessia() || ev.altKey || ev.ctrlKey || ev.metaKey) return
      if (ev.key === 'ArrowRight') {
        ev.preventDefault()
        goTo(current + 1)
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault()
        goTo(current - 1)
      }
    }
    const onClick = (ev: MouseEvent) => {
      const alvo = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-goto]')
      if (!alvo || !section.contains(alvo)) return
      const i = ids.indexOf(alvo.dataset.goto ?? '')
      if (i >= 0) goTo(i)
    }
    // Foco do teclado num link de outra folha: a tira vai até ela
    const onFoco = (ev: FocusEvent) => {
      const painel = (ev.target as HTMLElement).closest<HTMLElement>('[data-trabalho]')
      const i = painel ? paineis.indexOf(painel) : -1
      if (i >= 0 && i !== current && naTravessia()) goTo(i)
    }
    // Girou o aparelho (ou mudou a largura): fica na mesma folha. A folha
    // se guarda já no resize, antes de a página se remontar e a rolagem
    // antiga cair em outro ponto da tira; o refresh leva de volta.
    const onResize = () => {
      if (volta < 0 && window.innerWidth !== layout.vw && naTravessia() && current > 0) {
        volta = current
      }
    }

    // ---------- O dedo ----------
    // Rolar pra baixo anda a tira, como na roda do mouse. Arrastar de lado
    // também: a folha acompanha o dedo ponto a ponto e, ao soltar, a tira
    // assenta no painel de destino. O CSS deixa só o eixo vertical com o
    // navegador (touch-action: pan-y); o horizontal chega aqui.
    const onToque = (ev: TouchEvent) => {
      dedos = ev.touches.length
    }
    let arrasto: {
      id: number
      x: number
      y: number
      s: number
      painel: number
      pego: boolean
      ux: number
      ut: number
      v: number
    } | null = null
    const onPega = (ev: PointerEvent) => {
      if (!ev.isPrimary || !naTravessia()) return
      // com mouse, a folha é de quem puxa (useFolhas): a tira anda pelo fundo
      const naParede = !(ev.target as Element).closest('[data-folha], button, a')
      if (ev.pointerType !== 'touch' && (ev.button !== 0 || !naParede)) return
      arrasto = {
        id: ev.pointerId,
        x: ev.clientX,
        y: ev.clientY,
        s: Math.max(s, HOLD_VH * layout.vh),
        painel: current,
        pego: false,
        ux: ev.clientX,
        ut: ev.timeStamp,
        v: 0,
      }
    }
    const onArrasta = (ev: PointerEvent) => {
      const a = arrasto
      if (!a || ev.pointerId !== a.id) return
      const dx = ev.clientX - a.x
      if (!a.pego) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(ev.clientY - a.y)) return
        a.pego = true
        section.setPointerCapture(ev.pointerId)
      }
      if (ev.pointerType !== 'touch') window.getSelection()?.removeAllRanges()
      const dt = ev.timeStamp - a.ut
      if (dt > 0) a.v += ((ev.clientX - a.ux) / dt - a.v) * 0.5
      a.ux = ev.clientX
      a.ut = ev.timeStamp
      getLenis()?.scrollTo(st.start + swipeScroll(a.s, dx, layout), { immediate: true })
    }
    const onSolta = (ev: PointerEvent) => {
      const a = arrasto
      if (!a || ev.pointerId !== a.id) return
      arrasto = null
      if (!a.pego) return
      // parou antes de soltar: o embalo já acabou
      const v = ev.timeStamp - a.ut > 90 ? 0 : a.v
      goTo(swipeTarget(a.painel, current, a.ux - a.x, v, layout.vw))
    }

    // ---------- O touchpad ----------
    // Dois dedos de lado: o gesto anda a tira no mesmo sentido, em vez de
    // sumir (o Lenis só escuta o eixo vertical) ou virar "voltar página".
    // Quando ele acaba, um décimo de tela já passa a folha.
    type Lado = { painel: number; de: number; alvo: number }
    let deLado: Lado | null = null
    let curto: { gesto: Lado; painel: number; fim: number } | null = null
    let fimDoLado = 0
    const onRoda = (ev: WheelEvent) => {
      if (!naTravessia() || ev.ctrlKey) return
      const ax = Math.abs(ev.deltaX)
      const ay = Math.abs(ev.deltaY)
      if (ax === 0 || ax < (deLado ? ay * 0.5 : ay)) return
      ev.preventDefault()
      ev.stopPropagation()
      const lenis = getLenis()
      if (!lenis || lenis.isStopped || navegando()) return
      if (!deLado) {
        const de = Math.max(s, HOLD_VH * layout.vh)
        // gesto picado (ou devagar) soma: só começa outro depois de uma pausa
        const segue = curto && curto.painel === current && ev.timeStamp - curto.fim < 700
        deLado = segue && curto ? curto.gesto : { painel: current, de, alvo: de }
        curto = null
      }
      const dx = ev.deltaMode === 1 ? ev.deltaX * 32 : ev.deltaX
      deLado.alvo = swipeScroll(deLado.alvo, -dx, layout)
      lenis.scrollTo(st.start + deLado.alvo, { lerp: 0.25 })
      window.clearTimeout(fimDoLado)
      fimDoLado = window.setTimeout(() => {
        const g = deLado
        deLado = null
        if (!g || !st.isActive) return
        // o quanto o gesto pediu, não onde a câmera, que vem atrás, já chegou
        const perto = nearestPanel(cameraX(g.alvo, layout), layout)
        const para = swipeTarget(g.painel, perto, (g.de - g.alvo) * RATIO, 0, layout.vw / 2)
        if (para === g.painel) {
          curto = { gesto: g, painel: g.painel, fim: performance.now() }
          settle()
        } else goTo(para)
      }, 220)
    }

    // destinos do menu: o descanso de cada painel dentro do pin
    const tirarDestinos = paineis.map((_, i) =>
      registrarDestino(`pilares:${ids[i]}`, () => st.start + restScroll(i, layout)),
    )

    window.addEventListener('keydown', onKey)
    window.addEventListener('pointermove', onPointer, { passive: true })
    section.addEventListener('click', onClick)
    section.addEventListener('focusin', onFoco)
    window.addEventListener('resize', onResize)
    window.addEventListener('touchstart', onToque, { passive: true })
    window.addEventListener('touchend', onToque, { passive: true })
    window.addEventListener('touchcancel', onToque, { passive: true })
    section.addEventListener('wheel', onRoda, { passive: false })
    section.addEventListener('pointerdown', onPega)
    section.addEventListener('pointermove', onArrasta)
    section.addEventListener('pointerup', onSolta)
    section.addEventListener('pointercancel', onSolta)

    return () => {
      window.clearTimeout(idle)
      tirarDestinos.forEach((t) => t())
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointermove', onPointer)
      section.removeEventListener('click', onClick)
      section.removeEventListener('focusin', onFoco)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('touchstart', onToque)
      window.removeEventListener('touchend', onToque)
      window.removeEventListener('touchcancel', onToque)
      window.clearTimeout(fimDoLado)
      section.removeEventListener('wheel', onRoda)
      section.removeEventListener('pointerdown', onPega)
      section.removeEventListener('pointermove', onArrasta)
      section.removeEventListener('pointerup', onSolta)
      section.removeEventListener('pointercancel', onSolta)
      st.kill()
      arrival?.kill()
      track.style.removeProperty('transform')
      paineis.forEach((el) => {
        el.classList.remove('is-on')
        el.removeAttribute('inert')
        tocarMidia(el, false)
      })
      paper?.classList.remove('has-paper-transition')
      nosPaineis.forEach((p) => Object.values(p).forEach((limpa) => limpa(null)))
      Object.values(chegada).forEach((limpa) => limpa(null))
      inclina(null)
      section.classList.remove('is-aceso', 'has-trilho', 'is-andando', 'is-fecho-perto')
      if (header) header.inert = false
    }
  }, [sectionRef])
}
