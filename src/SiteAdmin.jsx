import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { uploadSitePhoto } from './avatar'

const date = d => new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
const PHOTO_CATS = ['Dinners & Socials', 'Meetings & Conventions', 'Guests & Dignitaries', 'Other']

export default function SiteAdmin({ profile }) {
  const isAdmin = profile.role === 'admin'
  const [news, setNews] = useState([])
  const [events, setEvents] = useState([])
  const [photos, setPhotos] = useState([])
  const [execs, setExecs] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  async function load() {
    const [n, v, g, x] = await Promise.all([
      supabase.from('news').select('*').order('published_at', { ascending: false }).limit(50),
      supabase.from('events').select('*').order('starts_on', { ascending: false }),
      supabase.from('gallery_photos').select('*').order('created_at', { ascending: false }).limit(60),
      supabase.from('executives').select('*').order('sort_order').order('id'),
    ])
    const err = [n, v, g, x].find(r => r.error)?.error
    if (err) setError(err.message); else { setNews(n.data); setEvents(v.data); setPhotos(g.data); setExecs(x.data) }
  }
  useEffect(() => { load() }, [])

  async function insert(table, row, form) {
    setError('')
    const { error } = await supabase.from(table).insert(row)
    if (error) setError(error.message); else { form.reset(); load() }
  }
  async function remove(table, id, path) {
    if (!window.confirm('Remove this? This cannot be undone.')) return
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) { setError(error.message); return }
    if (path) await supabase.storage.from('site-media').remove([path])
    load()
  }
  async function addExec(e) {
    e.preventDefault()
    const form = e.target, f = new FormData(form); setError(''); setBusy('exec')
    try {
      const file = f.get('photo')
      const photo_path = file && file.size ? await uploadSitePhoto(file) : null
      const { error } = await supabase.from('executives').insert({ full_name: f.get('name'), position: f.get('position'), sort_order: Number(f.get('order') || 0), photo_path })
      if (error) throw error
      form.reset(); load()
    } catch (err) { setError(err.message) }
    setBusy('')
  }
  async function addPhoto(e) {
    e.preventDefault()
    const form = e.target, f = new FormData(form); setError(''); setBusy('photo')
    try {
      const file = f.get('photo')
      if (!file || !file.size) throw new Error('Please choose a photo')
      const photo_path = await uploadSitePhoto(file, 'gallery', 1400)
      const { error } = await supabase.from('gallery_photos').insert({ photo_path, caption: f.get('caption') || '', category: f.get('category'), event_year: f.get('year') ? Number(f.get('year')) : null })
      if (error) { await supabase.storage.from('site-media').remove([photo_path]); throw error }
      form.reset(); load()
    } catch (err) { setError(err.message) }
    setBusy('')
  }

  return (
    <section>
      <h1>Website</h1>
      <p className="muted">What you add here appears on the public home page and in the member area.</p>
      {error && <p className="msg err">{error}</p>}

      <h2>News</h2>
      <form className="card fld" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); insert('news', { title: f.get('title'), body: f.get('body'), category: f.get('category') }, e.target) }}>
        <label htmlFor="nt">Headline</label><input id="nt" name="title" required />
        <label htmlFor="nc">Type</label><select id="nc" name="category" defaultValue="Association"><option>Association</option><option>School</option><option>Events</option></select>
        <label htmlFor="nb">Details</label><textarea id="nb" name="body" rows={4} required />
        <button className="btn">Post news</button>
      </form>
      <div className="scroll"><table><thead><tr><th>Date</th><th>Type</th><th>Headline</th><th></th></tr></thead>
        <tbody>{news.map(n => <tr key={n.id}><td>{date(n.published_at)}</td><td>{n.category}</td><td>{n.title}</td><td><button className="link" onClick={() => remove('news', n.id)}>Remove</button></td></tr>)}</tbody></table></div>

      <h2>Activities</h2>
      <form className="card fld" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target)
        insert('events', { title: f.get('title'), starts_on: f.get('start'), ends_on: f.get('end') || null, venue: f.get('venue') || '', details: f.get('details') || '' }, e.target) }}>
        <label htmlFor="et">Title</label><input id="et" name="title" required />
        <div className="two"><div><label htmlFor="es">Starts</label><input id="es" name="start" type="date" required /></div>
          <div><label htmlFor="ee">Ends (optional)</label><input id="ee" name="end" type="date" /></div></div>
        <label htmlFor="ev">Venue (optional)</label><input id="ev" name="venue" />
        <label htmlFor="ed">Details (optional)</label><textarea id="ed" name="details" rows={3} />
        <button className="btn">Add activity</button>
      </form>
      <div className="scroll"><table><thead><tr><th>Date</th><th>Title</th><th></th></tr></thead>
        <tbody>{events.map(v => <tr key={v.id}><td>{date(v.starts_on + 'T00:00:00')}</td><td>{v.title}</td><td><button className="link" onClick={() => remove('events', v.id)}>Remove</button></td></tr>)}</tbody></table></div>

      <h2>Gallery</h2>
      <form className="card fld" onSubmit={addPhoto}>
        <label htmlFor="gf">Photo</label><input id="gf" name="photo" type="file" accept="image/*" required />
        <label htmlFor="gc">Caption (for example “Convention dinner”)</label><input id="gc" name="caption" />
        <label htmlFor="gk">Type</label><select id="gk" name="category" defaultValue="Dinners & Socials">{PHOTO_CATS.map(c => <option key={c}>{c}</option>)}</select>
        <label htmlFor="gy">Year (optional)</label><input id="gy" name="year" type="number" min="1970" max="2100" />
        <button className="btn" disabled={busy === 'photo'}>{busy === 'photo' ? 'Uploading…' : 'Add photo'}</button>
      </form>
      <div className="scroll"><table><thead><tr><th>Caption</th><th>Type</th><th>Year</th><th></th></tr></thead>
        <tbody>{photos.map(p => <tr key={p.id}><td>{p.caption || '(no caption)'}</td><td>{p.category}</td><td>{p.event_year || ''}</td>
          <td><button className="link" onClick={() => remove('gallery_photos', p.id, p.photo_path)}>Remove</button></td></tr>)}</tbody></table></div>

      <h2>National executives</h2>
      {isAdmin ? (
        <form className="card fld" onSubmit={addExec}>
          <label htmlFor="en">Full name</label><input id="en" name="name" required />
          <label htmlFor="ep">Position (for example President)</label><input id="ep" name="position" required />
          <label htmlFor="eo">Order on the page (1 comes first)</label><input id="eo" name="order" type="number" min="0" defaultValue="1" />
          <label htmlFor="ef">Photo (optional)</label><input id="ef" name="photo" type="file" accept="image/*" />
          <button className="btn" disabled={busy === 'exec'}>{busy === 'exec' ? 'Saving…' : 'Add executive'}</button>
        </form>
      ) : <p className="muted">Only admins can change the executive list.</p>}
      <div className="scroll"><table><thead><tr><th>Order</th><th>Name</th><th>Position</th>{isAdmin && <th></th>}</tr></thead>
        <tbody>{execs.map(x => <tr key={x.id}><td>{x.sort_order}</td><td>{x.full_name}</td><td>{x.position}</td>
          {isAdmin && <td><button className="link" onClick={() => remove('executives', x.id, x.photo_path)}>Remove</button></td>}</tr>)}</tbody></table></div>
    </section>
  )
}
