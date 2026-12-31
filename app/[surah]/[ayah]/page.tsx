import type { Metadata } from 'next'
import { Reader } from '@/components/Reader'
import { basmala, links, stories, storiesOf, surahs } from '@/lib/data'
import { arabic, topicsOf } from '@/lib/format'

// The address people share: the mushaf open at one ayah, with its story beside it.
type Props = { params: Promise<{ surah: string; ayah: string }> }
export const dynamicParams = false
export const generateStaticParams = () => [...new Set(stories.map((s) => `${s.s}:${s.from}`))].map((k) => { const [surah, ayah] = k.split(':'); return { surah, ayah } })

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { surah, ayah } = await params, n = Number(surah), a = Number(ayah), { name } = links[n - 1]
  const story = topicsOf(storiesOf(n)).find((t) => t.from === a)!.items[0]
  const title = `قصة نزول الآية ${arabic(a)} من ${name}`, description = story.matn.join(' ').slice(0, 180) + '...'
  return { title, description, openGraph: { title, description, locale: 'ar', type: 'article', images: ['/opengraph-image.png'] } }
}

export default async function Page({ params }: Props) {
  const { surah, ayah } = await params, n = Number(surah)
  return <Reader surah={surahs[n - 1]} stories={storiesOf(n)} basmala={basmala} next={links[n]} prev={links[n - 2]} start={Number(ayah)} />
}
