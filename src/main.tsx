import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { AuthGate } from './auth/AuthGate'
import { StaffHome } from './screens/StaffHome'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthGate board={<App />} staff={<StaffHome />} />
  </StrictMode>,
)
