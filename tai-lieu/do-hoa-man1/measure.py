"""Đo phong cách khung game (rộng 800 px) để so với ảnh mẫu.
Dùng: python -I measure.py anh1.png [anh2.png ...] [--crop x0,y0,x1,y1]
"""
import sys, json
import cv2, numpy as np

def load(path, crop=None):
    im = cv2.imread(path, cv2.IMREAD_COLOR)
    if crop:
        x0, y0, x1, y1 = crop
        im = im[y0:y1, x0:x1]
    h, w = im.shape[:2]
    if w != 800:
        im = cv2.resize(im, (800, round(h * 800 / w)), interpolation=cv2.INTER_AREA)
    return im

def metrics(im):
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    # Vùng phẳng một màu: ô 8x8 có độ lệch chuẩn xám < 4
    bs = 8
    gh, gw = h // bs, w // bs
    blocks = gray[:gh * bs, :gw * bs].reshape(gh, bs, gw, bs).astype(np.float32)
    std = blocks.std(axis=(1, 3))
    flat = float((std < 5).mean())
    sat = float(hsv[..., 1].mean() / 255)
    val = float(hsv[..., 2].mean())
    luma = float(gray.mean())
    # giữa / mép: ellipse giữa (50% kích thước) so với vành 12% quanh mép
    yy, xx = np.mgrid[0:h, 0:w]
    d = ((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2
    center = gray[d < 0.25].mean()
    edge_mask = (xx < w * .12) | (xx > w * .88) | (yy < h * .12) | (yy > h * .88)
    ratio = float(center / max(1, gray[edge_mask].mean()))
    edges = float((cv2.Canny(gray, 85, 170) > 0).mean())
    # màu chủ đạo: k-means 6 cụm
    px = cv2.resize(im, (200, round(h * 200 / w)), interpolation=cv2.INTER_AREA).reshape(-1, 3).astype(np.float32)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.5)
    cv2.setRNGSeed(7)
    _, labels, centers = cv2.kmeans(px, 6, None, crit, 4, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(labels.ravel(), minlength=6) / len(labels)
    order = np.argsort(-counts)
    pal = ['#%02x%02x%02x %d%%' % (int(centers[i][2]), int(centers[i][1]), int(centers[i][0]), round(counts[i] * 100)) for i in order]
    # tỉ lệ điểm ảnh cam lửa (H 5–25, S>120, V>150)
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    fire = float(((H >= 5) & (H <= 25) & (S > 110) & (V > 150)).mean())
    return dict(flat=round(flat * 100, 1), sat=round(sat * 100, 1), value=round(val, 1), luma=round(luma, 1),
                center_edge=round(ratio, 2), edges=round(edges * 100, 1), fire=round(fire * 100, 1), palette=pal)

if __name__ == '__main__':
    args = sys.argv[1:]
    crop = None
    if '--crop' in args:
        i = args.index('--crop'); crop = tuple(int(v) for v in args[i + 1].split(',')); del args[i:i + 2]
    out = {p: metrics(load(p, crop)) for p in args}
    print(json.dumps(out, ensure_ascii=False, indent=1))
