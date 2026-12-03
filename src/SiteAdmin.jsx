import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import ContentManager from './ContentManager.jsx'
import { toast } from './toast'
import { uploadSitePhoto } from './avatar'
import { photoUrl } from './SiteParts.jsx'

const d = v => (v ? new Date(String(v).length === 10 ? v + 'T00:00:00' : v).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const NEWS = ['Association', 'School', 'Events']
const PHOTOS = ['Dinners & Socials', 'Meetings & Conventions', 'Guests & Dignitaries', 'Other']
const SCHOOL = ['Past principals', 'Teachers & staff', 'Notable alumni', 'Other']

function SettingsForm({ title, fields }) {
  const [vals, setVals] = useState({})
  const [msg, setMsg] = useState('')
  useEffect(() => {
    supabase.from('site_settings').select('key,value').in('key', fields.map(f => f.key)).then(({ data }) => setVals(Object.fromEntries((data || []).map(r => [r.key, r.value]))))
  }, [])
  async function save(e) {
    e.preventDefault(); setMsg('')
    const rows = fields.map(f => ({ key: f.key, value: (vals[f.key] || '').trim(), updated_at: new Date().toISOString() }))
    const { error } = await supabase.from('site_settings').upsert(rows, { onConflict: 'key' })
    if (error) setMsg(error.message); else { toast('Saved'); setMsg('Saved.') }
  }
  return (
    <form className="card fld" onSubmit={save}>
      <h3>{title}</h3>
      {fields.map(f => (
        <div key={f.key}>
          <label htmlFor={'s-' + f.key}>{f.label}</label>
          {f.area ? <textarea id={'s-' + f.key} rows={5} value={vals[f.key] || ''} onChange={e => setVals(v => ({ ...v, [f.key]: e.target.value }))} />
            : <input id={'s-' + f.key} value={vals[f.key] || ''} onChange={e => setVals(v => ({ ...v, [f.key]: e.target.value }))} />}
        </div>
      ))}
      <button className="btn">Save</button> {msg && <span className="muted" role="status"> {msg}</span>}
    </form>
  )
}

function ImageSetting({ settingKey, title, hint }) {
  const [path, setPath] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { supabase.from('site_settings').select('value').eq('key', settingKey).maybeSingle().then(({ data }) => setPath(data?.value || '')) }, [])
  const put = value => supabase.from('site_settings').upsert({ key: settingKey, value, updated_at: new Date().toISOString() }, { onConflict: 'key' })
  async function upload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); setMsg('')
    let np = null
    try {
      np = await uploadSitePhoto(file, 'site', 1800)
      const { error } = await put(np)
      if (error) throw error
      if (path) await supabase.storage.from('site-media').remove([path])
      setPath(np); toast('Picture saved')
    } catch (err) { if (np) await supabase.storage.from('site-media').remove([np]); setMsg(err.message) }
    setBusy(false)
  }
  async function clear() {
    if (!window.confirm('Remove this picture?')) return
    const { error } = await put('')
    if (error) { setMsg(error.message); return }
    if (path) await supabase.storage.from('site-media').remove([path])
    setPath(''); toast('Picture removed')
  }
  return (
    <div className="card fld">
      <h3>{title}</h3><p className="muted">{hint}</p>
      {path && <img className="thumb wide" src={photoUrl(path)} alt="" />}
      <label className="btn ghost small" style={{ display: 'inline-block' }}>{busy ? 'Uploading…' : path ? 'Change picture' : 'Upload picture'}<input type="file" accept="image/*" hidden onChange={upload} disabled={busy} /></label>
      {path && <> <button className="link" onClick={clear}>Remove</button></>}
      {msg && <p className="msg err">{msg}</p>}
    </div>
  )
}

export default function SiteAdmin({ profile }) {
  const isAdmin = profile.role === 'admin'
  const [albums, setAlbums] = useState([])
  const albumOptions = [{ value: '', label: 'No album' }, ...albums.map(a => ({ value: String(a.id), label: a.title + (a.event_year ? ' (' + a.event_year + ')' : '') }))]
  return (
    <section>
      <h1>Website</h1>
      <p className="muted">What you add here appears on the public website and in the member area. Use Edit beside any entry to change it, including its picture.</p>

      <ContentManager title="News" table="news" addLabel="Post news" orderBy={[['published_at', false]]}
        columns={[{ key: 'published_at', label: 'Date', fmt: d }, { key: 'category', label: 'Type' }, { key: 'title', label: 'Headline' }]}
        fields={[{ name: 'title', label: 'Headline', required: true }, { name: 'category', label: 'Type', type: 'select', options: NEWS }, { name: 'body', label: 'Details', type: 'textarea', required: true }]}
        photo={{ column: 'image_path', folder: 'news', max: 1400, label: 'Picture (optional)' }} />

      <ContentManager title="Events and activities" table="events" addLabel="Add event" orderBy={[['starts_on', false]]}
        note="Programme example, one line per session: 8am to 10am | Opening ceremony | Welcome speeches"
        columns={[{ key: 'starts_on', label: 'Starts', fmt: d }, { key: 'title', label: 'Title' }, { key: 'venue', label: 'Venue' }]}
        fields={[{ name: 'title', label: 'Title', required: true }, { name: 'starts_on', label: 'Starts', type: 'date', required: true }, { name: 'ends_on', label: 'Ends (optional)', type: 'date', nullable: true },
          { name: 'venue', label: 'Venue (optional)' }, { name: 'details', label: 'Details (optional)', type: 'textarea' }, { name: 'schedule', label: 'Programme (optional): time | title | details', type: 'textarea' }]} />

      <ContentManager title="Photo albums" table="albums" addLabel="Create album" orderBy={[['event_year', false], ['sort_order', true]]} onLoaded={setAlbums}
        columns={[{ key: 'title', label: 'Album' }, { key: 'event_year', label: 'Year' }]}
        fields={[{ name: 'title', label: 'Album name (for example “Convention 2025”)', required: true }, { name: 'description', label: 'A line about it (optional)', type: 'textarea' },
          { name: 'event_year', label: 'Year (optional)', type: 'number', nullable: true }, { name: 'sort_order', label: 'Order (1 comes first)', type: 'number', default: 1 }]} />

      <ContentManager key={'g' + albums.length} title="Gallery photos" table="gallery_photos" addLabel="Add photo" orderBy={[['created_at', false]]}
        columns={[{ key: 'caption', label: 'Caption' }, { key: 'category', label: 'Type' }, { key: 'event_year', label: 'Year' }]}
        fields={[{ name: 'caption', label: 'Caption (for example “Convention dinner”)' }, { name: 'album_id', label: 'Album', type: 'select', options: albumOptions, asNumber: true },
          { name: 'category', label: 'Type', type: 'select', options: PHOTOS }, { name: 'event_year', label: 'Year (optional)', type: 'number', nullable: true }]}
        photo={{ column: 'photo_path', folder: 'gallery', max: 1400, required: true, label: 'Photo' }} />

      <ContentManager title="Our history (timeline)" table="milestones" addLabel="Add milestone" orderBy={[['year', true], ['sort_order', true]]}
        columns={[{ key: 'year', label: 'Year' }, { key: 'title', label: 'Title' }]}
        fields={[{ name: 'year', label: 'Year', type: 'number', required: true }, { name: 'title', label: 'Title (for example “The association was founded”)', required: true },
          { name: 'body', label: 'What happened', type: 'textarea' }, { name: 'sort_order', label: 'Order within the year', type: 'number', default: 1 }]}
        photo={{ column: 'photo_path', folder: 'history', max: 1200, label: 'Picture (optional)' }} />

      <h2>Website pictures, text and contact details</h2>
      <ImageSetting settingKey="hero_image" title="Home page banner picture" hint="A wide photo (a convention, the school, a big group) shown behind the headline on the home page." />
      <ImageSetting settingKey="about_image" title="Mission picture" hint="A group photo shown beside “One family, every set” on the home page." />
      <SettingsForm title="About the association" fields={[{ key: 'about_text', label: 'Our mission (shown on the home and About pages)', area: true }]} />
      <SettingsForm title="Contact details" fields={[{ key: 'contact_email', label: 'Email address' }, { key: 'contact_phone', label: 'Phone number' }, { key: 'contact_address', label: 'Address', area: true }]} />

      <h2>Our school</h2>
      <SettingsForm title="About the school" fields={[{ key: 'school_about', label: 'A short introduction shown on the “Our school” page', area: true }]} />
      <ContentManager title="Past principals, staff and notable people" table="school_people" addLabel="Add person" orderBy={[['category', true], ['sort_order', true], ['id', true]]}
        columns={[{ key: 'full_name', label: 'Name' }, { key: 'role_title', label: 'Role' }, { key: 'category', label: 'Group' }, { key: 'period', label: 'Years' }]}
        fields={[{ name: 'full_name', label: 'Full name', required: true }, { name: 'role_title', label: 'Role (for example Principal)' }, { name: 'category', label: 'Group', type: 'select', options: SCHOOL },
          { name: 'period', label: 'Years (for example 1985 to 1992)' }, { name: 'bio', label: 'A few words about them (optional)', type: 'textarea' }, { name: 'sort_order', label: 'Order within the group (1 comes first)', type: 'number', default: 1 }]}
        photo={{ column: 'photo_path', folder: 'school', max: 800, label: 'Photo (optional)' }} />

      <ContentManager title="National executives" table="executives" addLabel="Add executive" canWrite={isAdmin}
        note={isAdmin ? 'The first person (order 1) is shown large at the top, usually the President. The next three form the second row.' : 'Only admins can change the executive list.'} orderBy={[['sort_order', true], ['id', true]]}
        columns={[{ key: 'sort_order', label: 'Order' }, { key: 'full_name', label: 'Name' }, { key: 'position', label: 'Position' }]}
        fields={[{ name: 'full_name', label: 'Full name', required: true }, { name: 'position', label: 'Position (for example President)', required: true }, { name: 'sort_order', label: 'Order on the page (1 comes first)', type: 'number', default: 1 }]}
        photo={{ column: 'photo_path', folder: 'executives', max: 600, label: 'Photo (optional)' }} />
    </section>
  )
}
