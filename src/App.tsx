import { useEffect, useRef } from 'react'
import { PersistentCanvas } from './canvas/PersistentCanvas'
import { Header } from './components/Header'
import { ErrorHud } from './components/ErrorHud'
import { Loader } from './components/Loader'
import { Menu } from './components/Menu'
import { Soundtrack } from './components/Soundtrack'
import { destroyLenis, initLenis, stopLenis } from './lib/lenis'
import { Contato } from './scenes/Contato'
import { Footer } from './scenes/Footer'
import { Hero } from './scenes/Hero'
import { Manifesto } from './scenes/Manifesto'
import { Pilares } from './scenes/Pilares'
import { Sobre } from './scenes/Sobre'

export default function App() {
  // O site inteiro vive na .site: e ela que sobe como folha na
  // abertura. O Lenis nasce travado; o loader destrava no reveal.
  const siteRef = useRef<HTMLDivElement>(null)
  const mascotRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    initLenis()
    stopLenis()
    return () => destroyLenis()
  }, [])

  return (
    <>
      {import.meta.env.DEV ? <ErrorHud /> : null}
      <Loader siteRef={siteRef} />
      {/* já nasce escondida: se a classe só entrasse no efeito do loader, o
          site piscava por um quadro antes da abertura */}
      <div ref={siteRef} className="site site-waiting">
        <PersistentCanvas />
        {/* o header vem antes do conteúdo: é o primeiro destino do Tab */}
        <Header />
        <Soundtrack mascotRef={mascotRef} />
        <Menu />
        <main tabIndex={-1}>
          <Hero videoRef={mascotRef} />
          <div className="story-paper">
            <div className="story-paper-bg" aria-hidden="true" />
            <Manifesto />
            <Pilares />
          </div>
          {/* a folha da Cena 7 sobe por cima do fecho verde dos Pilares */}
          <Sobre />
          {/* no fim dela o fundo vira verde e o convite sobe */}
          <Contato>
            <Footer />
          </Contato>
        </main>
        {/* a lâmina de verde chapado dos saltos longos do menu (lib/navegar) */}
        <div className="lamina" aria-hidden="true" />
      </div>
    </>
  )
}
