import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { openChannel } from './live'

export function useDMs(profile, activeId, blockedIds) {
  const me = profile?.id
  const [all, setAll] = useState([])
  const [reads, setReads] = useState(null) // null until loaded; then { personId: time they were last read up to }
  const visible = useMemo(() => all.filter(m => !blockedIds?.has(m.sender_id === me ? m.recipient_id : m.sender_id)), [all, blockedIds, me])

  useEffect(() => {
    if (!me) { setAll([]); setReads(null); return }
    let alive = true
    supabase.from('dm_reads').select('peer_id, read_up_to').then(({ data }) => {
      if (alive) setReads(Object.fromEntries((data || []).map(r => [r.peer_id, r.read_up_to])))
    })
    const load = () => supabase.from('direct_messages').select('*').order('created_at', { ascending: false }).limit(500)
      .then(({ data }) => { if (alive && data) setAll(data.reverse()) })
    load()
    const stop = openChannel('dm-' + me, {}, ch => ch
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: 'recipient_id=eq.' + me },
        p => setAll(m => (m.some(x => x.id === p.new.id) ? m : [...m, p.new])))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'direct_messages' },
        p => setAll(m => m.filter(x => x.id !== p.old.id))), load)
    return () => { alive = false; stop() }
  }, [me])

  // opening a chat marks everything from that person as read, and the account remembers it on every device
  useEffect(() => {
    if (!activeId || !me || reads === null) return
    const latest = all.filter(m => m.sender_id === activeId && m.recipient_id === me).map(m => m.created_at).sort().pop()
    if (!latest) return
    if (reads[activeId] && new Date(reads[activeId]) >= new Date(latest)) return
    setReads(r => ({ ...r, [activeId]: latest }))
    supabase.from('dm_reads').upsert({ reader_id: me, peer_id: activeId, read_up_to: latest }, { onConflict: 'reader_id,peer_id' })
      .then(({ error }) => { if (error) console.error('Failed to save direct-message read status:', error) })
  }, [activeId, all, me, reads])

  const unread = useMemo(() => {
    const u = {}
    if (reads === null) return u
    for (const m of visible) {
      if (m.recipient_id === me && m.sender_id !== activeId && (!reads[m.sender_id] || new Date(m.created_at) > new Date(reads[m.sender_id]))) u[m.sender_id] = (u[m.sender_id] || 0) + 1
    }
    return u
  }, [visible, reads, me, activeId])

  const people = useMemo(() => {
    const map = new Map()
    for (const m of visible) {
      const mine = m.sender_id === me
      const id = mine ? m.recipient_id : m.sender_id
      map.set(id, { id, name: mine ? m.recipient_name : m.sender_name, avatar: mine ? m.recipient_avatar : m.sender_avatar, last: m.body, at: m.created_at })
    }
    return [...map.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 15)
  }, [visible, me])

  const thread = id => visible.filter(m => (m.sender_id === id && m.recipient_id === me) || (m.sender_id === me && m.recipient_id === id))
  const send = async (to, body) => {
    const { data, error } = await supabase.from('direct_messages').insert({ sender_id: me, recipient_id: to, body }).select().single()
    if (error) return error.code === '42501' ? 'This message could not be sent.' : error.message
    setAll(m => (m.some(x => x.id === data.id) ? m : [...m, data]))
    return null
  }
  const remove = async id => {
    const { error } = await supabase.from('direct_messages').delete().eq('id', id)
    if (error) return error.message
    setAll(m => m.filter(x => x.id !== id))
    return null
  }
  return { people, unread, thread, send, remove }
}
