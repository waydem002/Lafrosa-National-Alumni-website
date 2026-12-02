import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import PhotoUpload from './PhotoUpload.jsx'
import PasswordInput from './PasswordInput.jsx'
import { longDate } from './SiteParts.jsx'
import { toast } from './toast'

export default function ProfilePage({ me, email, blocks, onChanged, onSignOut }) {
  const [name, setName] = useState(me.full_name)
  const [phone, setPhone] = useState('')
  const [msg, setMsg] = useState('')
  const [pmsg, setPmsg] = useState('')
  useEffect(() => { supabase.rpc('my_phone').then(({ data }) => setPhone(data || '')) }, [])

  async function save(e) {
    e.preventDefault(); setMsg('')
    const { error } = await supabase.from('profiles').update({ full_name: name.trim(), phone: phone.trim() || null }).eq('id', me.id)
    if (error) setMsg(error.message); else { toast('Profile saved'); onChanged() }
  }
  async function changePassword(e) {
    e.preventDefault(); setPmsg('')
    const f = new FormData(e.target)
    if (f.get('pw') !== f.get('pw2')) { setPmsg('The two passwords do not match.'); return }
    const { error } = await supabase.auth.updateUser({ password: f.get('pw') })
    if (error) setPmsg(error.message); else { toast('Password changed'); e.target.reset() }
  }

  return (
    <section className="profile">
      <h1>Your profile</h1>
      <div className="card">
        <PhotoUpload profile={me} onDone={onChanged} />
        <dl className="kv">
          <div><dt>Email</dt><dd>{email || '—'}</dd></div>
          <div><dt>Set</dt><dd>Set of {me.sets?.label}</dd></div>
          <div><dt>Role</dt><dd>{me.role}</dd></div>
          <div><dt>Member since</dt><dd>{longDate(me.created_at || Date.now())}</dd></div>
        </dl>
      </div>

      <form className="card fld" onSubmit={save}>
        <h3>Your details</h3>
        <label htmlFor="pn">Full name</label><input id="pn" value={name} onChange={e => setName(e.target.value)} required />
        <label htmlFor="pp">Phone number (only coordinators and executives can see it)</label><input id="pp" type="tel" value={phone} onChange={e => setPhone(e.target.value)} />
        <button className="btn">Save changes</button> {msg && <span className="msg err">{msg}</span>}
        <p className="muted small-text">Your name on messages you already sent stays as it was.</p>
      </form>

      <form className="card fld" onSubmit={changePassword}>
        <h3>Change your password</h3>
        <PasswordInput id="pw" name="pw" label="New password (at least 8 characters)" />
        <PasswordInput id="pw2" name="pw2" label="Type it again" />
        <button className="btn">Change password</button> {pmsg && <span className="msg err">{pmsg}</span>}
      </form>

      <div className="card">
        <h3>People you blocked</h3>
        {blocks.list.length === 0 ? <p className="muted">You have not blocked anyone.</p> : (
          <ul className="plain">{blocks.list.map(b => (
            <li key={b.blocked_id}>{b.blocked_name || 'Member'} <button className="link" onClick={() => blocks.unblock(b.blocked_id)}>Unblock</button></li>
          ))}</ul>
        )}
      </div>
      <p><button className="btn ghost" onClick={onSignOut}>Sign out</button></p>
    </section>
  )
}
