import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import {PaymentReturnScreen} from './features/auth/PaymentReturnScreen'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {window.location.pathname.replace(/\/$/,'')==='/pagamento/retorno'?<PaymentReturnScreen/>:<App/>}
  </StrictMode>,
)
