// Links are plain <a>: each page is a ready file, and Next's prefetching would pull whole surahs for nothing.

export const Name = () => <span className="name">تبيان</span>
export const HomeLink = () => <a className="home" href="/" aria-label="تبيان، الصفحة الرئيسية"><Name /></a>
export const Curl = ({ className = '' }: { className?: string }) => (
  <svg className={`curl ${className}`} viewBox="0 0 124 26" aria-hidden="true"><path pathLength={1} d="M116 7C92 1 60 13 34 8 18 5 6 10 10 16c4 6 16 1 12-5" /></svg>
)

/** Opens the reader's mail with the place already written. Set NEXT_PUBLIC_REPORT_EMAIL to show it. */
export const Report = ({ at }: { at: string }) => {
  const to = process.env.NEXT_PUBLIC_REPORT_EMAIL
  if (!to) return null
  return <a className="report" href={`mailto:${to}?subject=${encodeURIComponent(`تبليغ عن خطأ: ${at}`)}`}>بلّغ عن خطأ</a>
}
