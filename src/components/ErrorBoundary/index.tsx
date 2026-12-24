// Se algo explodir na árvore do React, a raiz fica vazia e entra a tela de
// falha que já mora no HTML (src/queda), a mesma de quando o pacote não
// baixa ou o JavaScript está desligado.

import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  broke: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { broke: false }

  static getDerivedStateFromError(): State {
    return { broke: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // o console.error ja esta plugado no barramento de erros
    console.error('ErrorBoundary:', error.message, info.componentStack ?? '')
    window.dispatchEvent(new Event('quebrou'))
  }

  render() {
    return this.state.broke ? null : this.props.children
  }
}
