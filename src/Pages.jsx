import { Executives, Gallery, NewsBoard, EventsList, useEvents, useGallery, useSiteContent } from './SiteParts.jsx'

export function LeadershipPage() {
  const { execs } = useSiteContent(1)
  return <section><h1>Leadership</h1><p className="muted">The officers who run the association on our behalf.</p><Executives execs={execs} /></section>
}
export function NewsPage() {
  const { news } = useSiteContent(60)
  return <section><h1>News</h1><p className="muted">From the association and the school.</p><NewsBoard news={news} /></section>
}
export function ActivitiesPage() {
  const events = useEvents()
  return <section><h1>Activities</h1><p className="muted">What the national body is doing.</p><EventsList events={events} /></section>
}
export function GalleryPage() {
  const photos = useGallery(120)
  return <section><h1>Gallery</h1><p className="muted">Moments from our gatherings.</p><Gallery photos={photos} /></section>
}
