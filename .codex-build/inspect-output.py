import re
import zipfile
from pathlib import Path
from PIL import Image, ImageOps, ImageDraw

root = Path(r"C:\Users\naras\Desktop\padakosam\KVN-Telugu-Crossword")
pptx = root / "output" / "Happy-Bday-Nanna-4sec-final.pptx"
with zipfile.ZipFile(pptx) as deck:
    slides = sorted(
        (name for name in deck.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", name)),
        key=lambda name: int(re.search(r"slide(\d+)", name).group(1)),
    )
    timed = [b'<p:transition advTm="4000"' in deck.read(name) for name in slides]
print({"slides": len(slides), "four_second_advance": timed, "bytes": pptx.stat().st_size})

frames = [Image.open(root / ".codex-build" / f"slide-{i:02}.png").convert("RGB") for i in range(1, 7)]
thumbs = [ImageOps.contain(frame, (604, 319)) for frame in frames]
canvas = Image.new("RGB", (1228, 1028), "#202020")
draw = ImageDraw.Draw(canvas)
for i, thumb in enumerate(thumbs):
    x = 6 + (i % 2) * 610
    y = 6 + (i // 2) * 340
    canvas.paste(thumb, (x, y))
    draw.text((x, y + 320), f"Slide {i + 1}", fill="white")
canvas.save(root / ".codex-build" / "montage.png")
