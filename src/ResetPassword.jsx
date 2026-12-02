import { useState } from 'react'
import { supabase } from './supabase'
import PasswordInput from './PasswordInput.jsx'

// Shown after a member clicks the link in their reset email.
export default function ResetPassword({ onDone }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.target)
    if (f.get('pw') !== f.get('pw2')) { setError('The two passwords do not match.'); return }
    setBusy(true); setError('')
    const { error } = await supabase.auth.updateUser({ password: f.get('pw') })
    if (error) { setError(error.message); setBusy(false); return }
    window.history.replaceState(null, '', window.location.pathname)
    onDone()
  }
  return (
    <main className="wrap">
      <section className="card narrow">
        <h1>Choose a new password</h1>
        <form className="fld" onSubmit={submit}>
          <PasswordInput id="rp" name="pw" label="New password (at least 8 characters)" />
          <PasswordInput id="rp2" name="pw2" label="Type it again" />
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
          {error && <p className="msg err">{error}</p>}
        </form>
      </section>
    </main>
  )
}
