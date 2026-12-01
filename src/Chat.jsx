import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import Avatar from './Avatar.jsx'
import { openChannel } from './live'
import Composer from './Composer.jsx'

export default function Chat({ room, title, subtitle, badge, profile, onPerson, onlineIds, onReport, blockedIds }) {
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const box = useRef(null)

  useEffect(() => {
    let alive = true
    setMsgs([]); setError('')
    const load = () => supabase.from('messages').select('*').eq('room', room)
      .order('created_at', { ascending: false }).limit(100)
      .then(({ data, error }) => {
        if (!alive) return
        if (error) setError(error.message); else setMsgs(data.reverse())
      })
    load()
    const stop = openChannel('room-' + room, {}, ch => ch
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room=eq.' + room },
        p => setMsgs(m => (m.some(x => x.id === p.new.id) ? m : [...m, p.new])))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' },
        p => setMsgs(m => m.filter(x => x.id !== p.old.id))), load)
    return () => { alive = false; stop() }
  }, [room])

  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [msgs])

  async function send() {
    const body = text.trim()
    if (!body || busy) return
    setBusy(true); setError('')
    const { data, error } = await supabase.from('messages').insert({ room, body, user_id: profile.id }).select().single()
    if (error) setError(error.message)
    else { setText(''); setMsgs(m => (m.some(x => x.id === data.id) ? m : [...m, data])) }
    setBusy(false)
  }

  async function remove(id) {
    const { error } = await supabase.from('messages').delete().eq('id', id)
    if (error) setError(error.message); else setMsgs(m => m.filter(x => x.id !== id))
  }

  const canDelete = m => m.user_id === profile.id || profile.role === 'admin' ||
    (profile.role === 'coordinator' && room === 'set-' + profile.set_id)
  const when = d => new Date(d).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  return (
    <section>
      <div className="panehead"><span className="rbadge">{badge}</span><div><h2>{title}</h2><small className="muted">{subtitle}</small></div></div>
      <div className="chatbox" ref={box} aria-live="polite">
        {msgs.length === 0 && !error && <p className="muted">No messages yet. Say hello.</p>}
        {msgs.filter(m => !blockedIds.has(m.user_id)).map(m => {
          const mine = m.user_id === profile.id
          const person = { id: m.user_id, name: m.author_name, avatar: m.author_avatar }
          const openChat = e => { e.preventDefault(); onPerson(person) }
          const face = <Avatar path={m.author_avatar} name={m.author_name} size={36} online={onlineIds.has(m.user_id)} />
          return (
            <div className={'msgrow' + (mine ? ' mine' : '')} key={m.id}>
              {mine ? face : <button className="namebtn" onClick={openChat} onContextMenu={openChat} aria-label={'Private chat with ' + m.author_name}>{face}</button>}
              <div className="bubble">
                <div className="meta">
                  {mine ? <b>{m.author_name}</b> : <button className="namebtn" onClick={openChat} onContextMenu={openChat}><b>{m.author_name}</b></button>}
                  {' '}<span className="muted">{when(m.created_at)}</span>
                  {!mine && <button className="link del" onClick={() => onReport({ kind: 'room', id: m.id, userId: m.user_id, name: m.author_name, preview: m.body })}>Report</button>}
                  {canDelete(m) && <button className="link del" onClick={() => remove(m.id)}>Delete</button>}
                </div>
                <div className="body">{m.body}</div>
              </div>
            </div>
          )
        })}
      </div>
      {error && <p className="msg err">{error}</p>}
      <Composer value={text} onChange={setText} onSend={send} busy={busy} placeholder={'Message ' + title + '…'} label="Message" />
    </section>
  )
}
