import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const WHY = { abuse: 'Abusive or threatening', inappropriate: 'Inappropriate', spam: 'Spam', other: 'Other' }
const when = d => new Date(d).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function Moderation({ me }) {
  const canSuspend = ['admin', 'executive'].includes(me.role)
  const [rows, setRows] = useState(null)
  const [showDone, setShowDone] = useState(false)
  const [barred, setBarred] = useState([])
  const [error, setError] = useState('')

  async function load() {
    setError('')
    let q = supabase.from('message_reports').select('*').order('created_at', { ascending: false }).limit(100)
    if (!showDone) q = q.eq('status', 'open')
    const { data, error } = await q
    if (error) setError(error.message); else setRows(data)
    if (canSuspend) {
      const r = await supabase.from('profiles').select('id, full_name, set_id, sets(label)').eq('status', 'rejected').order('full_name')
      if (!r.error) setBarred(r.data)
    }
  }
  useEffect(() => { load() }, [showDone])

  const resolve = async r => {
    const { error } = await supabase.from('message_reports').update({ status: 'resolved', resolved_by: me.id, resolved_at: new Date().toISOString() }).eq('id', r.id)
    if (error) setError(error.message); else load()
  }
  async function deleteMessage(r) {
    if (!window.confirm('Delete this message for everyone?')) return
    const { error } = await supabase.from('messages').delete().eq('id', r.message_id)
    if (error) { setError(error.message); return }
    await resolve(r)
  }
  async function removeListing(r) {
    if (!window.confirm('Remove this listing from the marketplace?')) return
    const { error } = await supabase.from('listings').update({ status: 'removed' }).eq('id', r.message_id)
    if (error) { setError(error.message); return }
    await resolve(r)
  }
  async function setStatus(id, decision, text) {
    if (!window.confirm(text)) return
    const { error } = await supabase.rpc('review_member', { target: id, decision })
    if (error) setError(error.message); else load()
  }

  return (
    <section>
      <h1>Moderation</h1>
      <p className="muted">Messages members have reported. {me.role === 'coordinator' ? 'You see reports from your own set’s room.' : 'You see all reports.'}</p>
      {error && <p className="msg err">{error}</p>}
      <label className="muted"><input type="checkbox" checked={showDone} onChange={e => setShowDone(e.target.checked)} style={{ marginRight: 8 }} />Show resolved reports</label>
      {rows === null && !error && <p className="muted pulse">Loading…</p>}
      {rows && rows.length === 0 && <p>No reports waiting.</p>}
      {rows && rows.map(r => (
        <div className="card" key={r.id} style={{ marginTop: 16 }}>
          <p style={{ margin: 0 }}><b>{WHY[r.reason]}</b> · {r.kind === 'dm' ? 'Private message' : r.kind === 'listing' ? 'Marketplace listing' : r.room === 'general' ? 'General room' : 'Set room'} · {when(r.created_at)} {r.status === 'resolved' && <span className="pill ok">Resolved</span>}</p>
          <p className="muted">Reported by {r.reporter_name}. Message from <b>{r.reported_name}</b>:</p>
          <div className="quote">{r.body_snapshot}</div>
          {r.details && <p className="muted">Reporter’s note: {r.details}</p>}
          {r.status === 'open' && (
            <div className="actions" style={{ marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn small" onClick={() => resolve(r)}>Mark resolved</button>
              {r.kind === 'room' && ['admin', 'coordinator'].includes(me.role) && <button className="btn ghost small" onClick={() => deleteMessage(r)}>Delete message</button>}
              {r.kind === 'listing' && canSuspend && <button className="btn ghost small" onClick={() => removeListing(r)}>Remove listing</button>}
              {canSuspend && <button className="btn ghost small" onClick={() => setStatus(r.reported_user_id, 'rejected', 'Suspend ' + r.reported_name + '? They will lose access until restored.')}>Suspend member</button>}
            </div>
          )}
        </div>
      ))}

      {canSuspend && (
        <>
          <h2>Suspended or declined members</h2>
          {barred.length === 0 ? <p className="muted">No one.</p> : (
            <div className="scroll"><table><thead><tr><th>Name</th><th>Set</th><th></th></tr></thead>
              <tbody>{barred.map(b => <tr key={b.id}><td>{b.full_name}</td><td>{b.sets?.label}</td>
                <td><button className="link" onClick={() => setStatus(b.id, 'approved', 'Restore ' + b.full_name + '’s access?')}>Restore</button></td></tr>)}</tbody></table></div>
          )}
        </>
      )}
    </section>
  )
}
