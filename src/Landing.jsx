import InstallButton from './InstallButton.jsx'
import { CountdownCard, NewsBoard, EventsList, Gallery, Executives, SchoolBoard, useSiteContent, useEvents, useGallery, useSchool } from './SiteParts.jsx'

export default function Landing({ onSignIn, onJoin }) {
  const { news, execs } = useSiteContent(6)
  const events = useEvents()
  const photos = useGallery(60)
  const school = useSchool()
  const hasSchool = !!school.about || school.people?.length > 0
  return (
    <div className="lp">
      <header className="lp-top">
        <div className="wrap lp-bar">
          <a className="brand" href="#top"><img src="/logo.png" alt="" width="40" height="40" />Lafrosa National</a>
          <nav aria-label="Main"><a href="#about">About</a><a href="#news">News</a><a href="#activities">Activities</a><a href="#gallery">Gallery</a>{hasSchool && <a href="#school">Our school</a>}{execs?.length > 0 && <a href="#executives">Executives</a>}</nav>
          <button className="btn ghost small" onClick={onSignIn}>Sign in</button>
          <button className="btn small" onClick={onJoin}>Join</button>
        </div>
      </header>

      <section className="lp-hero" id="top">
        <div className="wrap lp-hero-grid">
          <div>
            <img className="lp-logo" src="/logo.png" alt="Lafrosa National crest" width="120" height="120" />
            <p className="lp-kicker">Lagos African Church Grammar School, Ifako-Agege</p>
            <h1>Once a Lafrosa, always a Lafrosa</h1>
            <p className="lp-motto">Knowledge is best with God.</p>
            <p>One family of old students, from every set, with one home online. Catch up with classmates, follow what the association is doing, and read how its money is used.</p>
            <p className="lp-cta"><button className="btn lp-light" onClick={onJoin}>Join the association</button> <button className="btn ghost lp-ghost" onClick={onSignIn}>Member sign in</button> <InstallButton className="btn ghost lp-ghost" /></p>
          </div>
          <CountdownCard />
        </div>
      </section>

      <section id="about" className="lp-sec"><div className="wrap">
        <h2>One family, every set</h2>
        <p className="lp-lead">Lafrosa National is the old students’ association of Lagos African Church Grammar School. We bring every graduating set together to support one another and the school we all came from.</p>
        <div className="lp-cols">
          <div className="card"><h3>Chat rooms</h3><p className="muted">A general room for every set, a private room for each set, and one-to-one chats with classmates.</p></div>
          <div className="card"><h3>Open books</h3><p className="muted">Reports from the executives on what the association has done and how its money was used.</p></div>
          <div className="card"><h3>Verified members</h3><p className="muted">Each new member is confirmed by their set coordinator, so the community stays for real old students.</p></div>
        </div>
      </div></section>

      <section id="news" className="lp-sec lp-alt"><div className="wrap"><h2>From the association and the school</h2><NewsBoard news={news} /></div></section>
      <section id="activities" className="lp-sec"><div className="wrap"><h2>What the national body is doing</h2><EventsList events={events} /></div></section>
      <section id="gallery" className="lp-sec lp-alt"><div className="wrap"><h2>Moments from our gatherings</h2><Gallery photos={photos} /></div></section>
      {hasSchool && <section id="school" className="lp-sec"><div className="wrap"><h2>Our school</h2><SchoolBoard about={school.about} people={school.people} /></div></section>}
      {execs?.length > 0 && <section id="executives" className={hasSchool ? 'lp-sec lp-alt' : 'lp-sec'}><div className="wrap"><h2>National executives</h2><Executives execs={execs} /></div></section>}

      <section className="lp-join"><div className="wrap">
        <h2>Are you a Lafrosa member?</h2>
        <p>Create your account, join your set and be part of the conversation. Your set coordinator will confirm your membership.</p>
        <button className="btn lp-light" onClick={onJoin}>Join the association</button>
      </div></section>

      <footer className="lp-foot"><div className="wrap">
        <img src="/logo.png" alt="" width="40" height="40" style={{ borderRadius: '50%' }} />
        <p><b>Lafrosa National</b><br />Lagos African Church Grammar School Old Students’ Association<br />Ifako-Agege, Lagos</p>
      </div></footer>
    </div>
  )
}
