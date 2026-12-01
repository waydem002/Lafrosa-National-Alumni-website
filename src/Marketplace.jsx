import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { shrink } from './avatar'
import SignedImg from './SignedImg.jsx'
import { toast } from './toast'

const CATS = ['Products', 'Services', 'Jobs', 'Property', 'Other']
const daysLeft = e => Math.max(0, Math.ceil((new Date(e) - Date.now()) / 86400000))
const posted = d => new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short' })

export default function Marketplace({ me, blocks, onMessage, onReport }) {
  const [rows, setRows] = useState(null)
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [mine, setMine] = useState(false)
  const [editing, setEditing] = useState(null) // null | {} (new) | listing
  const [busy, setBusy] = useState(false)
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')

  async function load() {
    const { data, error } = await supabase.from('listings').select('*').order('created_at', { ascending: false }).limit(200)
    if (error) setError(error.message); else setRows(data)
  }
  useEffect(() => { load() }, [])

  const shown = useMemo(() => (rows || []).filter(l => {
    if (mine) return l.seller_id === me.id && l.status !== 'removed'
    const live = l.status === 'active' && new Date(l.expires_at) > Date.now() && !blocks.blockedIds.has(l.seller_id)
    const text = (l.title + ' ' + l.description).toLowerCase()
    return live && (cat === 'All' || l.category === cat) && (!q.trim() || text.includes(q.trim().toLowerCase()))
  }), [rows, cat, q, mine, blocks.blockedIds, me.id])

  async function save(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    setBusy(true); setError('')
    let newPath = null
    try {
      const row = { title: f.get('title').trim(), category: f.get('category'), price: f.get('price').trim(), description: f.get('description').trim(), contact: f.get('contact').trim() }
      const file = f.get('photo')
      if (file && file.size) {
        const blob = await shrink(file, 1000)
        newPath = `${me.id}/${Date.now()}.jpg`
        const up = await supabase.storage.from('listings').upload(newPath, blob, { contentType: 'image/jpeg' })
        if (up.error) throw up.error
        row.image_path = newPath
      }
      const res = editing.id ? await supabase.from('listings').update(row).eq('id', editing.id) : await supabase.from('listings').insert(row)
      if (res.error) throw res.error
      if (editing.id && newPath && editing.image_path) await supabase.storage.from('listings').remove([editing.image_path])
      toast(editing.id ? 'Listing updated' : 'Listing posted'); setEditing(null); load()
    } catch (err) {
      if (newPath) await supabase.storage.from('listings').remove([newPath])
      setError(err.message)
    }
    setBusy(false)
  }
  async function act(fn, done) { setError(''); const { error } = await fn(); if (error) setError(error.message); else { toast(done); load() } }
  const markSold = l => act(() => supabase.from('listings').update({ status: 'sold' }).eq('id', l.id), 'Marked as sold')
  const renew = l => act(() => supabase.rpc('renew_listing', { p_id: l.id }), 'Renewed for 30 days')
  async function remove(l) {
    if (!window.confirm('Remove this listing?')) return
    const { error } = await supabase.from('listings').delete().eq('id', l.id)
    if (error) { setError(error.message); return }
    if (l.image_path) await supabase.storage.from('listings').remove([l.image_path])
    toast('Listing removed'); load()
  }

  return (
    <section>
      <div className="sechead"><h1 style={{ margin: 0 }}>Marketplace</h1><button className="btn" onClick={() => setEditing({})}>Post a listing</button></div>
      <p className="muted">Buy, sell and advertise within the Lafrosa family. Deals are between members. The association is not responsible for transactions, so meet in safe places and be careful with payments.</p>
      {error && <p className="msg err">{error}</p>}

      {editing && (
        <form key={editing.id || 'new'} className="card fld" onSubmit={save}>
          <h3>{editing.id ? 'Edit your listing' : 'Post a listing'}</h3>
          <label htmlFor="lt">What are you offering?</label><input id="lt" name="title" required maxLength={120} defaultValue={editing.title || ''} />
          <div className="two">
            <div><label htmlFor="lc">Category</label><select id="lc" name="category" defaultValue={editing.category || 'Products'}>{CATS.map(c => <option key={c}>{c}</option>)}</select></div>
            <div><label htmlFor="lp">Price (for example ₦25,000 or Negotiable)</label><input id="lp" name="price" maxLength={60} defaultValue={editing.price || ''} /></div>
          </div>
          <label htmlFor="ld">Details</label><textarea id="ld" name="description" rows={4} maxLength={2000} defaultValue={editing.description || ''} />
          <label htmlFor="lk">Contact line (optional, shown to members; leave empty to be reached by private message only)</label>
          <input id="lk" name="contact" maxLength={120} defaultValue={editing.contact || ''} />
          <label htmlFor="lf">Photo (optional){editing.image_path ? ' — leave empty to keep the current one' : ''}</label>
          <input id="lf" name="photo" type="file" accept="image/*" />
          <div className="actions"><button className="btn" disabled={busy}>{busy ? 'Saving…' : editing.id ? 'Save changes' : 'Post listing'}</button><button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button></div>
        </form>
      )}

      <div className="mk-tools">
        <div className="chipsrow" role="group" aria-label="Categories">
          {['All', ...CATS].map(c => <button key={c} className="chip" aria-pressed={!mine && cat === c} onClick={() => { setMine(false); setCat(c) }}>{c}</button>)}
          <button className="chip" aria-pressed={mine} onClick={() => setMine(m => !m)}>My listings</button>
        </div>
        {!mine && <input type="search" placeholder="Search listings" value={q} onChange={e => setQ(e.target.value)} aria-label="Search listings" />}
      </div>

      {rows === null && !error && <p className="muted pulse">Loading…</p>}
      {rows && shown.length === 0 && <p className="muted">{mine ? 'You have no listings yet.' : 'No listings here yet. Be the first to post one.'}</p>}
      <div className="mk-grid">
        {shown.map(l => {
          const own = l.seller_id === me.id
          const live = l.status === 'active' && new Date(l.expires_at) > Date.now()
          return (
            <article className="card mk-card" key={l.id}>
              <button className="mk-open" onClick={() => setDetail(l)} aria-label={'Open ' + l.title}>
                {l.image_path ? <SignedImg bucket="listings" path={l.image_path} alt="" className="mk-img" /> : <div className="mk-img none">{l.category}</div>}
              </button>
              <div className="mk-body">
                <span className="tag">{l.category}</span>
                {own && <span className={'pill ' + (l.status === 'sold' ? '' : live ? 'ok' : 'mid')}>{l.status === 'sold' ? 'Sold' : live ? `${daysLeft(l.expires_at)} days left` : 'Expired'}</span>}
                <h3><button className="cardlink" onClick={() => setDetail(l)}>{l.title}</button></h3>
                {l.price && <p className="mk-price">{l.price}</p>}
                {l.description && <p className="muted small-text prewrap">{l.description.length > 160 ? l.description.slice(0, 160).trimEnd() + '…' : l.description}</p>}
                <p className="muted small-text">{l.seller_name} · Set {l.seller_set} · {posted(l.created_at)}</p>
                {l.contact && <p className="small-text"><b>Contact:</b> {l.contact}</p>}
                <button className="link mk-more" onClick={() => setDetail(l)}>View details</button>
                <div className="mk-actions">
                  {own ? (
                    <>
                      <button className="btn ghost small" onClick={() => setEditing(l)}>Edit</button>
                      {l.status === 'active' && <button className="btn ghost small" onClick={() => markSold(l)}>Mark as sold</button>}
                      {l.status === 'active' && <button className="btn ghost small" onClick={() => renew(l)}>Renew 30 days</button>}
                      <button className="link" onClick={() => remove(l)}>Remove</button>
                    </>
                  ) : (
                    <>
                      <button className="btn small" onClick={() => onMessage({ id: l.seller_id, name: l.seller_name, avatar: null })}>Message seller</button>
                      <button className="link" onClick={() => onReport({ kind: 'listing', id: l.id, userId: l.seller_id, name: l.seller_name, preview: l.title })}>Report</button>
                    </>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {detail && (
        <Detail l={detail} me={me} onClose={() => setDetail(null)}
          onEdit={l => { setDetail(null); setEditing(l); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
          onSold={l => { setDetail(null); markSold(l) }} onRenew={l => { setDetail(null); renew(l) }} onRemove={l => { setDetail(null); remove(l) }}
          onMessage={p => { setDetail(null); onMessage(p) }} onReport={r => { setDetail(null); onReport(r) }} />
      )}
    </section>
  )
}

function Detail({ l, me, onClose, onEdit, onSold, onRenew, onRemove, onMessage, onReport }) {
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  const own = l.seller_id === me.id
  const live = l.status === 'active' && new Date(l.expires_at) > Date.now()
  return (
    <div className="modal" onClick={onClose}>
      <div className="card detail" role="dialog" aria-modal="true" aria-label={l.title} onClick={e => e.stopPropagation()}>
        {l.image_path && <SignedImg bucket="listings" path={l.image_path} alt={l.title} className="dt-img" />}
        <div className="dt-body">
          <div><span className="tag">{l.category}</span> {own && <span className={'pill ' + (l.status === 'sold' ? '' : live ? 'ok' : 'mid')}>{l.status === 'sold' ? 'Sold' : live ? `${daysLeft(l.expires_at)} days left` : 'Expired'}</span>}</div>
          <h2>{l.title}</h2>
          {l.price && <p className="mk-price big">{l.price}</p>}
          {l.description ? <p className="prewrap">{l.description}</p> : <p className="muted">No further details were given.</p>}
          <p className="muted small-text"><b>{l.seller_name}</b> · Set {l.seller_set} · Posted {new Date(l.created_at).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          {l.contact && <p><b>Contact:</b> {l.contact}</p>}
          <div className="mk-actions">
            {own ? (
              <>
                <button className="btn small" onClick={() => onEdit(l)}>Edit</button>
                {l.status === 'active' && <button className="btn ghost small" onClick={() => onSold(l)}>Mark as sold</button>}
                {l.status === 'active' && <button className="btn ghost small" onClick={() => onRenew(l)}>Renew 30 days</button>}
                <button className="link" onClick={() => onRemove(l)}>Remove</button>
              </>
            ) : (
              <>
                <button className="btn small" onClick={() => onMessage({ id: l.seller_id, name: l.seller_name, avatar: null })}>Message seller</button>
                <button className="link" onClick={() => onReport({ kind: 'listing', id: l.id, userId: l.seller_id, name: l.seller_name, preview: l.title })}>Report</button>
              </>
            )}
            <button className="btn ghost small" onClick={onClose} autoFocus>Close</button>
          </div>
        </div>
      </div>
    </div>
  )
}
