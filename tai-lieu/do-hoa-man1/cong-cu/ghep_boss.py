"""Ghép sprite TƯỚNG GÁC CỔNG: 9 hình đã tách nền (mon_NN.png) → bảng 3×3, ô 448 px.

Thứ tự ô: đứng, đi, đánh, báo trước, trúng đòn, ngã, quỵ gối, bắn tên lửa, nổi giận.
Mọi tư thế cùng một tỉ lệ (lấy theo tư thế đứng cao IDLE_H px), chân đặt ở dòng 0,92 ô như sprite Ronaldo.
Lệnh: ghep_boss.py <ra.webp> <hình 1> … <hình 9>
"""
import sys
import cv2
import numpy as np

TILE = 448
FOOT = int(TILE * 0.92)
IDLE_H = 352


def bbox(a):
    ys, xs = np.nonzero(a[..., 3] > 40)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def main(dst, files):
    ims = [cv2.imread(f, cv2.IMREAD_UNCHANGED) for f in files]
    crops = []
    for im in ims:
        x0, y0, x1, y1 = bbox(im)
        crops.append(im[y0:y1, x0:x1])
    k = IDLE_H / crops[0].shape[0]
    sheet = np.zeros((TILE * 3, TILE * 3, 4), np.uint8)
    for i, c in enumerate(crops):
        h, w = c.shape[:2]
        s = min(k, (TILE - 8) / w, (FOOT - 4) / h)
        c = cv2.resize(c, (max(1, round(w * s)), max(1, round(h * s))), interpolation=cv2.INTER_AREA)
        h, w = c.shape[:2]
        # ngang: tâm phần chân (1/4 dưới) đặt giữa ô để đổi tư thế không bị trượt
        feet = c[int(h * .75):, :, 3] > 40
        cx = int(np.nonzero(feet)[1].mean()) if feet.any() else w // 2
        ox = int(np.clip(TILE // 2 - cx, 0, TILE - w))
        oy = FOOT - h
        X, Y = (i % 3) * TILE + ox, (i // 3) * TILE + oy
        sheet[Y:Y + h, X:X + w] = c
    cv2.imwrite(dst, sheet, [cv2.IMWRITE_WEBP_QUALITY, 90])
    print(dst, sheet.shape, 'tỉ lệ', round(k, 3))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
