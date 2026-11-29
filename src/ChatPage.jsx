import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import Avatar from './Avatar.jsx'
import Chat from './Chat.jsx'
import PrivateChat from './PrivateChat.jsx'

const badgeOf = label => (label.match(/\d{4}/)?.[0] || '#').slice(2) || '#'

export default function ChatPage({ me, online, onlineIds, dm, view, setView, blocks, onReport }) {
  const [mates, setMates] = useState([])
  const [showSide, setShowSide] = useState(false)
  const setLabel = me.sets?.label || ''
  const isOn = id => id === me.id || onlineIds.has(id)

  useEffect(() => {
    supabase.from('profiles').select('id, full_name, avatar_path').eq('set_id', me.set_id).eq('status', 'approved').order('full_name')
      .then(({ data }) => setMates(data || []))
  }, [me.set_id])

  const open = p => { if (p.id !== me.id) { setView({ kind: 'dm', person: p }); setShowSide(false) } }
  const go = kind => { setView({ kind }); setShowSide(false) }

  const blockPerson = async p => {
    if (!window.confirm(`Block ${p.name}? They will no longer be able to message you, and you won’t see their messages.`)) return
    const err = await blocks.block(p.id, p.name)
    if (err) window.alert(err); else setView({ kind: 'general' })
  }

  const Person = ({ id, name, avatar, sub, on, extra }) => (
    <li>
      <button className={'person' + (view.kind === 'dm' && view.person.id === id ? ' active' : '')} disabled={id === me.id}
        onClick={() => open({ id, name, avatar })} onContextMenu={e => { e.preventDefault(); open({ id, name, avatar }) }}>
        <Avatar path={avatar} name={name} size={34} online={on} />
        <span>{name}{id === me.id ? ' (you)' : ''}<small>{sub}</small></span>
        {extra}
      </button>
    </li>
  )
  const available = mates.filter(p => !blocks.blockedIds.has(p.id) && isOn(p.id))
  const away = mates.filter(p => !blocks.blockedIds.has(p.id) && !isOn(p.id))
  const everyone = [...online].filter(o => !blocks.blockedIds.has(o.id)).sort((a, b) => (a.id === me.id ? -1 : b.id === me.id ? 1 : a.name.localeCompare(b.name)))

  return (
    <div className="chatapp">
      <aside className={'side' + (showSide ? ' open' : '')} aria-label="Rooms and people">
        <button className={'room' + (view.kind === 'general' ? ' active' : '')} onClick={() => go('general')}>
          <span className="rbadge">#</span><span><b>General</b><small>All sets together</small></span>
        </button>
        <button className={'room' + (view.kind === 'set' ? ' active' : '')} onClick={() => go('set')}>
          <span className="rbadge">{badgeOf(setLabel)}</span><span><b>Set {setLabel}</b><small>Your set only</small></span>
        </button>

        {dm.people.length > 0 && (
          <>
            <h4>Private chats</h4>
            <ul>{dm.people.map(p => (
              <Person key={p.id} id={p.id} name={p.name} avatar={p.avatar} sub={p.last} on={onlineIds.has(p.id)}
                extra={dm.unread[p.id] > 0 && <i className="badge">{dm.unread[p.id]}</i>} />
            ))}</ul>
          </>
        )}

        {view.kind === 'set' ? (
          <>
            <h4>Set {setLabel} members</h4>
            <div className="grouphead"><i className="dot-s on" />Available · {available.length}</div>
            <ul>{available.map(p => <Person key={p.id} id={p.id} name={p.full_name} avatar={p.avatar_path} sub={'Set ' + setLabel} on={true} />)}</ul>
            <div className="grouphead"><i className="dot-s off" />Away · {away.length}</div>
            <ul>{away.map(p => <Person key={p.id} id={p.id} name={p.full_name} avatar={p.avatar_path} sub={'Set ' + setLabel} on={false} />)}</ul>
          </>
        ) : (
          <>
            <h4>Online now · {online.length}</h4>
            <ul>{everyone.map(o => <Person key={o.id} id={o.id} name={o.name} avatar={o.avatar} sub={'Set ' + o.set} on={true} />)}</ul>
            {online.length <= 1 && <p className="muted small-text">No one else is online right now.</p>}
          </>
        )}
      </aside>

      <div className="mainpane">
        <button className="btn ghost small sidetoggle" onClick={() => setShowSide(s => !s)}>Rooms and people ({online.length} online)</button>
        {view.kind === 'general' && <Chat key="general" room="general" title="General" subtitle="All sets together" badge="#" profile={me} onPerson={open} onlineIds={onlineIds} blockedIds={blocks.blockedIds} onReport={onReport} />}
        {view.kind === 'set' && <Chat key={'set-' + me.set_id} room={'set-' + me.set_id} title={'Set ' + setLabel} subtitle="Your set only" badge={badgeOf(setLabel)} profile={me} onPerson={open} onlineIds={onlineIds} blockedIds={blocks.blockedIds} onReport={onReport} />}
        {view.kind === 'dm' && <PrivateChat key={view.person.id} me={me} person={view.person} online={isOn(view.person.id)} dm={dm} onReport={onReport} onBlock={blockPerson} />}
      </div>
    </div>
  )
}
