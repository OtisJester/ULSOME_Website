"""Build the white (reversed) ULSOME logos and the press kit logo zip.

Reads the single-colour logos made by build-logo-mono.py and writes, next to
them in public/images/:
  ulsome-logo-{full,icon,text}-white.svg / .png   for dark backgrounds
  ulsome-logos.zip                                 every logo, both colours

Run from the repo root after build-logo-mono.py:

    python scripts/build-logo-variants.py
"""
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "public/images"
VARIANTS = ["full", "icon", "text"]
MONO_FILL = "#142C4A"
WHITE = "#FFFFFF"


def main() -> None:
    files: list[Path] = []
    for v in VARIANTS:
        mono_svg = IMAGES / f"ulsome-logo-{v}-mono.svg"
        mono_png = IMAGES / f"ulsome-logo-{v}-mono.png"
        white_svg = IMAGES / f"ulsome-logo-{v}-white.svg"
        white_png = IMAGES / f"ulsome-logo-{v}-white.png"

        svg = mono_svg.read_text(encoding="utf-8")
        if MONO_FILL not in svg:
            raise SystemExit(f"{mono_svg.name}: fill {MONO_FILL} not found")
        white_svg.write_text(svg.replace(MONO_FILL, WHITE), encoding="utf-8")

        src = Image.open(mono_png).convert("RGBA")
        out = Image.new("RGBA", src.size, (255, 255, 255, 255))
        out.putalpha(src.getchannel("A"))
        out.save(white_png, optimize=True)

        files += [mono_svg, mono_png, white_svg, white_png]

    zip_path = IMAGES / "ulsome-logos.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(f, f"ulsome-logos/{f.name}")
    print(f"wrote {len(VARIANTS) * 2} white logos and {zip_path.relative_to(ROOT)} ({len(files)} files)")


if __name__ == "__main__":
    main()
