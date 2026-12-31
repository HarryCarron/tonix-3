import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AUDIO_ENGINE_SOURCE, AudioEngine } from './utils/workspace/audio-engine'
import { patientLoad } from './utils/workspace/patient-load'

patientLoad.setSource(AUDIO_ENGINE_SOURCE, new AudioEngine())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
