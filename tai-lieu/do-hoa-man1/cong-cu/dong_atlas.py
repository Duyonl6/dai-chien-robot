"""Đóng các sprite đã tách thành atlas webp + json cho game.

python -I dong_atlas.py <cau-hinh.json> <ra.webp> <ra.json>
cấu hình: [{"name": "house", "file": ".../mon_00.png", "width": 512}, ...]
Mỗi mục ghi: x, y, w, h (trong atlas), botX/botY (điểm đáy thấp nhất, tỉ lệ 0..1),
leftY/rightY (tỉ lệ chiều cao của điểm trái/phải nhất ở mép dưới, để khớp chân hình thoi).
"""
import sys, json
import cv2
import numpy as np


def bottom_geometry(a):
    m = a > 128
    ys, xs = np.nonzero(m)
    h, w = a.shape
    bot = ys.max()
    bx = xs[ys >= bot - 2].mean()
    # điểm trái nhất / phải nhất trong nửa dưới hình
    lower = ys > h * 0.45
    lx = xs[lower].min(); ly = ys[lower][xs[lower] <= lx + 2].max()
    rx = xs[lower].max(); ry = ys[lower][xs[lower] >= rx - 2].max()
    # tâm chân: trung bình x ở 4% hàng thấp nhất (neo cho vật dạng điểm: đèn, cây, thùng)
    base = xs[ys >= bot - max(3, h * 0.04)].mean()
    return dict(baseX=round(base / w, 4), botX=round(bx / w, 4), botY=round(bot / h, 4), leftX=round(lx / w, 4), leftY=round(ly / h, 4),
                rightX=round(rx / w, 4), rightY=round(ry / h, 4))


def main(cfg_path, out_img, out_json, atlas_w=2048):
    cfg = json.load(open(cfg_path))
    sprites = []
    for item in cfg:
        im = cv2.imread(item['file'], cv2.IMREAD_UNCHANGED)
        if 'crop' in item:
            x, y, w, h = item['crop']; im = im[y:y + h, x:x + w]
        # bỏ hàng/cột trống
        ys, xs = np.nonzero(im[..., 3] > 8)
        im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        if 'cut' in item:
            # bỏ quầng nửa trong suốt (ánh đèn/lửa vẽ trên nền magenta) — quầng sáng do game tự vẽ
            al = im[..., 3]
            im[..., 3] = np.where(al < item['cut'] * 255, 0, al)
        if item.get('killPink'):
            # quầng hồng đục (cam pha magenta lọt qua bước tách nền): bỏ theo màu
            B, G, R = [im[..., i].astype(int) for i in range(3)]
            pink = ((B - G > 25) & (R - G > 40) & (B > 70)) | ((R - G > 70) & (np.abs(B - G) < 18) & (G > 75))
            im[..., 3] = np.where(pink, 0, im[..., 3])
        if item.get('flip'):
            im = im[:, ::-1]
        tw = item.get('width', im.shape[1])
        th = round(im.shape[0] * tw / im.shape[1])
        im = cv2.resize(im, (tw, th), interpolation=cv2.INTER_AREA)
        # nhân trước alpha rồi chia lại để viền không lem màu nền khi thu nhỏ
        sprites.append((item['name'], im))
    # xếp kệ
    sprites.sort(key=lambda s: -s[1].shape[0])
    x = y = shelf = 0
    rects = {}
    pad = 3
    for name, im in sprites:
        h, w = im.shape[:2]
        if x + w + pad > atlas_w:
            x = 0; y += shelf + pad; shelf = 0
        rects[name] = (x, y, w, h)
        x += w + pad; shelf = max(shelf, h)
    H = y + shelf
    atlas = np.zeros((H, atlas_w, 4), np.uint8)
    meta = {}
    for name, im in sprites:
        x, y, w, h = rects[name]
        atlas[y:y + h, x:x + w] = im
        meta[name] = dict(x=x, y=y, w=w, h=h, **bottom_geometry(im[..., 3]))
    # geometryFrom: hình trạng thái thứ hai (vd barie mở) dùng chung điểm neo ngang với hình gốc để không nhảy khi đổi
    for item in cfg:
        src = item.get('geometryFrom')
        if src:
            for k in ('botX', 'baseX', 'leftX', 'rightX'):
                meta[item['name']][k] = meta[src][k]
    cv2.imwrite(out_img, atlas, [cv2.IMWRITE_WEBP_QUALITY, 90])
    json.dump(meta, open(out_json, 'w'), indent=1)
    print(out_img, atlas.shape, len(meta))


if __name__ == '__main__':
    main(*sys.argv[1:4])
