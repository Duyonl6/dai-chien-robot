"""Ảnh Flow bảng 3×2 tư thế (nền hồng tím) → sprite địch ô 224 px giống sprite Ronaldo.

Lệnh: ghep_dich.py <ảnh Flow.png> <ra.webp> [chiều cao tư thế đứng, mặc định 182] [--chon 1,2,3,5,6,7]
--ti-le 0.52: cố định tỉ lệ thu nhỏ (các bảng Flow vẽ người cùng cỡ, giữ mọi loại địch cùng chiều cao).
--o 288: cỡ ô (mặc định 224). Tư thế rộng (khăn bay, lưỡi chém dài) cần ô to hơn để không bị thu nhỏ
  hay lệch chân; game tự đọc cỡ ô từ chiều rộng tấm / 3 (khung đi bộ dich-*-dong.webp).
--chon: số thứ tự hình (đếm theo hàng, trái sang phải, từ 1) cho 6 ô; Flow hay vẽ thừa/thiếu tư thế.
- Tách nền hồng tím (key_magenta của xu_ly_asset), mỗi hình lớn là một tư thế; mảnh rời nhỏ
  (tia laser, chớp nòng súng) gộp vào hình gần nhất.
- Mọi tư thế cùng một tỉ lệ (theo tư thế đứng), chân đặt ở dòng 0,92 ô, tâm chân giữa ô.
Thứ tự ô: đứng, đi, đánh, báo trước, cúi/trúng đòn, ngã (POSE trong sprite-scene.js).
"""
import sys, os
import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from xu_ly_asset import bo_dau, key_magenta  # noqa: E402

TILE = 224
FOOT = int(TILE * 0.92)


def tach_hinh(src, min_area=250):
    """Tách mọi hình trong ảnh theo thứ tự đọc (hàng trên xuống, trái sang phải).
    Mảnh nhỏ (chớp nòng, tia laser, tia lửa) gộp vào hình lớn gần nhất."""
    im = bo_dau(cv2.imread(src, cv2.IMREAD_COLOR))
    rgba = key_magenta(im)
    H, W = im.shape[:2]
    solid = (rgba[..., 3] > 40).astype(np.uint8)
    n, lab, stats, cent = cv2.connectedComponentsWithStats(solid, 8)
    ids = [i for i in range(1, n) if stats[i][4] >= min_area]
    big = max(stats[i][4] for i in ids)
    figs = [i for i in ids if stats[i][4] >= big * .25]
    masks = {i: lab == i for i in figs}
    for i in ids:
        if i in masks:
            continue
        x, y, w, h, _ = stats[i]
        def dist(f):
            fx, fy, fw, fh, _ = stats[f]
            dx = max(0, fx - (x + w), x - (fx + fw))
            dy = max(0, fy - (y + h), y - (fy + fh))
            return dx * dx + dy * dy
        masks[min(figs, key=dist)] |= lab == i
    # hàng: tâm y cách nhau quá 1/4 chiều cao ảnh thì sang hàng mới
    order = sorted(figs, key=lambda i: cent[i][1])
    rows = []
    for i in order:
        if rows and abs(cent[i][1] - cent[rows[-1][0]][1]) < H * .25:
            rows[-1].append(i)
        else:
            rows.append([i])
    out = []
    for r in rows:
        for i in sorted(r, key=lambda i: cent[i][0]):
            m = cv2.dilate(masks[i].astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
            ys_, xs_ = np.nonzero(m)
            y0, y1, x0, x1 = ys_.min(), ys_.max() + 1, xs_.min(), xs_.max() + 1
            crop = rgba[y0:y1, x0:x1].copy()
            crop[..., 3] = np.where(m[y0:y1, x0:x1], crop[..., 3], 0)
            out.append(crop)
    return out


def body_height(c):
    # bỏ hiệu ứng mảnh (laser, chớp nòng) khi đo: chỉ tính cột có nhiều điểm đặc
    a = c[..., 3] > 40
    ys = np.nonzero(a.sum(1) > 3)[0]
    return ys.max() - ys.min() + 1


def main(src, dst, idle_h=182, chon=None, ti_le=None, o=TILE):
    TILE, FOOT = o, int(o * 0.92)
    allc = tach_hinh(src)
    print('thấy', len(allc), 'hình')
    crops = [allc[k - 1] for k in (chon or range(1, 7))]
    k = ti_le or idle_h / body_height(crops[0])
    sheet = np.zeros((TILE * 2, TILE * 3, 4), np.uint8)
    for i, c in enumerate(crops):
        if c is None:
            print('thiếu tư thế', i)
            continue
        h, w = c.shape[:2]
        s = min(k, (TILE - 4) / w, (FOOT - 2) / h)
        c = cv2.resize(c, (max(1, round(w * s)), max(1, round(h * s))), interpolation=cv2.INTER_AREA)
        h, w = c.shape[:2]
        feet = c[int(h * .8):, :, 3] > 40
        cx = int(np.nonzero(feet)[1].mean()) if feet.any() else w // 2
        ox = int(np.clip(TILE // 2 - cx, 0, TILE - w))
        oy = FOOT - h
        X, Y = (i % 3) * TILE + ox, (i // 3) * TILE + oy
        sheet[Y:Y + h, X:X + w] = c
    cv2.imwrite(dst, sheet, [cv2.IMWRITE_WEBP_QUALITY, 90])
    print(dst, 'tỉ lệ', round(k, 3))


if __name__ == '__main__':
    args = sys.argv[1:]
    chon = None
    if '--chon' in args:
        k = args.index('--chon')
        chon = [int(v) for v in args[k + 1].split(',')]
        del args[k:k + 2]
    ti_le = None
    if '--ti-le' in args:
        k = args.index('--ti-le')
        ti_le = float(args[k + 1])
        del args[k:k + 2]
    o = TILE
    if '--o' in args:
        k = args.index('--o')
        o = int(args[k + 1])
        del args[k:k + 2]
    main(args[0], args[1], *(int(a) for a in args[2:]), chon=chon, ti_le=ti_le, o=o)
