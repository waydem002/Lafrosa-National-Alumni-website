import { useEffect, useState } from 'react'

const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isMobile = () => isIOS() || /android/i.test(navigator.userAgent)

// Shows "Install app" on phones. Uses the browser's own prompt when it offers one,
// and otherwise shows short step-by-step instructions (iPhones never offer a prompt).
export default function InstallButton({ className = 'btn small lp-light' }) {
  const [evt, setEvt] = useState(window.__installPrompt || null)
  const [done, setDone] = useState(standalone())
  const [help, setHelp] = useState(false)
  useEffect(() => {
    const ready = () => setEvt(window.__installPrompt || null)
    const installed = () => setDone(true)
    window.addEventListener('installready', ready); window.addEventListener('appinstalled', installed)
    return () => { window.removeEventListener('installready', ready); window.removeEventListener('appinstalled', installed) }
  }, [])
  if (done || !(evt || isMobile())) return null

  async function click() {
    if (evt) { evt.prompt(); await evt.userChoice; window.__installPrompt = null; setEvt(null) }
    else setHelp(true)
  }
  return (
    <>
      <button className={className} onClick={click}>Install app</button>
      {help && (
        <div className="modal" onClick={() => setHelp(false)}>
          <div className="card" role="dialog" aria-modal="true" aria-label="How to install the app" onClick={e => e.stopPropagation()}>
            <h3>Install Lafrosa National on your phone</h3>
            {isIOS() ? (
              <ol className="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (the square with an arrow pointing up).</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>
            ) : (
              <ol className="steps"><li>Tap the browser menu <b>⋮</b> (top right in Chrome).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm with <b>Install</b>.</li></ol>
            )}
            <button className="btn" onClick={() => setHelp(false)} autoFocus>Got it</button>
          </div>
        </div>
      )}
    </>
  )
}
