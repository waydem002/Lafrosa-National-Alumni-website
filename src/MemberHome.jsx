import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Avatar from './Avatar.jsx'
import PhotoUpload from './PhotoUpload.jsx'
import { CountdownCard, NewsBoard, EventsList, EventModal, Gallery, ExecutivesBoard, useSiteContent, useEvents, useGallery, naira, longDate } from './SiteParts.jsx'

export default function MemberHome({ me, onNavigate, unread, onlineCount, onProfileChanged, blocks }) {
  const { news, execs } = useSiteContent(3)
  const events = useEvents()
  const photos = useGallery(4)
  const [dues, setDues] = useState(null)
  const [ev, setEv] = useState(null)
  const [report, setReport] = useState(null)
  const [waiting, setWaiting] = useState(null)
  const staff = ['coordinator', 'executive', 'admin'].includes(me.role)

  useEffect(() => {
    supabase.from('dues_years').select('year').order('year', { ascending: false }).limit(1).then(async ({ data }) => {
      const y = data?.[0]?.year
      if (!y) return
      const r = await supabase.rpc('dues_summary', { p_year: y })
      if (r.data?.mine) setDues({ year: y, mine: r.data.mine })
    })
    supabase.from('reports').select('id,title,published_at').eq('status', 'published').order('published_at', { ascending: false }).limit(1)
      .then(({ data }) => setReport(data?.[0] || null))
    if (staff) supabase.rpc('pending_members').then(({ data }) => setWaiting(data ? data.length : null))
  }, [me.id])

  const paid = dues && Number(dues.mine.paid) >= Number(dues.mine.rate)
  const part = dues && !paid && Number(dues.mine.paid) > 0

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

      <div className="mh-cols">
        <div className="mh-main">
          <section>
            <div className="sechead"><h2>Latest news</h2><button className="link" onClick={() => onNavigate('news')}>All news</button></div>
            <NewsBoard news={news} compact />
          </section>
          <section>
            <div className="sechead"><h2>Upcoming activities</h2><button className="link" onClick={() => onNavigate('activities')}>All activities</button></div>
            <EventsList events={events} upcomingOnly limit={3} onOpen={setEv} />
          </section>
          <section>
            <div className="sechead"><h2>From the gallery</h2><button className="link" onClick={() => onNavigate('gallery')}>See all photos</button></div>
            <Gallery photos={photos} limit={4} />
          </section>
          {execs?.length > 0 && <section><div className="sechead"><h2>National executives</h2><button className="link" onClick={() => onNavigate('executives')}>All executives</button></div><ExecutivesBoard execs={execs.slice(0, 4)} /></section>}
        </div>

        <aside className="mh-side">
          <CountdownCard />
          <button className="card qcard" onClick={() => onNavigate('chat')}>
            <span className="qlabel">Chat rooms</span>
            <b>{onlineCount} online now</b>
            {unread > 0 && <span className="muted">{unread} new private message{unread > 1 ? 's' : ''}</span>}
          </button>
          {dues && (
            <button className="card qcard" onClick={() => onNavigate('books')}>
              <span className="qlabel">Set {dues.mine.label} dues, {dues.year}</span>
              <b>{naira(dues.mine.paid)} of {naira(dues.mine.rate)}</b>
              <span><span className={'pill ' + (paid ? 'ok' : part ? 'mid' : '')}>{paid ? 'Paid' : part ? 'Part paid' : 'Not yet paid'}</span></span>
            </button>
          )}
          <button className="card qcard" onClick={() => onNavigate('books')}>
            <span className="qlabel">Open books</span>
            <b>{report ? report.title : 'Reports from the executives'}</b>
            {report && <span className="muted">Published {longDate(report.published_at)}</span>}
          </button>
          {staff && waiting !== null && (
            <button className="card qcard" onClick={() => onNavigate('review')}>
              <span className="qlabel">Members waiting</span>
              <b>{waiting === 0 ? 'No one is waiting' : `${waiting} waiting for approval`}</b>
            </button>
          )}
          <button className="card qcard" onClick={() => onNavigate('profile')}>
            <span className="qlabel">Your profile</span>
            <b>{me.full_name}</b>
            <span className="muted">Set of {me.sets?.label} · member since {longDate(me.created_at || Date.now())}</span>
          </button>
        </aside>
      </div>
    </div>
  )
}
