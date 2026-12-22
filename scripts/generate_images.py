"""Рисует изображения для портфолио (обложки, галереи, портреты команды, карту).

Все картинки собственные: это HTML/SVG-макеты, снятые в headless-браузере.
Запускать нужно только если захочется их перерисовать:
    pip install playwright pillow && playwright install chromium
    python scripts/generate_images.py
"""
import io
import json
import math
import random
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "server" / "seed-images"
PUBLIC = ROOT / "client" / "public" / "img"
FONTS = ROOT / "node_modules" / "@fontsource-variable"
W, H = 1600, 1200


def font_face(family, package, name):
    css = ""
    for subset, rng in (("cyrillic", "U+0400-045F,U+0490-04B1"), ("latin", "U+0000-00FF,U+2000-206F")):
        url = (FONTS / package / "files" / f"{name}-{subset}-wght-normal.woff2").as_uri()
        css += f"@font-face{{font-family:{family};src:url('{url}');font-weight:200 900;unicode-range:{rng}}}"
    return css


BASE_CSS = font_face("D", "unbounded", "unbounded") + font_face("T", "manrope", "manrope") + """
*{margin:0;padding:0;box-sizing:border-box}
body{width:1600px;height:1200px;overflow:hidden;font-family:T;position:relative}
.a{position:absolute}
.d{font-family:D;font-weight:700;line-height:1.05;letter-spacing:-.02em}
.sh{box-shadow:0 40px 80px -20px rgba(0,0,0,.35),0 8px 20px rgba(0,0,0,.12)}
svg{display:block}
"""


def box(x, y, w, h, style="", inner="", cls=""):
    return f'<div class="a {cls}" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;{style}">{inner}</div>'


def txt(x, y, size, color, text, style="", cls="d"):
    return f'<div class="a {cls}" style="left:{x}px;top:{y}px;font-size:{size}px;color:{color};white-space:nowrap;{style}">{text}</div>'


def fit(word, width, biggest):
    """Подбирает кегль, чтобы слово поместилось в ширину."""
    return min(biggest, int(width / (max(len(word), 1) * 0.86)))


def mark(kind, c1, c2, size):
    """Один из восьми геометрических знаков — у каждого проекта свой."""
    s = ""
    if kind == 0:
        s = f'<circle cx="50" cy="50" r="48" fill="{c1}"/><path d="M20 62Q50 18 80 62Q50 48 20 62Z" fill="{c2}"/>'
    elif kind == 1:
        s = "".join(f'<circle cx="50" cy="50" r="{46 - i * 13}" fill="none" stroke="{c1 if i % 2 == 0 else c2}" stroke-width="7"/>' for i in range(3))
    elif kind == 2:
        s = "".join(f'<rect x="{4 + 32 * i}" y="{4 + 32 * j}" width="28" height="28" rx="{14 if (i + j) % 2 else 3}" fill="{c1 if (i * j) % 2 == 0 else c2}"/>' for i in range(3) for j in range(3))
    elif kind == 3:
        s = "".join(f'<ellipse cx="50" cy="26" rx="13" ry="24" fill="{c1 if a % 120 == 0 else c2}" transform="rotate({a} 50 50)"/>' for a in range(0, 360, 60))
    elif kind == 4:
        s = "".join(f'<path d="M4 {24 + i * 24}q23 -22 46 0t46 0" fill="none" stroke="{c1 if i != 1 else c2}" stroke-width="12" stroke-linecap="round"/>' for i in range(3))
    elif kind == 5:
        s = f'<path d="M50 2L96 98H4Z" fill="{c1}"/><circle cx="50" cy="66" r="19" fill="{c2}"/>'
    elif kind == 6:
        s = f'<path d="M4 96V50a46 46 0 0 1 92 0v46Z" fill="{c1}"/><path d="M26 96V54a24 24 0 0 1 48 0v42Z" fill="{c2}"/>'
    else:
        s = f'<rect x="4" y="4" width="44" height="92" rx="22" fill="{c1}"/><circle cx="74" cy="28" r="23" fill="{c2}"/><rect x="52" y="54" width="44" height="42" fill="{c1}"/>'
    return f'<svg width="{size}" height="{size}" viewBox="0 0 100 100">{s}</svg>'


def pattern(kind, c1, c2, w, h, step=140, seed=1):
    rnd = random.Random(seed)
    cells = ""
    for y in range(0, h, step):
        for x in range(0, w, step):
            rot = rnd.choice((0, 90, 180, 270))
            a, b = (c1, c2) if rnd.random() > 0.3 else (c2, c1)
            cells += f'<div class="a" style="left:{x}px;top:{y}px;transform:rotate({rot}deg);opacity:{rnd.choice((1, 1, .55))}">{mark(kind, a, b, int(step * .84))}</div>'
    return f'<div style="position:relative;width:{w}px;height:{h}px;overflow:hidden">{cells}</div>'


def lines(x, y, w, color, n=3, gap=22, h=9):
    return "".join(box(x, y + i * gap, int(w * (1 if i < n - 1 else .6)), h, f"background:{color};opacity:.28;border-radius:9px") for i in range(n))


# ---------- Брендинг ----------
def branding(p, view, k):
    bg, fg, ac = p["palette"]
    name, title = p["brand"], p["title"]
    if view == 0:
        cup = (box(0, 40, 330, 520, f"background:{fg};clip-path:polygon(0 0,100% 0,88% 100%,12% 100%)")
               + box(0, 0, 330, 52, f"background:{bg};border-radius:20px;filter:brightness(1.5)")
               + box(75, 170, 180, 180, "", mark(k, ac, bg, 180))
               + box(0, 390, 330, 60, f"text-align:center;font-size:{fit(name, 250, 40)}px;color:{bg}", name, "d"))
        return (bg, box(820, -60, 900, 1320, "transform:rotate(12deg)", pattern(k, ac, fg, 900, 1320, 180))
                + box(120, 130, 190, 190, "", mark(k, ac, fg, 190))
                + txt(120, 940, fit(name, 640, 130), fg, name)
                + txt(124, 1100, 34, fg, title, "opacity:.7", "")
                + box(870, 360, 330, 560, "filter:drop-shadow(0 50px 40px rgba(0,0,0,.45))", cup))
    if view == 1:  # визитки и бланк
        sheet = (box(70, 70, 110, 110, "", mark(k, ac, bg, 110)) + txt(70, 260, 40, bg, title)
                 + lines(70, 350, 500, bg, 4) + lines(70, 480, 500, bg, 5) + lines(70, 630, 500, bg, 3)
                 + box(0, 830, 660, 70, f"background:{ac}"))
        return (ac, box(120, 140, 660, 900, f"background:{fg};transform:rotate(-6deg)", sheet, "sh")
                + box(820, 180, 620, 370, f"background:{bg};border-radius:18px;transform:rotate(7deg)",
                      box(60, 60, 130, 130, "", mark(k, ac, fg, 130)) + txt(60, 250, fit(name, 500, 62), fg, name), "sh")
                + box(780, 660, 620, 370, f"background:{fg};border-radius:18px;transform:rotate(-4deg);overflow:hidden",
                      txt(60, 70, 36, bg, "Анна Ветрова") + txt(60, 130, 26, bg, "управляющая", "opacity:.6", "")
                      + lines(60, 240, 260, bg) + box(390, 100, 300, 300, "", mark(k, bg, ac, 300)), "sh"))
    if view == 2:  # пакет и наклейки
        bag = (box(150, 0, 240, 200, f"border:22px solid {bg};border-bottom:0;border-radius:140px 140px 0 0;opacity:.85")
               + box(0, 130, 540, 690, f"background:{fg};overflow:hidden",
                     box(0, 0, 540, 420, "", pattern(k, bg, ac, 560, 420, 140, 7)) + txt(45, 490, fit(name, 440, 70), bg, name)
                     + lines(45, 610, 340, bg)))
        stickers = "".join(
            box(x, y, 270, 270, f"background:{c};border-radius:{r};transform:rotate({a}deg)",
                box(65, 65, 140, 140, "", mark(k, m, c, 140)), "sh")
            for x, y, c, m, r, a in ((880, 170, ac, fg, "50%", 0), (1190, 420, bg, ac, "34px", 14), (860, 690, fg, bg, "50% 50% 8px 50%", -12)))
        return (f"color-mix(in srgb,{fg} 55%,{ac})", box(180, 170, 540, 820, "filter:drop-shadow(0 50px 45px rgba(0,0,0,.35))", bag) + stickers)
    sw = "".join(box(100 + i * 470, 720, 440, 380, f"background:{c};border-radius:24px;border:2px solid rgba(128,128,128,.35)",
                     txt(36, 300, 34, bg if i == 1 else fg, c.upper(), "", "d")) for i, c in enumerate((bg, fg, ac)))
    return ("#F4F1EA", txt(100, 90, 30, "#16141F", "Фирменный стиль / " + title, "", "")
            + txt(96, 170, 290, bg, "Аа") + txt(690, 230, 70, "#16141F", "Unbounded") + txt(690, 340, 40, "#16141F", "АБВГДЕЖЗ абвгдежз 0123456789", "", "")
            + box(1240, 90, 260, 260, "", mark(k, ac, bg, 260)) + sw)


# ---------- Веб ----------
def browser(x, y, w, h, p, page, k):
    bg, fg, ac = p["palette"]
    s = w / 1200
    head = txt(50, 34, 28, fg, p["brand"]) + "".join(txt(650 + i * 130, 38, 20, fg, t, "opacity:.7", "") for i, t in enumerate(("О нас", "Каталог", "Цены"))) + box(1040, 24, 120, 52, f"background:{ac};border-radius:40px")
    if page == 0:
        body = (txt(50, 170, 82, fg, p["brand"].title()) + txt(50, 275, 40, fg, "рядом с вами", "font-weight:500") + lines(50, 370, 440, fg)
                + box(50, 470, 230, 68, f"background:{ac};border-radius:50px")
                + box(640, 130, 510, 470, f"background:{ac};border-radius:250px 250px 24px 24px;overflow:hidden", box(95, 110, 320, 320, "", mark(k, fg, bg, 320)))
                + "".join(box(50 + i * 375, 650, 350, 200, f"border:2px solid {fg};border-radius:22px;opacity:.9", box(28, 28, 62, 62, "", mark((k + i) % 8, ac, fg, 62)) + lines(28, 120, 270, fg)) for i in range(3)))
    elif page == 1:
        body = txt(50, 140, 60, fg, "Каталог") + "".join(
            box(50 + (i % 3) * 375, 250 + (i // 3) * 330, 350, 300, f"background:{ac if i % 2 == 0 else fg};border-radius:22px;overflow:hidden",
                box(90, 40, 170, 170, "", mark((k + i) % 8, bg, ac if i % 2 else fg, 170)) + box(24, 240, 200, 16, f"background:{bg};border-radius:9px") + box(24, 268, 120, 10, f"background:{bg};opacity:.5")) for i in range(6))
    else:
        body = (box(0, 100, 1200, 390, f"background:{fg};overflow:hidden", pattern(k, ac, bg, 1200, 390, 130, 3)) + txt(50, 540, 58, fg, "Как это работает")
                + "".join(txt(50 + i * 375, 660, 100, ac, f"0{i + 1}") + lines(50 + i * 375, 800, 300, fg) for i in range(3)))
    inner = box(0, 0, 1200, 940, f"background:{bg};transform:scale({s});transform-origin:0 0;overflow:hidden", head + body)
    bar = box(0, 0, w, 48, "background:#e9e7e4", "".join(box(22 + i * 26, 16, 15, 15, f"background:{c};border-radius:9px") for i, c in enumerate(("#ff5f57", "#febc2e", "#28c840"))))
    return box(x, y, w, h, "border-radius:18px;overflow:hidden;background:#fff", bar + box(0, 48, w, h - 48, "overflow:hidden", inner), "sh")


def phone(x, y, w, inner, bg, rot=0):
    s = w / 390
    screen = box(0, 0, 390, 820, f"background:{bg};border-radius:46px;overflow:hidden;transform:scale({s});transform-origin:0 0", inner + box(135, 14, 120, 32, "background:#0b0b0d;border-radius:20px"))
    return box(x, y, w + 24, int(820 * s) + 24, f"background:#0b0b0d;border-radius:{int(58 * s)}px;transform:rotate({rot}deg)", box(12, 12, w, int(820 * s), "", screen), "sh")


def web(p, view, k):
    bg, fg, ac = p["palette"]
    if view == 0:
        return (ac, browser(120, 130, 1160, 960, p, 0, k) + phone(1150, 420, 300, txt(28, 80, 26, fg, p["brand"]) + box(28, 140, 334, 300, f"background:{ac};border-radius:30px", box(72, 55, 190, 190, "", mark(k, fg, bg, 190))) + txt(28, 480, 38, fg, p["brand"].title()) + lines(28, 560, 320, fg) + box(28, 660, 334, 70, f"background:{ac};border-radius:50px"), bg))
    if view == 1:
        return (fg, browser(160, 120, 1280, 1040, p, 1, k))
    if view == 2:
        return (f"color-mix(in srgb,{bg} 70%,{ac})", browser(70, 90, 980, 800, p, 2, k) + browser(560, 420, 980, 800, p, 0, k))
    return ("#F4F1EA", "".join(box(90 + i * 480, 100, 440, 440, f"background:{c};border-radius:30px;border:1px solid #ccc", txt(36, 360, 30, bg if i == 1 else fg, c.upper())) for i, c in enumerate((bg, fg, ac)))
            + txt(90, 620, 100, "#16141F", "Заголовок H1") + txt(90, 770, 58, "#16141F", "Подзаголовок H2") + txt(90, 880, 30, "#16141F", "Основной текст — спокойный и читаемый.", "", "")
            + box(90, 970, 330, 90, f"background:{ac};border-radius:60px") + box(450, 970, 330, 90, "border:3px solid #16141F;border-radius:60px")
            + box(1100, 660, 400, 400, "", mark(k, ac, fg if fg != "#FFFFFF" else bg, 400)))


# ---------- Мобильные приложения ----------
def screen(p, kind, k):
    bg, fg, ac = p["palette"]
    top = txt(28, 74, 22, fg, p["brand"], "opacity:.7")
    if kind == 0:
        body = (txt(28, 130, 42, fg, "Доброе<br>утро!") + box(28, 250, 334, 250, f"background:{ac};border-radius:34px", box(95, 50, 150, 150, "", mark(k, bg, fg, 150)))
                + "".join(box(28, 525 + i * 88, 334, 74, f"border:2px solid {fg};border-radius:22px;opacity:.85", box(14, 13, 44, 44, "", mark((k + i) % 8, ac, fg, 44)) + box(76, 20, 170, 12, f"background:{fg};border-radius:8px") + box(76, 43, 100, 9, f"background:{fg};opacity:.4")) for i in range(3)))
    elif kind == 1:
        ring = f'<svg width="290" height="290"><circle cx="145" cy="145" r="120" fill="none" stroke="{fg}" stroke-opacity=".14" stroke-width="30"/><circle cx="145" cy="145" r="120" fill="none" stroke="{ac}" stroke-width="30" stroke-linecap="round" stroke-dasharray="540 754" transform="rotate(-90 145 145)"/></svg>'
        body = (txt(28, 130, 36, fg, "Прогресс") + box(50, 200, 290, 290, "", ring) + txt(122, 312, 48, fg, "72%")
                + "".join(box(34 + i * 48, 700 - h, 30, h, f"background:{ac if i == 4 else fg};opacity:{1 if i == 4 else .25};border-radius:12px") for i, h in enumerate((70, 120, 90, 140, 170, 110, 60)))
                + box(28, 728, 334, 64, f"background:{ac};border-radius:40px"))
    else:
        path = f'<svg width="390" height="520"><rect width="390" height="520" fill="{fg}" opacity=".07"/>' + "".join(f'<path d="M{x} 0L{x - 90} 520M0 {x + 40}H390" stroke="{fg}" stroke-opacity=".12" stroke-width="8"/>' for x in (80, 210, 340)) + f'<path d="M60 440C200 400 40 250 180 220S280 150 320 80" fill="none" stroke="{ac}" stroke-width="14" stroke-linecap="round"/><circle cx="60" cy="440" r="18" fill="{fg}"/><circle cx="320" cy="80" r="22" fill="{ac}"/></svg>'
        body = box(0, 110, 390, 520, "", path) + box(20, 580, 350, 220, f"background:{bg};border-radius:30px", txt(24, 24, 26, fg, p["brand"].title()) + lines(24, 80, 270, fg, 2) + box(24, 138, 302, 60, f"background:{ac};border-radius:40px"), "sh")
    return top + body


def uiux(p, view, k):
    bg, fg, ac = p["palette"]
    if view == 0:
        return (ac, phone(130, 240, 390, screen(p, 0, k), bg, -8) + phone(1060, 240, 390, screen(p, 2, k), bg, 8) + phone(590, 130, 400, screen(p, 1, k), bg))
    if view == 1:
        return (f"color-mix(in srgb,{bg} 75%,{fg})", phone(590, 100, 420, screen(p, 0, k), bg)
                + txt(90, 160, 64, fg, "Главный<br>экран") + lines(94, 340, 360, fg)
                + box(1100, 760, 400, 250, f"background:{ac};border-radius:34px", box(125, 50, 150, 150, "", mark(k, bg, fg, 150)), "sh"))
    if view == 2:
        return ("#F4F1EA", txt(100, 90, 52, "#16141F", "Компоненты")
                + "".join(box(100, 230 + i * 130, 420, 92, f"background:{ac if i == 0 else 'transparent'};border:4px solid {ac if i < 2 else '#bbb'};border-radius:60px", txt(130, 24, 30, "#fff" if i == 0 else "#16141F", ("Сохранить", "Подробнее", "Недоступно")[i])) for i in range(3))
                + "".join(box(620 + i * 190, 230, 160, 160, f"background:{bg};border-radius:36px;border:1px solid #ccc", box(35, 35, 90, 90, "", mark((k + i) % 8, ac, fg, 90))) for i in range(4))
                + box(620, 440, 730, 110, "background:#fff;border:2px solid #ccc;border-radius:22px", txt(36, 34, 30, "#777", "Ваше имя", "", ""))
                + "".join(box(620 + i * 250, 610, 220, 220, f"background:{c};border-radius:30px;border:1px solid #ccc") for i, c in enumerate((bg, fg, ac)))
                + txt(100, 900, 180, "#16141F", "Aa Бб 123"))
    return (fg, "".join(phone(70 + i * 505, 230 + (i % 2) * 70, 420, screen(p, i, (k + i) % 8), bg) for i in range(3)))


# ---------- Полиграфия ----------
def poster(x, y, w, p, variant, k, rot=0):
    bg, fg, ac = p["palette"]
    s = w / 600
    a, b = ((bg, fg), (fg, bg), (ac, fg), (bg, ac))[variant % 4]
    if len({a.upper(), b.upper()}) == 1:
        b = bg
    words = p["title"].split()
    head = "<br>".join(words)
    size = min(96, int(500 / (max(map(len, words)) * .98)), int(230 / (len(words) * 1.05)))
    body = txt(40, 40, 24, b, p["brand"] + " · 2026", "", "d")
    if variant % 3 == 0:
        body += box(70, 110, 460, 460, "", mark(k, b if a != b else fg, ac if ac != a else fg, 460))
    elif variant % 3 == 1:
        body += box(0, 110, 600, 460, "", pattern((k + 1) % 8, b, ac if ac != a else fg, 600, 460, 150, variant + 4))
    else:
        body += "".join(box(40 + i * 24, 120 + i * 62, 520 - i * 48, 44, f"background:{b};opacity:{1 - i * .11};border-radius:40px") for i in range(7))
    body += txt(40, 610, size, b, head, "white-space:normal;width:540px") + lines(40, 820, 360, b)
    return box(x, y, w, int(880 * s), f"transform:rotate({rot}deg)", box(0, 0, 600, 880, f"background:{a};transform:scale({s});transform-origin:0 0;overflow:hidden", body), "sh")


def print_(p, view, k):
    bg, fg, ac = p["palette"]
    if view == 0:
        return (f"color-mix(in srgb,{ac} 55%,{bg})", poster(120, 210, 520, p, 1, k, -7) + poster(960, 210, 520, p, 3, k, 7) + poster(490, 130, 620, p, 0, k))
    if view == 1:
        return ("#CFCBC3", poster(480, 80, 710, p, 0, k))
    if view == 2:
        left = box(70, 80, 560, 560, "", mark(k, ac, fg, 560)) + txt(70, 710, 46, fg, p["brand"]) + lines(70, 800, 500, fg, 4)
        right = txt(70, 80, 60, fg, "Глава 2") + "".join(lines(70, 200 + i * 150, 560, fg, 5) for i in range(3)) + box(70, 680, 560, 180, f"background:{ac};overflow:hidden", pattern(k, bg, fg, 560, 180, 90, 9))
        return (fg, box(90, 130, 710, 940, f"background:{bg}", left, "sh") + box(800, 130, 710, 940, f"background:{bg}", right + box(0, 0, 60, 940, "background:linear-gradient(90deg,rgba(0,0,0,.22),transparent)"), "sh"))
    return (bg, "".join(poster(60 + i * 390, 130 + (i % 2) * 280, 360, p, i, (k + i) % 8) for i in range(4)))


# ---------- Моушн ----------
def frame(x, y, w, h, p, t, k):
    bg, fg, ac = p["palette"]
    a = bg if t % 3 else fg
    b = fg if a == bg else bg
    cx, cy, size = w * (.2 + .12 * (t % 5)), h * (.55 - .16 * math.sin(t)), h * (.35 + .06 * (t % 3))
    ghosts = "".join(box(int(cx - size / 2 - i * w * .07), int(cy - size / 2 + i * h * .05), int(size), int(size), f"opacity:{.3 / i};transform:rotate({t * 25 - i * 18}deg)", mark(k, ac, b, int(size))) for i in (3, 2, 1))
    main = box(int(cx - size / 2), int(cy - size / 2), int(size), int(size), f"transform:rotate({t * 25}deg)", mark(k, ac, b, int(size)))
    word = txt(int(w * .06), int(h * .74), fit(p["brand"], w * .7, int(h * .18)), b, p["brand"])
    return box(x, y, w, h, f"background:{a};overflow:hidden;border-radius:16px", ghosts + main + word, "sh")


def motion(p, view, k):
    bg, fg, ac = p["palette"]
    if view == 0:
        return (ac, frame(100, 150, 1400, 790, p, 1, k) + box(100, 1020, 1400, 10, "background:rgba(255,255,255,.5);border-radius:9px")
                + box(100, 1020, 620, 10, f"background:{fg};border-radius:9px") + box(700, 1002, 46, 46, f"background:{fg};border-radius:30px"))
    if view == 1:
        return ("#17161c", txt(90, 80, 40, "#fff", "Раскадровка") + "".join(frame(90 + (i % 2) * 730, 180 + (i // 2) * 330, 690, 300, p, i + 2, k) for i in range(6)))
    if view == 2:
        rows = "".join(box(90, 720 + i * 90, 1420, 66, "background:#26252d;border-radius:12px", box(180 + (i * 173) % 500, 12, 380 + (i * 97) % 300, 42, f"background:{ac if i % 2 == 0 else '#8d8aa0'};border-radius:10px") + txt(20, 18, 22, "#aaa", ("Знак", "Фон", "Титры", "Звук")[i], "", "")) for i in range(4))
        return ("#17161c", frame(340, 70, 920, 590, p, 4, k) + rows + box(760, 690, 4, 400, "background:#fff"))
    return (bg, "".join(frame(90 + i * 120, 90 + i * 190, 1060, 420, p, i * 2 + 1, k) for i in range(4)))


MAKERS = {"branding": branding, "web": web, "ui-ux": uiux, "print": print_, "motion": motion}

PEOPLE = [  # файл, фон, кожа, волосы, одежда, причёска, очки
    ("team-1", "#FF5A1F", "#F2C3A2", "#2B1B17", "#16141F", 0, True),
    ("team-2", "#5B4BDB", "#C98F6B", "#1B1B1F", "#F4F1EA", 1, False),
    ("team-3", "#C8E64A", "#F5D0B5", "#B5532A", "#2E4A3F", 2, False),
    ("team-4", "#8FC9E8", "#A86F4F", "#141015", "#FF5A1F", 3, True),
    ("team-5", "#F2B8C6", "#EDBB98", "#5A3A22", "#5B4BDB", 1, True),
]


def portrait(bg, skin, hair, cloth, style, glasses):
    back = {0: "", 1: f'<path d="M230 420Q220 180 400 175T570 420L590 700H210Z" fill="{hair}"/>', 2: f'<circle cx="400" cy="200" r="95" fill="{hair}"/>', 3: "".join(f'<circle cx="{400 + 170 * math.cos(a / 10)}" cy="{370 + 170 * math.sin(a / 10)}" r="75" fill="{hair}"/>' for a in range(27, 70, 5))}[style]
    front = {0: "M255 370Q250 205 420 200Q560 210 548 370Q500 275 400 285Q310 260 255 370Z",
             1: "M250 400Q240 220 400 215T550 400Q520 300 430 270Q370 350 250 400Z",
             2: "M252 390Q245 220 400 215Q555 220 548 390Q510 280 400 275Q290 280 252 390Z",
             3: "M250 360Q270 230 400 230T550 360Q470 290 400 300Q320 290 250 360Z"}[style]
    specs = '<g fill="none" stroke="#16141F" stroke-width="9"><circle cx="340" cy="405" r="46"/><circle cx="460" cy="405" r="46"/><path d="M386 400h28"/></g>' if glasses else ""
    return f'''<svg width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" fill="{bg}"/>{back}
<path d="M160 800Q175 590 400 580T640 800Z" fill="{cloth}"/><rect x="350" y="500" width="100" height="130" rx="45" fill="{skin}"/>
<ellipse cx="400" cy="400" rx="150" ry="175" fill="{skin}"/><path d="{front}" fill="{hair}"/>
<circle cx="340" cy="405" r="12" fill="#16141F"/><circle cx="460" cy="405" r="12" fill="#16141F"/>
<path d="M400 420q-16 48 8 56" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="9" stroke-linecap="round"/>
<path d="M350 515q50 36 100 0" fill="none" stroke="#7a2e2e" stroke-width="11" stroke-linecap="round"/>{specs}</svg>'''


def city_map():
    rnd = random.Random(5)
    s = '<rect width="1600" height="800" fill="#ECE8DF"/><path d="M-20 620C300 520 520 760 900 640S1400 500 1640 560V700C1300 640 1200 780 900 760S300 680-20 760Z" fill="#BFD9E8"/>'
    for x in range(20, 1600, 170):
        for y in range(10, 500, 130):
            if rnd.random() < .14:
                s += f'<rect x="{x}" y="{y}" width="150" height="110" rx="14" fill="#CFE0B8"/>'
            else:
                s += f'<rect x="{x}" y="{y}" width="{rnd.randint(70, 150)}" height="110" rx="8" fill="#DDD7CB"/>'
    s += '<path d="M0 270L1600 225M780 0L850 800" stroke="#fff" stroke-width="30"/>'
    s += '<path d="M818 380c-60-70-80-100-80-135a80 80 0 0 1 160 0c0 35-20 65-80 135Z" fill="#FF5A1F"/><circle cx="818" cy="243" r="28" fill="#fff"/>'
    s += '<g font-family="T" font-size="28" fill="#4a4752"><text x="70" y="262">Чертёжная улица</text><text x="875" y="90">Линейный проспект</text><text x="1150" y="660">река Светлая</text></g>'
    s += '<rect x="920" y="300" width="330" height="80" rx="40" fill="#16141F"/><text x="955" y="351" font-family="D" font-size="28" fill="#fff">Лисий кернинг</text>'
    return f'<svg width="1600" height="800">{s}</svg>'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    projects = json.loads((ROOT / "server/db/seed-data.json").read_text(encoding="utf-8"))
    tmp = OUT / "_page.html"

    with sync_playwright() as pw:
        browser_ = pw.chromium.launch()
        page = browser_.new_page(viewport={"width": W, "height": H})

        def shoot(html, path, size=(W, H), bg="#fff"):
            tmp.write_text(f'<!doctype html><meta charset="utf-8"><style>{BASE_CSS}</style><body style="background:{bg};width:{size[0]}px;height:{size[1]}px">{html}</body>', encoding="utf-8")
            page.set_viewport_size({"width": size[0], "height": size[1]})
            page.goto(tmp.as_uri())
            page.evaluate("() => document.fonts.ready")
            Image.open(io.BytesIO(page.screenshot())).convert("RGB").save(path, "WEBP", quality=80, method=6)

        for i, p in enumerate(projects):
            for view in range(4):
                bg, html = MAKERS[p["category"]](p, view, i % 8)
                shoot(html, OUT / f"{p['slug']}-{view}.webp", bg=bg)
            print(p["slug"])
        for name, *look in PEOPLE:
            shoot(portrait(*look), PUBLIC / f"{name}.webp", (800, 800))
        shoot(city_map(), PUBLIC / "map.webp", (1600, 800))
        browser_.close()
    tmp.unlink()


if __name__ == "__main__":
    main()
