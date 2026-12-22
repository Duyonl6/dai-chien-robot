"""Bảng so trước/sau: mỗi chỗ một cặp ô (trước = vẽ bằng code, sau = hình vẽ tay Flow), phóng to cùng tỉ lệ.
python3 ghep_truoc_sau.py <thư mục trước> <thư mục sau> <ảnh ra.jpg>
Khung cắt bản sau khác bản trước ở những chỗ địch đứng lệch giữa hai lần chụp (sân thử có ngẫu nhiên)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

A, B, OUT = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
F = '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
FB = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
font = ImageFont.truetype(F, 21); small = ImageFont.truetype(F, 16); head = ImageFont.truetype(FB, 28); tag = ImageFont.truetype(FB, 15)

# (nhóm, tên, ảnh, khung trước, khung sau hoặc None = như trước, ghi chú sau)
ITEMS = [
  ('a', 'A1 Máy phát', 'm2-d1-mo-dau', (450, 310, 595, 455), (420, 280, 640, 470), 'máy phát điện có lõi kính, 6 khung theo độ bền + đèn'),
  ('a', 'A2 Bệ chắn', 'm2-d1-mo-dau', (545, 455, 690, 525), (520, 440, 720, 540), 'bệ bê tông viền sọc vàng đen'),
  ('a', 'A3 Kẻ phá hoại', 'm2-d1-pha-hoai-chay', (745, 365, 840, 455), (680, 370, 840, 540), 'robot gầy thân bạc khăn đỏ (sprite riêng)'),
  ('a', 'A4 Mìn + đồng hồ', 'm2-d1-min', (455, 265, 595, 455), (455, 265, 640, 470), 'mìn đĩa sắt nằm trên đế, chỉ còn số đếm ngược'),
  ('a', 'A5 Pháo thủ', 'm2-d2-phao-thu-ngam', (920, 370, 1020, 480), (930, 360, 1060, 500), 'ba lô to + pháo vác vai (sprite riêng)'),
  ('a', 'A6 Đạn vàng', 'm2-d2-dan-bay', (705, 380, 785, 430), None, 'quả cầu lửa có đuôi, xoay theo hướng bay'),
  ('a', 'A7 Đạn phản lam', 'm2-d2-dan-phan', (800, 370, 900, 440), (700, 370, 800, 440), 'quả cầu lam có đuôi'),
  ('a', 'A8 Xe pháo pha 1', 'm2-d4-xe-ngam-dan-lon', (830, 300, 1045, 490), (820, 260, 1120, 500), 'xe tăng điện từ, vòng cuộn xanh trên nòng'),
  ('a', 'A9 Xe pha 2, két mở', 'm2-d4-ket-tan-nhiet', (645, 465, 815, 550), (640, 330, 950, 530), 'két tản nhiệt đỏ rực, bỏ chữ "KÉT ×1,5"'),
  ('a', 'A10 Khói nổ xe', 'm2-d4-xe-no', (430, 340, 900, 560), None, 'quả nổ + 12 cụm khói vẽ tay'),
  ('b', 'B1 Vòng báo đòn', 'm2-d1-bao-don', (585, 385, 730, 520), None, 'vòng đồng khắc vạch (tô theo màu đòn)'),
  ('b', 'B2 Vạch ngắm pháo thủ', 'm2-d2-phao-thu-ngam', (610, 380, 990, 460), (600, 370, 1060, 480), 'tia điện vàng, dày dần khi sắp bắn'),
  ('b', 'B3 Thanh máu nhỏ', 'm2-d1-pha-hoai-chay', (580, 390, 770, 445), None, 'khung sắt viền đồng, ruột vẫn tô theo % máu'),
  ('b', 'B4 Vòng dưới chân', 'm2-d1-min', (560, 468, 685, 520), None, 'vệt sáng khắc chữ dưới chân (tô màu)'),
  ('c', 'C1 Lửa thùng, lửa xe', 'm1-linh-tuan', (515, 300, 605, 410), None, '7 khung lửa vẽ tay, mỗi thùng lệch pha'),
  ('c', 'C2 Nón đèn pin lính tuần', 'm1-linh-tuan', (720, 300, 920, 490), None, 'vệt đèn có bụi, ấm dần theo thanh "!"'),
  ('c', 'C3 Bong bóng "Cứu với!"', 'm1-dan-ket', (555, 405, 665, 480), (530, 380, 690, 490), 'mảnh giấy da rách mép'),
  ('c', 'C4 Vòng chân Ronaldo', 'm1-dan-ket', (670, 470, 770, 530), None, 'vệt sáng khắc chữ tô xanh lá'),
]
cols, img_w, img_h, gap, pad, cap = 3, 300, 210, 8, 22, 62
pair_w = img_w * 2 + gap
rows = (len(ITEMS) + cols - 1) // cols
W = pad + cols * (pair_w + pad); H = 74 + rows * (img_h + cap + 18 + pad) + pad
sheet = Image.new('RGB', (W, H), (24, 18, 14))
d = ImageDraw.Draw(sheet)
d.text((pad, 20), 'Trước (vẽ bằng code)  →  Sau (hình vẽ tay Flow) · phóng to · 1440×900', font=head, fill=(255, 217, 90))


def cell(src, box):
    im = Image.open(src).convert('RGB').crop(box)
    k = min(img_w / im.width, img_h / im.height)
    im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.LANCZOS)
    fr = Image.new('RGB', (img_w, img_h), (10, 8, 6))
    fr.paste(im, ((img_w - im.width) // 2, (img_h - im.height) // 2))
    return fr


for i, (grp, name, shot, b0, b1, note) in enumerate(ITEMS):
    r, c = divmod(i, cols)
    x0 = pad + c * (pair_w + pad); y0 = 74 + r * (img_h + cap + 18 + pad)
    col = {'a': (255, 190, 120), 'b': (150, 220, 255), 'c': (190, 235, 160)}[grp]
    for j, (src, box, lab) in enumerate([(A / f'{shot}.png', b0, 'TRƯỚC'), (B / f'{shot}.png', b1 or b0, 'SAU')]):
        x = x0 + j * (img_w + gap)
        sheet.paste(cell(src, box), (x, y0 + 18))
        d.rectangle([x - 1, y0 + 17, x + img_w, y0 + 18 + img_h], outline=col if j else (110, 100, 90), width=2)
        d.text((x + 2, y0), lab, font=tag, fill=col if j else (170, 160, 150))
    d.text((x0, y0 + 18 + img_h + 6), name, font=font, fill=col)
    d.text((x0, y0 + 18 + img_h + 34), 'Sau: ' + note, font=small, fill=(225, 215, 200))
sheet.save(OUT, quality=88)
print(OUT, sheet.size)
