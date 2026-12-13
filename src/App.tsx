import { useEffect, useRef } from 'react'
import { PersistentCanvas } from './canvas/PersistentCanvas'
import { Header } from './components/Header'
import { ErrorHud } from './components/ErrorHud'
import { Loader } from './components/Loader'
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

  useEffect(() => {
    initLenis()
    stopLenis()
    return () => destroyLenis()
  }, [])

  return (
    <>
      {import.meta.env.DEV ? <ErrorHud /> : null}
      <Loader siteRef={siteRef} />
      <div ref={siteRef} className="site">
        <PersistentCanvas />
        {/* o header vem antes do conteúdo: é o primeiro destino do Tab */}
        <Header />
        <main>
          <Hero />
          <div className="story-paper">
            <div className="story-paper-bg" aria-hidden="true" />
            <Manifesto />
            <Pilares />
          </div>
          {/* a folha da Cena 7 sobe por cima do fecho verde dos Pilares */}
          <Sobre />
          {/* e depois sobe de novo, revelando o cartaz do megafone atrás dela */}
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
