import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import ContentManager from './ContentManager.jsx'
import { toast } from './toast'

const d = v => (v ? new Date(String(v).length === 10 ? v + 'T00:00:00' : v).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const NEWS = ['Association', 'School', 'Events']
const PHOTOS = ['Dinners & Socials', 'Meetings & Conventions', 'Guests & Dignitaries', 'Other']
const SCHOOL = ['Past principals', 'Teachers & staff', 'Notable alumni', 'Other']

function SchoolAbout() {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => { supabase.from('site_settings').select('value').eq('key', 'school_about').maybeSingle().then(({ data }) => setText(data?.value || '')) }, [])
  async function save(e) {
    e.preventDefault(); setMsg('')
    const { error } = await supabase.from('site_settings').upsert({ key: 'school_about', value: text, updated_at: new Date().toISOString() }, { onConflict: 'key' })
    setMsg(error ? error.message : 'Saved.'); if (!error) toast('Saved')
  }
  return (
    <form className="card fld" onSubmit={save}>
      <h3>About the school</h3>
      <label htmlFor="sa">A short introduction shown on the “Our school” page</label>
      <textarea id="sa" rows={5} value={text} onChange={e => setText(e.target.value)} />
      <button className="btn">Save</button> {msg && <span className="muted" role="status"> {msg}</span>}
    </form>
  )
}

export default function SiteAdmin({ profile }) {
  const isAdmin = profile.role === 'admin'
  return (
    <section>
      <h1>Website</h1>
      <p className="muted">What you add here appears on the public home page and in the member area. Use Edit beside any entry to change it, including its picture.</p>

      <ContentManager title="News" table="news" addLabel="Post news" orderBy={[['published_at', false]]}
        columns={[{ key: 'published_at', label: 'Date', fmt: d }, { key: 'category', label: 'Type' }, { key: 'title', label: 'Headline' }]}
        fields={[{ name: 'title', label: 'Headline', required: true }, { name: 'category', label: 'Type', type: 'select', options: NEWS }, { name: 'body', label: 'Details', type: 'textarea', required: true }]}
        photo={{ column: 'image_path', folder: 'news', max: 1400, label: 'Picture (optional)' }} />

      <ContentManager title="Activities" table="events" addLabel="Add activity" orderBy={[['starts_on', false]]}
        columns={[{ key: 'starts_on', label: 'Starts', fmt: d }, { key: 'title', label: 'Title' }, { key: 'venue', label: 'Venue' }]}
        fields={[{ name: 'title', label: 'Title', required: true }, { name: 'starts_on', label: 'Starts', type: 'date', required: true }, { name: 'ends_on', label: 'Ends (optional)', type: 'date', nullable: true },
          { name: 'venue', label: 'Venue (optional)' }, { name: 'details', label: 'Details (optional)', type: 'textarea' }]} />

      <ContentManager title="Gallery" table="gallery_photos" addLabel="Add photo" orderBy={[['created_at', false]]}
        columns={[{ key: 'caption', label: 'Caption' }, { key: 'category', label: 'Type' }, { key: 'event_year', label: 'Year' }]}
        fields={[{ name: 'caption', label: 'Caption (for example “Convention dinner”)' }, { name: 'category', label: 'Type', type: 'select', options: PHOTOS }, { name: 'event_year', label: 'Year (optional)', type: 'number', nullable: true }]}
        photo={{ column: 'photo_path', folder: 'gallery', max: 1400, required: true, label: 'Photo' }} />

      <h2>Our school</h2>
      <SchoolAbout />
      <ContentManager title="Past principals, staff and notable people" table="school_people" addLabel="Add person" orderBy={[['category', true], ['sort_order', true], ['id', true]]}
        columns={[{ key: 'full_name', label: 'Name' }, { key: 'role_title', label: 'Role' }, { key: 'category', label: 'Group' }, { key: 'period', label: 'Years' }]}
        fields={[{ name: 'full_name', label: 'Full name', required: true }, { name: 'role_title', label: 'Role (for example Principal)' }, { name: 'category', label: 'Group', type: 'select', options: SCHOOL },
          { name: 'period', label: 'Years (for example 1985 to 1992)' }, { name: 'bio', label: 'A few words about them (optional)', type: 'textarea' }, { name: 'sort_order', label: 'Order within the group (1 comes first)', type: 'number', default: 1 }]}
        photo={{ column: 'photo_path', folder: 'school', max: 800, label: 'Photo (optional)' }} />

      <ContentManager title="National executives" table="executives" addLabel="Add executive" canWrite={isAdmin}
        note={isAdmin ? undefined : 'Only admins can change the executive list.'} orderBy={[['sort_order', true], ['id', true]]}
        columns={[{ key: 'sort_order', label: 'Order' }, { key: 'full_name', label: 'Name' }, { key: 'position', label: 'Position' }]}
        fields={[{ name: 'full_name', label: 'Full name', required: true }, { name: 'position', label: 'Position (for example President)', required: true }, { name: 'sort_order', label: 'Order on the page (1 comes first)', type: 'number', default: 1 }]}
        photo={{ column: 'photo_path', folder: 'executives', max: 600, label: 'Photo (optional)' }} />
    </section>
  )
}
