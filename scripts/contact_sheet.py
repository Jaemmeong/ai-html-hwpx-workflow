"""이미지 목록 → 번호 붙은 연락시트. 사용법: python -I contact_sheet.py out.png cols img1 img2 ..."""
import sys
from PIL import Image, ImageDraw
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
W, H = 360, 300
rows = (len(files) + cols - 1) // cols
sheet = Image.new('RGB', (cols * W, rows * (H + 22)), 'white')
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB'); im.thumbnail((W - 8, H - 8))
    x, y = (i % cols) * W, (i // cols) * (H + 22)
    sheet.paste(im, (x + 4, y + 4))
    d.text((x + 6, y + H + 4), f.split('/')[-1], fill='black')
sheet.save(out)
