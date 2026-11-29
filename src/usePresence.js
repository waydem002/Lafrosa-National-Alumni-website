import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Who is online right now. Uses a private channel that only approved members may join.
export function usePresence(profile) {
  const [online, setOnline] = useState([])
  const id = profile?.id
  useEffect(() => {
    if (!id) { setOnline([]); return }
    const ch = supabase.channel('online', { config: { private: true, presence: { key: id } } })
    ch.on('presence', { event: 'sync' }, () => {
      setOnline(Object.values(ch.presenceState()).map(a => a[0]).filter(Boolean))
    }).subscribe(async status => {
      if (status === 'SUBSCRIBED') await ch.track({ id, name: profile.full_name, avatar: profile.avatar_path, set: profile.sets?.label })
    })
    return () => { supabase.removeChannel(ch) }
  }, [id])
  return online
}
