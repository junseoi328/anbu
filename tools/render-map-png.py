"""제안서용 지도 PNG 만들기 (care-map-data.js → docs/img/*.png).
실행: python3 tools/render-map-png.py   (Pillow, 한글 글꼴 wqy-zenhei 또는 KOREAN_FONT 환경변수)"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageFont

root = os.path.join(os.path.dirname(__file__), "..")
src = open(os.path.join(root, "care-map-data.js"), encoding="utf-8").read()
M = json.loads(src[src.index("{"):src.rindex("}") + 1])
font_path = os.environ.get("KOREAN_FONT", "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc")
F = lambda n: ImageFont.truetype(font_path, n)
S, PAD, TOP, BOT = 2, 40, 150, 170  # 2배 해상도

def render(fname, title, sub, val, fmt, legend, dots=False):
    W, H = M["view"]["w"], M["view"]["h"]
    im = Image.new("RGB", (W * S + PAD * 2, H * S + TOP + BOT), "white")
    d = ImageDraw.Draw(im)
    vals = [val(x) for x in M["dongs"]]
    lo, hi = min(vals), max(vals)
    for x, v in zip(M["dongs"], vals):
        t = 0.1 + 0.9 * (v - lo) / ((hi - lo) or 1)
        col = (int(255 - (255 - 214) * t), int(255 - (255 - 72) * t), int(255 - (255 - 44) * t))
        for sub_ in re.findall(r"M([^Z]*)Z", x["path"]):
            pts = [(float(a) * S + PAD, float(b) * S + TOP) for a, b in (p.split(",") for p in sub_.split("L"))]
            d.polygon(pts, fill=col, outline=(255, 255, 255))
            d.line(pts + [pts[0]], fill=(255, 255, 255), width=3)
    if dots:
        for f in M["facilities"]:
            cx, cy = f["xy"][0] * S + PAD, f["xy"][1] * S + TOP
            d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(54, 52, 163), outline="white")
    for x, v in zip(M["dongs"], vals):
        cx, cy = x["c"][0] * S + PAD, x["c"][1] * S + TOP
        for i, (txt, f) in enumerate([(x["name"], F(20)), (fmt(v), F(19))]):
            d.text((cx, cy - 12 + i * 24), txt, font=f, fill=(20, 20, 20), anchor="mm", stroke_width=4, stroke_fill="white")
    d.text((PAD, 40), title, font=F(40), fill=(20, 20, 20))
    d.text((PAD, 96), sub, font=F(22), fill=(90, 90, 90))
    y = TOP + H * S + 30
    for i in range(300):
        t = 0.1 + 0.9 * i / 299
        d.line([(PAD + i, y), (PAD + i, y + 18)], fill=(int(255 - 41 * t), int(255 - 183 * t), int(255 - 211 * t)))
    d.text((PAD, y + 26), f"{fmt(lo)}", font=F(18), fill=(90, 90, 90))
    d.text((PAD + 300, y + 26), f"{fmt(hi)}", font=F(18), fill=(90, 90, 90), anchor="ra")
    if dots:
        d.ellipse([PAD + 330, y + 4, PAD + 342, y + 16], fill=(54, 52, 163)); d.text((PAD + 350, y), "경로당 (운영 중)", font=F(18), fill=(60, 60, 60))
    for i, line in enumerate(legend):
        d.text((PAD, y + 60 + i * 26), line, font=F(16), fill=(110, 110, 110))
    out = os.path.join(root, "docs", "img", fname)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, optimize=True)
    print(out)

src_line = ["출처: 행정안전부 주민등록 인구통계(2026-11), 인천광역시 동별 독거노인(2025-12-31),",
            "인천광역시 경로당 현황(공공데이터포털 15178318, 2025-12-31), 행정동 경계: 통계청 SGIS(가공 vuski/admdongkor, CC BY 4.0)"]
render("care-gap-per-gyeongrodang.png", "경로당 1곳당 65세 이상 인구", "인천 서해구·검단구 24개 행정동 · 진할수록 한 경로당이 맡는 어르신이 많음",
       lambda x: x["age65"] / x["fac"]["경로당"], lambda v: f"{round(v):,}명", src_line, dots=True)
render("care-gap-est-alone.png", "추정 독거노인 (2026)", "추정치: 2026년 11월 65세 이상 × 2025년 동별 독거비율 (실측 아님)",
       lambda x: x["est2026"], lambda v: f"{round(v):,}명", src_line)
