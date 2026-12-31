// Letters only. Editions encode the same marks, a small yeh, and a hamza before alef, in different ways.
export const letters = (s) =>
  s.replace(/\u06E7/g, '\u06E6').normalize('NFD').replace(/[^\p{L}]|\u0640/gu, '').replace(/ى/g, 'ي').replace(/ءا/g, 'ا')
export const words = (s) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w))

// Every mark on every letter, in one spelling, so two editions can be compared exactly.
// Left out: pause signs (compared on their own) and the line over words of prostration (U+06E4),
// which the Complex's font draws and ours cannot.
const COMPLEX = { '\u06E1': '\u0652', '\u0652': '\u06DF', '\u0657': '\u08F0', '\u065E': '\u08F1', '\u0656': '\u08F2', '\u06E7': '\u06E6' }
export const fromComplex = (s) => [...s].map((c) => COMPLEX[c] ?? c).join('')
export const marks = (word) => {
  const plain = word.replace(/[\u06D6-\u06DB\u06DE\u06E9\u06E4\u0640]/g, '').normalize('NFD').replace(/ى/g, 'ي').replace(/ءَا/g, '\u0627\u0653\u0654')
  const letters = []
  for (const c of plain) /\p{Lo}/u.test(c) ? letters.push([c]) : (letters.at(-1) ?? (letters[0] = [])).push(c)
  return letters.map(([base, ...on]) => base + on.sort().join('')).join('|')
}
