# Phác bố cục màn 1 mở rộng (110×70 ô), nhìn từ trên xuống. Chỉ để Duy duyệt hướng.
# Chạy: /Users/taducduy/Documents/MediaPipe/.venv/bin/python -I phac_bo_cuc.py <ra.png>
import sys
from PIL import Image, ImageDraw, ImageFont

W, H, S = 110, 70, 9           # ô, điểm ảnh mỗi ô
PAD, LEG = 40, 470
F = '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
font = lambda n: ImageFont.truetype(F, n)

C = dict(asphalt=(58, 56, 54), walk=(170, 150, 112), dirt=(120, 96, 62), grass=(92, 98, 52),
         pitch=(66, 74, 34), camp=(104, 86, 58), house=(150, 62, 40), stand=(120, 30, 34),
         ruin=(110, 82, 66), tent=(110, 116, 70), tank=(52, 70, 46), van=(96, 92, 70),
         fence=(200, 200, 200), barie=(255, 214, 70), gate=(236, 190, 90), wall=(150, 100, 70),
         tower=(70, 60, 50), light=(255, 240, 170), fire=(255, 140, 60), enemy=(255, 70, 50),
         route=(150, 255, 190), story=(110, 220, 170))

img = Image.new('RGB', (PAD * 2 + W * S + LEG, 960), (22, 20, 18))
d = ImageDraw.Draw(img)
X = lambda x: PAD + x * S
Y = lambda y: PAD + y * S


def rect(x0, y0, x1, y1, col, outline=None, width=1):
    d.rectangle([X(x0), Y(y0), X(x1) - 1, Y(y1) - 1], fill=col, outline=outline, width=width)


def label(x, y, text, size=13, col=(255, 245, 225), anchor='mm'):
    d.text((X(x), Y(y)), text, font=font(size), fill=col, anchor=anchor, stroke_width=3, stroke_fill=(20, 16, 12))


# ---- Nền vật liệu ----
rect(0, 0, W, H, C['grass'])
rect(3, 5, 105, 66, C['dirt'])
# Khu A: phố Stretford (x 3..27)
for x0, x1 in ((11, 14), (20, 23)):
    rect(x0 - 1, 6, x1 + 1, 64, C['walk']); rect(x0, 6, x1, 64, C['asphalt'])
for y0, y1 in ((19, 22), (52, 55)):
    rect(3, y0 - 1, 28, y1 + 1, C['walk']); rect(3, y0, 28, y1, C['asphalt'])
rect(4, 25, 10, 31, C['grass']); rect(15, 42, 19, 49, C['grass'])
# Khu B: quảng trường quanh sân vận động (x 31..58)
rect(31, 5, 59, 33, C['walk'])
rect(39, 12, 53, 27, C['pitch'])
# Khu C: trại quân (bùn đất)
rect(61, 8, 91, 63, C['camp'])
rect(81, 26, 90, 48, C['walk'])      # sân tập trung
# Khu D: quảng trường cổng
rect(91, 18, 104, 56, C['walk'])
rect(93, 22, 99, 29, C['grass']); rect(93, 45, 99, 52, C['grass'])
# Đại lộ Chester (xuyên suốt)
rect(1, 33, 104, 41, C['walk']); rect(1, 34, 104, 40, C['asphalt'])

# vạch vôi sân bóng
d.rectangle([X(39.5), Y(12.5), X(52.5), Y(26.5)], outline=(220, 220, 200), width=1)
d.line([X(46), Y(12.5), X(46), Y(26.5)], fill=(220, 220, 200))
d.ellipse([X(44.3), Y(17.8), X(47.7), Y(21.2)], outline=(220, 220, 200))

# ---- Khu A: dãy nhà gạch ----
for x0, y0, w, h in [(4, 7, 5.4, 2), (15, 7, 5.4, 2), (24, 7, 3.6, 3), (4, 14, 2, 5.4), (15, 14, 3.6, 3),
                     (24, 13, 3, 3.6), (15, 26, 5.4, 2), (24, 25, 2, 5.4), (4, 43, 5.4, 2), (24, 43, 3, 3.6),
                     (4, 57, 5.4, 2), (15, 57, 5.4, 2), (24, 57, 3.6, 3), (5, 46, 3.6, 3), (16, 30, 3, 3)]:
    rect(x0, y0, x0 + w, y0 + h, C['house'])
for x, y in [(8, 28), (17, 45), (6, 27), (25, 49), (9, 47)]:
    d.ellipse([X(x) - 4, Y(y) - 4, X(x) + 4, Y(y) + 4], fill=(70, 80, 40))

# ---- Chốt 1: trạm kiểm soát (x 28..30) ----
for y0, y1 in ((5, 34), (40, 66)):
    rect(28, y0, 30.5, y1, C['house'], outline=(90, 40, 30))
rect(28.3, 34, 29, 40, C['barie'])

# ---- Khu B: sân vận động đổ nát ----
rect(39, 9, 53, 12, C['stand'])                     # khán đài bắc (nguyên)
rect(36, 12, 39, 27, C['stand'])                    # khán đài tây (nguyên)
for x0, x1 in ((39, 44), (47.5, 53)):
    rect(x0, 27, x1, 29.5, C['ruin'])               # khán đài nam (sập, có lối vào giữa)
for y0, y1 in ((12, 17), (20.5, 27)):
    rect(53, y0, 55.5, y1, C['ruin'])               # khán đài đông (sập, có lối ra giữa)
for x, y in [(37.5, 10.5), (54, 10.5), (37.5, 28.2), (54.2, 28.4)]:
    rect(x - 1, y - 1, x + 1, y + 1, C['tower'], outline=C['light'])
# khu nhà phía nam đại lộ
for x0, y0, w, h in [(33, 44, 5.4, 2), (42, 44, 5.4, 2), (51, 44, 3.6, 3), (33, 52, 2, 5.4),
                     (42, 55, 5.4, 2), (51, 54, 3, 3.6), (33, 60, 5.4, 2)]:
    rect(x0, y0, x0 + w, y0 + h, C['house'])
rect(45, 48, 47.2, 52.6, C['van'])                   # xe buýt cháy

# ---- Chốt 2: cổng tây trại quân (x 59..61) ----
for y0, y1 in ((8, 34), (40, 63)):
    d.line([X(60.5), Y(y0), X(60.5), Y(y1)], fill=C['fence'], width=3)
rect(59.5, 30.5, 61.5, 33, C['tower'], outline=C['light'])
rect(59.5, 41, 61.5, 43.5, C['tower'], outline=C['light'])
rect(59.8, 34, 60.5, 40, C['barie'])
# hàng rào thép gai quanh trại
d.line([X(60.5), Y(8), X(90.5), Y(8)], fill=C['fence'], width=3)
d.line([X(60.5), Y(63), X(90.5), Y(63)], fill=C['fence'], width=3)
for y0, y1 in ((8, 34), (40, 63)):
    d.line([X(90.5), Y(y0), X(90.5), Y(y1)], fill=C['fence'], width=3)

# ---- Khu C: trại quân ----
for row_y in (11, 17, 23):                           # khu lều
    for x0 in (63, 67.5, 72):
        rect(x0, row_y, x0 + 3, row_y + 2.5, C['tent'])
rect(63, 28, 65, 30, C['tower'], outline=C['light'])
for x0, y0, w, h in [(63, 44, 4, 2.6), (69, 44, 4, 2.6), (63, 50, 2.4, 1.6), (68, 50, 2.4, 1.6)]:
    rect(x0, y0, x0 + w, y0 + h, C['tank'] if w == 4 else C['van'])   # bãi xe: xe tăng, xe thiết giáp
for x0, y0 in [(72, 52), (72, 56), (64, 57)]:
    rect(x0, y0, x0 + 4, y0 + 1.6, (90, 96, 104))  # container
# Chốt 3: phòng tuyến trong trại (x 78..80)
for y0, y1 in ((8, 34), (40, 63)):
    d.line([X(79), Y(y0), X(79), Y(y1)], fill=C['fence'], width=3)
rect(77, 30, 81, 32.6, C['tank'])
rect(77, 41.4, 81, 44, C['tank'])
rect(78.6, 34, 79.3, 40, C['barie'])
for x, y in [(82, 27.5), (82, 46.5), (88.5, 10.5), (88.5, 60.5)]:
    rect(x - 1, y - 1, x + 1, y + 1, C['tower'], outline=C['light'])
for x0, y0 in [(83, 12), (83, 16), (83, 52), (83, 57)]:
    rect(x0, y0, x0 + 4, y0 + 1.6, (90, 96, 104))  # kho đạn
# đèn pha quét (hình quạt)
for x, y, a in [(82, 27.5, 30), (82, 46.5, -30), (60.5, 31.7, 200), (60.5, 42.2, 160)]:
    d.pieslice([X(x) - 60, Y(y) - 60, X(x) + 60, Y(y) + 60], a - 18, a + 18, fill=(255, 240, 170, 60), outline=(255, 240, 170))

# ---- Khu D: cổng thành ----
for y0, y1 in ((5, 34), (40, 66)):
    rect(104, y0, 105.6, y1, C['wall'])
rect(104, 34, 105.6, 40, C['gate'])
rect(100.5, 24, 102, 28.6, C['story'])               # cầu hàng
rect(100, 45, 102.5, 48, C['story'])                  # hầm sơ tán

# ---- Đường đi (xanh) ----
def path(pts, dash=False, width=3):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if dash:
            n = int(max(abs(x1 - x0), abs(y1 - y0)) / 1.2) + 1
            for i in range(0, n, 2):
                a, b = i / n, min(1, (i + 1) / n)
                d.line([X(x0 + (x1 - x0) * a), Y(y0 + (y1 - y0) * a), X(x0 + (x1 - x0) * b), Y(y0 + (y1 - y0) * b)], fill=C['route'], width=width)
        else:
            d.line([X(x0), Y(y0), X(x1), Y(y1)], fill=C['route'], width=width)

path([(6, 37), (100.6, 37)])
path([(12.5, 37), (12.5, 20.5), (24, 20.5), (24, 33), (26, 36)], dash=True)          # nhánh A: phố Bắc
path([(34, 36), (45.8, 30), (45.8, 19.5), (54.5, 18.7), (57, 24), (57.5, 35)], dash=True)  # nhánh B: xuyên sân
path([(63, 36), (70, 32.5), (70, 15.5), (76, 15.5), (76.5, 34)], dash=True)         # nhánh C1: khu lều
path([(63, 38), (66, 42.5), (66, 53.6), (76, 53.6), (76.5, 40)], dash=True)          # nhánh C2: bãi xe

# ---- Điểm xuất phát, chốt, địch ----
def badge(x, y, text, col):
    d.ellipse([X(x) - 13, Y(y) - 13, X(x) + 13, Y(y) + 13], fill=col, outline=(20, 16, 12), width=2)
    d.text((X(x), Y(y)), text, font=font(14), fill=(20, 16, 12), anchor='mm')

d.ellipse([X(6) - 7, Y(37) - 7, X(6) + 7, Y(37) + 7], fill=(160, 255, 200), outline=(10, 30, 20), width=2)
label(6, 42.4, 'XUẤT PHÁT', 12)
for x, y, n, k in [(31.5, 37, '1', 2), (62, 37, '2', 2), (80.5, 37, '3', 3), (101.6, 37, 'C', 4)]:
    for i in range(k):
        yy = y - (k - 1) * 0.9 + i * 1.8
        d.ellipse([X(x + 1.8) - 4, Y(yy) - 4, X(x + 1.8) + 4, Y(yy) + 4], fill=C['enemy'])
    badge(x - 2.8, y - 4.2, n, C['barie'] if n != 'C' else C['gate'])

label(15, 3, 'A · PHỐ STRETFORD', 15)
label(45, 3, 'B · SÂN VẬN ĐỘNG ĐỔ NÁT', 15)
label(76, 4.6, 'C · TRẠI QUÂN MU2026', 15)
label(98, 3, 'D · CỔNG THÀNH', 15)
label(46, 19.6, 'sân cỏ cháy', 12, (230, 230, 200))
label(70, 26.6, 'khu lều', 12)
label(70, 48.6, 'bãi xe tăng', 12)
label(86, 31, 'sân tập trung', 11)
label(101.3, 22.6, 'cầu hàng', 11); label(101.3, 50, 'hầm', 11)
label(52, 37, 'ĐẠI LỘ CHESTER', 12, (230, 230, 220))

# khung map cũ 76×48 để so cỡ
d.rectangle([X(0), Y(0), X(76), Y(48)], outline=(255, 255, 255), width=1)
label(38, 47, 'cỡ map cũ 76×48', 11, (255, 255, 255))
d.rectangle([X(0), Y(0), X(W), Y(H)], outline=(255, 236, 190), width=2)
label(W - 6, H + 2.4, f'{W}×{H} ô', 13)

# ---- Chú giải ----
lx = PAD * 2 + W * S
ly = PAD
d.text((lx, ly), 'Màn 1 mở rộng · bản phác', font=font(20), fill=(255, 236, 190)); ly += 34
legend = [
    ('asphalt', 'đại lộ / phố nhựa'), ('walk', 'đá lát · quảng trường'), ('dirt', 'bãi đất'),
    ('camp', 'bùn đất trại quân'), ('pitch', 'sân cỏ cháy'), ('grass', 'cỏ khô'),
    ('house', 'nhà gạch đỏ (chặn ô)'), ('stand', 'khán đài nguyên (bắc, tây)'), ('ruin', 'khán đài sập (nam, đông)'),
    ('tent', 'lều quân sự'), ('tank', 'xe tăng MU2026'), ('tower', 'tháp canh / cột đèn pha'),
    ('barie', 'barie chốt (mở khi hạ hết địch)'), ('story', 'cầu hàng / hầm sơ tán')]
for key, text in legend:
    d.rectangle([lx, ly + 2, lx + 18, ly + 16], fill=C[key]); d.text((lx + 28, ly), text, font=font(14), fill=(235, 225, 205)); ly += 22
d.line([lx, ly + 9, lx + 18, ly + 9], fill=C['fence'], width=3); d.text((lx + 28, ly), 'hàng rào thép gai', font=font(14), fill=(235, 225, 205)); ly += 22
d.line([lx, ly + 9, lx + 18, ly + 9], fill=C['route'], width=3); d.text((lx + 28, ly), 'đường chính', font=font(14), fill=(235, 225, 205)); ly += 22
d.line([lx, ly + 9, lx + 6, ly + 9], fill=C['route'], width=3); d.line([lx + 12, ly + 9, lx + 18, ly + 9], fill=C['route'], width=3)
d.text((lx + 28, ly), 'rẽ nhánh (gặp lại trước chốt)', font=font(14), fill=(235, 225, 205)); ly += 22
d.ellipse([lx + 5, ly + 5, lx + 13, ly + 13], fill=C['enemy']); d.text((lx + 28, ly), 'binh xung kích đứng gác', font=font(14), fill=(235, 225, 205)); ly += 34

d.text((lx, ly), 'Các trận (đánh từng tên một)', font=font(16), fill=(255, 236, 190)); ly += 26
for line in ['1 · Trạm kiểm soát Chester Road — 2 địch',
             '2 · Cổng tây trại quân — 2 địch',
             '3 · Phòng tuyến trong trại — 3 địch',
             'C · Cổng thành — 4 địch, chọn sau địch 2',
             'Tổng 11 địch · thanh tiến độ 00/11']:
    d.text((lx, ly), line, font=font(14), fill=(235, 225, 205)); ly += 21
ly += 12
d.text((lx, ly), 'Rẽ nhánh', font=font(16), fill=(255, 236, 190)); ly += 26
for line in ['A: đại lộ thẳng, hoặc vòng phố Bắc',
             'B: đại lộ, hoặc xuyên sân vận động',
             '    (vào khe khán đài nam, ra khe đông)',
             'C: qua khu lều, hoặc qua bãi xe tăng',
             'Mọi nhánh gặp lại ở barie của chốt kế tiếp.']:
    d.text((lx, ly), line, font=font(14), fill=(235, 225, 205)); ly += 21
ly += 12
d.text((lx, ly), 'Hướng nhìn trong game: x chạy xuống phải,', font=font(13), fill=(190, 180, 160)); ly += 19
d.text((lx, ly), 'y chạy xuống trái (chéo 2:1). Cổng ở cuối.', font=font(13), fill=(190, 180, 160))

img.save(sys.argv[1])
print('ok', img.size)
