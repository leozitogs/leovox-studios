// Entry da tela de manutenção, independente da home: é o que o visitante
// recebe, com status 503, quando o site fecha pra mexer.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import '../styles/global.css'
import { captureErrors } from '../lib/errors'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { Rebobinando } from './Rebobinando'

captureErrors()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Rebobinando />
    </ErrorBoundary>
  </StrictMode>,
)
