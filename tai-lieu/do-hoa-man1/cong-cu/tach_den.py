"""Ảnh hiệu ứng Flow nền đen có nhiều món → từng món PNG trong suốt (alpha theo độ sáng, như nen-den).

python -I tach_den.py <ảnh.png> <thư mục ra> [--gop 25] [--nguong 30] [--toi-thieu 800]
- Gộp các đốm gần nhau (tia lửa quanh quả nổ, khói rời) bằng giãn nở --gop px rồi tách vùng liền.
- Thứ tự: trái sang phải (hàng trên trước nếu cách nhau nhiều). Ghi mon_NN.png + mon.json (khung gốc).
"""
import argparse, json, os, sys
import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from xu_ly_asset import bo_dau  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument('vao'); ap.add_argument('ra')
ap.add_argument('--gop', type=int, default=25)
ap.add_argument('--nguong', type=int, default=30)
ap.add_argument('--toi-thieu', type=int, default=800)
a = ap.parse_args()
os.makedirs(a.ra, exist_ok=True)

im = bo_dau(cv2.imread(a.vao, cv2.IMREAD_COLOR), fill=(0, 0, 0)).astype(np.float32)
H, W = im.shape[:2]
lum = im.max(axis=2)
alpha = np.clip((lum - 18) / 200, 0, 1)
rgb = np.where(alpha[..., None] > 0, im / np.maximum(alpha[..., None], 1e-3), 0).clip(0, 255)
rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)

mask = (lum > a.nguong).astype(np.uint8)
grow = cv2.dilate(mask, np.ones((a.gop, a.gop), np.uint8))
n, lab, st, cent = cv2.connectedComponentsWithStats(grow, 8)
ids = [i for i in range(1, n) if (mask[lab == i]).sum() >= a.toi_thieu]
ids.sort(key=lambda i: (round(cent[i][1] / (H / 2)), cent[i][0]))
info = []
for k, i in enumerate(ids):
    x, y, w, h, _ = st[i]
    region = (lab[y:y + h, x:x + w] == i)
    crop = rgba[y:y + h, x:x + w].copy()
    crop[..., 3] = np.where(region, crop[..., 3], 0)
    ys, xs = np.nonzero(crop[..., 3] > 2)
    if not len(xs):
        continue
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = crop[y0:y1, x0:x1]
    name = f'mon_{len(info):02d}.png'
    cv2.imwrite(os.path.join(a.ra, name), crop)
    info.append(dict(file=name, src=[int(x + x0), int(y + y0), int(x1 - x0), int(y1 - y0)]))
json.dump(info, open(os.path.join(a.ra, 'mon.json'), 'w'), indent=1)
print(len(info), 'món', [m['src'] for m in info])
