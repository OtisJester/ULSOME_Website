"""Copy Forma Setback press-kit assets from the game repo into public/presskit/forma-setback/.

Usage:
    python scripts/build_presskit_forma_setback.py [<setback repo path>]

The game repo defaults to ../setback next to this website repo. Output files are
regenerated each run (this folder is owned by this script); the game repo is only read.
Which assets belong in the kit, and the update steps: Doc/02_Press_Kit_Guide.md.
"""
from __future__ import annotations

import shutil
import sys
import zipfile
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parent.parent
OUT = SITE / "public" / "presskit" / "forma-setback"
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else SITE.parent / "setback"
STORE = SRC / "build" / "store"

SHOTS = [
    "01_gravity_stepping_stone_L16",
    "02_laser_shield_L64",
    "03_moving_tracks_L66",
    "04_crumble_reverse_bridge_L109",
    "05_echo_bridge_L12",
    "06_reverse_elevator_L67",
    "07_finale_convergence_L89",
    "08_title_screen",
]
# (source file relative to build/store/capsules, output name)
# Key art shown on the press page and zipped for download.
CAPS = "../capsules_v6_r4"
KEYART = [
    (f"{CAPS}/en/main_capsule_1232x706_en.png", "forma_setback_keyart_1232x706_en.png"),
    (f"{CAPS}/zh_TW/main_capsule_1232x706_zh_TW.png", "forma_setback_keyart_1232x706_zh_TW.png"),
    (f"{CAPS}/en/vertical_capsule_748x896_en.png", "forma_setback_vertical_748x896_en.png"),
    (f"{CAPS}/zh_TW/vertical_capsule_748x896_zh_TW.png", "forma_setback_vertical_748x896_zh_TW.png"),
]
# Thumbnail only: game cards on the home, games and press pages use it as cover.
CARD_THUMBS = [
    (f"{CAPS}/en/header_capsule_920x430_en.png", "forma_setback_header_920x430_en.png"),
    (f"{CAPS}/zh_TW/header_capsule_920x430_zh_TW.png", "forma_setback_header_920x430_zh_TW.png"),
]
GIFS = ["01_rewind_freeze", "02_laser_shield", "03_gravity_wall", "04_reverse_elevator"]
TRAILER = STORE / "steam_upload" / "05_trailer" / "Forma_Setback_Short_Trailer_44s.mp4"


def thumb(src: Path, dst: Path, width: int) -> None:
    im = Image.open(src)
    if im.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", im.size, (20, 20, 24))
        im = im.convert("RGBA")
        bg.paste(im, mask=im.split()[3])
        im = bg
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "JPEG", quality=86, optimize=True, progressive=True)


def copy(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)


def zip_dir(files: list[Path], dst: Path) -> None:
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_STORED) as z:  # PNG/GIF are already compressed
        for f in files:
            z.write(f, f.name)


def main() -> None:
    if not STORE.is_dir():
        sys.exit(f"Store assets not found: {STORE}")
    if OUT.exists():
        shutil.rmtree(OUT)
    zips = OUT / "zip"
    zips.mkdir(parents=True)

    for lang, folder in (("en", "screenshots_en"), ("zh_TW", "screenshots_zh")):
        full = []
        for name in SHOTS:
            src = STORE / folder / f"{name}.png"
            dst = OUT / "screenshots" / lang / f"forma_setback_{name}_{lang}.png"
            copy(src, dst)
            thumb(src, OUT / "screenshots" / lang / "thumb" / f"{name}.jpg", 960)
            full.append(dst)
        zip_dir(full, zips / f"forma_setback_screenshots_{lang}.zip")

    art = []
    for src_name, out_name in KEYART:
        src = STORE / "capsules" / src_name
        dst = OUT / "keyart" / out_name
        copy(src, dst)
        thumb(src, OUT / "keyart" / "thumb" / (Path(out_name).stem + ".jpg"), 1200)
        art.append(dst)
    zip_dir(art, zips / "forma_setback_keyart.zip")
    for src_name, out_name in CARD_THUMBS:
        thumb(STORE / "capsules" / src_name, OUT / "keyart" / "thumb" / (Path(out_name).stem + ".jpg"), 1200)

    gifs = []
    for name in GIFS:
        dst = OUT / "gifs" / f"forma_setback_{name}.gif"
        copy(STORE / "steam_upload" / "06_gifs" / f"{name}.gif", dst)
        gifs.append(dst)
    zip_dir(gifs, zips / "forma_setback_gifs.zip")

    copy(TRAILER, OUT / "video" / "forma_setback_trailer_44s.mp4")

    total = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file())
    print(f"Press kit assets written to {OUT} ({total / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
