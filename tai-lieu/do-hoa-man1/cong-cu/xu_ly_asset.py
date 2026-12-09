"""Xử lý ảnh Flow cho đồ họa màn 1 (Đại chiến Robot).

Lệnh:
  seamless <vào.png> <ra.webp> [cỡ]     texture mặt đất -> lặp liền mép, cân sáng
  tach <vào.png> <thư mục ra> [diện tích nhỏ nhất]
        tách nền hồng tím, cắt từng món theo vùng liền, ghi món_NN.png + mon.json
  nen-den <vào.png> <ra.png>            ảnh hiệu ứng nền đen -> kênh alpha theo độ sáng
Chạy bằng venv MediaPipe, cờ -I.
"""
import sys, json, os
import cv2
import numpy as np


def bo_dau(im, fill=None):
    """Xoá dấu sao lấp lánh Flow/Gemini ở góc dưới phải (tâm cách mép 0,167h, bán kính ~0,05h)."""
    h, w = im.shape[:2]
    cx, cy, r = int(w - 0.167 * h), int(0.833 * h), int(0.055 * h)
    if fill is not None:
        cv2.circle(im, (cx, cy), r, fill, -1)
        return im
    m = np.zeros((h, w), np.uint8)
    cv2.circle(m, (cx, cy), r, 255, -1)
    return cv2.inpaint(im, m, 9, cv2.INPAINT_TELEA)


def seamless(src, dst, size=1024):
    im = bo_dau(cv2.imread(src, cv2.IMREAD_COLOR)).astype(np.float32)
    h, w = im.shape[:2]
    s = min(h, w)
    im = im[(h - s) // 2:(h - s) // 2 + s, (w - s) // 2:(w - s) // 2 + s]
    im = cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA)
    # cân sáng: bỏ dải sáng/tối lớn (chừa vân nhỏ) để lặp không lộ ô
    low = cv2.GaussianBlur(im, (0, 0), size / 6)
    im = im - low + low.reshape(-1, 3).mean(0)
    # dời nửa ô rồi hòa đường nối bằng bản gốc qua mặt nạ chữ thập mềm
    shifted = np.roll(np.roll(im, size // 2, 0), size // 2, 1)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    band = size * 0.16
    dx = np.abs(xx - size / 2)
    dy = np.abs(yy - size / 2)
    m = np.clip(1 - np.minimum(dx, dy) / band, 0, 1)
    m = (m * m * (3 - 2 * m))[..., None]
    out = shifted * (1 - m) + im * m
    out = np.clip(out, 0, 255).astype(np.uint8)
    cv2.imwrite(dst, out, [cv2.IMWRITE_WEBP_QUALITY, 88])
    return out


def key_magenta(im):
    """Tách nền #ff00ff: ước alpha theo độ "hồng tím" rồi gỡ màu nền khỏi điểm bán trong suốt."""
    f = im.astype(np.float32)
    b, g, r = f[..., 0], f[..., 1], f[..., 2]
    mag = np.minimum(r, b) - g          # nền ~255, vật thể thường <= 40
    alpha = np.clip(1 - (mag - 45) / 190, 0, 1)
    a3 = np.maximum(alpha, 1e-3)[..., None]
    key = np.array([255, 0, 255], np.float32)
    fg = (f - (1 - alpha)[..., None] * key) / a3
    fg = np.clip(fg, 0, 255)
    # khử viền hồng: nơi cả R và B cao hơn G thì kéo phần dư về G (màu nâu/đất không bị ảnh hưởng)
    excess = np.clip(np.minimum(fg[..., 0], fg[..., 2]) - fg[..., 1], 0, None)
    fg[..., 0] -= excess
    fg[..., 2] -= excess
    alpha = np.where(alpha < 0.2, 0, alpha)
    return np.dstack([fg, alpha * 255]).clip(0, 255).astype(np.uint8)


def tach(src, outdir, min_area=1500):
    os.makedirs(outdir, exist_ok=True)
    im = bo_dau(cv2.imread(src, cv2.IMREAD_COLOR))
    rgba = key_magenta(im)
    a = rgba[..., 3]
    solid = (a > 40).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
    items = []
    order = sorted(range(1, n), key=lambda i: (stats[i][1] // 200, stats[i][0]))
    for i in order:
        x, y, w, h, area = stats[i]
        if area < min_area:
            continue
        pad = 4
        x0, y0 = max(0, x - pad), max(0, y - pad)
        x1, y1 = min(im.shape[1], x + w + pad), min(im.shape[0], y + h + pad)
        crop = rgba[y0:y1, x0:x1].copy()
        mask = (lab[y0:y1, x0:x1] == i)
        mask = cv2.dilate(mask.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        crop[..., 3] = np.where(mask, crop[..., 3], 0)
        # đáy: điểm thấp nhất có alpha
        ys, xs = np.nonzero(crop[..., 3] > 128)
        bot = int(ys.max())
        bx = float(xs[ys >= bot - 2].mean())
        name = 'mon_%02d.png' % len(items)
        cv2.imwrite(os.path.join(outdir, name), crop)
        items.append(dict(file=name, src=[int(x0), int(y0), int(x1 - x0), int(y1 - y0)],
                          w=int(x1 - x0), h=int(y1 - y0), botX=round(bx / (x1 - x0), 3), botY=round(bot / (y1 - y0), 3)))
    json.dump(items, open(os.path.join(outdir, 'mon.json'), 'w'), indent=1)
    print(json.dumps(items, indent=1))


def nen_den(src, dst):
    im = bo_dau(cv2.imread(src, cv2.IMREAD_COLOR), fill=(0, 0, 0)).astype(np.float32)
    a = im.max(axis=2)
    a = np.clip((a - 18) / 200, 0, 1)
    rgb = np.where(a[..., None] > 0, im / np.maximum(a[..., None], 1e-3), 0).clip(0, 255)
    out = np.dstack([rgb, a * 255]).astype(np.uint8)
    cv2.imwrite(dst, out)


if __name__ == '__main__':
    cmd, *rest = sys.argv[1:]
    if cmd == 'seamless':
        seamless(rest[0], rest[1], int(rest[2]) if len(rest) > 2 else 1024)
    elif cmd == 'tach':
        tach(rest[0], rest[1], int(rest[2]) if len(rest) > 2 else 1500)
    elif cmd == 'nen-den':
        nen_den(rest[0], rest[1])
