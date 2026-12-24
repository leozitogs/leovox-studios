// Abertura · LVX vira LEOVOX e a tela oficial sobe como folha.
// Este componente e so a view: o progresso real vive em
// useLoadProgress e a coreografia em useLoaderChoreography.

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { SoltaOSom } from '../../som/SoltaOSom'
import { LeovoxMark, LvxMark } from './marks'
import { useLoadProgress } from './useLoadProgress'
import { useLoaderChoreography } from './useLoaderChoreography'
import './loader.css'

interface LoaderProps {
  siteRef: RefObject<HTMLDivElement | null>
}

export function Loader({ siteRef }: LoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const lvxRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLSpanElement>(null)
  const leoRef = useRef<HTMLDivElement>(null)
  const [gone, setGone] = useState(false)
  // a cena da música, entre o load e a subida do site
  const [segue, setSegue] = useState<{ sobe: () => void; prepara?: () => void } | null>(null)
  const [somAcabou, setSomAcabou] = useState(false)
  const fechaSom = useCallback(() => {
    setSomAcabou(true)
    // a pergunta sai da tela: o teclado e o leitor seguem no filme
    document.querySelector<HTMLElement>('.site main')?.focus({ preventScroll: true })
  }, [])

  const progressRef = useLoadProgress()

  // pagina travada enquanto a abertura roda
  useEffect(() => {
    document.documentElement.classList.add('is-loading')
    return () => document.documentElement.classList.remove('is-loading')
  }, [])

  useLoaderChoreography({
    rootRef,
    lvxRef,
    coverRef,
    leoRef,
    siteRef,
    progressRef,
    aoCarregar: (sobe, prepara) => {
      // o harness dos testes entra direto no site
      if (window.__LEOVOX_HARNESS__) sobe()
      else setSegue({ sobe, prepara })
    },
    onDone: () => setGone(true),
  })

  return (
    <>
      {gone ? null : (
        <div
          ref={rootRef}
          className="loader"
          role={segue ? undefined : 'status'}
          aria-label={segue ? undefined : 'Carregando Leovox Studios'}
        >
          <div className="ld-stage">
            <div ref={lvxRef} className="ld-lvx">
              <LvxMark />
              <span ref={coverRef} className="ld-wipe" aria-hidden="true" />
            </div>
            <div ref={leoRef} className="ld-leo">
              <LeovoxMark />
            </div>
          </div>
        </div>
      )}
      {segue && !somAcabou ? (
        <SoltaOSom
          marcaRef={leoRef}
          segue={segue.sobe}
          prepara={segue.prepara}
          assentou={gone}
          aoFim={fechaSom}
        />
      ) : null}
    </>
  )
}
