import { useState } from 'react'
import { supabase } from './supabase'
import { uploadAvatar } from './avatar'
import Forgot from './Forgot.jsx'

function PasswordField({ mode }) {
  const [show, setShow] = useState(false)
  return (
    <>
      <label htmlFor="password">Password</label>
      <div className="pwrap">
        <input id="password" name="password" type={show ? 'text' : 'password'} required minLength={8} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
        <button type="button" className="eye" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
          {show
            ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>
            : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}
        </button>
      </div>
    </>
  )
}

export default function Auth({ sets, initialMode = 'signin', onBack }) {
  const [mode, setMode] = useState(initialMode)
  const [forgot, setForgot] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    setBusy(true); setMsg({ type: '', text: '' })
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') })
      if (error) setMsg({ type: 'err', text: error.message })
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: f.get('email'),
        password: f.get('password'),
        options: { data: { full_name: f.get('full_name'), phone: f.get('phone'), set_id: Number(f.get('set_id')) } },
      })
      const photo = f.get('photo')
      if (error) setMsg({ type: 'err', text: error.message })
      else if (!data.session) setMsg({ type: 'ok', text: 'Check your email and click the confirmation link, then sign in. You can add your photo right after you sign in.' })
      else if (photo && photo.size) { try { await uploadAvatar(data.user.id, photo) } catch { /* can add it later on the next screen */ } }
    }
    setBusy(false)
  }

  if (forgot) return <Forgot onBack={() => setForgot(false)} />

  return (
    <section className="card narrow">
      <h1>{mode === 'signin' ? 'Sign in' : 'Join Lafrosa National'}</h1>
      <form onSubmit={submit} className="fld">
        {mode === 'signup' && (
          <>
            <label htmlFor="full_name">Full name</label>
            <input id="full_name" name="full_name" required autoComplete="name" />
            <label htmlFor="set_id">Your set</label>
            <select id="set_id" name="set_id" required defaultValue="">
              <option value="" disabled>Choose your set</option>
              {sets.map(s => <option key={s.id} value={s.id}>Set of {s.label}</option>)}
            </select>
            <label htmlFor="phone">Phone number (optional)</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" />
            <label htmlFor="photo">Your photo (optional)</label>
            <input id="photo" name="photo" type="file" accept="image/*" />
          </>
        )}
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" />
        <PasswordField mode={mode} />
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Request membership'}</button>
        {msg.text && <p className={'msg ' + msg.type} role="status">{msg.text}</p>}
      </form>
      <p className="muted">
        {mode === 'signin' ? 'New here? ' : 'Already a member? '}
        <button className="link" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMsg({ type: '', text: '' }) }}>
          {mode === 'signin' ? 'Join the association' : 'Sign in'}
        </button>
      </p>
      {mode === 'signin' && <p><button type="button" className="link" onClick={() => setForgot(true)}>Forgot your password?</button></p>}
      {onBack && <p><button className="link" onClick={onBack}>← Back to the home page</button></p>}
    </section>
  )
}
