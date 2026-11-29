import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const naira = n => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(n) || 0)
const day = d => new Date(String(d).length === 10 ? d + 'T00:00:00' : d).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
const CATS = ['Convention', 'School project', 'Welfare', 'Administration', 'Donation', 'Other']
const today = () => new Date().toISOString().slice(0, 10)

function downloadCsv(name, headers, rows) {
  const esc = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const text = [headers, ...rows].map(r => r.map(esc).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; a.click()
  URL.revokeObjectURL(a.href)
}

const Bars = ({ rows, max, cls }) => (
  <div className="bars">{rows.map(r => (
    <div className="barrow" key={r.category}>
      <span>{r.category}</span>
      <div className="bartrack"><i className={cls} style={{ width: Math.max(2, (Number(r.total) / max) * 100) + '%' }} /></div>
      <b>{naira(r.total)}</b>
    </div>
  ))}</div>
)

function ReportView({ report, onBack }) {
  const [t, setT] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    supabase.rpc('report_totals', { rid: report.id }).then(({ data, error }) => { if (error) setErr(error.message); else setT(data) })
  }, [report.id])
  const items = report.activities.split('\n').map(s => s.trim()).filter(Boolean)
  let body = null
  if (t) {
    const income = [{ category: 'Dues from sets', total: t.dues }, ...t.other_income].filter(r => Number(r.total) > 0)
    const incomeTotal = Number(t.dues) + Number(t.other_income_total)
    const max = Math.max(1, ...income.map(r => Number(r.total)), ...t.expenses.map(r => Number(r.total)))
    body = (
      <>
        <div className="grid sums">
          <div className="card"><span className="muted">Money received</span><h3>{naira(incomeTotal)}</h3></div>
          <div className="card"><span className="muted">Money spent</span><h3>{naira(t.expense_total)}</h3></div>
          <div className="card"><span className="muted">Surplus or shortfall</span><h3>{naira(incomeTotal - Number(t.expense_total))}</h3></div>
          <div className="card"><span className="muted">Closing balance</span><h3>{naira(t.closing)}</h3></div>
        </div>
        <h2>Where the money came from</h2>
        {income.length ? <Bars rows={income} max={max} cls="in" /> : <p className="muted">No income in this period.</p>}
        <h2>Where the money went</h2>
        {t.expenses.length ? <Bars rows={t.expenses} max={max} cls="out" /> : <p className="muted">No spending in this period.</p>}
        <p className="muted">Opening balance for this period: {naira(t.opening)}.</p>
      </>
    )
  }
  return (
    <section className="report">
      <button className="link no-print" onClick={onBack}>← All reports</button>
      <h1>{report.title}</h1>
      <p className="muted">{day(report.period_start)} to {day(report.period_end)}{report.status === 'draft' ? ' · Draft, not yet visible to members' : ' · Published ' + day(report.published_at)}</p>
      {report.summary && <><h2>Message from the executives</h2><p className="prewrap">{report.summary}</p></>}
      {items.length > 0 && <><h2>What was done</h2><ul>{items.map((a, i) => <li key={i}>{a}</li>)}</ul></>}
      {err && <p className="msg err">{err}</p>}
      {body}
      <p className="no-print"><button className="btn ghost small" onClick={() => window.print()}>Print or save as PDF</button></p>
    </section>
  )
}

function Executive({ year, years, isAdmin, onChange }) {
  const [sets, setSets] = useState([])
  const [pays, setPays] = useState([])
  const [ledger, setLedger] = useState([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')

  async function load() {
    const [s, p, l] = await Promise.all([
      supabase.from('sets').select('id,label').order('start_year'),
      supabase.from('dues_payments').select('*').order('paid_on', { ascending: false }).order('id', { ascending: false }).limit(1000),
      supabase.from('ledger_entries').select('*').order('entry_date', { ascending: false }).order('id', { ascending: false }).limit(1000),
    ])
    const err = [s, p, l].find(r => r.error)?.error
    if (err) setError(err.message); else { setSets(s.data); setPays(p.data); setLedger(l.data) }
  }
  useEffect(() => { load() }, [])

  async function add(table, row, form) {
    setError('')
    const { error } = await supabase.from(table).insert(row)
    if (error) setError(error.message); else { form.reset(); await load(); onChange() }
  }
  async function remove(table, id) {
    if (!window.confirm('Remove this record? This cannot be undone.')) return
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) setError(error.message); else { await load(); onChange() }
  }

  const rate = Number(years.find(y => y.year === year)?.amount || 0)
  const setName = id => sets.find(s => s.id === id)?.label || id
  const rows = sets.map(s => {
    const paid = pays.filter(p => p.set_id === s.id && p.year === year).reduce((t, p) => t + Number(p.amount), 0)
    return { label: s.label, paid, balance: Math.max(0, rate - paid), status: rate && paid >= rate ? 'Paid' : paid > 0 ? 'Part paid' : 'Not yet paid' }
  }).filter(r => r.label.includes(q.trim()) && (filter === 'all' || (filter === 'paid') === (r.status === 'Paid')))
  const dateField = <input name="d" type="date" required defaultValue={today()} />

  return (
    <div className="exec">
      {error && <p className="msg err">{error}</p>}

      <form className="card fld" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target)
        add('reports', { title: f.get('title'), period_start: f.get('start'), period_end: f.get('end'), summary: f.get('summary'), activities: f.get('activities') }, e.target) }}>
        <h3>Write a report</h3>
        <p className="muted">Figures are filled in automatically from the records for the dates you choose. Saved as a draft until you publish it.</p>
        <label htmlFor="rt">Title (for example “Annual Report 2026”)</label><input id="rt" name="title" required />
        <div className="two"><div><label htmlFor="rs">From</label><input id="rs" name="start" type="date" required /></div>
          <div><label htmlFor="re">To</label><input id="re" name="end" type="date" required /></div></div>
        <label htmlFor="rm">Message from the executives</label><textarea id="rm" name="summary" rows={4} />
        <label htmlFor="ra">What was done (one item per line)</label><textarea id="ra" name="activities" rows={4} />
        <button className="btn">Save draft report</button>
      </form>

      <div className="two">
        <form className="card fld" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target)
          add('dues_payments', { set_id: Number(f.get('set_id')), year, amount: Number(f.get('amount')), paid_on: f.get('d'), note: f.get('note') || null }, e.target) }}>
          <h3>Record a dues payment ({year})</h3>
          <label htmlFor="ps">Set</label>
          <select id="ps" name="set_id" required defaultValue=""><option value="" disabled>Choose a set</option>{sets.map(s => <option key={s.id} value={s.id}>Set of {s.label}</option>)}</select>
          <label htmlFor="pa">Amount (₦)</label><input id="pa" name="amount" type="number" min="1" step="any" required />
          <label htmlFor="pd">Date paid</label>{dateField}
          <label htmlFor="pn">Note (optional)</label><input id="pn" name="note" />
          <button className="btn">Record payment</button>
        </form>
        <form className="card fld" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target)
          add('ledger_entries', { kind: f.get('kind'), category: f.get('category'), description: f.get('description'), amount: Number(f.get('amount')), entry_date: f.get('d') }, e.target) }}>
          <h3>Add income or expense</h3>
          <label htmlFor="lk">Type</label>
          <select id="lk" name="kind" defaultValue="expense"><option value="expense">Expense (money spent)</option><option value="income">Income (other than dues)</option></select>
          <label htmlFor="lc">Category</label><input id="lc" name="category" list="cats" required /><datalist id="cats">{CATS.map(c => <option key={c} value={c} />)}</datalist>
          <label htmlFor="ld">What was it for?</label><input id="ld" name="description" required />
          <label htmlFor="la">Amount (₦)</label><input id="la" name="amount" type="number" min="1" step="any" required />
          <label htmlFor="le">Date</label>{dateField}
          <button className="btn">Add entry</button>
        </form>
      </div>

      <h3>All sets, {year}</h3>
      <div className="filters">
        <input type="search" placeholder="Search by year" value={q} onChange={e => setQ(e.target.value)} aria-label="Search sets" />
        <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter">
          <option value="all">All sets</option><option value="paid">Fully paid</option><option value="owing">Not fully paid</option>
        </select>
        <button className="btn ghost small" onClick={() => downloadCsv(`dues-${year}.csv`, ['Set', 'Paid', 'Balance', 'Status'], rows.map(r => [r.label, r.paid, r.balance, r.status]))}>Download for Excel</button>
      </div>
      <div className="scroll scrollv"><table><thead><tr><th>Set</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.label}><td>{r.label}</td><td>{naira(r.paid)}</td><td>{naira(r.balance)}</td>
          <td><span className={'pill ' + (r.status === 'Paid' ? 'ok' : r.status === 'Part paid' ? 'mid' : '')}>{r.status}</span></td></tr>)}</tbody></table></div>

      <h3>Recent payments</h3>
      <div className="scroll scrollv"><table><thead><tr><th>Date</th><th>Set</th><th>Year</th><th>Amount</th>{isAdmin && <th></th>}</tr></thead>
        <tbody>{pays.slice(0, 30).map(p => <tr key={p.id}><td>{day(p.paid_on)}</td><td>{setName(p.set_id)}</td><td>{p.year}</td><td>{naira(p.amount)}</td>
          {isAdmin && <td><button className="link" onClick={() => remove('dues_payments', p.id)}>Remove</button></td>}</tr>)}</tbody></table></div>

      <h3>Income and expense records</h3>
      <p><button className="btn ghost small" onClick={() => downloadCsv('ledger.csv', ['Date', 'Type', 'Category', 'Details', 'Amount'], ledger.map(l => [l.entry_date, l.kind, l.category, l.description, l.amount]))}>Download for Excel</button></p>
      <div className="scroll scrollv"><table><thead><tr><th>Date</th><th>Category</th><th>Details</th><th>Amount</th>{isAdmin && <th></th>}</tr></thead>
        <tbody>{ledger.slice(0, 50).map(l => <tr key={l.id}><td>{day(l.entry_date)}</td><td>{l.category}</td><td>{l.description}</td>
          <td className={l.kind === 'expense' ? 'neg' : 'pos'}>{l.kind === 'expense' ? '−' : '+'}{naira(l.amount)}</td>
          {isAdmin && <td><button className="link" onClick={() => remove('ledger_entries', l.id)}>Remove</button></td>}</tr>)}</tbody></table></div>
    </div>
  )
}

export default function Books({ profile }) {
  const staff = ['admin', 'executive'].includes(profile.role)
  const isAdmin = profile.role === 'admin'
  const [years, setYears] = useState([])
  const [year, setYear] = useState(null)
  const [sum, setSum] = useState(null)
  const [reports, setReports] = useState([])
  const [open, setOpen] = useState(null)
  const [tools, setTools] = useState(false)
  const [all, setAll] = useState(false)
  const [tick, setTick] = useState(0)
  const [error, setError] = useState('')

  const loadReports = () => supabase.from('reports').select('*').order('period_end', { ascending: false })
    .then(({ data, error }) => { if (error) setError(error.message); else setReports(data) })
  useEffect(() => {
    supabase.from('dues_years').select('*').order('year', { ascending: false })
      .then(({ data, error }) => { if (error) setError(error.message); else { setYears(data); setYear(data[0]?.year ?? null) } })
    loadReports()
  }, [])
  useEffect(() => {
    if (year == null) return
    supabase.rpc('dues_summary', { p_year: year }).then(({ data, error }) => { if (error) setError(error.message); else setSum(data) })
  }, [year, tick])

  async function publish(r) {
    if (!window.confirm('Publish “' + r.title + '”? All members will be able to read it.')) return
    const { error } = await supabase.from('reports').update({ status: 'published', published_at: new Date().toISOString() }).eq('id', r.id)
    if (error) setError(error.message); else loadReports()
  }
  async function removeReport(r) {
    if (!window.confirm('Delete this report?')) return
    const { error } = await supabase.from('reports').delete().eq('id', r.id)
    if (error) setError(error.message); else loadReports()
  }

  if (open) return <ReportView report={open} onBack={() => setOpen(null)} />

  const pct = sum?.sets_total ? Math.round((sum.sets_paid / sum.sets_total) * 100) : 0
  const honour = sum?.honour || []
  const shown = all ? honour : honour.slice(0, 14)
  return (
    <section>
      <h1>Open books</h1>
      <p className="muted">Reports from the executives on what the association has done and how its money was used.</p>
      {error && <p className="msg err">{error}</p>}

      <h2>Reports</h2>
      {reports.length === 0 ? <p className="muted">No reports have been published yet.</p> : (
        <div className="grid">{reports.map(r => (
          <div className="card" key={r.id}>
            <h3>{r.title}</h3>
            <p className="muted">{day(r.period_start)} to {day(r.period_end)}</p>
            {r.status === 'draft' ? <span className="pill mid">Draft</span> : <span className="muted">Published {day(r.published_at)}</span>}
            <p style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn small" onClick={() => setOpen(r)}>Read report</button>
              {staff && r.status === 'draft' && <button className="btn ghost small" onClick={() => publish(r)}>Publish</button>}
              {isAdmin && <button className="link" onClick={() => removeReport(r)}>Delete</button>}
            </p>
          </div>
        ))}</div>
      )}

      <h2>Dues progress</h2>
      <div className="fld" style={{ maxWidth: 200 }}>
        <label htmlFor="yr">Year</label>
        <select id="yr" value={year ?? ''} onChange={e => setYear(Number(e.target.value))}>{years.map(y => <option key={y.year} value={y.year}>{y.year}</option>)}</select>
      </div>
      {sum && (
        <div className="card">
          <h3>{sum.sets_paid} of {sum.sets_total} sets have paid in full</h3>
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pct + '%' }} /></div>
          <p className="muted">Collected {naira(sum.collected)} of {naira(sum.expected)} expected, at {naira(sum.rate)} per set.</p>
          {sum.mine && <p>Your set ({sum.mine.label}): {naira(sum.mine.paid)} of {naira(sum.mine.rate)} paid. <span className={'pill ' + (Number(sum.mine.paid) >= Number(sum.mine.rate) ? 'ok' : Number(sum.mine.paid) > 0 ? 'mid' : '')}>{Number(sum.mine.paid) >= Number(sum.mine.rate) ? 'Paid' : Number(sum.mine.paid) > 0 ? 'Part paid' : 'Not yet paid'}</span></p>}
          {honour.length > 0 && (
            <>
              <h3>Honour roll</h3>
              <p className="muted">Sets that have paid in full for {year}. Thank you.</p>
              <div className="chipsrow">{shown.map(l => <span className="pill ok" key={l}>{l}</span>)}</div>
              {honour.length > 14 && <button className="link" onClick={() => setAll(a => !a)}>{all ? 'Show fewer' : 'Show all ' + honour.length}</button>}
            </>
          )}
        </div>
      )}

      {staff && (
        <details className="card" onToggle={e => setTools(e.target.open)}>
          <summary><b>Executive tools</b> <span className="muted">(reports, records and the full set-by-set list)</span></summary>
          {tools && <Executive year={year} years={years} isAdmin={isAdmin} onChange={() => { setTick(t => t + 1); loadReports() }} />}
        </details>
      )}
    </section>
  )
}
