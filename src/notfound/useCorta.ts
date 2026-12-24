// O motor da 404. A entrada é CSS puro, disparada por `is-pronta`; aqui
// vivem só a mola que abre a folha (--a), o cursor (--px e --py), o
// chamado da fita e a volta pro site.

import { useEffect, type RefObject } from 'react'
import { alvoDaFolha, anguloDoApoio, passoDaMola, type Mola } from './corte'

/** Quando a lâmina acaba de passar e quando a fita bate (ms). Os mesmos
 *  tempos estão nos atrasos do notfound.css. */
const T_CORTE = 1000
const T_FITA = 2200
const T_CHAMADO = 3200
/** Emenda: a folha fecha, a câmera entra na tinta, a home assume. */
const T_FECHA = 640
const T_MERGULHO = 620
/** Cursor parado por tanto tempo faz a próxima mexida repetir o chamado. */
const T_PARADO = 4000

export function useCorta(
  rootRef: RefObject<HTMLElement | null>,
  fitaRef: RefObject<HTMLAnchorElement | null>,
) {
  useEffect(() => {
    const root = rootRef.current
    const fita = fitaRef.current
    if (!root || !fita) return
    const abort = new AbortController()
    const { signal } = abort

    // vale também pra cena parada, por isso vem antes da saída
    const deita = () => {
      const graus = anguloDoApoio(window.innerWidth, window.innerHeight)
      root.style.setProperty('--apoio', `${graus.toFixed(2)}deg`)
    }
    deita()
    window.addEventListener('resize', deita, { signal })

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => abort.abort()

    const timers = new Set<number>()
    const depois = (ms: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
    }

    let folha: Mola = { x: 0, v: 0 }
    let px: Mola = { x: 0, v: 0 }
    let py: Mola = { x: 0, v: 0 }
    const cursor = { x: 0, y: 0, proximidade: 0 }
    const estado = { cortada: false, emendando: false, naFita: false }
    let quadro = 0
    let antes = 0
    let ultimaMexida = performance.now()

    const desenha = () => {
      root.style.setProperty('--a', folha.x.toFixed(4))
      root.style.setProperty('--px', px.x.toFixed(4))
      root.style.setProperty('--py', py.x.toFixed(4))
    }

    const passo = (agora: number) => {
      const dt = antes ? (agora - antes) / 1000 : 1 / 60
      antes = agora
      const alvo = alvoDaFolha({ ...estado, proximidade: cursor.proximidade })
      const [rigidez, atrito] = estado.emendando ? [260, 26] : [150, 13]
      folha = passoDaMola(folha, alvo, dt, rigidez, atrito)
      const solto = estado.cortada && !estado.emendando ? 1 : 0
      px = passoDaMola(px, cursor.x * solto, dt, 60, 13)
      py = passoDaMola(py, cursor.y * solto, dt, 60, 13)
      desenha()
      const parado =
        Math.abs(folha.x - alvo) + Math.abs(folha.v) < 0.002 &&
        Math.abs(px.x - cursor.x * solto) + Math.abs(px.v) < 0.002 &&
        Math.abs(py.x - cursor.y * solto) + Math.abs(py.v) < 0.002
      if (parado) {
        quadro = 0
        antes = 0
        return
      }
      quadro = requestAnimationFrame(passo)
    }
    const acorda = () => {
      if (!quadro) quadro = requestAnimationFrame(passo)
    }

    // três puxões e descanso: a fita chama, não fica piscando pra sempre
    const chama = () => {
      if (estado.emendando) return
      root.classList.remove('is-chamando')
      void root.offsetWidth
      root.classList.add('is-chamando')
    }
    // enquanto a fita não bateu ela é invisível: o Tab não pode cair nela
    fita.inert = true
    const comeca = () => {
      if (signal.aborted) return
      root.classList.add('is-pronta')
      depois(T_CORTE, () => {
        estado.cortada = true
        root.classList.add('is-cortada')
        acorda()
      })
      depois(T_FITA, () => {
        fita.inert = false
        // a fita gruda e dá um puxão nas duas metades
        folha = { x: folha.x, v: folha.v - 3.2 }
        acorda()
      })
      depois(T_CHAMADO, chama)
    }
    // a tinta do CORTA! só entra com a fonte certa, sem troca à vista
    const fonte = document.fonts.load('100px "Extenda 40"', 'CORTA!').catch(() => undefined)
    const limite = new Promise((ok) => depois(1500, () => ok(undefined)))
    void Promise.race([fonte, limite]).then(comeca)

    window.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return
        cursor.x = (e.clientX / window.innerWidth) * 2 - 1
        cursor.y = (e.clientY / window.innerHeight) * 2 - 1
        // o rasgo desce da direita pra esquerda, por volta do meio
        const rasgo = window.innerHeight * (0.52 - 0.09 * cursor.x)
        cursor.proximidade = 1 - Math.abs(e.clientY - rasgo) / (window.innerHeight * 0.4)
        const agora = performance.now()
        if (estado.cortada && agora - ultimaMexida > T_PARADO) chama()
        ultimaMexida = agora
        acorda()
      },
      { signal, passive: true },
    )
    document.documentElement.addEventListener(
      'pointerleave',
      () => {
        cursor.x = 0
        cursor.y = 0
        cursor.proximidade = 0
        acorda()
      },
      { signal },
    )
    // bater na folha faz as metades pularem
    root.addEventListener(
      'pointerdown',
      (e) => {
        if (!estado.cortada || estado.emendando || fita.contains(e.target as Node)) return
        folha = { x: folha.x, v: folha.v + 5 }
        acorda()
      },
      { signal },
    )

    const naFita = (liga: boolean) => () => {
      estado.naFita = liga
      acorda()
    }
    fita.addEventListener('pointerenter', naFita(true), { signal })
    fita.addEventListener('pointerleave', naFita(false), { signal })
    fita.addEventListener('focus', naFita(true), { signal })
    fita.addEventListener('blur', naFita(false), { signal })

    fita.addEventListener(
      'click',
      (e) => {
        // abrir em outra aba continua funcionando
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        if (estado.emendando) return
        estado.emendando = true
        root.classList.remove('is-chamando')
        root.classList.add('is-emendando')
        acorda()
        depois(T_FECHA, () => root.classList.add('is-mergulho'))
        depois(T_FECHA + T_MERGULHO, () => window.location.assign(fita.href))
      },
      { signal },
    )

    // voltar pelo navegador devolve a página congelada no preto
    window.addEventListener(
      'pageshow',
      (e) => {
        if (!e.persisted) return
        estado.emendando = false
        estado.naFita = false
        root.classList.remove('is-emendando', 'is-mergulho')
        acorda()
      },
      { signal },
    )

    return () => {
      abort.abort()
      fita.inert = false
      cancelAnimationFrame(quadro)
      timers.forEach((id) => window.clearTimeout(id))
      root.classList.remove('is-pronta', 'is-cortada', 'is-chamando', 'is-emendando', 'is-mergulho')
      for (const nome of ['--a', '--px', '--py']) root.style.removeProperty(nome)
    }
  }, [rootRef, fitaRef])
}
