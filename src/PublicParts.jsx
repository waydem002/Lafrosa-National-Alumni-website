export function TopBar({ settings }) {
  if (!settings.contact_email && !settings.contact_phone) return null
  return (
    <div className="pubtop"><div className="wrap">
      {settings.contact_email && <span>Email: <a href={'mailto:' + settings.contact_email}>{settings.contact_email}</a></span>}
      {settings.contact_phone && <span>Phone: <a href={'tel:' + settings.contact_phone.replace(/\s/g, '')}>{settings.contact_phone}</a></span>}
    </div></div>
  )
}

export function SiteFooter({ settings, nav, onSignIn, onJoin, memberMode }) {
  return (
    <footer className="pubfoot">
      <div className="wrap footgrid">
        <div>
          <img src="/logo.png" alt="" width="56" height="56" style={{ borderRadius: '50%', marginBottom: 12 }} />
          <h4>Lafrosa National</h4>
          <p>Lagos African Church Grammar School Old Students’ Association, Ifako-Agege, Lagos.</p>
          <p className="footmotto">Knowledge is best with God.</p>
        </div>
        <div>
          <h4>Contact</h4>
          {settings.contact_email || settings.contact_phone || settings.contact_address ? (
            <>
              {settings.contact_email && <a href={'mailto:' + settings.contact_email}>{settings.contact_email}</a>}
              {settings.contact_phone && <a href={'tel:' + settings.contact_phone.replace(/\s/g, '')}>{settings.contact_phone}</a>}
              {settings.contact_address && <p>{settings.contact_address}</p>}
            </>
          ) : <p>Contact details will be added soon.</p>}
        </div>
        <div>
          <h4>Quick links</h4>
          {nav.map(([k, l]) => <a key={k} href={'#/' + k}>{l}</a>)}
        </div>
        {!memberMode && (
          <div>
            <h4>Members</h4>
            <a href="#/" onClick={e => { e.preventDefault(); onSignIn() }}>Sign in</a>
            <a href="#/" onClick={e => { e.preventDefault(); onJoin() }}>Join the association</a>
          </div>
        )}
      </div>
      <div className="footbar"><div className="wrap">© {new Date().getFullYear()} Lafrosa National. Once a Lafrosa, always a Lafrosa.</div></div>
    </footer>
  )
}
