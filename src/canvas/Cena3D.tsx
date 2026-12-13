// O lado pesado do canvas persistente (Three.js, R3F e o modelo), num
// pacote à parte: só baixa quando a primeira cena com 3D está chegando.
// Câmera ortográfica em pixels: uma unidade do mundo é um pixel da janela.

import { Component, type ReactNode, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { mudarMegafone } from '../lib/megafone'
import { Megafone } from './Megafone'
import { Totem } from './Totem'

/** Falhou o modelo ou uma arte? O site segue, com a imagem parada. */
class Seguro extends Component<{ children: ReactNode }, { caiu: boolean }> {
  state = { caiu: false }

  static getDerivedStateFromError() {
    return { caiu: true }
  }

  componentDidCatch() {
    mudarMegafone({ plano: true })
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
        gl.domElement.addEventListener('webglcontextlost', () => mudarMegafone({ plano: true }))
        gl.domElement.addEventListener('webglcontextrestored', () =>
          mudarMegafone({ plano: false }),
        )
      }}
    >
      <Totem />
      <Seguro>
        <Suspense fallback={null}>
          <Megafone />
        </Suspense>
      </Seguro>
    </Canvas>
  )
}
