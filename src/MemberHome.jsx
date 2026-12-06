import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Avatar from './Avatar.jsx'
import PhotoUpload from './PhotoUpload.jsx'
import { CountdownBoxes, EventModal, useSiteContent, useEvents, naira, longDate } from './SiteParts.jsx'

const ago = d => {
  const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 60000))
  if (m < 60) return m <= 1 ? 'just now' : m + ' min ago'
  if (m < 1440) return Math.round(m / 60) + ' h ago'
  return new Date(d).toLocaleDateString([], { day: 'numeric', month: 'short' })
}

// The member Home is a personal dashboard: what needs you, what is new, and what is next.
export default function MemberHome({ me, onNavigate, onOpenSet, onOpenPublic, unread, onlineIds, blocks, onProfileChanged }) {
  const { news } = useSiteContent(2)
  const events = useEvents()
  const [ev, setEv] = useState(null)
  const [dues, setDues] = useState(null)
  const [report, setReport] = useState(null)
  const [waiting, setWaiting] = useState(null)
  const [rsvps, setRsvps] = useState([])
  const [listings, setListings] = useState(null)
  const [chat, setChat] = useState(null)
  const [mates, setMates] = useState([])
  const staff = ['coordinator', 'executive', 'admin'].includes(me.role)

  useEffect(() => {
    supabase.from('dues_years').select('year').order('year', { ascending: false }).limit(1).then(async ({ data }) => {
      const y = data?.[0]?.year
      if (!y) return
      const r = await supabase.rpc('dues_summary', { p_year: y })
      if (r.data?.mine) setDues({ year: y, mine: r.data.mine })
    })
    supabase.from('reports').select('id,title,published_at').eq('status', 'published').order('published_at', { ascending: false }).limit(1).then(({ data }) => setReport(data?.[0] || null))
    if (staff) supabase.rpc('pending_members').then(({ data }) => setWaiting(data ? data.length : null))
    supabase.from('event_rsvps').select('event_id').then(({ data }) => setRsvps((data || []).map(r => r.event_id)))
    supabase.from('listings').select('id,title,price,category,seller_id,seller_name,created_at').eq('status', 'active').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(6).then(({ data }) => setListings(data || []))
    supabase.from('messages').select('user_id,author_name,body,created_at').eq('room', 'set-' + me.set_id).order('created_at', { ascending: false }).limit(3).then(({ data }) => setChat(data || []))
    supabase.from('profiles').select('id,full_name,role,avatar_path').eq('set_id', me.set_id).eq('status', 'approved').then(({ data }) => setMates(data || []))
  }, [me.id])

  const today = new Date().toISOString().slice(0, 10)
  const upcoming = (events || []).filter(e => (e.ends_on || e.starts_on) >= today).sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1))
  const next = upcoming[0]
  const myUpcoming = upcoming.filter(e => rsvps.includes(e.id)).length
  const paid = dues && Number(dues.mine.paid) >= Number(dues.mine.rate)
  const part = dues && !paid && Number(dues.mine.paid) > 0
  const market = (listings || []).filter(l => !blocks.blockedIds.has(l.seller_id)).slice(0, 3)
  const here = mates.filter(m => m.id === me.id || onlineIds.has(m.id))
  const coordinator = mates.find(m => m.role === 'coordinator')

  return (
    <div className="mh">
      {ev && <EventModal event={ev} me={me} onClose={() => setEv(null)} />}
      <div className="mh-welcome">
        <Avatar path={me.avatar_path} name={me.full_name} size={60} />
        <div className="mh-wtext">
          <h1>Welcome to Lafrosa</h1>
          <p><b>{me.full_name}</b> · Set of {me.sets?.label} · {me.role}</p>
        </div>
        {!me.avatar_path && <PhotoUpload profile={me} onDone={onProfileChanged} compact />}
      </div>

      <div className="mh-foryou">
        <button className="card qcard" onClick={() => onNavigate('chat')}>
          <span className="qlabel">Private messages</span>
          <b>{unread > 0 ? `${unread} unread` : 'No new messages'}</b>
        </button>
        {dues && (
          <button className="card qcard" onClick={() => onNavigate('books')}>
            <span className="qlabel">Set {dues.mine.label} dues, {dues.year}</span>
            <b>{naira(dues.mine.paid)} of {naira(dues.mine.rate)}</b>
            <span><span className={'pill ' + (paid ? 'ok' : part ? 'mid' : '')}>{paid ? 'Paid' : part ? 'Part paid' : 'Not yet paid'}</span></span>
          </button>
        )}
        <button className="card qcard" onClick={() => onNavigate('activities')}>
          <span className="qlabel">Your events</span>
          <b>{myUpcoming > 0 ? `Registered for ${myUpcoming}` : 'Not registered yet'}</b>
        </button>
        {staff && waiting !== null ? (
          <button className="card qcard" onClick={() => onNavigate('review')}>
            <span className="qlabel">Members waiting</span>
            <b>{waiting === 0 ? 'No one is waiting' : `${waiting} waiting for approval`}</b>
          </button>
        ) : (
          <button className="card qcard" onClick={() => onNavigate('books')}>
            <span className="qlabel">Open books</span>
            <b>{report ? report.title : 'Reports from the executives'}</b>
          </button>
        )}
      </div>

      <div className="mh-cols">
        <div className="mh-main">
          <section>
            <div className="sechead"><h2>What’s new</h2></div>
            <div className="card feedcard">
              <div className="feedgroup">
                <div className="feedhead"><b>News</b><button className="link" onClick={() => onNavigate('news')}>All news</button></div>
                {news === null ? <p className="muted pulse">Loading…</p> : news.length === 0 ? <p className="muted">No news yet.</p> : news.map(n => (
                  <button className="feeditem" key={n.id} onClick={() => onNavigate('news')}><span>{n.title}</span><small>{n.category} · {longDate(n.published_at)}</small></button>
                ))}
              </div>
              <div className="feedgroup">
                <div className="feedhead"><b>In the marketplace</b><button className="link" onClick={() => onNavigate('market')}>Open marketplace</button></div>
                {listings === null ? <p className="muted pulse">Loading…</p> : market.length === 0 ? <p className="muted">No listings yet. Be the first to post one.</p> : market.map(l => (
                  <button className="feeditem" key={l.id} onClick={() => onNavigate('market')}><span>{l.title}{l.price ? ' · ' + l.price : ''}</span><small>{l.category} · {l.seller_name}</small></button>
                ))}
              </div>
              <div className="feedgroup">
                <div className="feedhead"><b>In your set room</b><button className="link" onClick={onOpenSet}>Open Set {me.sets?.label}</button></div>
                {chat === null ? <p className="muted pulse">Loading…</p> : chat.length === 0 ? <p className="muted">No messages yet. Say hello to your set.</p> : chat.map((c, i) => (
                  <button className="feeditem" key={i} onClick={onOpenSet}><span><b>{c.author_name}:</b> {c.body.length > 90 ? c.body.slice(0, 90) + '…' : c.body}</span><small>{ago(c.created_at)}</small></button>
                ))}
              </div>
            </div>
          </section>
          <section>
            <div className="sechead"><h2>Quick actions</h2></div>
            <div className="quick">
              <button className="btn" onClick={() => onNavigate('market')}>Post a listing</button>
              <button className="btn ghost" onClick={() => onNavigate('books')}>Open the books</button>
              <button className="btn ghost" onClick={() => onNavigate('profile')}>Edit my profile</button>
            </div>
          </section>
        </div>

        <aside className="mh-side">
          {next && (
            <div className="card nextev">
              <span className="qlabel">Next event</span>
              <h3>{next.title}</h3>
              <p>{new Date(next.starts_on + 'T00:00:00').toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}{next.venue ? ' · ' + next.venue : ''}</p>
              <CountdownBoxes date={next.starts_on} />
              <p style={{ marginTop: 14 }}><button className="btn lp-light small" onClick={() => setEv(next)}>{rsvps.includes(next.id) ? 'You are registered' : 'View and register'}</button></p>
            </div>
          )}
          <button className="card qcard" onClick={onOpenSet}>
            <span className="qlabel">Your set</span>
            <b>Set of {me.sets?.label}</b>
            <span className="muted">{here.length} online now{coordinator ? ' · Coordinator: ' + coordinator.full_name : ''}</span>
            <span className="mates">{here.slice(0, 6).map(m => <Avatar key={m.id} path={m.avatar_path} name={m.full_name} size={32} online={true} />)}</span>
          </button>
        </aside>
      </div>
      <p className="pubnote"><button className="link" onClick={onOpenPublic}>View the public website</button></p>
    </div>
  )
}
