import os
import re
import sys
import zipfile

presentation_path = sys.argv[1]
temp_path = presentation_path + ".timed"
slide_pattern = re.compile(r"^ppt/slides/slide\d+\.xml$")

with zipfile.ZipFile(presentation_path, "r") as source:
    with zipfile.ZipFile(temp_path, "w", compression=zipfile.ZIP_DEFLATED) as target:
        patched = 0
        for item in source.infolist():
            data = source.read(item.filename)
            if slide_pattern.match(item.filename):
                xml = data.decode("utf-8")
                xml, count = re.subn(r"<p:transition\b[^>]*/>|<p:transition\b[^>]*>.*?</p:transition>", "", xml, flags=re.DOTALL)
                if "</p:cSld>" not in xml:
                    raise RuntimeError(f"Missing slide content tree in {item.filename}")
                xml = xml.replace("</p:cSld>", '</p:cSld><p:transition advTm="4000" advClick="1"/>', 1)
                data = xml.encode("utf-8")
                patched += 1
            target.writestr(item, data)

if patched != 6:
    raise RuntimeError(f"Expected 6 timed slides, patched {patched}")
os.replace(temp_path, presentation_path)

with zipfile.ZipFile(presentation_path, "r") as final_deck:
    for name in sorted((n for n in final_deck.namelist() if slide_pattern.match(n)), key=lambda s: int(re.search(r"slide(\d+)", s).group(1))):
        xml = final_deck.read(name).decode("utf-8")
        if '<p:transition advTm="4000" advClick="1"/>' not in xml:
            raise RuntimeError(f"4-second advance missing in {name}")
print(f"Set a 4000 ms automatic advance on {patched} slides")
