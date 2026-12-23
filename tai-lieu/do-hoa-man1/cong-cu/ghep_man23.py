"""Ghép hình đồ vật Màn 2–3: phần Flow đã vẽ được lấy nguyên, phần thiếu ghép từ hình Màn 1 có sẵn + khối vẽ bằng mã.

python -I ghep_man23.py <thư mục tách nền m2-vat-1, m2-vat-2, m3-thi-chinh> <thư mục assets> <thư mục ra>
Ra các PNG nền trong + cau-hinh m2.json, m3.json cho dong_atlas.py. Không sửa hình cũ.
"""
import sys, json, os
import cv2
import numpy as np

SRC, ASSETS, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def atlas(name):
    im = cv2.imread(f'{ASSETS}/{name}.webp', cv2.IMREAD_UNCHANGED)
    meta = json.load(open(f'{ASSETS}/{name}.json'))
    return lambda n: im[meta[n]['y']:meta[n]['y'] + meta[n]['h'], meta[n]['x']:meta[n]['x'] + meta[n]['w']].copy()


A1, A2 = atlas('m1-props'), atlas('m1-props2')


def scale(im, k, ky=None):
    f = im.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    f = cv2.resize(f, None, fx=k, fy=ky or k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    a = np.clip(f[..., 3:], 0, 255)
    f[..., :3] = np.where(a > 1, f[..., :3] / np.maximum(a, 1) * 255, 0)
    f[..., 3:] = a
    return np.clip(f, 0, 255).astype(np.uint8)


def canvas(w, h):
    return np.zeros((h, w, 4), np.uint8)


def paste(dst, im, x, y):
    x, y = int(round(x)), int(round(y))
    h, w = im.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    s = im[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32)
    d = dst[y0:y1, x0:x1].astype(np.float32)
    sa, da = s[..., 3:] / 255, d[..., 3:] / 255
    oa = sa + da * (1 - sa)
    rgb = (s[..., :3] * sa + d[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-4)
    dst[y0:y1, x0:x1] = np.concatenate([rgb, oa * 255], 2).clip(0, 255).astype(np.uint8)


def tone(im, mul=(1, 1, 1), sat=1.0, add=0):
    """mul theo B, G, R."""
    out = im.astype(np.float32)
    g = out[..., :3].mean(2, keepdims=True)
    out[..., :3] = np.clip((g + (out[..., :3] - g) * sat) * np.array(mul) + add, 0, 255)
    return out.astype(np.uint8)


def glow(im, x, y, r, bgr, power=1.0):
    """Ánh sáng chỉ ăn vào phần có hình (quầng ngoài do game tự vẽ)."""
    yy, xx = np.mgrid[:im.shape[0], :im.shape[1]]
    k = np.clip(1 - np.hypot(xx - x, yy - y) / r, 0, 1)[..., None] ** 1.6 * power
    im[..., :3] = np.clip(im[..., :3] + np.array(bgr) * k, 0, 255).astype(np.uint8)


def noise(h, w, cell):
    n = rng.random((h // cell + 2, w // cell + 2)).astype(np.float32)
    return cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)


SS = 3  # vẽ to rồi thu nhỏ cho nét mềm


class Iso:
    """Khối hộp theo trục ô đất: +x xuống phải, +y xuống trái, mỗi ô 2:1. Đơn vị là điểm ảnh ra."""

    def __init__(self, w, h, ox, oy):
        self.im = canvas(w * SS, h * SS)
        self.o = (ox * SS, oy * SS)

    def p(self, x, y, z=0):
        return [int(round(self.o[0] + (x - y) * SS)), int(round(self.o[1] + ((x + y) / 2 - z) * SS))]

    def face(self, pts, bgr, rough=.16, outline=True, grime=0.25):
        pts = np.array(pts, np.int32)
        h, w = self.im.shape[:2]
        x, y, ww, hh = cv2.boundingRect(pts)
        x0, y0, x1, y1 = max(0, x), max(0, y), min(w, x + ww), min(h, y + hh)
        mask = np.zeros((h, w), np.uint8)
        cv2.fillPoly(mask, [pts], 255, cv2.LINE_AA)
        hh, ww = y1 - y0, x1 - x0
        n = 1 + (noise(hh, ww, 22 * SS // 3) - .5) * rough * 2 + (noise(hh, ww, 4 * SS // 3) - .5) * rough
        ramp = 1 - np.linspace(-.3, 1, hh)[:, None].clip(0, 1) * grime
        tex = np.clip(np.array(bgr, np.float32)[None, None] * (n * ramp)[..., None], 0, 255)
        m = mask[y0:y1, x0:x1, None].astype(np.float32) / 255
        reg = self.im[y0:y1, x0:x1].astype(np.float32)
        reg[..., :3] = reg[..., :3] * (1 - m) + tex * m
        reg[..., 3:] = np.maximum(reg[..., 3:], m * 255)
        self.im[y0:y1, x0:x1] = reg.astype(np.uint8)
        if outline:
            cv2.polylines(self.im, [pts], True, (14, 16, 20, 255), int(1.6 * SS), cv2.LINE_AA)

    def box(self, x, y, w, d, z, h, top, left, right, **k):
        X, Y = x + w, y + d
        self.face([self.p(x, Y, z), self.p(X, Y, z), self.p(X, Y, z + h), self.p(x, Y, z + h)], left, **k)
        self.face([self.p(X, y, z), self.p(X, Y, z), self.p(X, Y, z + h), self.p(X, y, z + h)], right, **k)
        self.face([self.p(x, y, z + h), self.p(X, y, z + h), self.p(X, Y, z + h), self.p(x, Y, z + h)], top, grime=0, **k)

    def out(self):
        return scale(self.im, 1 / SS)


STONE = dict(top=(112, 118, 122), left=(84, 92, 98), right=(62, 68, 74))
DARK = dict(top=(70, 74, 76), left=(52, 56, 60), right=(38, 42, 46))
STEEL = dict(top=(96, 104, 92), left=(74, 84, 72), right=(54, 62, 52))


def save(name, im):
    cv2.imwrite(f'{OUT}/{name}.png', im)
    return f'{OUT}/{name}.png'


# ---------- Màn 2: bồn nước mất một chân vì dấu Flow, vá bằng chân trước ----------
tank = cv2.imread(f'{SRC}/m2-vat-1/mon_05.png', cv2.IMREAD_UNCHANGED)
h, w = tank.shape[:2]
leg = tank[int(h * .72):h, int(w * .37):int(w * .56)].copy()
yy, xx = np.mgrid[:h, :w]
smudge = (xx > w * .705) & (yy > h * .60) & (yy < h * .92) & (xx < w * .93)
# mép dưới của thân bồn ở góc phải: chỉ xoá phần nằm dưới đường nối hai điểm đo trên hình
edge = h * .70 - (xx - w * .705) * .62
body = yy < edge
tank[smudge & ~body] = 0
fixed = canvas(w, h)
paste(fixed, scale(leg, .82), w * .715, h * .60)
paste(fixed, tank, 0, 0)
save('waterTank', fixed)

# ---------- Màn 3: tòa thị chính lúc màn hình đỏ đã tắt ----------
hall = cv2.imread(f'{SRC}/m3-thi-chinh/mon_00.png', cv2.IMREAD_UNCHANGED)
off = hall.astype(np.float32)
B, G, R = off[..., 0], off[..., 1], off[..., 2]
red = np.clip((R - np.maximum(G, B) - 45) / 60, 0, 1)[..., None]
off[..., :3] = off[..., :3] * (1 - red) + (off[..., 2:3] * .16 + np.array([20, 17, 16])) * red
save('townHall', hall)
save('townHallOff', off.astype(np.uint8))

# ---------- Thiết bị gây nhiễu: bệ đá + khung tháp + cụm loa phát, nhân tím ----------
def jammer(state):
    iso = Iso(300, 470, 150, 372)
    iso.box(-62, -62, 124, 124, 0, 16, **DARK)
    iso.box(-50, -50, 100, 100, 16, 14, **STONE)
    im = iso.out()
    tower = A2('tower')
    mast = scale(tower[int(559 * .52):int(559 * .985)], .92)
    if state == 'down':
        mast = tone(mast, (.55, .55, .6), .5)
    mx = 150 - mast.shape[1] / 2
    paste(im, mast, mx, 352 - mast.shape[0] + 26)
    cab = scale(A2('generator')[:, :112], .62)
    paste(im, tone(cab, (.95, .8, .85), .6) if state != 'down' else tone(cab, (.5, .5, .55), .4), 176, 300)
    head = scale(A1('alarm')[0:100], 1.75)
    head = tone(head, (1.12, .92, 1.0), .5)
    if state == 'down':
        head = tone(head, (.5, .5, .55), .4)
        M = cv2.getRotationMatrix2D((head.shape[1] / 2, head.shape[0] / 2), -38, 1)
        head = cv2.warpAffine(head, M, (head.shape[1], head.shape[0] + 20))
        paste(im, head, 150 - head.shape[1] / 2 + 34, 38)
        glow(im, 160, 110, 60, (10, 30, 90), .5)
        return im
    # vòng cuộn dây quanh thân
    big = cv2.resize(im, None, fx=SS, fy=SS, interpolation=cv2.INTER_CUBIC)
    col = (255, 150, 190, 255) if state == 'on' else (150, 215, 255, 255)
    for i, zz in enumerate((292, 256, 220, 184)):
        rx = 50 - i * 5
        cv2.ellipse(big, (150 * SS, zz * SS), (rx * SS, int(rx * .5) * SS), 0, -8, 188, (24, 16, 22, 255), 8 * SS, cv2.LINE_AA)
        cv2.ellipse(big, (150 * SS, zz * SS), (rx * SS, int(rx * .5) * SS), 0, -8, 188, (96, 70, 84, 255), 5 * SS, cv2.LINE_AA)
        cv2.ellipse(big, (150 * SS, (zz - 1) * SS), (rx * SS, int(rx * .5) * SS), 0, -4, 184, col, 2 * SS, cv2.LINE_AA)
    im = scale(big, 1 / SS)
    paste(im, head, 150 - head.shape[1] / 2, 6)
    core = (255, 120, 190) if state == 'on' else (120, 200, 255)
    glow(im, 150, 74, 74, core, .95)
    glow(im, 150, 230, 120, core, .55 if state == 'on' else .9)
    cv2.circle(im, (150, 40), 9, (255, 236, 250, 255) if state == 'on' else (225, 245, 255, 255), -1, cv2.LINE_AA)
    return im


for st, n in (('on', 'jammerOn'), ('overload', 'jammerOverload'), ('down', 'jammerDown')):
    save(n, jammer(st))


# ---------- Bảng điều khiển độc lập: tủ thép hai cánh, mặt nghiêng có đèn ----------
def panel(on):
    iso = Iso(220, 230, 118, 150)
    iso.box(-44, -26, 88, 52, 0, 10, **DARK)
    iso.box(-38, -20, 76, 32, 10, 92, **STEEL)
    # mặt trước (hướng xuống trái): màn hình, hàng đèn, ổ khóa
    y = 12
    q = lambda x0, x1, z0, z1: [iso.p(x0, y, z0), iso.p(x1, y, z0), iso.p(x1, y, z1), iso.p(x0, y, z1)]
    scr = (120, 235, 150) if on else (34, 38, 32)
    iso.face(q(-32, 8, 62, 94), (30, 34, 30), rough=.05, grime=0)
    iso.face(q(-29, 5, 65, 91), scr, rough=.12, grime=0)
    for i in range(4):
        c = ((120, 255, 170) if i < 3 else (90, 215, 255)) if on else (30, 40, 70)
        c0 = iso.p(16 + i * 5, y, 88)
        cv2.circle(iso.im, tuple(c0), int(2.4 * SS), (*c, 255), -1, cv2.LINE_AA)
    iso.face(q(14, 32, 60, 78), (58, 66, 56), rough=.1)
    cv2.circle(iso.im, tuple(iso.p(23, y, 69)), 3 * SS, (80, 190, 235, 255) if on else (70, 90, 100, 255), -1, cv2.LINE_AA)
    # bàn phím nghiêng phía trước
    iso.box(-34, 12, 68, 16, 34, 7, top=(88, 96, 84), left=(60, 68, 58), right=(46, 54, 44))
    for i in range(6):
        for j in range(2):
            iso.face([iso.p(-29 + i * 10, 15 + j * 6, 41), iso.p(-22 + i * 10, 15 + j * 6, 41), iso.p(-22 + i * 10, 19 + j * 6, 41), iso.p(-29 + i * 10, 19 + j * 6, 41)],
                     (150, 170, 160) if on else (90, 98, 92), rough=.05, outline=False, grime=0)
    for x in (-24, 20):
        iso.box(x, 14, 5, 5, 10, 24, **DARK)
    im = iso.out()
    if on:
        glow(im, 104, 58, 62, (70, 190, 110), .5)
    return im


save('panelOn', panel(True)); save('panelOff', panel(False))


# ---------- Bồn phun nước cạn ----------
def fountain():
    W, H = 420, 280
    im = canvas(W * SS, H * SS)
    c = lambda dy: (W // 2 * SS, (150 + dy) * SS)
    el = lambda dy, rx, col, th=-1, a0=0, a1=360: cv2.ellipse(im, c(dy), (rx * SS, rx * SS // 2), 0, a0, a1, (*col, 255), th if th < 0 else th * SS, cv2.LINE_AA)
    for dy in range(34, -1, -1):
        s = 1 - dy / 34 * .45
        el(dy, 196, tuple(int(v * s) for v in (92, 100, 106)))
    el(0, 196, (126, 134, 140)); el(4, 168, (40, 46, 48))
    for dy in range(18, 3, -1):
        el(dy, 166, tuple(int(v * (1 - dy / 40)) for v in (74, 82, 84)), 3, 180, 360)
    el(20, 158, (58, 66, 66))
    for r, col in ((196, (16, 18, 22)), (168, (16, 18, 22))):
        el(0 if r == 196 else 3, r, col, 2)
    cv2.ellipse(im, c(34), (196 * SS, 98 * SS), 0, 0, 180, (16, 18, 22, 255), 2 * SS, cv2.LINE_AA)
    for a in range(0, 360, 18):                                   # mạch đá trên thành bồn
        t = np.deg2rad(a)
        p = lambda r, dy: (int((W / 2 + r * np.cos(t)) * SS), int((150 + dy + r / 2 * np.sin(t)) * SS))
        cv2.line(im, p(169, 2), p(195, 0), (58, 64, 70, 255), SS, cv2.LINE_AA)
        if np.sin(t) > .02:
            cv2.line(im, p(196, 0), p(196, 34), (44, 50, 56, 255), SS, cv2.LINE_AA)
    n = np.clip(1 + (noise(H * SS, W * SS, 40) - .5) * .4 + (noise(H * SS, W * SS, 7) - .5) * .28, .4, 1.5)
    im[..., :3] = np.clip(im[..., :3] * n[..., None], 0, 255).astype(np.uint8)
    im = scale(im, 1 / SS)
    ped = Iso(200, 200, 100, 150)
    ped.box(-24, -24, 48, 48, 0, 12, **STONE); ped.box(-13, -13, 26, 26, 12, 58, **STONE); ped.box(-20, -20, 40, 40, 70, 9, **STONE)
    paste(im, ped.out(), W / 2 - 100, 150 + 20 - 150 - 4)
    rub = scale(A2('girder')[118:, 100:], .8)
    paste(im, tone(rub, (.95, .95, .95), .6), 96, 158); paste(im, tone(rub[:, ::-1], (.85, .85, .85), .6), 262, 146)
    return im


save('fountain', fountain())


# ---------- Tượng vỡ: bệ đá, đôi ủng đồng còn lại, gạch vụn ----------
def statue():
    iso = Iso(240, 250, 120, 170)
    iso.box(-46, -46, 92, 92, 0, 14, **STONE); iso.box(-34, -34, 68, 68, 14, 62, **STONE); iso.box(-40, -40, 80, 80, 76, 9, **STONE)
    iso.face([iso.p(-20, 34, 34), iso.p(20, 34, 34), iso.p(20, 34, 58), iso.p(-20, 34, 58)], (60, 104, 122), rough=.25)
    bronze = dict(top=(70, 96, 84), left=(58, 84, 76), right=(38, 58, 52))
    for x in (-18, 6):
        iso.box(x, -6, 13, 22, 85, 9, **bronze); iso.box(x + 1, -6, 11, 11, 94, 30, **bronze)
    im = iso.out()
    rub = A2('girder')[112:, 96:]
    paste(im, tone(rub, sat=.5), 126, 168); paste(im, scale(tone(rub[:, ::-1], (.9, .9, .9), .5), .8), 12, 176)
    return im


save('statue', statue())


# ---------- Khối bê tông thép gai: ba khối nối nhau dọc trục x + dây thép gai trên đỉnh ----------
def wire_wall():
    one = scale(A1('concrete')[:, ::-1], .9)
    im = canvas(430, 330)
    for i in range(3):
        paste(im, one, 20 + i * 92, 60 + i * 46 - 8)
    big = cv2.resize(im, None, fx=SS, fy=SS, interpolation=cv2.INTER_CUBIC)
    for i in range(17):
        x, y = 44 + i * 18, 62 + i * 9
        cv2.ellipse(big, (x * SS, y * SS), (13 * SS, 17 * SS), 18, 0, 360, (24, 28, 32, 255), 3 * SS, cv2.LINE_AA)
        cv2.ellipse(big, (x * SS, y * SS), (13 * SS, 17 * SS), 18, 0, 360, (112, 122, 132, 255), SS, cv2.LINE_AA)
        for a in (30, 150, 270):
            t = np.deg2rad(a)
            q = (int((x + 13 * np.cos(t)) * SS), int((y + 17 * np.sin(t)) * SS))
            cv2.line(big, (q[0] - 7, q[1] - 5), (q[0] + 7, q[1] + 5), (150, 158, 165, 255), 2, cv2.LINE_AA)
    return scale(big, 1 / SS)


save('wireWall', wire_wall())

# ---------- Đổi màu hình Màn 1 cùng hình khối ----------
bus = A1('bus')[:, ::-1].astype(np.float32)
B, G, R = bus[..., 0], bus[..., 1], bus[..., 2]
paint = np.clip((R - np.maximum(G, B) - 18) / 40, 0, 1)[..., None]
bus[..., :3] = bus[..., :3] * (1 - paint) + np.stack([R * .5, R * .62, R * .30], 2) * paint   # sơn đỏ → sơn lục
save('tram', np.clip(bus, 0, 255).astype(np.uint8))
save('billboard', tone(A2('scoreboard'), (.8, .86, 1.12), 1.1))
save('speaker', A1('alarm'))
save('hatchOff', A1('tunnel')); save('hatchOn', A1('tunnelOpen'))
save('store', tone(A2('pub'), (1.0, .96, .92), .9))
save('shops', tone(A1('house'), (1.06, 1.0, .88), .85))

f = lambda n: f'{OUT}/{n}.png'
v1, v2 = f'{SRC}/m2-vat-1', f'{SRC}/m2-vat-2'
json.dump([
    dict(name='transformer', file=f'{v1}/mon_00.png', width=230), dict(name='coolingTower', file=f'{v1}/mon_01.png', width=400),
    dict(name='pylon', file=f'{v1}/mon_02.png', width=330), dict(name='switchgear', file=f'{v1}/mon_03.png', width=360),
    dict(name='wagon', file=f'{v1}/mon_04.png', width=340), dict(name='waterTank', file=f('waterTank'), width=270),
    dict(name='turbineHall', file=f'{v2}/mon_00.png', width=760), dict(name='controlHouse', file=f'{v2}/mon_01.png', width=380)], open(f'{OUT}/m2.json', 'w'))
json.dump([dict(name=n, file=f(n), **({'width': w} if w else {})) for n, w in (
    ('townHall', 900), ('townHallOff', 900), ('jammerOn', 0), ('jammerOverload', 0), ('jammerDown', 0), ('panelOn', 0), ('panelOff', 0), ('hatchOn', 0), ('hatchOff', 0),
    ('fountain', 0), ('tram', 0), ('billboard', 0), ('speaker', 0), ('wireWall', 0), ('statue', 0), ('shops', 0), ('store', 0))], open(f'{OUT}/m3.json', 'w'))
