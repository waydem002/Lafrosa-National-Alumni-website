import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

class Boundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e) { console.error(e) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="wrap" style={{ padding: '60px 20px', textAlign: 'center' }}>
        <h1>Something went wrong</h1>
        <p className="muted">Please reload the page. If it keeps happening, tell the association admins.</p>
        <button className="btn" onClick={() => location.reload()}>Reload</button>
      </div>
    )
  }
}

// keep the browser's "install" offer, if it makes one, so the Install button can use it later
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__installPrompt = e; window.dispatchEvent(new Event('installready')) })

createRoot(document.getElementById('root')).render(<Boundary><App /></Boundary>)

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(error => console.error('Service worker registration failed:', error)))
