"""PDF 내장 이미지 추출.
사용법: .venv/bin/python -I scripts/extract_images.py <pdf> <out_dir> <prefix> [pages: 1,2,5-7]
"""
import sys, os
import pymupdf

pdf, out, prefix = sys.argv[1:4]
sel = None
if len(sys.argv) > 4:
    sel = set()
    for part in sys.argv[4].split(','):
        if '-' in part:
            a, b = part.split('-'); sel.update(range(int(a), int(b) + 1))
        else:
            sel.add(int(part))
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
for i, page in enumerate(doc, 1):
    if sel and i not in sel:
        continue
    for k, img in enumerate(page.get_images(full=True), 1):
        xref, w, h = img[0], img[2], img[3]
        if w < 200 or h < 150:
            continue
        pix = pymupdf.Pixmap(doc, xref)
        if pix.n - pix.alpha >= 4:
            pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
        name = f"{prefix}_p{i:03d}_{k:02d}.png"
        pix.save(os.path.join(out, name))
        print(name, w, h)
