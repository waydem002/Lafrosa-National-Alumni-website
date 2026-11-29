import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

export function useBlocks(me) {
  const id = me?.id
  const [list, setList] = useState([])
  useEffect(() => {
    if (!id) { setList([]); return }
    supabase.from('blocks').select('blocked_id, blocked_name').order('created_at').then(({ data }) => setList(data || []))
  }, [id])
  const blockedIds = useMemo(() => new Set(list.map(b => b.blocked_id)), [list])
  const block = async (uid, name) => {
    const { error } = await supabase.from('blocks').insert({ blocked_id: uid, blocked_name: name })
    if (error && error.code !== '23505') return error.message
    setList(l => (l.some(b => b.blocked_id === uid) ? l : [...l, { blocked_id: uid, blocked_name: name }]))
    return null
  }
  const unblock = async uid => {
    const { error } = await supabase.from('blocks').delete().eq('blocked_id', uid)
    if (error) return error.message
    setList(l => l.filter(b => b.blocked_id !== uid))
    return null
  }
  return { list, blockedIds, block, unblock }
}
