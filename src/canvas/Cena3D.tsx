// O lado pesado do canvas persistente (Three.js, R3F e o modelo), num
// pacote à parte: só baixa quando a primeira cena com 3D está chegando.
// Hoje são dois objetos: a TV do retrato (Sobre) e o megafone (Contato).
// Câmera ortográfica em pixels: uma unidade do mundo é um pixel da janela.

import { Component, type ReactNode, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { mudarMegafone } from '../lib/megafone'
import { mudarTv } from '../lib/tv'
import { Megafone } from './Megafone'
import { Totem } from './Totem'
import { Tv } from './Tv'

const plano = (sim: boolean) => {
  mudarMegafone({ plano: sim })
  mudarTv({ plano: sim })
}

/** Falhou o modelo ou uma arte? O site segue, com a imagem parada. Cada
 *  objeto tem o seu: a falha de um não derruba o outro. */
class Seguro extends Component<{ children: ReactNode; aoCair: () => void }, { caiu: boolean }> {
  state = { caiu: false }

  static getDerivedStateFromError() {
    return { caiu: true }
  }

  componentDidCatch() {
    this.props.aoCair()
  }

  render() {
    return this.state.caiu ? null : this.props.children
  }
}

export default function Cena3D({ ativo }: { ativo: boolean }) {
  return (
    <Canvas
      flat
      orthographic
      dpr={[1, 2]}
      frameloop={ativo ? 'always' : 'never'}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 0, 6000], near: 10, far: 14000, zoom: 1 }}
      onCreated={({ gl }) => {
        // a GPU caiu (troca de placa, aba dormindo): imagem até ela voltar
        gl.domElement.addEventListener('webglcontextlost', () => plano(true))
        gl.domElement.addEventListener('webglcontextrestored', () => plano(false))
      }}
    >
      <Totem />
      <Seguro aoCair={() => mudarMegafone({ plano: true })}>
        <Suspense fallback={null}>
          <Megafone />
        </Suspense>
      </Seguro>
      <Seguro aoCair={() => mudarTv({ plano: true })}>
        <Suspense fallback={null}>
          <Tv />
        </Suspense>
      </Seguro>
    </Canvas>
  )
}
