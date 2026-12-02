import { useState } from 'react'
import { supabase } from './supabase'

export default function Forgot({ onBack }) {
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    const { error } = await supabase.auth.resetPasswordForEmail(new FormData(e.target).get('email'), { redirectTo: window.location.origin })
    if (error) setError(error.message); else setSent(true)
    setBusy(false)
  }
  return (
    <section className="card narrow">
      <h1>Reset your password</h1>
      {sent ? <p>If that email belongs to a member, a link to choose a new password is on its way. Check your inbox and your spam folder.</p> : (
        <form className="fld" onSubmit={submit}>
          <label htmlFor="fe">Your email</label><input id="fe" name="email" type="email" required autoComplete="email" />
          <button className="btn" disabled={busy}>{busy ? 'Please wait…' : 'Send reset link'}</button>
          {error && <p className="msg err">{error}</p>}
        </form>
      )}
      <p><button className="link" onClick={onBack}>← Back to sign in</button></p>
    </section>
  )
}
