"""Ghép tấm kiểm kê: phóng to từng chỗ đang vẽ bằng code trên sân thử Màn 2."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SRC = Path(sys.argv[1]); OUT = Path(sys.argv[2])
F = '/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
FB = '/System/Library/Fonts/Supplemental/Arial Bold.ttf'
font = ImageFont.truetype(F, 22); small = ImageFont.truetype(F, 17); head = ImageFont.truetype(FB, 30)

ITEMS = [
  ('a', 'A1 Máy phát', 'khối chữ nhật + chấm vàng + 3 vạch', 'm2-d1-mo-dau', (450, 310, 595, 455)),
  ('a', 'A2 Bệ chắn', 'elip xám viền vàng nét đứt', 'm2-d1-mo-dau', (545, 455, 690, 525)),
  ('a', 'A3 Kẻ phá hoại', 'mượn binh xung kích thu 0,8', 'm2-d1-pha-hoai-chay', (745, 365, 840, 455)),
  ('a', 'A4 Mìn + đồng hồ', 'chấm đỏ + chữ "MÌN 3.6s"', 'm2-d1-min', (455, 265, 595, 455)),
  ('a', 'A5 Pháo thủ', 'mượn sprite lính súng', 'm2-d2-phao-thu-ngam', (920, 370, 1020, 480)),
  ('a', 'A6 Đạn vàng', 'chấm sáng tròn', 'm2-d2-dan-bay', (705, 380, 785, 430)),
  ('a', 'A7 Đạn phản lam', 'chấm sáng xanh', 'm2-d2-dan-phan', (800, 370, 900, 440)),
  ('a', 'A8 Xe pháo pha 1', 'hình thang + chữ MU2026', 'm2-d4-xe-ngam-dan-lon', (830, 300, 1045, 490)),
  ('a', 'A9 Xe pha 2, két mở', 'sọc cam + chữ "KÉT ×1,5"', 'm2-d4-ket-tan-nhiet', (645, 465, 815, 550)),
  ('a', 'A10 Khói nổ xe', 'đốm khói tròn', 'm2-d4-xe-no', (430, 340, 900, 560)),
  ('b', 'B1 Vòng báo đòn', 'vòng thu hẹp + chữ ĐỠ', 'm2-d1-bao-don', (585, 385, 730, 520)),
  ('b', 'B2 Vạch ngắm pháo thủ', 'đường nét đứt vàng', 'm2-d2-phao-thu-ngam', (610, 380, 990, 460)),
  ('b', 'B3 Thanh máu nhỏ', 'thanh xanh / cam / bạc', 'm2-d1-pha-hoai-chay', (580, 390, 770, 445)),
  ('b', 'B4 Vòng dưới chân', 'vòng đỏ báo LƯỚT', 'm2-d1-min', (560, 468, 685, 520)),
  ('c', 'C1 Lửa thùng, lửa xe', 'lưỡi lửa vẽ bằng code (cả 2 màn)', 'm1-linh-tuan', (515, 300, 605, 410)),
  ('c', 'C2 Nón đèn pin lính tuần', 'tam giác dải màu', 'm1-linh-tuan', (720, 300, 920, 490)),
  ('c', 'C3 Bong bóng "Cứu với!"', 'khung bo góc + 3 chấm', 'm1-dan-ket', (555, 405, 665, 480)),
  ('c', 'C4 Vòng chân Ronaldo', 'elip xanh lá, luôn hiện', 'm1-dan-ket', (670, 470, 770, 530)),
]
cell_w, img_h = 460, 300
cols = 4
rows = (len(ITEMS) + cols - 1) // cols
pad = 20
cap_h = 64
sheet = Image.new('RGB', (cols * (cell_w + pad) + pad, 70 + rows * (img_h + cap_h + pad) + pad), (24, 18, 14))
d = ImageDraw.Draw(sheet)
d.text((pad, 18), 'Chỗ đang vẽ bằng code (phóng to) · A = vật thể Màn 2 · B = dấu hiệu chơi · C = Màn 1 dùng chung', font=head, fill=(255, 217, 90))
for i, (grp, name, note, shot, box) in enumerate(ITEMS):
    r, c = divmod(i, cols)
    x0 = pad + c * (cell_w + pad); y0 = 70 + r * (img_h + cap_h + pad)
    im = Image.open(SRC / f'{shot}.png').convert('RGB').crop(box)
    k = min(cell_w / im.width, img_h / im.height)
    im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
    frame = Image.new('RGB', (cell_w, img_h), (10, 8, 6))
    frame.paste(im, ((cell_w - im.width) // 2, (img_h - im.height) // 2))
    sheet.paste(frame, (x0, y0))
    col = {'a': (255, 190, 120), 'b': (150, 220, 255), 'c': (190, 235, 160)}[grp]
    d.rectangle([x0 - 2, y0 - 2, x0 + cell_w + 1, y0 + img_h + 1], outline=col, width=2)
    d.text((x0, y0 + img_h + 6), name, font=font, fill=col)
    d.text((x0, y0 + img_h + 34), note, font=small, fill=(220, 210, 195))
sheet.save(OUT, quality=88)
print(OUT, sheet.size)
