import { useEffect, useState } from 'react'
import Avatar from './Avatar.jsx'

export default function UserMenu({ me, onProfile, onSignOut }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const close = e => { if (!e.target.closest?.('.umenu')) setOpen(false) }
    const key = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('click', close); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div className="umenu">
      <button className="uavatar" onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu">
        <Avatar path={me.avatar_path} name={me.full_name} size={42} />
      </button>
      {open && (
        <div className="umenu-pop" role="menu">
          <div className="umenu-who"><b>{me.full_name}</b><span>Set of {me.sets?.label} · {me.role}</span></div>
          <button role="menuitem" onClick={() => { setOpen(false); onProfile() }}>Your profile</button>
          <button role="menuitem" onClick={onSignOut}>Sign out</button>
        </div>
      )}
    </div>
  )
}
