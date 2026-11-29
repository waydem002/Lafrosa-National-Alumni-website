import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const cache = new Map()
function signed(path, version) {
  const key = path + '#' + version
  if (!cache.has(key)) cache.set(key, supabase.storage.from('avatars').createSignedUrl(path, 3600).then(({ data }) => data?.signedUrl || null))
  return cache.get(key)
}

// `online` true = green dot, false = grey dot, undefined = no dot
export default function Avatar({ path, name = '', size = 56, version = 0, online }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    setUrl(null)
    if (!path) return
    let alive = true
    signed(path, version).then(u => { if (alive) setUrl(u ? u + '&v=' + version : null) })
    return () => { alive = false }
  }, [path, version])
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')
  return (
    <span className="avwrap" style={{ width: size, height: size }}>
      {url
        ? <img className="avatar" src={url} alt={name} width={size} height={size} />
        : <div className="avatar ph" style={{ width: size, height: size }} aria-label={name}>{initials || '?'}</div>}
      {online !== undefined && <i className={'dot ' + (online ? 'on' : 'off')} role="img" aria-label={online ? 'online' : 'offline'} />}
    </span>
  )
}
