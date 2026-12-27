"""Build the social share image (Open Graph / Twitter card), 1200x630.

The single-colour logo PNG is recoloured for the site's dark background.
Output: public/images/og-ulsome.png. Run from the repo root:

    python scripts/build-og-image.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "public/images/ulsome-logo-full-mono.png"
FONT = ROOT / "public/private-assets/fonts/JetBrainsMono-Regular.ttf"
OUT = ROOT / "public/images/og-ulsome.png"

W, H = 1200, 630
BG = (8, 10, 15)          # --background #080a0f
LOGO_RGB = (226, 232, 240)  # --foreground #e2e8f0
ACCENT = (0, 210, 196)      # --primary #00d2c4


def recolour(img: Image.Image, rgb: tuple[int, int, int]) -> Image.Image:
    """Keep the logo's alpha, replace its colour."""
    alpha = img.convert("RGBA").getchannel("A")
    solid = Image.new("RGBA", img.size, rgb + (255,))
    solid.putalpha(alpha)
    return solid


def main() -> None:
    canvas = Image.new("RGBA", (W, H), BG + (255,))

    logo = recolour(Image.open(LOGO), LOGO_RGB)
    logo = logo.crop(logo.getbbox())
    target_h = 340
    logo = logo.resize((round(logo.width * target_h / logo.height), target_h), Image.LANCZOS)
    x = (W - logo.width) // 2
    y = (H - logo.height) // 2 - 30
    canvas.alpha_composite(logo, (x, y))

    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(str(FONT), 30)
    text = "ulsome.com"
    tw = draw.textlength(text, font=font)
    draw.text(((W - tw) / 2, y + target_h + 48), text, font=font, fill=ACCENT)

    # Thin accent bar along the bottom edge.
    draw.rectangle([0, H - 8, W, H], fill=ACCENT)

    canvas.convert("RGB").save(OUT, optimize=True)
    print(f"wrote {OUT.relative_to(ROOT)} ({W}x{H})")


if __name__ == "__main__":
    main()
