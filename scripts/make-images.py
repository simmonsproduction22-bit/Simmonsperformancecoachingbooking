#!/usr/bin/env python3
"""Makes the small, fast copies of every photo in public/ (AVIF and WebP at several widths) into public/img/,
and records them in scripts/images.json and in the IMG table inside public/index.html.

Run it after adding or replacing a photo in public/:   python3 scripts/make-images.py
Needs Pillow 11 or newer (pip install pillow). The site build itself does not need Python: the copies are committed.
"""
import hashlib, json, re, sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PUB, OUT = ROOT / "public", ROOT / "public" / "img"
PHOTO_WIDTHS = [320, 480, 640, 800, 1080, 1400]
LOGOS = {"logo.webp": [96, 192], "logo-mask.webp": [96, 192]}   # shown at 38 to 46 px; the big originals stay for the dashboard
SKIP = {"og.jpg", "favicon.png", "apple-touch-icon.png"}

def main():
    OUT.mkdir(exist_ok=True)
    table, keep = {}, set()
    for src in sorted(p for p in PUB.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp") and p.name not in SKIP):
        im = ImageOps.exif_transpose(Image.open(src))
        digest = hashlib.sha1(src.read_bytes()).hexdigest()[:8]
        logo = src.name in LOGOS
        widths = [w for w in (LOGOS[src.name] if logo else PHOTO_WIDTHS) if w < im.width]
        if not logo and (not widths or im.width > widths[-1] * 1.15) and im.width <= 1600: widths.append(im.width)
        if not logo: im = im.convert("RGB")
        for w in widths:
            small = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            for ext, opts in (("webp", dict(quality=90 if logo else 74, method=6)),) + ((() if logo else (("avif", dict(quality=52, speed=4)),))):
                dest = OUT / f"{src.stem}-{w}.{digest}.{ext}"
                keep.add(dest.name)
                if not dest.exists(): small.save(dest, **opts)
        table["/" + src.name] = {"name": src.stem, "hash": digest, "w": im.width, "h": im.height, "widths": widths, "formats": ["webp"] if logo else ["avif", "webp"]}
    for old in OUT.iterdir():
        if old.name not in keep: old.unlink()
    (ROOT / "scripts" / "images.json").write_text(json.dumps(table, indent=2) + "\n")
    page = ROOT / "public" / "index.html"
    html = page.read_text(encoding="utf-8")
    compact = json.dumps({k: [v["name"], v["hash"], v["w"], v["h"], v["widths"], len(v["formats"]) > 1] for k, v in table.items()}, separators=(",", ":"))
    new, n = re.subn(r"/\*images:start\*/.*?/\*images:end\*/", lambda _: "/*images:start*/" + compact + "/*images:end*/", html, flags=re.S)
    if n != 1: sys.exit("public/index.html has no /*images:start*/ ... /*images:end*/ table to update.")
    page.write_text(new, encoding="utf-8")
    total = sum(f.stat().st_size for f in OUT.iterdir())
    print(f"{len(table)} images, {len(keep)} files in public/img ({total // 1024} KB).")

main()
