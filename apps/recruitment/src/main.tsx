import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { purgeExpiredDrafts } from './lib/applicationDraft'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'

purgeExpiredDrafts()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
