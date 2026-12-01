import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import Auth from './Auth.jsx'
import PhotoUpload from './PhotoUpload.jsx'
import ChatPage from './ChatPage.jsx'
import Landing from './Landing.jsx'
import MemberHome from './MemberHome.jsx'
import Avatar from './Avatar.jsx'
import { ExecutivesPage, NewsPage, ActivitiesPage, GalleryPage, SchoolPage } from './Pages.jsx'
import ReportDialog from './ReportDialog.jsx'
import { useBlocks } from './useBlocks'
import { usePresence } from './usePresence'
import { useDMs } from './useDMs'
import Toaster from './Toaster.jsx'

// heavier sections load only when opened, which saves mobile data
const Review = lazy(() => import('./Review.jsx'))
const Books = lazy(() => import('./Books.jsx'))
const Marketplace = lazy(() => import('./Marketplace.jsx'))
const Moderation = lazy(() => import('./Moderation.jsx'))
const SiteAdmin = lazy(() => import('./SiteAdmin.jsx'))

const STAFF = ['coordinator', 'executive', 'admin']

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = still loading
  const [profile, setProfile] = useState(null)
  const [sets, setSets] = useState([])
  const [tab, setTab] = useState('home')
  const [view, setView] = useState({ kind: 'general' })
  const [error, setError] = useState('')
  const [page, setPage] = useState('landing')
  const [authMode, setAuthMode] = useState('signin')
  const [reportTarget, setReportTarget] = useState(null)
  const [hasExecs, setHasExecs] = useState(false)
  const [hasSchool, setHasSchool] = useState(false)
  const [offline, setOffline] = useState(!navigator.onLine)
  const [installEvt, setInstallEvt] = useState(null)

  const me = profile?.status === 'approved' ? profile : null
  const online = usePresence(me)
  const blocks = useBlocks(me)
  const dm = useDMs(me, tab === 'chat' && view.kind === 'dm' ? view.person.id : null, blocks.blockedIds)
  const onlineIds = useMemo(() => new Set(online.map(o => o.id)), [online])
  const unreadFrom = dm.people.find(p => dm.unread[p.id] > 0)
  const unreadTotal = Object.values(dm.unread).reduce((a, b) => a + b, 0)
  useEffect(() => { document.title = (unreadTotal > 0 ? `(${unreadTotal}) ` : '') + 'Lafrosa National' }, [unreadTotal])
  useEffect(() => {
    const on = () => setOffline(false), off = () => setOffline(true)
    const ask = e => { e.preventDefault(); setInstallEvt(e) }
    window.addEventListener('online', on); window.addEventListener('offline', off); window.addEventListener('beforeinstallprompt', ask)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); window.removeEventListener('beforeinstallprompt', ask) }
  }, [])
  useEffect(() => {
    if (!me) return
    supabase.from('executives').select('id', { count: 'exact', head: true }).then(({ count }) => setHasExecs((count || 0) > 0))
    Promise.all([
      supabase.from('school_people').select('id', { count: 'exact', head: true }),
      supabase.from('site_settings').select('value').eq('key', 'school_about').maybeSingle(),
    ]).then(([a, b]) => setHasSchool((a.count || 0) > 0 || !!b.data?.value))
  }, [me?.id])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    supabase.from('sets').select('id,label').order('start_year').then(({ data }) => setSets(data || []))
    return () => data.subscription.unsubscribe()
  }, [])

  function loadProfile() {
    if (!session) { setProfile(null); return }
    setError('')
    supabase.from('profiles').select('id, full_name, set_id, role, status, avatar_path, created_at, sets(label)').eq('id', session.user.id).single()
      .then(({ data, error }) => { if (error) setError(error.message); else setProfile(data) })
  }
  useEffect(loadProfile, [session])

  const signOut = () => { setView({ kind: 'general' }); setTab('home'); setPage('landing'); supabase.auth.signOut() }
  const goAuth = mode => { setAuthMode(mode); setPage('auth') }

  if (session === null && page === 'landing') return <Landing onSignIn={() => goAuth('signin')} onJoin={() => goAuth('signup')} />

  return (
    <>
      <Toaster />
      {offline && <div className="offline" role="status">You are offline. Messages will not send until you reconnect.</div>}
      <header className="top">
        <div className="wrap bar">
          <a className="brand" href="/"><img src="/logo.png" alt="" width="40" height="40" />Lafrosa National</a>
          {session && (
            <div className="hright">
              {me && <span className="userchip"><Avatar path={me.avatar_path} name={me.full_name} size={32} />{me.full_name.split(' ')[0]}</span>}
              {installEvt && <button className="btn small lp-light" onClick={async () => { installEvt.prompt(); await installEvt.userChoice; setInstallEvt(null) }}>Install app</button>}
              <button className="btn ghost small" onClick={signOut}>Sign out</button>
            </div>
          )}
        </div>
      </header>
      <main className="wrap">
        <Suspense fallback={<p className="muted pulse">Loading…</p>}>
        {session === undefined && <p className="muted pulse">Loading…</p>}
        {session === null && <Auth key={authMode} sets={sets} initialMode={authMode} onBack={() => setPage('landing')} />}
        {session && error && <p className="msg err">{error}</p>}
        {session && profile && profile.status === 'pending' && (
          <section className="card narrow">
            <h1>Waiting for approval</h1>
            <p>Thank you, {profile.full_name}. Your set coordinator for <b>{profile.sets?.label}</b> will confirm your membership. You can come back and sign in any time to check.</p>
            <PhotoUpload profile={profile} onDone={loadProfile} />
          </section>
        )}
        {session && profile && profile.status === 'rejected' && (
          <section className="card narrow">
            <h1>Membership not confirmed</h1>
            <p>Your request could not be confirmed. Please contact your set coordinator or the association executives.</p>
          </section>
        )}
        {me && (
          <>
            <nav className="tabs" aria-label="Sections">
              {[['home', 'Home'], ['chat', 'Chat rooms' + (unreadFrom ? ' •' : '')], ['news', 'News'], ['activities', 'Activities'], ['gallery', 'Gallery'], ['market', 'Marketplace'], ...(hasExecs ? [['executives', 'Executives']] : []), ...(hasSchool ? [['school', 'Our school']] : []), ['books', 'Open books']].map(([k, l]) => (
                <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>
              ))}
              {['admin', 'executive', 'coordinator'].includes(me.role) && <span className="tabsep" aria-hidden="true" />}
              {['admin', 'executive'].includes(me.role) && <button aria-pressed={tab === 'site'} onClick={() => setTab('site')}>Website</button>}
              {STAFF.includes(me.role) && <button aria-pressed={tab === 'review'} onClick={() => setTab('review')}>Approve members</button>}
              {STAFF.includes(me.role) && <button aria-pressed={tab === 'moderation'} onClick={() => setTab('moderation')}>Moderation</button>}
            </nav>
            {tab === 'home' && (
              <MemberHome me={me} onNavigate={setTab} blocks={blocks} onProfileChanged={loadProfile}
                unread={Object.values(dm.unread).reduce((a, b) => a + b, 0)} onlineCount={online.length} />
            )}
            {tab === 'chat' && <ChatPage me={me} online={online} onlineIds={onlineIds} dm={dm} view={view} setView={setView} blocks={blocks} onReport={setReportTarget} />}
            {tab === 'executives' && <ExecutivesPage />}
            {tab === 'school' && <SchoolPage />}
            {tab === 'news' && <NewsPage />}
            {tab === 'activities' && <ActivitiesPage />}
            {tab === 'gallery' && <GalleryPage />}
            {tab === 'market' && <Marketplace me={me} blocks={blocks} onReport={setReportTarget} onMessage={person => { setView({ kind: 'dm', person }); setTab('chat') }} />}
            {tab === 'books' && <Books profile={me} />}
            {tab === 'site' && <SiteAdmin profile={me} />}
            {tab === 'review' && <Review />}
            {tab === 'moderation' && <Moderation me={me} />}
          </>
        )}
        </Suspense>
      </main>
      {reportTarget && <ReportDialog target={reportTarget} blocks={blocks} onClose={() => setReportTarget(null)} />}
      {me && tab !== 'chat' && unreadFrom && (
        <button className="dockchip" onClick={() => { setView({ kind: 'dm', person: { id: unreadFrom.id, name: unreadFrom.name, avatar: unreadFrom.avatar } }); setTab('chat') }}>
          New message from {unreadFrom.name}{dm.unread[unreadFrom.id] > 1 ? ` (${dm.unread[unreadFrom.id]})` : ''}
        </button>
      )}
    </>
  )
}
