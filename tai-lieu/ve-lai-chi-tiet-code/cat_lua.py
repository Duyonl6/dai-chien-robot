"""Ảnh lửa Flow 4×2 khung nền đen → dải khung ngang fx-lua (ô bằng nhau, chân lửa thẳng hàng).
python -I cat_lua.py <lua.png> <ra.png> [--o 192]
Xoá dấu Flow bằng inpaint (không tô đen, vì dấu nằm đè lên ngọn lửa ở khung cuối)."""
import sys, os
import cv2, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'do-hoa-man1', 'cong-cu'))
from xu_ly_asset import bo_dau  # noqa: E402
src, dst = sys.argv[1], sys.argv[2]
O = int(sys.argv[sys.argv.index('--o') + 1]) if '--o' in sys.argv else 192
im = bo_dau(cv2.imread(src, cv2.IMREAD_COLOR)).astype(np.float32)
H, W = im.shape[:2]
lum = im.max(axis=2)
alpha = np.clip((lum - 18) / 200, 0, 1)
rgb = np.where(alpha[..., None] > 0, im / np.maximum(alpha[..., None], 1e-3), 0).clip(0, 255)
rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
cw, ch = W // 4, H // 2
frames = []
for r in range(2):
    for c in range(4):
        cell = rgba[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
        m = cell[..., 3] > 60
        n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8)
        big = 1 + int(np.argmax(st[1:, 4]))
        ys, xs = np.nonzero(lab == big)
        bot = ys.max(); base = xs[ys >= bot - 12].mean(); top = ys.min()
        frames.append((cell, base, bot, top))
span = max(f[2] - f[3] for f in frames)
k = O * 0.86 / span
strip = np.zeros((O, O * len(frames), 4), np.uint8)
for i, (cell, base, bot, top) in enumerate(frames):
    sm = cv2.resize(cell, (round(cell.shape[1] * k), round(cell.shape[0] * k)), interpolation=cv2.INTER_AREA)
    ox = round(i * O + O / 2 - base * k); oy = round(O * 0.95 - bot * k)
    h, w = sm.shape[:2]
    x0, y0 = max(ox, i * O), max(oy, 0); x1, y1 = min(ox + w, (i + 1) * O), min(oy + h, O)
    part = sm[y0 - oy:y1 - oy, x0 - ox:x1 - ox]
    dstp = strip[y0:y1, x0:x1]
    np.maximum(dstp, part, out=dstp)
cv2.imwrite(dst, strip)
print(dst, strip.shape[1], 'x', strip.shape[0], len(frames), 'khung')
