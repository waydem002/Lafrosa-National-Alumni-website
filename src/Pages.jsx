import { useState } from 'react'
import PageBanner from './PageBanner.jsx'
import { ExecutivesBoard, AlbumsView, NewsBoard, EventsList, EventModal, SchoolBoard, useEvents, useGallery, useAlbums, useSchool, useSiteContent } from './SiteParts.jsx'

export function ExecutivesPage() {
  const { execs } = useSiteContent(1)
  return <section><PageBanner title="Executives" subtitle="The officers who run the association on our behalf." /><ExecutivesBoard execs={execs} /></section>
}
export function NewsPage() {
  const { news } = useSiteContent(60)
  return <section><PageBanner title="News" subtitle="From the association and the school." /><NewsBoard news={news} /></section>
}
export function ActivitiesPage({ me }) {
  const events = useEvents()
  const [open, setOpen] = useState(null)
  return (
    <section>
      <PageBanner title="Activities" subtitle="What the national body is doing. Open an activity to see the programme and register." />
      <EventsList events={events} onOpen={setOpen} />
      {open && <EventModal event={open} me={me} onClose={() => setOpen(null)} />}
    </section>
  )
}
export function GalleryPage() {
  const photos = useGallery(120)
  const albums = useAlbums()
  return <section><PageBanner title="Gallery" subtitle="Moments from our gatherings." /><AlbumsView photos={photos} albums={albums} /></section>
}
export function SchoolPage() {
  const { about, people } = useSchool()
  return <section><PageBanner title="Our school" subtitle="Lagos African Church Grammar School, Ifako-Agege." /><SchoolBoard about={about} people={people} /></section>
}
