import { useState } from 'react'
import { uploadAvatar } from './avatar'
import Avatar from './Avatar.jsx'

export default function PhotoUpload({ profile, onDone, compact }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  async function pick(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setBusy(true); setError('')
    try { await uploadAvatar(profile.id, file); setVersion(v => v + 1); onDone?.() }
    catch (err) { setError(err.message) }
    setBusy(false)
  }
  const label = busy ? 'Uploading…' : profile.avatar_path ? 'Change photo' : 'Add your photo'
  const input = <input type="file" accept="image/*" onChange={pick} disabled={busy} hidden />

  if (compact) return (
    <div>
      <label className="btn ghost small" style={{ display: 'inline-block' }}>{label}{input}</label>
      {error && <p className="msg err">{error}</p>}
    </div>
  )
  return (
    <div className="photo">
      <Avatar path={profile.avatar_path} name={profile.full_name} size={88} version={version} />
      <div>
        <label className="btn ghost small" style={{ display: 'inline-block' }}>{label}{input}</label>
        <p className="muted small-text">A clear picture of your face helps your coordinator confirm you.</p>
        {error && <p className="msg err">{error}</p>}
      </div>
    </div>
  )
}
