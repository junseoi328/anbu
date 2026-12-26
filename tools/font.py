"""화면 글꼴 만들기: Pretendard 1.3.9 가변 글꼴에서 이 저장소의 화면이 쓰는 글자만 남긴다(OFL 1.1, 이름을 바꿔 배포).
실행: pip install fonttools brotli; python3 tools/font.py PretendardVariable.woff2
첫 화면에 나오는 글자(tools/font-first.txt)는 anbu-1에, 나머지는 anbu-2에 담는다. 글자가 바뀌면 다시 실행한다."""
import glob, hashlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
src = sys.argv[1]
cmap = set(TTFont(src).getBestCmap())
text = "".join(open(f, encoding="utf-8").read() for f in glob.glob("*.js") + glob.glob("*.css") + ["index.html"])
text += "".join(chr(c) for c in range(0x20, 0x7F))
first = set(open("tools/font-first.txt", encoding="utf-8").read()) | set(" 0123456789,.%~()")
every = {ord(c) for c in text}
# 입력칸에 직접 쓰는 글자도 되도록 화면 글꼴로 보이게 상용 한글(KS X 1001 2,350자 가운데 화면에 없는 글자)은 anbu-3에 둔다
common = {ord(bytes([a, b]).decode("euc-kr")) for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
A = {ord(c) for c in first} & cmap
sets = [A, (every & cmap) - A, (common & cmap) - every - A]
css = []
for i, s in enumerate(sets, 1):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["kern", "tnum", "calt", "ccmp", "liga"]; o.name_IDs = []; o.notdef_outline = True
    f = subset.load_font(src, o); sb = subset.Subsetter(o); sb.populate(unicodes=s); sb.subset(f)
    for n, v in ((1, "Anbu Sans"), (2, "Regular"), (4, "Anbu Sans"), (6, "AnbuSans"), (13, "SIL Open Font License 1.1")): f["name"].setName(v, n, 3, 1, 0x409)
    subset.save_font(f, f"font/anbu-{i}.woff2", o)
    r, a = [], sorted(s); st = a[0]
    for x, y in zip(a, a[1:] + [None]):
        if y != x + 1: r.append(f"U+{st:X}" + (f"-{x:X}" if x != st else "")); st = y
    css.append(f'@font-face{{font-family:"Anbu Sans";src:url(font/anbu-{i}.woff2) format("woff2");font-weight:45 920;font-display:swap;unicode-range:{",".join(r)}}}')
# 파일을 30일 동안 저장하게 두었으므로, 내용이 바뀌면 주소도 바뀌게 표시를 붙인다
tag = lambda i: hashlib.md5(open(f"font/anbu-{i}.woff2", "rb").read()).hexdigest()[:8]
put = lambda s: re.sub(r"anbu-([123])\.woff2(\?[0-9a-f]+)?", lambda m: f"anbu-{m[1]}.woff2?{tag(m[1])}", s)
open("font/font.css", "w").write(put("\n".join(css).replace("url(font/", "url(")) + "\n")
for f in ("index.html", "sw.js"):
    s = open(f, encoding="utf-8").read(); open(f, "w", encoding="utf-8").write(put(s))
