// Corrections to the automatic search, each with its reason. Keys: book:hadith id:surah:ayah
// or surah:ayah for every narration of that ayah.
export const exclude = new Set([
  '102:1',  // «كنا نرى هذا من القرآن حتى نزلت»: متى نزلت، لا لماذا
  '62:3',   // «فأنزلت عليه سورة الجمعة»: سؤال عن معنى الآية بعد نزولها
  '77:1',   // «كنا في غار فنزلت»: أين نزلت، لا لماذا
  '75:1',   // «الآية التي في لا أقسم»: المقصود الآية ١٦
  '74:5',   // ضمن الآيات ١ إلى ٥ في الحديث نفسه
])
// Ranges the hadith gives in words ("the ten ayat"), which the search cannot read.
export const extra = [
  { book: 'bukhari', id: 4750, s: 24, from: 11, to: 20, kind: 'reason' }, // «العشر الآيات كلها»
  { book: 'bukhari', id: 4747, s: 24, from: 6, to: 9, kind: 'reason' }, // «حتى بلغ إن كان من الصادقين»
  { book: 'bukhari', id: 4925, s: 74, from: 1, to: 5, kind: 'reason' }, // «يا أيها المدثر إلى والرجز فاهجر»
  { book: 'bukhari', id: 4801, s: 111, from: 1, to: 5, kind: 'reason' }, // وفي صحيح مسلم: «فنزلت هذه السورة»
]
