import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Avatar from './Avatar.jsx'

export default function Review() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    const { data, error } = await supabase.rpc('pending_members')
    if (error) setError(error.message); else setRows(data)
  }
  useEffect(() => { load() }, [])

  async function decide(id, decision) {
    setError('')
    const { error } = await supabase.rpc('review_member', { target: id, decision })
    if (error) setError(error.message)
    else setRows(r => r.filter(x => x.id !== id))
  }

  return (
    <section>
      <h1>Approve members</h1>
      <p className="muted">Only approve people you know were in the set they chose.</p>
      {error && <p className="msg err">{error}</p>}
      {rows === null && !error && <p className="muted pulse">Loading…</p>}
      {rows && rows.length === 0 && <p>No one is waiting for approval.</p>}
      {rows && rows.map(r => (
        <div className="card row" key={r.id}>
          <div className="who">
            <Avatar path={r.avatar_path} name={r.full_name} size={56} />
            <div>
              <b>{r.full_name}</b>
              <div className="muted">Set of {r.set_label}{r.phone ? ' · ' + r.phone : ''}</div>
            </div>
          </div>
          <div className="actions">
            <button className="btn small" onClick={() => decide(r.id, 'approved')}>Approve</button>
            <button className="btn ghost small" onClick={() => decide(r.id, 'rejected')}>Reject</button>
          </div>
        </div>
      ))}
    </section>
  )
}
