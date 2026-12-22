"""Đóng gói hình đã tách (xu-ly/) thành file game trong demo/public/assets/. Chỉ ghi file MỚI, không đè hình cũ.

python3 dong_goi.py [tên món ...]   (không ghi gì: làm tất cả món có đủ nguồn)
Nguồn Flow: ~/Movies/Flow MCP/images/<lô>/<key>.png. Bước tách nằm trong CACH-LAM.md.
"""
import json, os, shutil, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
X = os.path.join(HERE, 'xu-ly')
A = os.path.abspath(os.path.join(HERE, '..', '..', 'demo', 'public', 'assets'))
import subprocess
# hình đã có trong git (mốc và main): không bao giờ ghi đè
CU = {os.path.basename(f) for f in subprocess.run(['git', 'ls-files', 'demo/public/assets'], cwd=os.path.join(HERE, '..', '..'),
                                                  capture_output=True, text=True).stdout.split()}
MOI = {'m2-may-phat.webp', 'm2-may-phat.json', 'm2-be-chan.webp', 'm2-min-tat.webp', 'm2-min-sang.webp', 'm2-mui-ten.webp',
       'dich-phao-thu.webp', 'dich-pha-hoai.webp', 'xe-phao.webp', 'xe-phao.json',
       'fx-dan-vang.webp', 'fx-dan-lam.webp', 'fx-dan-lon.webp', 'fx-tia-ngam.webp', 'fx-no.webp',
       'fx-khoi-1.webp', 'fx-khoi-2.webp', 'fx-khoi-nho.webp', 'fx-lua.webp', 'fx-den-pin.webp',
       'ui-vong-bao.webp', 'ui-vong-trong.webp', 'ui-vet-chan.webp', 'ui-khung-mau.webp', 'ui-bong-bong.webp'}


def out(name):
    assert name in MOI, f'{name} không nằm trong danh sách file mới'
    assert name not in CU, f'{name} đã có trong git: không đè hình cũ'
    return os.path.join(A, name)


def save(im, name, q=90):
    im.save(out(name), 'WEBP', quality=q, method=6)
    print('ghi', name, im.size)


def fit(im, w=None, h=None):
    im = im.crop(im.getbbox())
    if w:
        h2 = round(im.height * w / im.width); return im.resize((w, h2), Image.LANCZOS)
    w2 = round(im.width * h / im.height); return im.resize((w2, h), Image.LANCZOS)


def mon(folder, i):
    return Image.open(os.path.join(X, folder, f'mon_{i:02d}.png')).convert('RGBA')


def may_phat():
    shutil.copyfile(os.path.join(X, 'may-phat-a.webp'), out('m2-may-phat.webp'))
    shutil.copyfile(os.path.join(X, 'may-phat-a.json'), out('m2-may-phat.json'))
    print('ghi m2-may-phat.webp + json')


def be_chan_min():
    save(fit(mon('be-chan-min', 0), w=320), 'm2-be-chan.webp')
    on = mon('be-chan-min', 4); off = mon('be-chan-min', 1)
    off = off.crop(off.getbbox()); on = on.crop(on.getbbox())
    # đặt mìn tắt vào giữa khung mìn sáng (khung sáng rộng hơn vì có quầng đỏ) để hai khung trùng thân mìn
    pad = Image.new('RGBA', on.size, (0, 0, 0, 0))
    pad.alpha_composite(off, ((on.width - off.width) // 2, (on.height - off.height) // 2))
    k = 140 / on.width
    size = (140, round(on.height * k))
    save(pad.resize(size, Image.LANCZOS), 'm2-min-tat.webp')
    save(on.resize(size, Image.LANCZOS), 'm2-min-sang.webp')
    save(fit(mon('be-chan-min', 2), h=128), 'm2-mui-ten.webp')


def dich():
    for n in ['dich-phao-thu', 'dich-pha-hoai']:
        shutil.copyfile(os.path.join(X, n + '.webp'), out(n + '.webp')); print('ghi', n + '.webp')


def xe_phao():
    shutil.copyfile(os.path.join(X, 'xe-phao-a.webp'), out('xe-phao.webp'))
    shutil.copyfile(os.path.join(X, 'xe-phao-a.json'), out('xe-phao.json'))
    print('ghi xe-phao.webp + json')


def fx():
    # hiệu ứng nền đen (tach_den.py): alpha theo độ sáng
    save(fit(mon('khoi_no', 0), w=256), 'fx-no.webp')
    save(fit(mon('khoi_no', 1), w=256), 'fx-khoi-1.webp')
    save(fit(mon('khoi_no', 2), w=256), 'fx-khoi-2.webp')
    # cụm khói nhỏ dùng cho khói ĐEN của máy phát hư nặng: giữ dáng/alpha, tô tối màu
    p = fit(mon('khoi_no', 3), w=96)
    r, g, b, al = p.split()
    dark = Image.merge('RGBA', (r.point(lambda v: v * 0.3), g.point(lambda v: v * 0.28), b.point(lambda v: v * 0.26), al))
    save(dark, 'fx-khoi-nho.webp')
    save(fit(mon('fx_dan', 0), w=128), 'fx-dan-vang.webp')
    save(fit(mon('fx_dan', 1), w=128), 'fx-dan-lam.webp')
    save(fit(mon('fx_dan', 2), w=160), 'fx-dan-lon.webp')
    save(fit(mon('fx_dan', 3), w=384), 'fx-tia-ngam.webp')
    save(fit(mon('dau_hieu_den', 0), w=256), 'ui-vong-bao.webp')
    save(fit(mon('dau_hieu_den', 1), w=160), 'ui-vong-trong.webp')
    save(fit(mon('dau_hieu_den', 2), w=320), 'ui-vet-chan.webp')
    save(fit(mon('dau_hieu_den', 3), w=256), 'fx-den-pin.webp')


def giao_dien():
    # khung thanh máu: lòng tối đã khoét trong suốt (xu-ly/khung-mau-khoet.png) để ruột thanh do code tô hiện ra
    k = Image.open(os.path.join(X, 'khung-mau-khoet.png')).convert('RGBA')
    k = fit(k, w=320); save(k, 'ui-khung-mau.webp')
    a = k.split()[3]; ww, hh = a.size
    def run(vals, mid):  # đoạn liền chứa điểm giữa
        lo = hi = mid
        while lo > 0 and vals[lo - 1]: lo -= 1
        while hi < len(vals) - 1 and vals[hi + 1]: hi += 1
        return lo, hi
    y_lo, y_hi = run([a.getpixel((ww // 2, y)) < 40 for y in range(hh)], hh // 2)
    x_lo, x_hi = run([a.getpixel((x, hh // 2)) < 40 for x in range(ww)], ww // 2)
    ys, xs = [y_lo, y_hi], [x_lo, x_hi]
    print('lòng khung (tỉ lệ):', round(min(xs) / ww, 4), round((max(xs) + 1) / ww, 4), round(min(ys) / hh, 4), round((max(ys) + 1) / hh, 4))
    save(fit(mon('dau_hieu_hong', 1), w=192), 'ui-bong-bong.webp')
    lua = Image.open(os.path.join(X, 'lua-dai.png')).convert('RGBA')
    # bỏ khung 8: dấu Flow nằm đè lên ngọn lửa, xoá xong còn vệt nhoè
    save(lua.crop((0, 0, lua.height * 7, lua.height)), 'fx-lua.webp', q=88)


STEPS = {'may-phat': may_phat, 'be-chan-min': be_chan_min, 'dich': dich, 'xe-phao': xe_phao, 'fx': fx, 'giao-dien': giao_dien}

if __name__ == '__main__':
    names = sys.argv[1:] or list(STEPS)
    for n in names:
        STEPS[n]()
