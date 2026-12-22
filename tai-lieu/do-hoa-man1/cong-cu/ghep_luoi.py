"""Ảnh Flow nhiều phiên bản của MỘT vật (nền hồng tím, xếp lưới) → tấm lưới ô bằng nhau, chân đế thẳng hàng.

python -I ghep_luoi.py <ảnh Flow.png> <ra.webp> --luoi 3x2 [--ti-le 0.6] [--o 0] [--chan 0.9] [--chon 1,2,3,4,5,6]
- Tách nền hồng tím (key_magenta). Làm mềm alpha sát mép ảnh (khói bị Flow cắt ở mép không lộ đường thẳng).
- K mảng lớn nhất (K = cột × hàng) là K phiên bản; mảnh nhỏ (tia lửa, mảnh vỡ, khói rời) gộp vào phiên bản gần nhất.
- Thứ tự đọc: hàng trên xuống, trái sang phải; --chon đổi thứ tự/chọn hình (đếm từ 1).
- Mọi phiên bản cùng tỉ lệ --ti-le. Chân đế (giữa đáy) của mọi ô đặt cùng một điểm: ngang giữa ô, dọc ở --chan × chiều cao ô.
- --canh giua: canh ngang theo giữa dải đáy (xe có lưỡi ủi), mặc định canh theo giữa điểm thấp nhất.
- --o 0: tự tính cỡ ô vừa hình to nhất (ô có thể chữ nhật); --o N: ô vuông N px.
Ghi kèm <ra>.json: cols, rows, cellW, cellH, footX, footY, bodyW (chiều rộng phần đáy, px trong ô) để game tự co.
"""
import argparse, json, os, sys
import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from xu_ly_asset import bo_dau, key_magenta  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument('vao'); ap.add_argument('ra')
ap.add_argument('--luoi', default='3x2')
ap.add_argument('--ti-le', type=float, default=0.6)
ap.add_argument('--o', type=int, default=0)
ap.add_argument('--chan', type=float, default=0.9)
ap.add_argument('--chon', default='')
ap.add_argument('--canh', default='chan', choices=['chan', 'giua'], help='chan: giữa điểm thấp nhất; giua: giữa dải đáy 25%% (xe: lưỡi ủi đổi chỗ không kéo lệch)')
ap.add_argument('--dich', default='', help='dịch từng ô sau khi canh, px trong ô: "4:-30,0;6:0,-5" (ô đếm từ 1)')
ap.add_argument('--mep', type=int, default=36, help='px làm mềm alpha sát mép ảnh')
a = ap.parse_args()
cols, rows = map(int, a.luoi.lower().split('x'))
K = cols * rows

im = bo_dau(cv2.imread(a.vao, cv2.IMREAD_COLOR))
rgba = key_magenta(im)
H, W = im.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
edge = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)).astype(np.float32)
ramp = np.clip(edge / a.mep, 0, 1)
rgba[..., 3] = (rgba[..., 3].astype(np.float32) * ramp).astype(np.uint8)

solid = (rgba[..., 3] > 40).astype(np.uint8)
n, lab, st, cent = cv2.connectedComponentsWithStats(solid, 8)
ids = sorted(range(1, n), key=lambda i: -st[i][4])
bodies = ids[:K]
if len(bodies) < K:
    sys.exit(f'Chỉ thấy {len(bodies)} hình, cần {K}')
masks = {b: lab == b for b in bodies}
for i in ids[K:]:
    if st[i][4] < 12:
        continue
    x, y, w, h, _ = st[i]
    def dist(b):
        bx, by, bw, bh, _ = st[b]
        dx = max(0, bx - (x + w), x - (bx + bw)); dy = max(0, by - (y + h), y - (by + bh))
        return dx * dx + dy * dy
    masks[min(bodies, key=dist)] |= lab == i

# thứ tự đọc
order = sorted(bodies, key=lambda b: cent[b][1])
rws = []
for b in order:
    if rws and abs(cent[b][1] - np.mean([cent[o][1] for o in rws[-1]])) < H * .22:
        rws[-1].append(b)
    else:
        rws.append([b])
order = [b for r in rws for b in sorted(r, key=lambda b: cent[b][0])]
if a.chon:
    order = [order[int(k) - 1] for k in a.chon.split(',')]

def foot(m):
    ys, xs = np.nonzero(m)
    bot = ys.max()
    low = ys >= bot - max(3, (ys.max() - ys.min()) * .06)
    # chiều rộng phần đáy: dải 25% thấp nhất (đế máy, xích xe), không tính khói bay ngang
    band = ys >= bot - (bot - ys.min()) * .25
    return xs[low].mean(), bot, xs[band].min(), xs[band].max()

k = a.ti_le
parts = []
for b in order:
    m = masks[b]
    ys, xs = np.nonzero(m)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    fx, fy, bl, br = foot(m)
    if a.canh == 'giua':
        fx = (bl + br) / 2
    crop = rgba[y0:y1, x0:x1].copy()
    crop[..., 3] = np.where(m[y0:y1, x0:x1], crop[..., 3], 0)
    sm = cv2.resize(crop, (max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k))), interpolation=cv2.INTER_AREA)
    parts.append(dict(img=sm, fx=(fx - x0) * k, fy=(fy - y0) * k, bw=(br - bl) * k))

if a.o:
    cw = ch = a.o
else:
    left = max(p['fx'] for p in parts); right = max(p['img'].shape[1] - p['fx'] for p in parts)
    up = max(p['fy'] for p in parts); down = max(p['img'].shape[0] - p['fy'] for p in parts)
    cw = int(np.ceil(2 * max(left, right))) + 8
    ch = int(np.ceil(up / a.chan)) + 4
    ch = max(ch, int(np.ceil(down / (1 - a.chan))) + 4)
footX, footY = cw / 2, ch * a.chan
shift = {}
for part in filter(None, a.dich.split(';')):
    k_, v_ = part.split(':'); dx_, dy_ = map(float, v_.split(',')); shift[int(k_) - 1] = (dx_, dy_)
sheet = np.zeros((rows * ch, cols * cw, 4), np.uint8)
for i, p in enumerate(parts):
    r, c = divmod(i, cols)
    img = p['img']
    sx_, sy_ = shift.get(i, (0, 0))
    ox = int(round(c * cw + footX - p['fx'] + sx_)); oy = int(round(r * ch + footY - p['fy'] + sy_))
    h, w = img.shape[:2]
    sx0, sy0 = max(0, -ox + c * cw), max(0, -oy + r * ch)
    dx0, dy0 = max(ox, c * cw), max(oy, r * ch)
    dx1, dy1 = min(ox + w, (c + 1) * cw), min(oy + h, (r + 1) * ch)
    if dx1 <= dx0 or dy1 <= dy0:
        continue
    src = img[sy0:sy0 + (dy1 - dy0), sx0:sx0 + (dx1 - dx0)]
    dst = sheet[dy0:dy1, dx0:dx1]
    al = src[..., 3:4].astype(np.float32) / 255
    dst[..., :3] = (src[..., :3] * al + dst[..., :3] * (1 - al)).astype(np.uint8)
    dst[..., 3] = np.maximum(dst[..., 3], src[..., 3])
cv2.imwrite(a.ra, sheet, [cv2.IMWRITE_WEBP_QUALITY, 90])
meta = dict(cols=cols, rows=rows, cellW=cw, cellH=ch, footX=round(footX, 1), footY=round(footY, 1),
            bodyW=round(float(np.median([p['bw'] for p in parts])), 1))
json.dump(meta, open(os.path.splitext(a.ra)[0] + '.json', 'w'))
print(a.ra, sheet.shape[1], 'x', sheet.shape[0], meta)
