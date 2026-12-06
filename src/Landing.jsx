import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import InstallButton from './InstallButton.jsx'
import PageBanner from './PageBanner.jsx'
import { TopBar, SiteFooter } from './PublicParts.jsx'
import { CountdownBoxes, NewsBoard, EventsList, EventBody, Gallery, AlbumsView, ExecutivesBoard, Timeline, SchoolBoard,
  useSiteContent, useEvents, useGallery, useAlbums, useMilestones, useSchool, useSettings, photoUrl } from './SiteParts.jsx'

const DEFAULT_ABOUT = 'Lafrosa National is the old students’ association of Lagos African Church Grammar School. We bring every graduating set together to support one another and the school we all came from.'
const ICONS = {
  'Chat rooms': <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
  'Open books': <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>,
  'Verified members': <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></svg>,
}
const PILLARS = [
  ['Chat rooms', 'A general room for every set, a private room for each set, and one-to-one chats with classmates.'],
  ['Open books', 'Reports from the executives on what the association has done and how its money was used.'],
  ['Verified members', 'Each new member is confirmed by their set coordinator, so the community stays for real old students.'],
]

function useRoute() {
  const get = () => (window.location.hash.startsWith('#/') ? window.location.hash.slice(2) : '')
  const [r, setR] = useState(get)
  useEffect(() => {
    const f = () => { setR(get()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return r
}

export default function Landing({ onSignIn, onJoin, me, memberBack }) {
  const memberMode = !!memberBack
  const route = useRoute()
  const [page = '', id] = route.split('/')
  const [menu, setMenu] = useState(false)
  const { news, execs } = useSiteContent(30)
  const events = useEvents()
  const photos = useGallery(120)
  const albums = useAlbums()
  const milestones = useMilestones()
  const school = useSchool()
  const settings = useSettings()
  const [sets, setSets] = useState([])
  useEffect(() => { supabase.from('sets').select('start_year').then(({ data }) => setSets(data || [])) }, [])
  const hasSchool = !!school.about || school.people?.length > 0
  useEffect(() => { setMenu(false) }, [route])

  const today = new Date().toISOString().slice(0, 10)
  const next = events?.filter(e => (e.ends_on || e.starts_on) >= today).sort((a, b) => (a.starts_on < b.starts_on ? -1 : 1))[0]
  const nav = [['', 'Home'], ['about', 'About'], ['events', 'Events'], ['news', 'News'], ['gallery', 'Gallery'], ['executives', 'Executives'], ...(hasSchool ? [['school', 'Our school']] : []), ['contact', 'Contact']]
  const openEvent = e => { window.location.hash = '#/events/' + e.id }
  const pillars = <div className="lp-cols">{PILLARS.map(([t, d]) => <div className="card pillar" key={t}><span className="picon">{ICONS[t]}</span><h3>{t}</h3><p className="muted">{d}</p></div>)}</div>
  const upcomingCount = events ? events.filter(e => (e.ends_on || e.starts_on) >= today).length : 0
  const years = sets.map(s => s.start_year).filter(Number.isFinite)
  const since = years.length ? Math.min(...years) : 1973

  let body
  if (page === 'about') {
    body = (
      <>
        <PageBanner full title="About us" subtitle="Lafrosa National, the old students’ association of Lagos African Church Grammar School" />
        <section className="lp-sec"><div className="wrap"><h2>Our mission</h2><p className="lp-lead prewrap">{settings.about_text || DEFAULT_ABOUT}</p>{pillars}</div></section>
        <section className="lp-sec lp-alt"><div className="wrap"><h2>Our history</h2><Timeline items={milestones} /></div></section>
      </>
    )
  } else if (page === 'events') {
    const ev = id && events ? events.find(e => String(e.id) === id) : null
    body = id ? (
      <>
        <PageBanner full title={ev ? ev.title : 'Event'} subtitle="Lafrosa National" />
        <section className="lp-sec"><div className="wrap">
          <p><a className="link" href="#/events">← All events</a></p>
          {events === null ? <p className="muted pulse">Loading…</p> : ev ? <EventBody event={ev} me={me || null} onSignIn={onSignIn} hideTitle /> : <p className="muted">That event could not be found.</p>}
        </div></section>
      </>
    ) : (
      <>
        <PageBanner full title="Events" subtitle="Conventions, meetings and gatherings of the national body" />
        <section className="lp-sec"><div className="wrap"><EventsList events={events} onOpen={openEvent} /></div></section>
      </>
    )
  } else if (page === 'news') {
    body = (<><PageBanner full title="News" subtitle="From the association and the school" /><section className="lp-sec"><div className="wrap"><NewsBoard news={news} /></div></section></>)
  } else if (page === 'gallery') {
    body = (<><PageBanner full title="Gallery" subtitle="Moments from our gatherings" /><section className="lp-sec"><div className="wrap"><AlbumsView photos={photos} albums={albums} /></div></section></>)
  } else if (page === 'executives') {
    body = (<><PageBanner full title="National executives" subtitle="The officers who run the association on our behalf" /><section className="lp-sec"><div className="wrap"><ExecutivesBoard execs={execs} /></div></section></>)
  } else if (page === 'school') {
    body = (<><PageBanner full title="Our school" subtitle="Lagos African Church Grammar School, Ifako-Agege" /><section className="lp-sec"><div className="wrap"><SchoolBoard about={school.about} people={school.people} /></div></section></>)
  } else if (page === 'contact') {
    body = (
      <>
        <PageBanner full title="Contact us" subtitle="We would love to hear from you" />
        <section className="lp-sec"><div className="wrap">
          <div className="card contactcard">
            {settings.contact_email || settings.contact_phone || settings.contact_address ? (
              <dl className="kv">
                {settings.contact_email && <div><dt>Email</dt><dd><a href={'mailto:' + settings.contact_email}>{settings.contact_email}</a></dd></div>}
                {settings.contact_phone && <div><dt>Phone</dt><dd><a href={'tel:' + settings.contact_phone.replace(/\s/g, '')}>{settings.contact_phone}</a></dd></div>}
                {settings.contact_address && <div><dt>Address</dt><dd className="prewrap">{settings.contact_address}</dd></div>}
              </dl>
            ) : <p className="muted">Contact details will be added here soon. Members can reach the executives through the chat rooms once they have joined.</p>}
            {!memberMode && <p><button className="btn" onClick={onJoin}>Join the association</button> <button className="btn ghost" onClick={onSignIn}>Member sign in</button></p>}
          </div>
        </div></section>
      </>
    )
  } else {
    body = (
      <>
        <section className="phero" style={settings.hero_image ? { backgroundImage: `linear-gradient(rgba(7,40,28,.8), rgba(7,40,28,.8)), url(${photoUrl(settings.hero_image)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}>
          <div className="wrap">
            <img className="lp-logo" src="/logo.png" alt="Lafrosa National crest" width="104" height="104" />
            <p className="lp-kicker">Lagos African Church Grammar School, Ifako-Agege</p>
            <h1>Once a Lafrosa, always a Lafrosa</h1>
            <p className="lp-motto">Knowledge is best with God.</p>
            <p className="heroline">One family of old students, from every set, with one home online. Catch up with classmates, follow what the association is doing, and read how its money is used.</p>
            <p className="lp-cta">{memberMode ? <button className="btn lp-light" onClick={memberBack}>Back to my account</button> : <><button className="btn lp-light" onClick={onJoin}>Join the association</button> <button className="btn ghost lp-ghost" onClick={onSignIn}>Member sign in</button> <InstallButton className="btn ghost lp-ghost" /></>}</p>
          </div>
        </section>
        {next && (
          <div className="wrap evfloat">
            <div className="evcard">
              <span className="evlabel">Upcoming event</span>
              <div className="evdate"><b>{new Date(next.starts_on + 'T00:00:00').getDate()}</b><span>{new Date(next.starts_on + 'T00:00:00').toLocaleDateString([], { month: 'short', year: 'numeric' })}</span></div>
              <div className="evtext">
                <h3>{next.title}</h3>
                <p>{next.venue}</p>
                <p className="evbtns"><a className="btn lp-light small" href={'#/events/' + next.id}>View event</a> {!memberMode && <button className="btn ghost lp-ghost small" onClick={onJoin}>Join with us</button>}</p>
              </div>
              <CountdownBoxes date={next.starts_on} />
            </div>
          </div>
        )}
        <section className="statband"><div className="wrap statgrid">
          <div><b>{sets.length || 51}</b><span>graduating sets</span></div>
          <div><b>{since}</b><span>where our story begins</span></div>
          <div><b>{upcomingCount}</b><span>upcoming event{upcomingCount === 1 ? '' : 's'}</span></div>
        </div></section>
        <section className="lp-sec"><div className="wrap">
          <div className={'split' + (settings.about_image ? '' : ' nosplit')}>
            {settings.about_image && <img className="splitimg" src={photoUrl(settings.about_image)} alt="" loading="lazy" />}
            <div className="splittext"><h2>One family, every set</h2><p className="lp-lead prewrap">{settings.about_text || DEFAULT_ABOUT}</p><p><a className="btn small" href="#/about">Read our story</a></p></div>
          </div>
          {pillars}
        </div></section>
        <section className="lp-sec lp-alt"><div className="wrap"><div className="sechead"><h2>Latest news</h2><a className="link" href="#/news">All news</a></div><NewsBoard news={news?.slice(0, 3) ?? null} compact /></div></section>
        <section className="lp-sec"><div className="wrap"><div className="sechead"><h2>Moments from our gatherings</h2><a className="link" href="#/gallery">Open the gallery</a></div><Gallery photos={photos} limit={4} /></div></section>
        {execs?.length > 0 && <section className="lp-sec lp-alt"><div className="wrap"><div className="sechead"><h2>National executives</h2><a className="link" href="#/executives">Meet the executives</a></div><ExecutivesBoard execs={execs.slice(0, 4)} /></div></section>}
        {!memberMode && <section className="lp-join"><div className="wrap"><h2>Are you a Lafrosa member?</h2><p>Create your account, join your set and be part of the conversation. Your set coordinator will confirm your membership.</p><button className="btn lp-light" onClick={onJoin}>Join the association</button></div></section>}
      </>
    )
  }

  return (
    <div className="lp pub">
      <TopBar settings={settings} />
      <header className="pubhead">
        <div className="wrap pubbar">
          <a className="brand" href="#/"><img src="/logo.png" alt="" width="46" height="46" />Lafrosa National</a>
          <nav className={'pubnav' + (menu ? ' open' : '')} aria-label="Main">
            {nav.map(([k, l]) => <a key={k} href={'#/' + k} aria-current={page === k ? 'page' : undefined}>{l}</a>)}
          </nav>
          {memberMode ? <button className="btn small" onClick={memberBack}>My account</button> : <><button className="btn ghost small hide-m" onClick={onSignIn}>Sign in</button><button className="btn small" onClick={onJoin}>Join</button></>}
          <button className="btn ghost small menubtn" onClick={() => setMenu(m => !m)} aria-expanded={menu} aria-label="Menu">Menu</button>
        </div>
      </header>
      <main>{body}</main>
      <SiteFooter settings={settings} nav={nav} onSignIn={onSignIn} onJoin={onJoin} memberMode={memberMode} />
    </div>
  )
}
