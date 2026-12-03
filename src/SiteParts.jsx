import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { toast } from './toast'

const TARGET = new Date('2027-01-17T00:00:00').getTime()
const pad = n => String(n).padStart(2, '0')
export const naira = n => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(n) || 0)
export const longDate = d => new Date(d).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })
const shortDate = d => new Date(d + 'T00:00:00').toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
export const photoUrl = path => supabase.storage.from('site-media').getPublicUrl(path).data.publicUrl
const initials = n => n.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')

function useCountdown() {
  const calc = () => { const s = Math.max(0, Math.floor((TARGET - Date.now()) / 1000)); return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 } }
  const [t, setT] = useState(calc)
  useEffect(() => { const i = setInterval(() => setT(calc()), 1000); return () => clearInterval(i) }, [])
  return t
}

export function CountdownCard() {
  const t = useCountdown()
  return (
    <div className="lp-count">
      <h2>National Convention</h2>
      <p>17 to 22 January 2027</p>
      <div className="lp-digits">
        {[['d', t.d, 'days'], ['h', pad(t.h), 'hours'], ['m', pad(t.m), 'minutes'], ['s', pad(t.s), 'seconds']].map(([k, v, l]) => <div key={k}><b>{v}</b><span>{l}</span></div>)}
      </div>
    </div>
  )
}

export function useSiteContent(newsLimit = 6) {
  const [news, setNews] = useState(null)
  const [execs, setExecs] = useState(null)
  useEffect(() => {
    supabase.from('news').select('id,title,body,category,image_path,published_at').order('published_at', { ascending: false }).limit(newsLimit).then(({ data }) => setNews(data || []))
    supabase.from('executives').select('*').order('sort_order').order('id').then(({ data }) => setExecs(data || []))
  }, [newsLimit])
  return { news, execs }
}
export function useEvents() {
  const [events, setEvents] = useState(null)
  useEffect(() => { supabase.from('events').select('*').order('starts_on', { ascending: false }).then(({ data }) => setEvents(data || [])) }, [])
  return events
}
export function useGallery(limit = 60) {
  const [photos, setPhotos] = useState(null)
  useEffect(() => { supabase.from('gallery_photos').select('*').order('created_at', { ascending: false }).limit(limit).then(({ data }) => setPhotos(data || [])) }, [limit])
  return photos
}

const NEWS_CATS = ['All', 'Association', 'School', 'Events']
export function NewsBoard({ news, compact }) {
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState({})
  if (news === null) return <p className="muted pulse">Loading…</p>
  const shown = news.filter(n => cat === 'All' || n.category === cat)
  return (
    <>
      {!compact && <div className="chipsrow" role="group" aria-label="Filter news">{NEWS_CATS.map(c => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>}
      {shown.length === 0 ? <p className="muted">No news here yet.</p> : (
        <div className="lp-cols two">
          {shown.map(n => {
            const long = n.body.length > 180, isOpen = open[n.id]
            return (
              <article className="card" key={n.id}>
                {n.image_path && <img className="newsimg" src={photoUrl(n.image_path)} alt="" loading="lazy" />}
                <span className="tag">{n.category}</span>
                <h3>{n.title}</h3>
                <p className="muted small-text">{longDate(n.published_at)}</p>
                <p className="prewrap">{long && !isOpen ? n.body.slice(0, 180).trimEnd() + '…' : n.body}</p>
                {long && <button className="link" onClick={() => setOpen(o => ({ ...o, [n.id]: !isOpen }))}>{isOpen ? 'Show less' : 'Read more'}</button>}
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}

export function EventsList({ events, limit, upcomingOnly, onOpen }) {
  if (events === null) return <p className="muted pulse">Loading…</p>
  const today = new Date().toISOString().slice(0, 10)
  const isUp = e => (e.ends_on || e.starts_on) >= today
  const up = events.filter(isUp).sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1))
  const past = events.filter(e => !isUp(e))
  let list = upcomingOnly ? up : [...up, ...past]
  if (limit) list = list.slice(0, limit)
  if (!list.length) return <p className="muted">No activities posted yet.</p>
  return (
    <div className="events">
      {list.map(e => {
        const d = new Date(e.starts_on + 'T00:00:00')
        return (
          <article className="card event" key={e.id}>
            <div className="evdate"><b>{d.getDate()}</b><span>{d.toLocaleDateString([], { month: 'short', year: 'numeric' })}</span></div>
            <div>
              <h3>{onOpen ? <button className="cardlink" onClick={() => onOpen(e)}>{e.title}</button> : e.title} <span className={'pill ' + (isUp(e) ? 'ok' : '')}>{isUp(e) ? 'Upcoming' : 'Past'}</span></h3>
              <p className="muted small-text">{shortDate(e.starts_on)}{e.ends_on && e.ends_on !== e.starts_on ? ' to ' + shortDate(e.ends_on) : ''}{e.venue ? ' · ' + e.venue : ''}</p>
              {e.details && <p className="prewrap">{e.details.length > 200 && onOpen ? e.details.slice(0, 200).trimEnd() + '…' : e.details}</p>}
              {onOpen && <button className="link" onClick={() => onOpen(e)}>View details</button>}
            </div>
          </article>
        )
      })}
    </div>
  )
}

const PHOTO_CATS = ['All', 'Dinners & Socials', 'Meetings & Conventions', 'Guests & Dignitaries', 'Other']
export function Gallery({ photos, limit }) {
  const [cat, setCat] = useState('All')
  const [idx, setIdx] = useState(null)
  let shown = photos ? photos.filter(p => cat === 'All' || p.category === cat) : []
  if (limit) shown = shown.slice(0, limit)

  useEffect(() => {
    if (idx === null) return
    const k = e => {
      if (e.key === 'Escape') setIdx(null)
      if (e.key === 'ArrowRight') setIdx(i => (i + 1) % shown.length)
      if (e.key === 'ArrowLeft') setIdx(i => (i - 1 + shown.length) % shown.length)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [idx, shown.length])

  if (photos === null) return <p className="muted pulse">Loading…</p>
  const cur = idx !== null ? shown[idx] : null
  return (
    <>
      {!limit && <div className="chipsrow" role="group" aria-label="Filter photos">{PHOTO_CATS.map(c => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>}
      {shown.length === 0 ? <p className="muted">Photos from our gatherings will appear here soon.</p> : (
        <div className="ggrid">
          {shown.map((p, i) => (
            <figure key={p.id}>
              <button className="gthumb" onClick={() => setIdx(i)} aria-label={'Open photo: ' + (p.caption || p.category)}>
                <img loading="lazy" src={photoUrl(p.photo_path)} alt={p.caption || p.category} />
              </button>
              <figcaption><b>{p.caption || p.category}</b><span className="muted">{p.category}{p.event_year ? ' · ' + p.event_year : ''}</span></figcaption>
            </figure>
          ))}
        </div>
      )}
      {cur && (
        <div className="modal lb" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setIdx(null)}>
          <figure onClick={e => e.stopPropagation()}>
            <img src={photoUrl(cur.photo_path)} alt={cur.caption || cur.category} />
            <figcaption>{cur.caption || cur.category} <span className="muted">· {cur.category}{cur.event_year ? ' · ' + cur.event_year : ''}</span></figcaption>
            <div className="lbnav">
              <button className="btn ghost small" onClick={() => setIdx((idx - 1 + shown.length) % shown.length)}>‹ Previous</button>
              <button className="btn ghost small" onClick={() => setIdx((idx + 1) % shown.length)}>Next ›</button>
              <button className="btn small" onClick={() => setIdx(null)} autoFocus>Close</button>
            </div>
          </figure>
        </div>
      )}
    </>
  )
}

export function Executives({ execs }) {
  if (execs === null) return <p className="muted pulse">Loading…</p>
  if (!execs.length) return <p className="muted">The executive list will be published here soon.</p>
  return (
    <div className="lp-people">
      {execs.map(x => (
        <div className="lp-person" key={x.id}>
          {x.photo_path ? <img src={photoUrl(x.photo_path)} alt={x.full_name} width="96" height="96" /> : <div className="lp-ph">{initials(x.full_name)}</div>}
          <b>{x.full_name}</b><span className="muted">{x.position}</span>
        </div>
      ))}
    </div>
  )
}

const SCHOOL_ORDER = ['Past principals', 'Teachers & staff', 'Notable alumni', 'Other']
export function useSchool() {
  const [about, setAbout] = useState(null)
  const [people, setPeople] = useState(null)
  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', 'school_about').maybeSingle().then(({ data }) => setAbout(data?.value || ''))
    supabase.from('school_people').select('*').order('sort_order').order('id').then(({ data }) => setPeople(data || []))
  }, [])
  return { about, people }
}
export function SchoolBoard({ about, people }) {
  if (about === null || people === null) return <p className="muted pulse">Loading…</p>
  if (!about && !people.length) return <p className="muted">The school’s story and its past principals will be added here soon.</p>
  return (
    <>
      {about && <p className="prewrap lp-lead">{about}</p>}
      {SCHOOL_ORDER.map(cat => {
        const list = people.filter(p => p.category === cat)
        if (!list.length) return null
        return (
          <div key={cat} className="schoolcat">
            <h3>{cat}</h3>
            <div className="schoolgrid">
              {list.map(p => (
                <div className="schoolcard" key={p.id}>
                  {p.photo_path ? <img src={photoUrl(p.photo_path)} alt={p.full_name} loading="lazy" /> : <div className="lp-ph">{initials(p.full_name)}</div>}
                  <b>{p.full_name}</b>
                  {p.role_title && <span>{p.role_title}</span>}
                  {p.period && <span className="muted">{p.period}</span>}
                  {p.bio && <p className="muted small-text prewrap">{p.bio}</p>}
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </>
  )
}

/* ---------- settings, history, albums ---------- */
export function useSettings() {
  const [s, setS] = useState({})
  useEffect(() => { supabase.from('site_settings').select('key,value').then(({ data }) => setS(Object.fromEntries((data || []).map(r => [r.key, r.value])))) }, [])
  return s
}
export function useMilestones() {
  const [m, setM] = useState(null)
  useEffect(() => { supabase.from('milestones').select('*').order('year').order('sort_order').then(({ data }) => setM(data || [])) }, [])
  return m
}
export function useAlbums() {
  const [a, setA] = useState(null)
  useEffect(() => { supabase.from('albums').select('*').order('event_year', { ascending: false }).then(({ data }) => setA(data || [])) }, [])
  return a
}

export function useCountdownTo(date) {
  const target = new Date(date + 'T00:00:00').getTime()
  const calc = () => { const s = Math.max(0, Math.floor((target - Date.now()) / 1000)); return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 } }
  const [t, setT] = useState(calc)
  useEffect(() => { const i = setInterval(() => setT(calc()), 1000); return () => clearInterval(i) }, [date])
  return t
}
export function CountdownBoxes({ date }) {
  const t = useCountdownTo(date)
  return <div className="cdbox">{[[t.d, 'Days'], [t.h, 'Hrs'], [t.m, 'Min'], [t.s, 'Sec']].map(([v, l]) => <div key={l}><b>{pad(v)}</b><span>{l}</span></div>)}</div>
}

export function Timeline({ items }) {
  if (items === null) return <p className="muted pulse">Loading…</p>
  if (!items.length) return <p className="muted">Our history will be added here soon.</p>
  return (
    <div className="timeline">
      {items.map((m, i) => (
        <article className={'tl' + (i % 2 ? ' alt' : '') + (m.photo_path ? '' : ' noimg')} key={m.id}>
          {m.photo_path && <img className="tlimg" src={photoUrl(m.photo_path)} alt="" loading="lazy" />}
          <div className="tlcard"><span className="tlyear">{m.year}</span><h3>{m.title}</h3>{m.body && <p className="prewrap">{m.body}</p>}</div>
        </article>
      ))}
    </div>
  )
}

export function ExecutivesBoard({ execs }) {
  if (execs === null) return <p className="muted pulse">Loading…</p>
  if (!execs.length) return <p className="muted">The executive list will be published here soon.</p>
  const [first, ...rest] = execs
  const card = x => (
    <figure className="xcard" key={x.id}>
      <div className="xphoto">{x.photo_path ? <img src={photoUrl(x.photo_path)} alt={x.full_name} loading="lazy" /> : initials(x.full_name)}</div>
      <figcaption className="xplate"><b>{x.full_name}</b><span>{x.position}</span></figcaption>
    </figure>
  )
  return (
    <div className="xboard">
      <div className="xrow one">{card(first)}</div>
      {rest.length > 0 && <div className="xrow three">{rest.slice(0, 3).map(card)}</div>}
      {rest.length > 3 && <div className="xrow four">{rest.slice(3).map(card)}</div>}
    </div>
  )
}

function Lightbox({ photos, index, onIndex, onClose }) {
  useEffect(() => {
    const k = e => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onIndex((index + 1) % photos.length)
      if (e.key === 'ArrowLeft') onIndex((index - 1 + photos.length) % photos.length)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [index, photos.length])
  const cur = photos[index]
  return (
    <div className="modal lb" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={onClose}>
      <figure onClick={e => e.stopPropagation()}>
        <img src={photoUrl(cur.photo_path)} alt={cur.caption || cur.category} />
        <figcaption>{cur.caption || cur.category} <span className="muted">· {cur.category}{cur.event_year ? ' · ' + cur.event_year : ''}</span></figcaption>
        <div className="lbnav">
          <button className="btn ghost small" onClick={() => onIndex((index - 1 + photos.length) % photos.length)}>‹ Previous</button>
          <button className="btn ghost small" onClick={() => onIndex((index + 1) % photos.length)}>Next ›</button>
          <button className="btn small" onClick={onClose} autoFocus>Close</button>
        </div>
      </figure>
    </div>
  )
}

export function AlbumsView({ photos, albums }) {
  const [cat, setCat] = useState('All')
  const [open, setOpen] = useState({})
  const [lb, setLb] = useState(null)
  if (photos === null || albums === null) return <p className="muted pulse">Loading…</p>
  if (!photos.length) return <p className="muted">Photos from our gatherings will appear here soon.</p>
  const match = p => cat === 'All' || p.category === cat
  const groups = [...albums].sort((a, b) => (b.event_year || 0) - (a.event_year || 0) || a.sort_order - b.sort_order)
    .map(a => ({ key: a.id, title: a.title, desc: a.description, year: a.event_year, list: photos.filter(p => p.album_id === a.id && match(p)) }))
  const loose = photos.filter(p => !p.album_id && match(p))
  if (loose.length) groups.push({ key: 'loose', title: albums.length ? 'More photos' : 'Photos', desc: '', year: null, list: loose })
  return (
    <>
      <div className="chipsrow" role="group" aria-label="Filter photos">{PHOTO_CATS.map(c => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      {groups.filter(g => g.list.length).map(g => {
        const all = open[g.key], vis = all ? g.list : g.list.slice(0, 8)
        return (
          <section className="album" key={g.key}>
            <div className="albumhead">
              <div><h3>{g.title}{g.year ? ' · ' + g.year : ''}</h3>{g.desc && <p className="muted">{g.desc}</p>}</div>
              {g.list.length > 8 && <button className="btn small ghost" onClick={() => setOpen(o => ({ ...o, [g.key]: !all }))}>{all ? 'Show fewer' : `View album (${g.list.length})`}</button>}
            </div>
            <div className="ggrid">
              {vis.map((p, i) => (
                <figure key={p.id}>
                  <button className="gthumb" onClick={() => setLb({ list: g.list, index: i })} aria-label={'Open photo: ' + (p.caption || p.category)}><img loading="lazy" src={photoUrl(p.photo_path)} alt={p.caption || p.category} /></button>
                  <figcaption><b>{p.caption || p.category}</b><span className="muted">{p.category}{p.event_year ? ' · ' + p.event_year : ''}</span></figcaption>
                </figure>
              ))}
            </div>
          </section>
        )
      })}
      {lb && <Lightbox photos={lb.list} index={lb.index} onIndex={i => setLb({ ...lb, index: i })} onClose={() => setLb(null)} />}
    </>
  )
}

/* ---------- event page / pop-up ---------- */
export function EventBody({ event: e, me, onSignIn, hideTitle }) {
  const today = new Date().toISOString().slice(0, 10)
  const up = (e.ends_on || e.starts_on) >= today
  const staff = me && ['admin', 'executive'].includes(me.role)
  const [info, setInfo] = useState(null)
  const [list, setList] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const load = () => {
    if (!me) return
    supabase.rpc('event_rsvp_info', { p_event: e.id }).then(({ data }) => setInfo(data))
    if (staff) supabase.rpc('event_rsvp_list', { p_event: e.id }).then(({ data }) => setList(data || []))
  }
  useEffect(() => { load() }, [e.id, me?.id])
  async function toggle() {
    setBusy(true); setErr('')
    const r = info?.mine ? await supabase.from('event_rsvps').delete().eq('event_id', e.id).eq('user_id', me.id) : await supabase.from('event_rsvps').insert({ event_id: e.id })
    if (r.error) setErr(r.error.message); else { toast(info?.mine ? 'Registration cancelled' : 'You are registered'); load() }
    setBusy(false)
  }
  const sessions = (e.schedule || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const [a, b, ...rest] = l.split('|').map(s => s.trim())
    return { time: b ? a : '', title: b || a, more: rest.join(' | ') }
  })
  return (
    <div className="evd">
      <div className="evd-head">
        <span className={'pill ' + (up ? 'ok' : '')}>{up ? 'Upcoming' : 'Past'}</span>
        {!hideTitle && <h2>{e.title}</h2>}
        <p className="muted">{shortDate(e.starts_on)}{e.ends_on && e.ends_on !== e.starts_on ? ' to ' + shortDate(e.ends_on) : ''}{e.venue ? ' · ' + e.venue : ''}</p>
        {up && <CountdownBoxes date={e.starts_on} />}
      </div>
      {e.details && <p className="prewrap">{e.details}</p>}
      {sessions.length > 0 && (
        <>
          <h3>Programme</h3>
          {sessions.map((s, i) => (
            <details className="sched" key={i}><summary>{s.time && <span className="stime">{s.time}</span>}<span>{s.title}</span></summary>{s.more && <p className="prewrap muted">{s.more}</p>}</details>
          ))}
        </>
      )}
      {up && !me && <div className="rsvp"><button className="btn" onClick={onSignIn}>Sign in to register</button></div>}
      {up && me && info && (
        <div className="rsvp">
          <p><b>{info.count}</b> {info.count === 1 ? 'member is' : 'members are'} registered to attend</p>
          <button className={'btn' + (info.mine ? ' ghost' : '')} onClick={toggle} disabled={busy}>{info.mine ? 'Cancel my registration' : 'Register to attend'}</button>
          {err && <p className="msg err">{err}</p>}
        </div>
      )}
      {staff && list && (
        <details className="sched"><summary><span>Registered members ({list.length})</span></summary>
          {list.length === 0 ? <p className="muted">No one has registered yet.</p> : <div className="scroll"><table><thead><tr><th>Name</th><th>Set</th></tr></thead><tbody>{list.map((r, i) => <tr key={i}><td>{r.full_name}</td><td>{r.set_label}</td></tr>)}</tbody></table></div>}
        </details>
      )}
    </div>
  )
}
export function EventModal({ event, me, onClose, onSignIn }) {
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="modal" onClick={onClose}>
      <div className="card detail" role="dialog" aria-modal="true" aria-label={event.title} onClick={e => e.stopPropagation()}>
        <div className="dt-body"><EventBody event={event} me={me} onSignIn={onSignIn} /><div><button className="btn ghost small" onClick={onClose} autoFocus>Close</button></div></div>
      </div>
    </div>
  )
}
