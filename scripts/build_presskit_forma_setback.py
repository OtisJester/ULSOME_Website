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

CAPS_DIR = STORE / "capsules_v11_all"
SHOTS_DIR = STORE / "screenshots_v4"
GIFS_DIR = STORE / "gifs_v4"
TRAILER_DIR = STORE / "trailer_v4"

# Clean, UI-text-free 1920x1080 gameplay screenshots from today's Demo v0.1.8.2 build
# (clock sticker pad, back-thickened characters, filled reversed echoes).
GAMEPLAY_SHOTS = [
    "01_rewind_stepping_stone_L27",
    "02_time_flip_crumble_L109",
    "03_time_flip_double_L22",
    "04_laser_shield_L26",
    "05_gravity_time_flip_L262",
    "06_reverse_elevator_L67",
    "07_finale_convergence_L115",
]

TITLE_SHOTS = {
    "en": "08_title_screen_en",
    "zh_TW": "08_title_screen_zh_TW",
}

# Key art v11 (back-thickened characters 4556e54) shown on the press page and zipped.
KEYART = [
    (CAPS_DIR / "en" / "main_capsule_1232x706_en.png", "forma_setback_keyart_1232x706_en.png"),
    (CAPS_DIR / "zh_TW" / "main_capsule_1232x706_zh_TW.png", "forma_setback_keyart_1232x706_zh_TW.png"),
    (CAPS_DIR / "en" / "vertical_capsule_748x896_en.png", "forma_setback_vertical_748x896_en.png"),
    (CAPS_DIR / "zh_TW" / "vertical_capsule_748x896_zh_TW.png", "forma_setback_vertical_748x896_zh_TW.png"),
]

# Thumbnail only: game cards on the home, games and press pages use these exact filenames as cover.
CARD_THUMBS = [
    (CAPS_DIR / "en" / "header_capsule_920x430_en.png", "forma_setback_header_920x430_en.png"),
    (CAPS_DIR / "zh_TW" / "header_capsule_920x430_zh_TW.png", "forma_setback_header_920x430_zh_TW.png"),
]

GIFS = [
    "01_rewind_freeze",
    "02_multi_mechanics",
    "03_reverse_round_q",
    "04_time_flip_c",
]

TRAILERS = {
    "en": TRAILER_DIR / "Forma_Setback_Trailer_v4.mp4",
    "zh_TW": TRAILER_DIR / "Forma_Setback_Trailer_v4_zhTW.mp4",
}
TRAILER_POSTER = TRAILER_DIR / "Forma_Setback_Trailer_v4_thumb.png"

FACTSHEET_EN = """\
FORMA SETBACK — PRESS KIT FACT SHEET
====================================

Title:        Forma Setback (Traditional Chinese: 逆時筆記)
Tagline:      Sketch your past. Solve your present.
Developer:    ULSOME (Otis Chang / OtisJester)
Publisher:    Self-published
Release:      Full Release — TBA (not Early Access)
Content:      Full game: 11 chapters, 120 handcrafted puzzles
Demo:         Free Steam demo — 7 chapters, 38 puzzles
              (6 main chapters including Ch. 2 Time Flip + 7 Hardcore Challenges)
Platforms:    Windows 10/11 (64-bit, Steam)
Price:        US$ 6.99 (regional pricing applies)
Genre:        Puzzle platformer · time manipulation
Players:      Single-player
Languages:    English, Traditional Chinese, Simplified Chinese (interface & text);
              Japanese & Korean planned
Controls:     Keyboard, full controller support (Xbox / PlayStation)
Engine:       Godot

LINKS
-----
Steam:        https://store.steampowered.com/app/3393020/
Discord:      https://discord.gg/7yeDXAWgK9
Website:      https://ulsome.com
Press Kit:    https://ulsome.com/presskit/forma-setback/
Email:        otis@ulsome.com

DESCRIPTION
-----------
Forma Setback is a 2D time-rewind puzzle platformer drawn on the graph paper of
a living engineering notebook. Every loop lasts just 10 seconds. When one of you
isn't enough, rewind — and the past you replays every move as a colored-ink
echo, working alongside you.

Echoes freeze in place the instant you rewind, even mid-jump, becoming stepping
stones, laser shields, and moving ferries. Four-way gravity walls give each body
its own floor, Reverse Rounds (Q) send your past walking backward through time,
and multi-charge Time Flip (C) lets you flip the flow of time mid-run — even
combining E + Q + C in hybrid puzzles. Every page is a compact puzzle built
around a single "Aha!" twist — no twitch reflexes, instant retries, no filler.

CONTENTS OF THIS ARCHIVE
------------------------
- keyart/       4 PNG files (v11, 1232x706 & 748x896, EN & zh_TW)
- screenshots/  9 PNG files (v4, 7 clean gameplay + 2 localized title screens, 1920x1080)
- gifs/         4 GIF files (v4, 600x338 gameplay loops)
- Trailers (v4 EN & zh_TW, 1920x1080 MP4, 52s) are available for direct download on
  the press kit web page.

USAGE PERMISSION
----------------
You may use these assets in coverage of Forma Setback. Videos and screenshots
may be used in reviews, previews and streams, including monetized ones.
"""

FACTSHEET_ZH = """\
《逆時筆記》Forma Setback — 媒體資料表
======================================

遊戲名稱：逆時筆記（英文：Forma Setback）
標語：　　刻劃過往，破解當下。
開發者：　ULSOME（Otis Chang / OtisJester）
發行商：　獨立自發行
發售型態：正式版發行（發售日未定，不採用搶先體驗）
內容規模：正式版 11 章 120 關手工謎題
試玩版：　Steam 免費試玩版 7 章 38 關（主線 6 章含第 2 章「時間折返」＋ 7 關高難度挑戰）
平台：　　Windows 10/11（64-bit，Steam）
預定售價：US$ 6.99（依 Steam 區域建議價換算）
類型：　　解謎平台・時間操控
人數：　　單人
語言：　　繁體中文、簡體中文、英文（介面與文字）；日文、韓文規劃追加
操作：　　鍵盤、完整手把支援（Xbox／PlayStation）
引擎：　　Godot

連結
----
Steam：　　https://store.steampowered.com/app/3393020/
Discord：　https://discord.gg/7yeDXAWgK9
官方網站： https://ulsome.com
媒體資料： https://ulsome.com/presskit/forma-setback/
Email：　　otis@ulsome.com

遊戲簡介
--------
《逆時筆記》（Forma Setback）是一款畫在方格工程筆記本上的 2D 時間回溯解謎平台遊戲。
每一輪只有 10 秒；一個人過不去，就按下回溯——上一輪的你會化為彩色原子筆分身，照著原本
的每個動作重演，和現在的你一起破關。

回溯瞬間，過去的自己會原地定格，哪怕正跳在半空，也能成為踏腳石、擋光盾牌或移動渡船。
四向重力牆讓每個身體各自擁有地面，逆時輪（Q）讓過去的你倒著走回時間裡，次數制的
「時間折返」（C）更讓你在關鍵瞬間直接掉頭反轉時間方向，並可與 E、Q 自由混搭出多線
時間謎題。每一頁都是圍繞一個「恍然大悟」的精巧謎題：不考手速、一鍵重試、零灌水。

壓縮包內容
----------
- keyart/       4 張主視覺 PNG（v11，1232×706、748×896，中英文各一）
- screenshots/  9 張 1920×1080 截圖 PNG（v4，7 張無介面純淨實機圖＋2 張中英文主頁圖）
- gifs/         4 張實機機制 GIF（v4，600×338）
- 52 秒中英文實機預告片（v4，1920×1080 MP4）請直接至媒體資料頁面下載。

授權說明
--------
報導《逆時筆記》時可自由使用本包素材；影片與截圖可用於評測、試玩與直播（含營利頻道）。
"""


def thumb(src: Path, dst: Path, width: int) -> None:
    im = Image.open(src)
    if im.mode in ("RGBA", "LA", "P"):
        bg = Image.new("RGB", im.size, (20, 20, 24))
        im = im.convert("RGBA")
        bg.paste(im, mask=im.split()[3])
        im = bg
    elif im.mode != "RGB":
        im = im.convert("RGB")
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, "JPEG", quality=86, optimize=True, progressive=True)


def copy(src: Path, dst: Path) -> None:
    if not src.is_file():
        sys.exit(f"Source file not found: {src}")
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)


def zip_items(items: list[tuple[Path, str]], dst: Path) -> None:
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_STORED) as z:
        for src, arcname in items:
            z.write(src, arcname)


def main() -> None:
    if not STORE.is_dir():
        sys.exit(f"Store assets not found: {STORE}")

    # Validate all required source files before deleting existing output.
    required: list[Path] = []
    for name in GAMEPLAY_SHOTS:
        required.append(SHOTS_DIR / f"{name}.png")
    for name in TITLE_SHOTS.values():
        required.append(SHOTS_DIR / f"{name}.png")
    for src, _ in KEYART + CARD_THUMBS:
        required.append(src)
    for name in GIFS:
        required.append(GIFS_DIR / f"{name}.gif")
    required.extend(TRAILERS.values())
    required.append(TRAILER_POSTER)

    missing = [str(p) for p in required if not p.is_file()]
    if missing:
        sys.exit("Missing source files:\n  " + "\n  ".join(missing))

    if OUT.exists():
        shutil.rmtree(OUT)
    zips = OUT / "zip"
    zips.mkdir(parents=True)

    # 1. Clean gameplay screenshots (shared across languages)
    gameplay_files: list[Path] = []
    for name in GAMEPLAY_SHOTS:
        src = SHOTS_DIR / f"{name}.png"
        dst = OUT / "screenshots" / "gameplay" / f"forma_setback_{name}.png"
        copy(src, dst)
        thumb(src, OUT / "screenshots" / "gameplay" / "thumb" / f"{name}.jpg", 960)
        gameplay_files.append(dst)

    # 2. Localized title screen screenshots
    title_files: dict[str, Path] = {}
    for lang, name in TITLE_SHOTS.items():
        src = SHOTS_DIR / f"{name}.png"
        dst = OUT / "screenshots" / "title" / f"forma_setback_{name}.png"
        copy(src, dst)
        thumb(src, OUT / "screenshots" / "title" / "thumb" / f"{name}.jpg", 960)
        title_files[lang] = dst

    for lang in ("en", "zh_TW"):
        shot_zip_items = [(p, p.name) for p in gameplay_files] + [
            (title_files[lang], title_files[lang].name)
        ]
        zip_items(shot_zip_items, zips / f"forma_setback_screenshots_{lang}.zip")

    # 3. Key art (v11)
    art_files: list[Path] = []
    for src, out_name in KEYART:
        dst = OUT / "keyart" / out_name
        copy(src, dst)
        thumb(src, OUT / "keyart" / "thumb" / (Path(out_name).stem + ".jpg"), 1200)
        art_files.append(dst)
    zip_items([(p, p.name) for p in art_files], zips / "forma_setback_keyart.zip")

    for src, out_name in CARD_THUMBS:
        thumb(src, OUT / "keyart" / "thumb" / (Path(out_name).stem + ".jpg"), 1200)

    # 4. Gameplay GIFs (v4)
    gif_files: list[Path] = []
    for name in GIFS:
        src = GIFS_DIR / f"{name}.gif"
        dst = OUT / "gifs" / f"forma_setback_{name}.gif"
        copy(src, dst)
        gif_files.append(dst)
    zip_items([(p, p.name) for p in gif_files], zips / "forma_setback_gifs.zip")

    # 5. Trailers (v4 EN + zh_TW) and poster
    for lang, src in TRAILERS.items():
        copy(src, OUT / "video" / f"forma_setback_trailer_v4_{lang}.mp4")
    thumb(TRAILER_POSTER, OUT / "video" / "trailer_poster.jpg", 1200)

    # 6. Fact sheets + all-in-one Press Kit ZIP (no MP4s inside so size stays light)
    fact_en = OUT / "factsheet_en.txt"
    fact_zh = OUT / "factsheet_zh_TW.txt"
    fact_en.write_text(FACTSHEET_EN, encoding="utf-8")
    fact_zh.write_text(FACTSHEET_ZH, encoding="utf-8")

    bundle: list[tuple[Path, str]] = [
        (fact_en, "factsheet_en.txt"),
        (fact_zh, "factsheet_zh_TW.txt"),
    ]
    bundle.extend((p, f"keyart/{p.name}") for p in art_files)
    bundle.extend((p, f"screenshots/{p.name}") for p in gameplay_files)
    bundle.extend((title_files[lang], f"screenshots/{title_files[lang].name}") for lang in ("en", "zh_TW"))
    bundle.extend((p, f"gifs/{p.name}") for p in gif_files)
    zip_items(bundle, zips / "forma_setback_presskit.zip")

    total = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file())
    print(f"Press kit assets written to {OUT} ({total / 1e6:.1f} MB)")
    for z in sorted(zips.glob("*.zip")):
        print(f"  ZIP: {z.name} ({z.stat().st_size / 1e6:.2f} MB)")


if __name__ == "__main__":
    main()
