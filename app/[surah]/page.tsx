import type { Metadata } from 'next'
import { Reader } from '@/components/Reader'
import { basmala, links, storiesOf, surahs } from '@/lib/data'

type Props = { params: Promise<{ surah: string }> }
export const dynamicParams = false
export const generateStaticParams = () => surahs.map((s) => ({ surah: String(s.n) }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = Number((await params).surah), { name, stories } = links[n - 1]
  return { title: name, description: `${name} كاملة، مع التفسير${stories ? ' وأسباب النزول من الصحيحين' : ''}.` }
}

export default async function Page({ params }: Props) {
  const n = Number((await params).surah)
  return <Reader surah={surahs[n - 1]} stories={storiesOf(n)} basmala={basmala} next={links[n]} prev={links[n - 2]} />
}
