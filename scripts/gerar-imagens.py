"""Gera as imagens do README (banner, prévia do dashboard e arquitetura).

Uso: python3 scripts/gerar-imagens.py   (requer Pillow: pip install pillow)
Paleta: fundo dark, azul como cor principal, cinza chumbo e branco.
"""
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..", "docs", "images")
os.makedirs(ROOT, exist_ok=True)

BG = (11, 18, 32)
PANEL = (22, 35, 60)
PANEL2 = (17, 28, 48)
BORDER = (36, 52, 79)
BLUE = (37, 99, 235)
SKY = (56, 189, 248)
CHARCOAL = (51, 65, 85)
WHITE = (241, 245, 249)
MUTED = (148, 163, 184)
GREEN = (52, 211, 153)
RED = (248, 113, 113)

FONT_DIR = "/usr/share/fonts/truetype/dejavu"


def font(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    for base in (FONT_DIR, "C:/Windows/Fonts", "/System/Library/Fonts"):
        path = os.path.join(base, name)
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def gradient(w, h):
    img = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(img, "RGBA")
    for x in range(w):
        t = x / w
        d.line([(x, 0), (x, h)], fill=(int(11 + 10 * t), int(18 + 22 * t), int(32 + 55 * t)))
    d.ellipse([w - 520, -260, w + 160, 300], fill=(37, 99, 235, 70))
    d.ellipse([-220, h - 240, 320, h + 220], fill=(56, 189, 248, 40))
    return img


def rounded(d, box, radius, fill, outline=None, width=1):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def logo(d, x, y, scale=1.0):
    s = int(54 * scale)
    rounded(d, [x, y, x + s, y + s], int(14 * scale), BLUE)
    d.text((x + s / 2, y + s / 2), "G", font=font(int(32 * scale), True), fill=WHITE, anchor="mm")


def banner():
    img = gradient(1600, 480)
    d = ImageDraw.Draw(img, "RGBA")
    logo(d, 110, 92, 1.15)
    d.text((205, 92), "GestãoPessoal", font=font(76, True), fill=WHITE)
    w = d.textlength("GestãoPessoal ", font=font(76, True))
    d.text((205 + w, 92), "PRO", font=font(76, True), fill=SKY)
    d.text((112, 205), "Cada real, sob controle.", font=font(44, True), fill=WHITE)
    d.text((112, 272), "Receitas, despesas, orçamentos e metas com insights inteligentes.",
           font=font(29), fill=MUTED)
    chips = ["React + TypeScript", "Node.js + Express", "Python + FastAPI", "Docker"]
    x = 112
    for chip in chips:
        tw = d.textlength(chip, font=font(22, True)) + 38
        rounded(d, [x, 348, x + tw, 404], 28, (15, 23, 42, 200), SKY, 2)
        d.text((x + tw / 2, 376), chip, font=font(22, True), fill=WHITE, anchor="mm")
        x += tw + 18
    # mini card de saldo
    rounded(d, [1130, 84, 1492, 326], 24, PANEL, BORDER, 2)
    d.text((1166, 116), "Saldo atual", font=font(25), fill=MUTED)
    d.text((1166, 154), "R$ 13.361,55", font=font(42, True), fill=WHITE)
    pts = [(1166 + i * 46, 288 - v) for i, v in enumerate([10, 26, 18, 44, 38, 66, 84])]
    d.line(pts, fill=SKY, width=5, joint="curve")
    for p in pts:
        d.ellipse([p[0] - 6, p[1] - 6, p[0] + 6, p[1] + 6], fill=SKY)
    img.save(os.path.join(ROOT, "banner.png"))


def preview():
    img = Image.new("RGB", (1600, 1000), BG)
    d = ImageDraw.Draw(img, "RGBA")
    # sidebar
    d.rectangle([0, 0, 300, 1000], fill=(15, 23, 42))
    logo(d, 36, 36, 0.8)
    d.text((92, 36), "GestãoPessoal", font=font(23, True), fill=WHITE)
    d.text((92, 64), "PRO", font=font(23, True), fill=SKY)
    items = ["Dashboard", "Transações", "Orçamentos", "Metas"]
    for i, item in enumerate(items):
        y = 140 + i * 64
        if i == 0:
            rounded(d, [24, y, 276, y + 50], 12, BLUE)
        d.text((48, y + 25), item, font=font(24, i == 0), fill=WHITE if i == 0 else MUTED, anchor="lm")
    d.text((360, 44), "Visão geral", font=font(40, True), fill=WHITE)
    d.text((360, 98), "Suas finanças de dezembro de 2026, em um só lugar.", font=font(23), fill=MUTED)

    cards = [("Saldo atual", "R$ 13.361,55", WHITE), ("Receitas do mês", "R$ 10.900,00", GREEN),
             ("Despesas do mês", "R$ 5.646,50", RED), ("Economia do mês", "R$ 5.253,50", SKY)]
    for i, (label, value, color) in enumerate(cards):
        x = 360 + i * 300
        rounded(d, [x, 150, x + 280, 290], 18, PANEL, BORDER, 2)
        d.text((x + 26, 178), label, font=font(22), fill=MUTED)
        d.text((x + 26, 218), value, font=font(34, True), fill=color)

    # gráfico
    rounded(d, [360, 330, 960, 700], 18, PANEL2, BORDER, 2)
    d.text((392, 362), "Receitas x despesas (6 meses)", font=font(26, True), fill=WHITE)
    months = ["jul", "ago", "set", "out", "nov", "dez"]
    income = [0.62, 0.66, 0.64, 0.78, 0.8, 1.0]
    expense = [0.42, 0.48, 0.45, 0.52, 0.5, 0.52]
    for i, m in enumerate(months):
        x = 430 + i * 88
        ih, eh = income[i] * 210, expense[i] * 210
        rounded(d, [x, 640 - ih, x + 30, 640], 7, BLUE)
        rounded(d, [x + 38, 640 - eh, x + 68, 640], 7, CHARCOAL)
        d.text((x + 34, 662), m, font=font(21), fill=MUTED, anchor="mm")

    # insights
    rounded(d, [990, 330, 1560, 700], 18, PANEL2, BORDER, 2)
    d.text((1022, 362), "Insights inteligentes", font=font(26, True), fill=WHITE)
    rounded(d, [1360, 356, 1528, 398], 21, (37, 99, 235, 60), SKY, 2)
    d.text((1444, 377), "Python", font=font(21, True), fill=SKY, anchor="mm")
    d.text((1022, 430), "98", font=font(84, True), fill=SKY)
    d.text((1160, 478), "score de saúde\nfinanceira", font=font(23), fill=MUTED)
    d.text((1022, 560), "Previsão de despesas do próximo mês:", font=font(23), fill=MUTED)
    d.text((1022, 596), "R$ 5.145,18", font=font(36, True), fill=WHITE)

    # categorias
    rounded(d, [360, 730, 1560, 950], 18, PANEL2, BORDER, 2)
    d.text((392, 758), "Despesas por categoria", font=font(26, True), fill=WHITE)
    cats = [("Moradia", 2506.20, 1.0), ("Alimentação", 1180.00, 0.47), ("Saúde", 538.50, 0.21)]
    for i, (name, total, frac) in enumerate(cats):
        y = 818 + i * 44
        d.text((392, y), name, font=font(23), fill=WHITE, anchor="lm")
        rounded(d, [620, y - 9, 1320, y + 9], 9, (15, 23, 42))
        rounded(d, [620, y - 9, 620 + 700 * frac, y + 9], 9, BLUE)
        d.text((1528, y), f"R$ {total:,.2f}".replace(",", "X").replace(".", ",").replace("X", "."),
               font=font(23, True), fill=WHITE, anchor="rm")
    img.save(os.path.join(ROOT, "preview-dashboard.png"))


def arquitetura():
    img = gradient(1600, 900)
    d = ImageDraw.Draw(img, "RGBA")
    d.text((800, 56), "Arquitetura do GestãoPessoal PRO", font=font(44, True), fill=WHITE, anchor="ma")
    boxes = [
        (90, 300, 430, 560, "Frontend", ["React + TypeScript", "Vite · porta 5173", "Dashboard, CRUD,", "orçamentos e metas"]),
        (520, 300, 960, 560, "API principal", ["Node.js + Express + TS", "porta 3333", "Auth demo, transações,", "CSV e fallback"]),
        (1050, 180, 1510, 400, "Analytics", ["Python + FastAPI", "porta 8001", "Insights e previsão"]),
        (1050, 470, 1510, 690, "Persistência", ["Arquivo JSON local", "backend/data/db.json", "Pronto para PostgreSQL"]),
    ]
    for x0, y0, x1, y1, title, lines in boxes:
        rounded(d, [x0, y0, x1, y1], 22, PANEL, SKY, 3)
        d.text(((x0 + x1) / 2, y0 + 34), title, font=font(32, True), fill=SKY, anchor="ma")
        for i, line in enumerate(lines):
            d.text(((x0 + x1) / 2, y0 + 104 + i * 40), line, font=font(25), fill=WHITE, anchor="ma")
    # setas
    for (x0, y0, x1, y1) in [(430, 430, 520, 430), (960, 380, 1050, 300), (960, 500, 1050, 570)]:
        d.line([(x0, y0), (x1, y1)], fill=SKY, width=5)
        d.polygon([(x1, y1), (x1 - 18, y1 - 9), (x1 - 18, y1 + 9)], fill=SKY)
    d.text((475, 398), "HTTP/JSON", font=font(21), fill=MUTED, anchor="ma")
    d.text((800, 790), "Docker Compose sobe os três serviços com um comando: docker compose up --build",
           font=font(27, True), fill=WHITE, anchor="ma")
    img.save(os.path.join(ROOT, "arquitetura.png"))


if __name__ == "__main__":
    banner()
    preview()
    arquitetura()
    print("Imagens geradas em", os.path.abspath(ROOT))
