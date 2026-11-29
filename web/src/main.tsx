import '@fontsource-variable/inter'
import './styles/tokens.css'
import './styles/global.css'
import './styles/auth.css'
import './styles/marketplace.css'
import './styles/landing.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { registerOfflineSupport } from './features/offline/registerServiceWorker'
import { SessionProvider } from './features/session/SessionProvider'

registerOfflineSupport()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <App />
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
