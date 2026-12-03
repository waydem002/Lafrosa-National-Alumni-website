// The same title banner at the top of every page, like a proper institutional website.
export default function PageBanner({ title, subtitle, full }) {
  const inner = <><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</>
  return full
    ? <div className="pbanner full"><div className="wrap">{inner}</div></div>
    : <div className="pbanner"><div className="pbin">{inner}</div></div>
}
