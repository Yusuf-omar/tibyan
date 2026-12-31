/** The reader's last place, kept in their own browser. Storage can be blocked; reading must still work. */
export type Place = { n: number; name: string; ayah: number }
const KEY = 'tibyan:place'

export const remember = ({ n, name }: { n: number; name: string }, ayah: number) => {
  try { localStorage.setItem(KEY, JSON.stringify({ n, name, ayah })) } catch {}
}
export const recall = (): Place | null => {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return p && p.n >= 1 && p.n <= 114 && p.ayah >= 1 && typeof p.name === 'string' ? p : null
  } catch { return null }
}
