import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const REASONS = [['abuse', 'Abusive, threatening or hateful'], ['inappropriate', 'Inappropriate or offensive'], ['spam', 'Spam or unwanted advertising'], ['other', 'Something else']]

export default function ReportDialog({ target, blocks, onClose }) {
  const [reason, setReason] = useState('abuse')
  const [details, setDetails] = useState('')
  const [alsoBlock, setAlsoBlock] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError('')
    const { error } = await supabase.rpc('report_message', { p_kind: target.kind, p_id: target.id, p_reason: reason, p_details: details })
    if (error) { setError(error.code === '23505' ? 'You have already reported this message.' : error.message); setBusy(false); return }
    if (alsoBlock) await blocks.block(target.userId, target.name)
    setDone(true); setBusy(false)
  }

  return (
    <div className="modal" onClick={onClose}>
      <div className="card" role="dialog" aria-modal="true" aria-label="Report a message" onClick={e => e.stopPropagation()}>
        {done ? (
          <>
            <h3>Thank you</h3>
            <p>Your report has been sent to the association’s admins. They will review it.</p>
            <button className="btn" onClick={onClose} autoFocus>Close</button>
          </>
        ) : (
          <form className="fld" onSubmit={submit}>
            <h3>Report this message</h3>
            <p className="muted">From {target.name}:</p>
            <div className="quote">{target.preview}</div>
            {target.kind === 'dm' && <p className="muted small-text">This was a private message. Reporting it shares the message with the admins.</p>}
            <label htmlFor="rr" style={{ marginTop: 12 }}>What is the problem?</label>
            <select id="rr" value={reason} onChange={e => setReason(e.target.value)}>{REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <label htmlFor="rd">More details (optional)</label>
            <textarea id="rd" rows={3} maxLength={500} value={details} onChange={e => setDetails(e.target.value)} />
            <label style={{ fontWeight: 400, marginBottom: 14 }}><input type="checkbox" checked={alsoBlock} onChange={e => setAlsoBlock(e.target.checked)} style={{ width: 'auto', margin: '0 8px 0 0' }} />Also block {target.name}</label>
            {error && <p className="msg err">{error}</p>}
            <div className="actions"><button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button><button type="button" className="btn ghost" onClick={onClose}>Cancel</button></div>
          </form>
        )}
      </div>
    </div>
  )
}
