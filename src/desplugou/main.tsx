// Entry da tela sem conexão, independente da home. Fica guardada no
// navegador pelo guarda.sw.ts e por isso só usa o que ele guarda junto.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import '../styles/global.css'
import { captureErrors } from '../lib/errors'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { Desplugou } from './Desplugou'

captureErrors()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Desplugou />
    </ErrorBoundary>
  </StrictMode>,
)
