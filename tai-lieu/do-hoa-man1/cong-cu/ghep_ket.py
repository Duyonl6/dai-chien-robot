"""Ghép tranh cảnh kết Màn 3 (1280×720): 5 tranh Flow giữ nguyên, 8 tranh còn thiếu ghép từ tranh nền + hình nhân vật có sẵn.

python -I ghep_ket.py <thư mục tranh Flow ket-*.png> <thư mục assets>
Khi vẽ được tranh Flow thật cho ket-b2..b5, ket-c1..c4 thì chỉ việc thay file cùng tên.
"""
import sys, os
import cv2
import numpy as np

FLOW, A = sys.argv[1:3]
W, H = 1280, 720
os.makedirs(f'{A}/ket', exist_ok=True)
rng = np.random.default_rng(3)


def crop(im, x, y, w, size=(W, H)):
    """x, y, w theo tỉ lệ ảnh gốc; chiều cao tự theo khung ra."""
    h0, w0 = im.shape[:2]
    cw = w * w0; ch = cw * size[1] / size[0]
    x0 = min(x * w0, w0 - cw); y0 = min(y * h0, h0 - ch)
    M = np.float32([[size[0] / cw, 0, -x0 * size[0] / cw], [0, size[1] / ch, -y0 * size[1] / ch]])
    big = cw > size[0]
    if big:
        part = im[int(y0):int(y0 + ch), int(x0):int(x0 + cw)]
        return cv2.resize(part, size, interpolation=cv2.INTER_AREA)
    return cv2.warpAffine(im, M, size, flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)


def grade(im, mul=(1, 1, 1), sat=1.0, gain=1.0):
    f = im.astype(np.float32); g = f.mean(2, keepdims=True)
    return np.clip((g + (f - g) * sat) * np.array(mul) * gain, 0, 255)


yy, xx = np.mgrid[:H, :W].astype(np.float32)


def light(im, x, y, r, bgr, k=1.0):
    return np.clip(im + (np.clip(1 - np.hypot(xx - x, yy - y) / r, 0, 1) ** 2)[..., None] * np.array(bgr) * k, 0, 255)


def vignette(im, k=.6):
    d = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))
    return im * (1 - np.clip(d - .45, 0, 1) * k)[..., None]


def sprite(sheet, cell, tile=224, cols=4):
    im = cv2.imread(f'{A}/robot-2046/ronaldo/atlas/{sheet}.webp', cv2.IMREAD_UNCHANGED)
    y, x = divmod(cell, cols)
    return im[y * tile:(y + 1) * tile, x * tile:(x + 1) * tile]


def put(im, sp, cx, foot, h, mul=(1, 1, 1), gain=1.0):
    ys, xs = np.nonzero(sp[..., 3] > 20)
    sp = sp[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    k = h / sp.shape[0]
    f = sp.astype(np.float32); f[..., :3] *= f[..., 3:] / 255
    f = cv2.resize(f, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)
    a = np.clip(f[..., 3:] / 255, 0, 1); rgb = np.clip(f[..., :3], 0, 255) * np.array(mul) * gain
    # bóng đổ dưới chân
    im = im * (1 - .62 * np.exp(-(((xx - cx) / (f.shape[1] * .42)) ** 2 + ((yy - foot + 6) / (h * .055)) ** 2)))[..., None]
    x0, y0 = int(cx - f.shape[1] / 2), int(foot - f.shape[0])
    v = im[y0:y0 + f.shape[0], x0:x0 + f.shape[1]]
    v[:] = np.clip(rgb[:v.shape[0], :v.shape[1]] + v * (1 - a[:v.shape[0], :v.shape[1]]), 0, 255)
    return im


def bolt(im, p, q, bgr=(255, 235, 170), thick=2):
    n = 14; pts = [np.array(p, float) + (np.array(q, float) - np.array(p, float)) * i / n for i in range(n + 1)]
    for i in range(1, n): pts[i] += rng.normal(0, 11, 2)
    pts = np.array(pts, np.int32)
    layer = np.zeros((H, W, 3), np.float32)
    cv2.polylines(layer, [pts], False, bgr, thick, cv2.LINE_AA)
    return np.clip(im + layer + cv2.GaussianBlur(layer, (0, 0), 9) * 2.4, 0, 255)


def rain(im, n=420, k=26):
    layer = np.zeros((H, W), np.float32)
    for _ in range(n):
        x, y, l = rng.integers(0, W), rng.integers(0, H), rng.integers(10, 26)
        cv2.line(layer, (int(x), int(y)), (int(x - l * .22), int(y + l)), float(rng.uniform(.3, 1)), 1, cv2.LINE_AA)
    return np.clip(im + layer[..., None] * k, 0, 255)


def save(name, im, folder='ket', q=84):
    cv2.imwrite(f'{A}/{folder}/{name}.webp', np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])


flow = {}
for n in ('a1', 'a2', 'a3', 'a4', 'b1'):
    im = cv2.imread(f'{FLOW}/ket-{n}.png')
    h, w = im.shape[:2]
    # xoá dấu Flow ở góc phải dưới
    cx, cy = int(w * .906), int(h * .84)
    r = int(w * .026)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    m = np.zeros((h, w), np.uint8); cv2.circle(m, (cx, cy), r, 255, -1)
    im = cv2.inpaint(im, m, 9, cv2.INPAINT_TELEA)
    flow[n] = im
    # tranh a4 có dải đen ở đáy nên lấy hẹp hơn
    save(f'ket-{n}', crop(im, .06, 0, .84) if n == 'a4' else crop(im, 0, 0, 1))
paint = {n: cv2.imread(f'{A}/{f}') for n, f in dict(power='manchester-power-station.webp', square='manchester-central-square.webp', gate='manchester-gate-siege.webp',
         poster='title-poster.webp', people='giao-dien/cong-dan.webp', eng='giao-dien/cong-ky-su.webp').items()}

# B2: nối bộ điều khiển vào cáp chính
im = grade(crop(paint['power'], .06, .05, .72), (1.05, .92, .8), .8, .72)
im = light(im, 560, 330, 420, (150, 120, 40), .8)
im = put(im, sprite('rstory', 9), 640, 610, 330)
for q in ((330, 250), (300, 330), (470, 190), (760, 120), (905, 150)): im = bolt(im, (600, 470), q)
im = light(im, 604, 470, 150, (255, 230, 160), .8)
save('ket-b2', vignette(im))

# B3: lưới điện tắt dần từng khu (thành phố ở tranh A2, bỏ vòm vàng)
im = grade(crop(flow['a2'], .19, .26, .62), (1.12, .98, .88), .75, 1.35)
wave = np.clip((xx * .9 + yy * .45 - 560) / 260 + .16 * np.sin(yy / 38) + .12 * np.sin(xx / 51), 0, 1)[..., None]
dark = grade(im, (1.15, .9, .75), .25, .30)
im = im * (1 - wave) + dark * wave
save('ket-b3', vignette(im, .5))

# B4: đoàn người ngoài ranh giới thành phố
im = crop(paint['people'], .30, .24, .70)
im = cv2.addWeighted(im, 1.35, cv2.GaussianBlur(im, (0, 0), 2.2), -.35, 0)
im = grade(im, (.88, 1.02, 1.12), 1.05, 1.15)
im = light(im, 1180, 60, 760, (70, 120, 170), .5)
save('ket-b4', vignette(im, .4))

# B5: bộ đàm, tên Ronaldo mờ đi
bg = cv2.GaussianBlur(crop(paint['square'], .1, .12, .8).astype(np.float32), (0, 0), 9)
im = grade(bg, (1.05, .92, .85), .6, .5)
im = light(im, 640, 330, 520, (40, 70, 60), .7)
rad = cv2.imread(f'{A}/tram/bo-dam.webp', cv2.IMREAD_UNCHANGED)
k = 1.62; rw, rh = int(rad.shape[1] * k), int(rad.shape[0] * k)
rr = cv2.resize(rad.astype(np.float32), (rw, rh), interpolation=cv2.INTER_CUBIC)
x0, y0 = 640 - rw // 2, -110
sx0, sy0, sx1, sy1 = int(x0 + rw * .215), int(y0 + rh * .30), int(x0 + rw * .795), int(y0 + rh * .552)
im[sy0:sy1, sx0:sx1] = (26, 40, 24)
for i, (t, c) in enumerate((('AN', (120, 235, 160)), ('E-01', (120, 235, 160)), ('E-02', (120, 235, 160)), ('RONALDO', (44, 74, 50)))):
    cv2.putText(im, t, (sx0 + 24, sy0 + 54 + i * 44), cv2.FONT_HERSHEY_DUPLEX, 1.05, c, 2, cv2.LINE_AA)
for y in range(sy0, sy1, 4): im[y, sx0:sx1] *= .7
a = np.clip(rr[..., 3:] / 255, 0, 1)
b0 = max(0, -y0); vis = slice(max(0, y0), min(H, y0 + rh)); src = slice(b0, b0 + vis.stop - vis.start)
im[vis, x0:x0 + rw] = rr[src, :, :3] * a[src] + im[vis, x0:x0 + rw] * (1 - a[src])
save('ket-b5', vignette(im))

# C1: đứng bất động giữa quảng trường
im = grade(crop(paint['square'], .08, .02, .84), (.62, .62, 1.12), .7, .8)
im = light(im, 660, 60, 760, (10, 16, 130), .8)
im = put(im, sprite('rstory', 10), 640, 640, 360, (.72, .72, 1.05))
im = light(im, 640, 340, 130, (20, 30, 190), .5)
save('ket-c1', vignette(rain(im)))

# C2: cư dân ở miệng khu trú ẩn
im = grade(crop(flow['b1'], .47, .20, .46), (.66, .66, 1.08), .6, .78)
save('ket-c2', vignette(light(im, 640, 120, 620, (10, 14, 110), .6)))

# C3: trạm tạm, bảng danh sách (số do game vẽ đè)
im = crop(flow['a3'], .0, .38, .52)
im = grade(cv2.GaussianBlur(im, (0, 0), 1.2), (1.1, .94, .82), .6, .62)
save('ket-c3', vignette(im, .8))

# C3 khi không ai ra được: sân trạm tạm vắng
im = grade(crop(cv2.imread(f'{A}/manchester-gate-2d.webp'), .02, .0, .96), (1.25, .95, .7), .45, .5)
save('ket-c3-trong', vignette(rain(light(im, 640, 210, 330, (30, 60, 80), .6)), .9))

# C4: ngoài cổng, quay mặt vào thành phố
im = grade(crop(paint['gate'], .06, .0, .86), (.68, .64, 1.02), .6, .66)
im = put(im, sprite('rstory', 11), 640, 660, 380, (.6, .6, .9), .85)
save('ket-c4', vignette(rain(light(im, 640, 30, 700, (8, 12, 100), .7)), .8))

# Tranh hai nút chọn và ô quyết định
small = (760, 428)
s = lambda name, im: cv2.imwrite(f'{A}/giao-dien/{name}.webp', np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
s('mach-bang', crop(flow['a1'], .42, .24, .56, small))
s('mach-tuyen', crop(flow['b1'], .42, .16, .56, small))
s('doc-lap', crop(paint['poster'], .56, .02, .44, small))
c1 = cv2.imread(f'{A}/ket/ket-c1.webp')
s('noi-mang', crop(c1, .26, .28, .48, small))

# Cầu chì: ống thủy tinh hai đầu đồng, vẽ to rồi thu nhỏ
def fuse(size, tilt=-32):
    k = 4; n = size * k
    im = np.zeros((n, n, 4), np.uint8); c = n // 2; L, R = int(n * .30), int(n * .15)
    u = np.linspace(-1, 1, 2 * R + 1)
    def tube(x0, x1, r, base, spec):
        uu = np.linspace(-1, 1, 2 * r + 1)[:, None]
        sh = np.clip(1 - uu ** 2 * .75, 0, 1); hi = np.exp(-((uu + .45) / .16) ** 2)
        im[c - r:c + r + 1, x0:x1, :3] = np.clip(np.array(base) * sh[..., None] + np.array(spec) * hi[..., None], 0, 255).astype(np.uint8)
        im[c - r:c + r + 1, x0:x1, 3] = 255
    tube(c - L, c + L, R, (150, 140, 96), (90, 90, 80))
    pts = np.array([(c - L + 2 * L * i / 16, c + (R * .34 if i % 2 else -R * .34)) for i in range(17)], np.int32)
    cv2.polylines(im, [pts], False, (40, 120, 235, 255), int(n * .022), cv2.LINE_AA)
    cv2.polylines(im, [pts], False, (170, 235, 255, 255), int(n * .009), cv2.LINE_AA)
    for a, b in ((-L - int(n * .1), -L + int(n * .07)), (L - int(n * .07), L + int(n * .1))):
        tube(c + a, c + b, R + int(n * .018), (62, 118, 178), (90, 110, 110))
        cv2.rectangle(im, (c + a, c - R - int(n * .018)), (c + b, c + R + int(n * .018)), (18, 24, 34, 255), int(n * .014), cv2.LINE_AA)
    cv2.line(im, (c - L, c - R), (c + L, c - R), (18, 24, 34, 255), int(n * .012), cv2.LINE_AA); cv2.line(im, (c - L, c + R), (c + L, c + R), (18, 24, 34, 255), int(n * .012), cv2.LINE_AA)
    im = cv2.warpAffine(im, cv2.getRotationMatrix2D((c, c), -tilt, 1), (n, n), flags=cv2.INTER_LINEAR)
    return cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA)
for f, ref in (('icons/cau-chi', 'icons/emp'), ('tram/do-cau-chi', 'tram/do-emp')):
    size = cv2.imread(f'{A}/{ref}.webp', cv2.IMREAD_UNCHANGED).shape
    out = np.zeros((size[0], size[1], 4), np.uint8); m = min(size[:2]); g = fuse(m)
    y, x = (size[0] - m), (size[1] - m) // 2
    out[y:y + m, x:x + m] = g
    cv2.imwrite(f'{A}/{f}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 92]); print(f, size)
