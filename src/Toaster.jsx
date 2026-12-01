import { useEffect, useState } from 'react'
import { onToast } from './toast'

export default function Toaster() {
  const [items, setItems] = useState([])
  useEffect(() => onToast(t => {
    setItems(l => [...l, t])
    setTimeout(() => setItems(l => l.filter(x => x.id !== t.id)), 3500)
  }), [])
  return <div className="toasts" aria-live="polite">{items.map(t => <div key={t.id} className={'toast ' + t.kind}>{t.message}</div>)}</div>
}
