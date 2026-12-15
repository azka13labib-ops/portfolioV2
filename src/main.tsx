import { createRoot } from 'react-dom/client'
import '@fontsource/space-grotesk/300.css'
import '@fontsource/space-grotesk/400.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/600.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/jetbrains-mono/600.css'
import './index.css'
import App from './App'

// Note: StrictMode is intentionally off. Its double-mount cycle conflicts
// with @react-three/drei's <Html> portal in development, which can leave the
// monitor surface empty. Production is unaffected either way.
createRoot(document.getElementById('root')!).render(<App />)
