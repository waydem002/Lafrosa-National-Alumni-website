import { useRef, useState } from 'react'

const EMOJI = ['😀','😃','😄','😁','😆','😅','😂','🤣','🙂','😉','😊','😇','🥰','😍','🤩','😘','😋','😎','🤔','🤗','🙄','😴','😢','😭','😤','😡','🥳','🤝','👍','👎','👏','🙌','🙏','💪','🤞','✌️','👋','🤦','🤷','❤️','🧡','💛','💚','💙','💜','🖤','💯','🔥','✨','🎉','🎊','🎂','🎁','🏆','⭐','🌟','📚','🎓','🏫','⛪','🕊️','🌍','☀️','🌧️','🍽️','🍻','☕','🎶','⚽','🚗','✈️','🏠','😂','🤭','😜','🤪','😌','🥹','😬','🫡','🫶']

export default function Composer({ value, onChange, onSend, busy, placeholder, label }) {
  const [open, setOpen] = useState(false)
  const ta = useRef(null)

  function insert(emoji) {
    const el = ta.current
    const s = el?.selectionStart ?? value.length
    const e = el?.selectionEnd ?? value.length
    onChange(value.slice(0, s) + emoji + value.slice(e))
    setOpen(false)
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(s + emoji.length, s + emoji.length) })
  }

  return (
    <form className="composer" onSubmit={e => { e.preventDefault(); onSend() }} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      <div className="emojiwrap">
        <button type="button" className="emojibtn" aria-label="Add an emoji" aria-expanded={open} onClick={() => setOpen(o => !o)}>🙂</button>
        {open && (
          <div className="emojipop" role="group" aria-label="Emojis">
            {[...new Set(EMOJI)].map(e => <button type="button" key={e} onClick={() => insert(e)}>{e}</button>)}
          </div>
        )}
      </div>
      <textarea ref={ta} value={value} onChange={e => onChange(e.target.value)} rows={2} maxLength={2000} placeholder={placeholder}
        aria-label={label} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend() } }} />
      <button className="btn" disabled={busy || !value.trim()}>Send</button>
    </form>
  )
}
