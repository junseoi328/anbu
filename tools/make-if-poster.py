"""iF DESIGN STUDENT AWARD 2027 제출물 생성: A1 가로 포스터 PDF + 이미지 2장(가로·세로).
실행: python3 tools/make-if-poster.py   (Pillow, Inter 폰트 필요)
입력: docs/contests/if/src/*.jpg (실사이트 화면 캡처, 합성 시연 데이터)
출력: docs/contests/if/anbu-poster-A1.pdf, anbu-image-landscape.jpg, anbu-image-portrait.jpg
규격(iF FAQ): 포스터 PDF ≤5MB·영어, 이미지 JPG/PNG ≤5MB·폭 ≤4750px·RGB."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), "..", "docs", "contests", "if")
SRC = os.path.join(ROOT, "src")
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
BG, INK, MUTED, BRAND, LINE, CARD = "#F8F8F5", "#202124", "#5F6368", "#9E2637", "#E3E1DC", "#FFFFFF"
DPI = 150
W, H = round(841 / 25.4 * DPI), round(594 / 25.4 * DPI)  # A1 가로


def f(weight, px):
    return ImageFont.truetype(FONT.format(weight), px)


def text(d, xy, s, font, fill=INK, width=None, gap=1.25):
    """width가 있으면 단어 단위 줄바꿈. 마지막 줄 아래 y를 돌려준다."""
    x, y = xy
    lines = [s] if not width else []
    if width:
        line = ""
        for w in s.split():
            t = (line + " " + w).strip()
            if d.textlength(t, font=font) > width and line:
                lines.append(line)
                line = w
            else:
                line = t
        lines.append(line)
    for ln in lines:
        d.text((x, y), ln, font=font, fill=fill)
        y += round(font.size * gap)
    return y


def shadowed(base, img, xy, radius=28):
    x, y = xy
    sh = Image.new("RGBA", (img.width + 120, img.height + 120), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((60, 70, 60 + img.width, 70 + img.height), radius, fill=(0, 0, 0, 60))
    base.paste(sh.filter(ImageFilter.GaussianBlur(30)), (x - 60, y - 60), sh.filter(ImageFilter.GaussianBlur(30)))
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *img.size), radius, fill=255)
    base.paste(img, (x, y), mask)


def fit(path, w=None, h=None):
    im = Image.open(path).convert("RGB")
    s = (w / im.width) if w else (h / im.height)
    return im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)


def poster():
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    M = 230
    d.text((M, M), "iF DESIGN STUDENT AWARD 2027  ·  SDG 3  Good Health and Well-being", font=f("SemiBold", 54), fill=MUTED)
    d.text((M, M + 130), "A check-in is not the end.", font=f("Bold", 210), fill=INK)
    d.text((M, M + 380), "Help has to arrive.", font=f("Bold", 210), fill=BRAND)
    text(d, (M, M + 660), "Anbu  —  a care-coordination web app for social workers who look after older adults living alone.",
         f("Regular", 64), MUTED, width=2300)

    # 왼쪽: 문제
    y = 1150
    col = 1500
    d.text((M, y), "THE GAP", font=f("Bold", 48), fill=BRAND)
    stats = [("24,523", "older adults live alone in one district of Incheon, Korea (Seo-gu, public data, 31 Dec 2025)"),
             ("73.9%", "of older adults living alone report difficulties in daily life (national survey 2023, n = 10,078)"),
             ("23.4%", "of older adults do not own a smartphone (same survey: 76.6% own one)")]
    y += 90
    for big, small in stats:
        d.text((M, y), big, font=f("Bold", 150), fill=INK)
        y = text(d, (M, y + 175), small, f("Regular", 46), MUTED, width=col - 80) + 50
    y += 20
    d.text((M, y), "Check-ins already happen. The follow-up breaks:", font=f("SemiBold", 52), fill=INK)
    y += 90
    for s in ["A carer is absent and nobody takes over.", "A person's own call for help is buried under later notes.",
              "Aid is sent but never confirmed as received."]:
        d.ellipse((M, y + 22, M + 22, y + 44), fill=BRAND)
        y = text(d, (M + 50, y), s, f("Regular", 50), INK, width=col - 130) + 20

    # 가운데: 흐름
    x0, y0, bw = 1880, 1150, 1180
    d.text((x0, y0), "HOW ANBU CLOSES IT", font=f("Bold", 48), fill=BRAND)
    steps = [("1", "Notice", "Visits, calls, a person's own request and neighbours' notes are kept apart."),
             ("2", "One case, one history", "First notice, first action and every hand-over stay on the same case."),
             ("3", "Own request first", "A call for help stays top priority until a carer confirms in person."),
             ("4", "Support received?", "Provided, received, followed up — or why not — each recorded.")]
    y = y0 + 100
    for n, head, body in steps:
        d.rounded_rectangle((x0, y, x0 + bw, y + 370), 36, fill=CARD, outline=LINE, width=4)
        d.ellipse((x0 + 50, y + 55, x0 + 150, y + 155), fill=BRAND)
        d.text((x0 + 100, y + 105), n, font=f("Bold", 60), fill="white", anchor="mm")
        d.text((x0 + 190, y + 60), head, font=f("Bold", 66), fill=INK)
        text(d, (x0 + 190, y + 160), body, f("Regular", 46), MUTED, width=bw - 240)
        y += 420
    text(d, (x0, y + 10), "Phone calls and home visits stay the default, so no smartphone is needed.", f("SemiBold", 46), INK, width=bw)

    # 오른쪽: 화면
    rx = 3200
    d.text((rx, 1150), "WORKING PROTOTYPE", font=f("Bold", 48), fill=BRAND)
    phone_h = 1400
    p1, p2 = fit(os.path.join(SRC, "dashboard-mobile.jpg"), h=phone_h), fit(os.path.join(SRC, "elder-mobile.jpg"), h=phone_h)
    shadowed(im, p1, (rx, 1260))
    shadowed(im, p2, (rx + p1.width + 60, 1260))
    cy = 1260 + phone_h + 50
    d.text((rx, cy), "Carer: today's priorities", font=f("SemiBold", 44), fill=INK)
    d.text((rx + p1.width + 60, cy), "Older adult: three big buttons", font=f("SemiBold", 44), fill=INK)
    text(d, (rx, cy + 70), "Interface in Korean. All people and records shown are synthetic demo data.", f("Regular", 38), MUTED, width=W - rx - M)

    # 아래 띠: 정직한 현황
    by = H - 330
    d.rectangle((0, by, W, H), fill=INK)
    d.text((M, by + 85), "STATUS", font=f("Bold", 46), fill="#F2B8C0")
    text(d, (M + 260, by + 80),
         "Working prototype online  ·  synthetic data only  ·  field interviews not yet done  ·  "
         "proposed pilot: 100 older adults, 6 months  ·  anbu-chulseokbu.web.app", f("Regular", 52), "white", width=W - 2 * M - 260)
    return im


def landscape():
    """가로 이미지: 데스크톱 화면 + 한 줄 설명."""
    w, h = 3600, 2400
    im = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(im)
    shot = fit(os.path.join(SRC, "dashboard-desktop.jpg"), w=3000)
    shadowed(im, shot, ((w - shot.width) // 2, 200))
    d.text((w // 2, 200 + shot.height + 160), "Anbu  ·  the carer's dashboard puts people with the longest gap in direct contact first",
           font=f("SemiBold", 70), fill=INK, anchor="mm")
    d.text((w // 2, 200 + shot.height + 260), "Interface in Korean · synthetic demo data", font=f("Regular", 52), fill=MUTED, anchor="mm")
    return im


def portrait():
    """세로 이미지: 어르신 화면."""
    w, h = 2400, 3600
    im = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(im)
    shot = fit(os.path.join(SRC, "elder-mobile.jpg"), h=2700)
    shadowed(im, shot, ((w - shot.width) // 2, 220))
    d.text((w // 2, 220 + shot.height + 170), "\"How are you today?\"  ·  I'm OK  /  I need help", font=f("SemiBold", 72), fill=INK, anchor="mm")
    d.text((w // 2, 220 + shot.height + 280), "Older adult's screen · Interface in Korean · synthetic demo data", font=f("Regular", 52), fill=MUTED, anchor="mm")
    return im


if __name__ == "__main__":
    out = lambda n: os.path.join(ROOT, n)
    poster().save(out("anbu-poster-A1.pdf"), "PDF", resolution=DPI, quality=85)
    landscape().save(out("anbu-image-landscape.jpg"), quality=90)
    portrait().save(out("anbu-image-portrait.jpg"), quality=90)
    for n in ["anbu-poster-A1.pdf", "anbu-image-landscape.jpg", "anbu-image-portrait.jpg"]:
        size = os.path.getsize(out(n))
        assert size <= 5 * 1024 * 1024, f"{n} {size} bytes > 5MB"
        print(f"PASS {n} {size / 1024 / 1024:.2f}MB")
