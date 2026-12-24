import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens.css'
import './styles/global.css'
import { captureErrors } from './lib/errors'
import { ligaGuarda } from './lib/guarda'
import { ErrorBoundary } from './components/ErrorBoundary'
import { installHarness } from './harness/runtime'
import App from './App'

// a captura entra antes de tudo: erro de boot tambem e explicitado
captureErrors()
installHarness()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)

ligaGuarda()
