import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { uploadSitePhoto } from './avatar'
import { photoUrl } from './SiteParts.jsx'
import { toast } from './toast'

// One reusable add / edit / remove manager for website content (news, activities, gallery, executives, school people).
export default function ContentManager({ title, table, orderBy, columns, fields, photo, canWrite = true, note, addLabel = 'Add', onLoaded }) {
  const [rows, setRows] = useState([])
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const formRef = useRef(null)

  async function load() {
    let q = supabase.from(table).select('*')
    for (const [c, asc] of orderBy) q = q.order(c, { ascending: asc })
    const { data, error } = await q.limit(100)
    if (error) setError(error.message); else { setRows(data); onLoaded?.(data) }
  }
  useEffect(() => { load() }, [])

  async function submit(e) {
    e.preventDefault()
    const form = e.target, fd = new FormData(form)
    setBusy(true); setError('')
    let newPath = null
    try {
      const row = {}
      for (const f of fields) {
        let v = fd.get(f.name)
        if (f.type === 'number') v = v === '' || v === null ? (f.nullable ? null : 0) : Number(v)
        else if (f.asNumber) v = v ? Number(v) : null
        else if (v === '' && f.nullable) v = null
        row[f.name] = v
      }
      const file = photo ? fd.get('photo') : null
      if (file && file.size) { newPath = await uploadSitePhoto(file, photo.folder, photo.max); row[photo.column] = newPath }
      else if (photo?.required && !editing) throw new Error('Please choose a photo')
      const res = editing ? await supabase.from(table).update(row).eq('id', editing.id) : await supabase.from(table).insert(row)
      if (res.error) throw res.error
      if (editing && newPath && editing[photo.column]) await supabase.storage.from('site-media').remove([editing[photo.column]])
      toast(editing ? 'Changes saved' : 'Added'); form.reset(); setEditing(null); load()
    } catch (err) {
      if (newPath) await supabase.storage.from('site-media').remove([newPath])
      setError(err.message)
    }
    setBusy(false)
  }

  async function remove(r) {
    if (!window.confirm('Remove this? This cannot be undone.')) return
    const { error } = await supabase.from(table).delete().eq('id', r.id)
    if (error) { setError(error.message); return }
    if (photo && r[photo.column]) await supabase.storage.from('site-media').remove([r[photo.column]])
    if (editing?.id === r.id) setEditing(null)
    toast('Removed'); load()
  }
  const startEdit = r => { setEditing(r); setError(''); setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50) }
  const val = f => (editing ? editing[f.name] ?? '' : f.default ?? '')
  const id = f => `${table}-${f.name}`

  return (
    <section className="cm">
      <h2>{title}</h2>
      {note && <p className="muted">{note}</p>}
      {error && <p className="msg err">{error}</p>}
      {canWrite && (
        <form ref={formRef} key={editing ? editing.id : 'new'} className="card fld" onSubmit={submit}>
          <h3>{editing ? 'Edit this entry' : addLabel}</h3>
          {fields.map(f => (
            <div key={f.name}>
              <label htmlFor={id(f)}>{f.label}</label>
              {f.type === 'textarea' ? <textarea id={id(f)} name={f.name} rows={4} required={f.required} defaultValue={val(f)} />
                : f.type === 'select' ? <select id={id(f)} name={f.name} defaultValue={val(f) === '' || val(f) == null ? (typeof f.options[0] === 'string' ? f.options[0] : '') : String(val(f))}>{f.options.map(o => typeof o === 'string' ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                : <input id={id(f)} name={f.name} type={f.type || 'text'} required={f.required} defaultValue={f.type === 'date' ? String(val(f)).slice(0, 10) : val(f)} {...(f.type === 'number' ? { min: 0, step: 'any' } : {})} />}
            </div>
          ))}
          {photo && (
            <div>
              <label htmlFor={table + '-photo'}>{photo.label || 'Photo'}{editing && editing[photo.column] ? ' (leave empty to keep the current one)' : ''}</label>
              {editing && editing[photo.column] && <img className="thumb big" src={photoUrl(editing[photo.column])} alt="" />}
              <input id={table + '-photo'} name="photo" type="file" accept="image/*" required={photo.required && !editing} />
            </div>
          )}
          <div className="actions">
            <button className="btn" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : addLabel}</button>
            {editing && <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>}
          </div>
        </form>
      )}
      <div className="scroll"><table>
        <thead><tr>{photo && <th></th>}{columns.map(c => <th key={c.key}>{c.label}</th>)}{canWrite && <th></th>}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={columns.length + 2} className="muted">Nothing here yet.</td></tr>}
          {rows.map(r => (
            <tr key={r.id} className={editing?.id === r.id ? 'editing' : ''}>
              {photo && <td>{r[photo.column] ? <img className="thumb" src={photoUrl(r[photo.column])} alt="" /> : null}</td>}
              {columns.map(c => <td key={c.key}>{c.fmt ? c.fmt(r[c.key]) : r[c.key]}</td>)}
              {canWrite && <td className="rowact"><button className="link" onClick={() => startEdit(r)}>Edit</button> <button className="link" onClick={() => remove(r)}>Remove</button></td>}
            </tr>
          ))}
        </tbody>
      </table></div>
    </section>
  )
}
