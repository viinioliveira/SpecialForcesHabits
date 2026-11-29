import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.tsx'
import { seedIfEmpty } from './db/db'

void seedIfEmpty()
// Pede ao Safari para não apagar os dados locais por falta de espaço.
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
