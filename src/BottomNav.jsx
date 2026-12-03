import { useState } from 'react'

const ICON = {
  home: <path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />,
  chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  market: <><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></>,
  books: <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>,
  more: <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>,
}
const MAIN = [['home', 'Home'], ['chat', 'Chat'], ['market', 'Market'], ['books', 'Books']]

// App-style bottom bar for phones. Everything else lives under "More".
export default function BottomNav({ tabs, tab, setTab, chatDot }) {
  const [more, setMore] = useState(false)
  const keys = MAIN.map(m => m[0])
  const rest = tabs.filter(([k]) => !keys.includes(k))
  const inMore = rest.some(([k]) => k === tab)
  const Icon = ({ k }) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICON[k]}</svg>
  return (
    <>
      <nav className="bnav" aria-label="Main sections">
        {MAIN.filter(([k]) => tabs.some(t => t[0] === k)).map(([k, l]) => (
          <button key={k} aria-current={tab === k} onClick={() => setTab(k)}><Icon k={k} /><span>{l}</span>{k === 'chat' && chatDot && <i className="bdot" />}</button>
        ))}
        <button aria-current={inMore} onClick={() => setMore(true)}><Icon k="more" /><span>More</span></button>
      </nav>
      {more && (
        <div className="modal sheet" onClick={() => setMore(false)}>
          <div className="card sheetbox" role="dialog" aria-modal="true" aria-label="More sections" onClick={e => e.stopPropagation()}>
            <h3>More</h3>
            <div className="sheetgrid">{rest.map(([k, l]) => <button key={k} className="sheetitem" onClick={() => { setTab(k); setMore(false) }}>{l}</button>)}</div>
          </div>
        </div>
      )}
    </>
  )
}
