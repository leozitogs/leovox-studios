// Isola um pedaço que pode falhar sozinho (um modelo 3D, um pacote que não
// baixou) e deixa o resto do site de pé. Quem usa decide o plano B.

import { Component, type ReactNode } from 'react'

interface Props {
  readonly children: ReactNode
  readonly aoCair: () => void
}

export class Seguro extends Component<Props, { caiu: boolean }> {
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
