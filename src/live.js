import { supabase } from './supabase'

// Opens a private live channel using the current sign-in token, and quietly retries
// (with growing pauses) if Supabase refuses or drops it, for example right after a returning visit.
export function openChannel(name, config, setup, onJoined) {
  let ch = null, timer = null, stopped = false, tries = 0
  const start = async () => {
    if (stopped) return
    const { data } = await supabase.auth.getSession()
    if (!data.session) return
    await supabase.realtime.setAuth(data.session.access_token)
    if (stopped) return
    ch = supabase.channel(name, { config: { private: true, ...config } })
    setup(ch)
    ch.subscribe((status) => {
      if (stopped) return
      if (status === 'SUBSCRIBED') { tries = 0; onJoined?.(ch) }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        supabase.removeChannel(ch); ch = null
        tries += 1
        timer = setTimeout(start, Math.min(30000, 1000 * 2 ** tries))
      }
    })
  }
  start()
  return () => { stopped = true; clearTimeout(timer); if (ch) supabase.removeChannel(ch) }
}
