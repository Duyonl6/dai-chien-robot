"""Cắt bảng hiệu ứng nhiều khung (Flow, nền đen) thành dải khung dùng cộng sáng trong game.

python -I cat_fx_khung.py <bang.png> <ra.webp> --luoi 4 --khung 14 [--o 256]
- Lấy khung 1..N theo thứ tự trái→phải, trên→dưới (bỏ khung thừa/dấu ✦ ở cuối).
- Ép nền gần đen về đen tuyệt đối để cộng sáng không thành ô xám.
- Làm mờ mép mỗi ô để không lộ đường cắt khi hình chạm mép.
Ra: ảnh webp lưới cột = --luoi, mỗi ô --o px; game đọc theo số cột/khung ghi trong FX_SHEETS.
"""
import argparse
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('vao'); ap.add_argument('ra')
ap.add_argument('--luoi', type=int, default=4)
ap.add_argument('--khung', type=int, required=True)
ap.add_argument('--o', type=int, default=256)
ap.add_argument('--den', type=float, default=10, help='mức sáng coi là nền (0-255)')
ap.add_argument('--mep', type=int, default=14, help='px làm mờ ở mép ô')
a = ap.parse_args()

src = Image.open(a.vao).convert('RGB')
n = a.luoi
cs = src.width // n
img = np.asarray(src).astype(np.float32)
O = a.o
# mặt nạ mờ mép
r = np.minimum(np.arange(O), np.arange(O)[::-1]).astype(np.float32)
f = np.clip(r / a.mep, 0, 1); f = f * f * (3 - 2 * f)
mask = np.outer(f, f)[..., None]
cols = n
rows = -(-a.khung // cols)
out = np.zeros((rows * O, cols * O, 3), np.float32)
for i in range(a.khung):
    y, x = divmod(i, n)
    cell = img[y * cs:(y + 1) * cs, x * cs:(x + 1) * cs]
    if cs != O:
        cell = np.asarray(Image.fromarray(cell.astype(np.uint8)).resize((O, O), Image.LANCZOS)).astype(np.float32)
    cell = np.clip((cell - a.den) * 255 / (255 - a.den), 0, 255) * mask
    oy, ox = divmod(i, cols)
    out[oy * O:(oy + 1) * O, ox * O:(ox + 1) * O] = cell
Image.fromarray(out.round().astype(np.uint8)).save(a.ra, 'WEBP', quality=88, method=6)
print(f'{a.ra}: {a.khung} khung, lưới {cols}x{rows}, ô {O}px')
