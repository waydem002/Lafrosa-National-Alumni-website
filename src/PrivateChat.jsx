import { useEffect, useRef, useState } from 'react'
import Avatar from './Avatar.jsx'
import Composer from './Composer.jsx'

export default function PrivateChat({ me, person, online, dm, onReport, onBlock }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const box = useRef(null)
  const thread = dm.thread(person.id)
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [thread.length, person.id])
  const when = d => new Date(d).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  async function send() {
    const body = text.trim()
    if (!body || busy) return
    setBusy(true); setError('')
    const err = await dm.send(person.id, body)
    if (err) setError(err); else setText('')
    setBusy(false)
  }

  return (
    <section>
      <div className="panehead">
        <Avatar path={person.avatar} name={person.name} size={44} online={online} />
        <div><h2>{person.name}</h2><small className="muted">{online ? 'Available' : 'Away'} · private, only you two can read this</small></div>
        <button className="link" style={{ marginLeft: 'auto' }} onClick={() => onBlock(person)}>Block</button>
      </div>
      <div className="chatbox" ref={box} aria-live="polite">
        {thread.length === 0 && <p className="muted">No messages yet. Say hello.</p>}
        {thread.map(m => (
          <div className={'msgrow' + (m.sender_id === me.id ? ' mine' : '')} key={m.id}>
            <div className="bubble">
              <div className="meta"><span className="muted">{when(m.created_at)}</span>
                {m.sender_id === me.id && <button className="link del" onClick={() => dm.remove(m.id)}>Delete</button>}
                {m.sender_id !== me.id && <button className="link del" onClick={() => onReport({ kind: 'dm', id: m.id, userId: m.sender_id, name: person.name, preview: m.body })}>Report</button>}
              </div>
              <div className="body">{m.body}</div>
            </div>
          </div>
        ))}
      </div>
      {error && <p className="msg err">{error}</p>}
      <Composer value={text} onChange={setText} onSend={send} busy={busy} placeholder={'Message ' + person.name + '…'} label="Private message" />
    </section>
  )
}
