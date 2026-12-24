"""Phiếu 12: đưa hình Flow vẽ lại (lô 74e3d8f2 + 4ff7b3e6) vào game, không đè hình cũ.

python -I xu_ly_flow12.py <thư mục ảnh Flow lô 1> <ảnh ket-c4 lô 2> <thư mục assets> <thư mục làm việc>
Ra: assets/ket2/ket-*.webp (1280×720), assets/m3-props2.webp/.json, assets/tram/do-loi-tinh-khiet.webp, do-cau-chi-2.webp.
"""
import sys, os, json, subprocess
import cv2
import numpy as np

FLOW, C4, A, WORK = sys.argv[1:5]
TOOLS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'do-hoa-man1', 'cong-cu')
sys.path.insert(0, TOOLS)
import xu_ly_asset as xa  # noqa: E402
os.makedirs(WORK, exist_ok=True)
os.makedirs(f'{A}/ket2', exist_ok=True)
W, H = 1280, 720


def star_center(im):
    h, w = im.shape[:2]
    return int(w - 0.167 * h), int(0.833 * h), int(0.06 * h)


def inpaint_star(im):
    """Tranh: xoá dấu sao Flow ở góc phải dưới (như ghep_ket.py)."""
    cx, cy, r = star_center(im)
    m = np.zeros(im.shape[:2], np.uint8); cv2.circle(m, (cx, cy), r, 255, -1)
    return cv2.inpaint(im, m, 9, cv2.INPAINT_TELEA)


def unstar_magenta(im):
    """Bảng đồ vật nền hồng tím: chỉ đổi điểm màu hồng sáng của dấu sao về #ff00ff, không đụng đồ vật cạnh đó."""
    cx, cy, r = star_center(im)
    yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]
    circle = (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
    b, g, rr = [im[..., i].astype(int) for i in range(3)]
    pinkish = (rr > 170) & (b > 150) & (g < rr - 40) & (g < b - 20)
    im = im.copy(); im[circle & pinkish] = (255, 0, 255)
    return im


def vignette(im, k=.55):
    yy, xx = np.mgrid[:H, :W].astype(np.float32)
    d = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))
    return im * (1 - k * np.clip(d - .55, 0, 1)[..., None] ** 1.4)


def save_scene(name, im):
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    if name == 'ket-b3':
        # "Lưới điện tắt dần, từng khu một": nửa xa (trên) đã tắt, ánh đèn mờ dần về phía trước.
        yy = np.mgrid[:H, :W][0].astype(np.float32) / H
        dark = np.clip((0.62 - yy) / 0.32, 0, 1)[..., None]           # 1 ở phần xa, 0 từ 62% chiều cao xuống
        lum = im.mean(2, keepdims=True)
        lights = np.clip((lum - 110) / 90, 0, 1)                      # chỉ dập điểm sáng (cửa sổ, đèn đường)
        im = im * (1 - dark * lights * .85) * (1 - dark * .28)
    im = vignette(im)
    cv2.imwrite(f'{A}/ket2/{name}.webp', np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])


# ---------- 9 tranh kết ----------
for n in ('ket-b2', 'ket-b3', 'ket-b4', 'ket-b5', 'ket-c1', 'ket-c2', 'ket-c3', 'ket-c3-trong'):
    save_scene(n, inpaint_star(cv2.imread(f'{FLOW}/{n}.png')))
save_scene('ket-c4', inpaint_star(cv2.imread(C4)))

# ---------- Bảng đồ vật: tách nền, gọi tên theo ô lưới ----------
xa.bo_dau = lambda im, fill=None: im          # đã xoá dấu sao theo màu ở trên, đừng inpaint đè lên đồ vật


def split(sheet, cols, rows):
    im = unstar_magenta(cv2.imread(f'{FLOW}/{sheet}.png'))
    src = f'{WORK}/{sheet}-sach.png'; cv2.imwrite(src, im)
    out = f'{WORK}/{sheet}'
    xa.tach(src, out, 6000)
    items = json.load(open(f'{out}/mon.json'))
    h, w = im.shape[:2]
    grid = {}
    for it in items:
        x, y, ww, hh = it['src']
        cell = (min(rows - 1, int((y + hh / 2) / h * rows)), min(cols - 1, int((x + ww / 2) / w * cols)))
        if cell in grid and grid[cell]['w'] * grid[cell]['h'] >= ww * hh:
            continue
        grid[cell] = it
    assert len(grid) == cols * rows, f'{sheet}: tách được {len(grid)} ô, cần {cols * rows}'
    return {cell: f"{out}/{it['file']}" for cell, it in grid.items()}


def flip(path):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)[:, ::-1]
    p = path.replace('.png', '-lat.png'); cv2.imwrite(p, im); return p


jam = split('m3-gay-nhieu', 3, 1)
obj = split('m3-do-vat', 3, 2)
items = split('do-them', 2, 1)
cfg = [
    dict(name='jammerOn', file=jam[(0, 0)], width=300), dict(name='jammerOverload', file=jam[(0, 1)], width=300),
    dict(name='jammerDown', file=jam[(0, 2)], width=300),
    dict(name='panelOff', file=obj[(0, 0)], width=210), dict(name='panelOn', file=obj[(0, 1)], width=210),
    dict(name='fountain', file=obj[(0, 2)], width=440), dict(name='statue', file=obj[(1, 0)], width=240),
    # rào và toa xe nằm dọc trục x của bản đồ (chéo xuống phải): hình Flow chéo lên phải nên lật ngang
    dict(name='wireWall', file=flip(obj[(1, 1)]), width=440), dict(name='tram', file=flip(obj[(1, 2)]), width=560),
]
json.dump(cfg, open(f'{WORK}/m3-props2.cfg.json', 'w'), indent=1)
subprocess.run([sys.executable, '-I', f'{TOOLS}/dong_atlas.py', f'{WORK}/m3-props2.cfg.json', f'{A}/m3-props2.webp', f'{A}/m3-props2.json'], check=True)


def icon(path, name, size=256):
    """Giống các món đã vẽ lại ở Trạm: cắt sát, cạnh dài 256."""
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    ys, xs = np.nonzero(im[..., 3] > 10)
    im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    k = size / max(im.shape[:2])
    im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{A}/tram/{name}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 90])


icon(items[(0, 0)], 'do-loi-tinh-khiet')
icon(items[(0, 1)], 'do-cau-chi-2')
print('xong')
