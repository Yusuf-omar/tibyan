"""Cuts the site's fonts down to the letters the site uses. The shapes are not changed.
Needs: pip install fonttools brotli, and the original .ttf files from github.com/google/fonts
Run:   python scripts/fonts.py <folder with the originals>     (after: npm run data)
"""
import glob, json, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root, src = Path(__file__).parent.parent, Path(sys.argv[1])
read = lambda p: (root / p).read_text(encoding='utf8')
quran = set(''.join(''.join(s['ayat']) + s['title'] for s in json.loads(read('data/quran.json'))['surahs']))
code = ''.join(Path(f).read_text(encoding='utf8') for d in ('app', 'components', 'lib') for f in glob.glob(str(root / d / '**/*.ts*'), recursive=True))
ascii_ = {chr(c) for c in range(0x20, 0x7F)} | set('\u00a0«»،؛؟٠١٢٣٤٥٦٧٨٩…-')
texts = set(read('data/stories.json')) | set(code) | {c for f in glob.glob(str(root / 'public/data/tafsir/*.json')) for c in Path(f).read_text(encoding='utf8')}
letters = {chr(c) for c in range(0x621, 0x653)} | {'\u0670', '\u0671'}

def cut(font, name, chars):
    o = subset.Options(); o.layout_features = ['*']; o.flavor = 'woff2'; o.hinting = False; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars]); s.subset(font)
    out = root / 'app/fonts' / name; subset.save_font(font, str(out), o); print(f'{name} {out.stat().st_size / 1024:.0f} KB')

cut(TTFont(src / 'AmiriQuran-Regular.ttf'), 'quran.woff2', quran | ascii_)
cut(TTFont(src / 'Amiri-Regular.ttf'), 'amiri.woff2', quran | texts | ascii_ | letters)
cut(TTFont(src / 'ArefRuqaa-Regular.ttf'), 'ruqaa.woff2', quran_titles := letters | ascii_)
cut(TTFont(src / 'ArefRuqaa-Bold.ttf'), 'ruqaa-bold.woff2', quran_titles)
cut(instantiateVariableFont(TTFont(src / 'NotoNastaliqUrdu.ttf'), {'wght': 700}), 'name.woff2', set('تبيان'))
