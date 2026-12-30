import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AuthGate } from './auth/AuthGate'
import { CheckInScreen } from './screens/CheckInScreen'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthGate board={<App />} staff={<CheckInScreen />} />
  </StrictMode>,
)
