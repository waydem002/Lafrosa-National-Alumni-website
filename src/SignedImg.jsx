import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const cache = new Map()
// A picture from a private storage bucket, shown through a short-lived signed link.
export default function SignedImg({ bucket, path, alt = '', className = '' }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    setUrl(null)
    if (!path) return
    let alive = true
    const key = bucket + '/' + path
    if (!cache.has(key)) cache.set(key, supabase.storage.from(bucket).createSignedUrl(path, 3600).then(({ data }) => data?.signedUrl || null))
    cache.get(key).then(u => { if (alive) setUrl(u) })
    return () => { alive = false }
  }, [bucket, path])
  return url ? <img className={className} src={url} alt={alt} loading="lazy" /> : <div className={className + ' ph'} aria-hidden="true" />
}
