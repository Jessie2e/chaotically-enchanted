"""Rebuild the approved-asset 1200x630 social card (requires Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
W, H = 1200, 630
cream, ink, blue, gold = "#f6f1e9", "#171717", "#2448aa", "#d5ad58"

card = Image.new("RGB", (W, H), cream)
photo = Image.open(ASSETS / "acrlicnailsblack-fifteendollars.webp").convert("RGB")
photo = ImageOps.fit(photo, (505, H), method=Image.Resampling.LANCZOS, centering=(0.65, 0.5))
card.paste(photo, (695, 0))
draw = ImageDraw.Draw(card)
draw.rectangle((680, 0, 694, H), fill=gold)
draw.rectangle((70, 545, 162, 550), fill=gold)

logo = Image.open(ASSETS / "Chaotically Enchanted Logo Variations.png").convert("RGBA")
logo.thumbnail((555, 144), Image.Resampling.LANCZOS)
card.paste(logo, (70, 122), logo)

font_dir = Path("/System/Library/Fonts/Supplemental")
label = ImageFont.truetype(str(font_dir / "Arial Bold.ttf"), 19)
headline = ImageFont.truetype(str(font_dir / "Georgia.ttf"), 45)
draw.text((70, 304), "HANDMADE BEAUTY & ACCESSORIES", font=label, fill=blue, stroke_width=0)
draw.multiline_text((70, 365), "Expressive beauty,\nmade with personality.", font=headline, fill=ink, spacing=7)

out = ASSETS / "chaotically-enchanted-social-v1.jpg"
card.save(out, "JPEG", quality=86, optimize=True, progressive=True, subsampling=0)
print(out)
