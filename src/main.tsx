import { createRoot } from 'react-dom/client'
import './styles.css'
import Isle3D from './Isle3D'

createRoot(document.getElementById('root')!, {
  onUncaughtError(error) {
    console.error(error)
    window.dispatchEvent(new Event('island-load-error'))
  },
}).render(<Isle3D />)
