import { useEffect, useState } from 'react'
import { openChannel } from './live'

// Who is online right now. Uses a private channel that only approved members may join.
export function usePresence(profile) {
  const [online, setOnline] = useState([])
  const id = profile?.id
  useEffect(() => {
    if (!id) { setOnline([]); return }
    const stop = openChannel('online', { presence: { key: id } },
      ch => ch.on('presence', { event: 'sync' }, () => {
        setOnline(Object.values(ch.presenceState()).map(a => a[0]).filter(Boolean))
      }),
      ch => ch.track({ id, name: profile.full_name, avatar: profile.avatar_path, set: profile.sets?.label }))
    return stop
  }, [id])
  return online
}
