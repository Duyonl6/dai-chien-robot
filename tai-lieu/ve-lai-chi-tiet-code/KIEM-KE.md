# Vẽ lại các chi tiết đang dựng bằng code · Bước 1: kiểm kê (22/12/2026)

Thư mục `~/Documents/DaiChienRobot-claude-hinh`, nhánh `claude/ve-lai-chi-tiet-code` (từ main ad98f6b). Chưa vẽ, chưa sửa code.
Ảnh: `kiem-ke-truoc.jpg` (phóng to từng chỗ), ảnh nguyên khung ở `truoc/` (Playwright 1440×900, 0 lỗi console).
Script chụp lại: `node chup-san-thu.mjs <thư mục ra> http://127.0.0.1:8872/` (đợt 1, 2, 4 của sân thử).

Số đo ở 1440×900: 1 ô = 96 px. Ronaldo cao ~119 px. Máy phát hiện là hộp 110×120 px (1,15 × 1,25 ô).
Xe pháo hiện rộng ~140 px. Sprite địch: ô 224 px, ghép với `--ti-le 0.52`.

## A · Vật thể Màn 2 (đổi hết sang hình Flow)

| # | Chỗ | Đang vẽ thế nào (file) | Thay bằng |
|---|---|---|---|
| A1 | Máy phát | hộp chữ nhật + chấm vàng + 3 vạch + chữ "MÁY PHÁT" (`sprite-scene.js` stage2Drawables) | máy phát lớn, 3 mức hư (êm / tóe lửa / khói đen) × đèn tắt/sáng |
| A2 | Bệ chắn | elip xám viền vàng nét đứt | bệ bê tông có vạch sơn vàng đen |
| A3 | Kẻ phá hoại | binh xung kích thu 0,8 (`stage2-battle.js` sprite:'xung-kich') | sprite riêng 3×2: chạy, cúi đặt mìn, ngã… |
| A4 | Mìn trên máy phát | chấm đỏ nhấp nháy + chữ "MÌN 3.6s" | mìn vẽ tay có đèn đỏ (2 khung tắt/sáng) |
| A5 | Pháo thủ | sprite lính súng (`sprite:'sung'`) | sprite riêng 3×2 + tư thế ngắm nòng sáng |
| A6 | Đạn vàng | chấm sáng tròn | quả cầu năng lượng vàng (hiệu ứng nền đen) |
| A7 | Đạn phản lam | chấm sáng xanh | cùng hình, bản lam |
| A8 | Xe pháo pha 1 | hình thang + xích sọc + chữ MU2026 (paintTruck) | sprite ô 448 px: đi xích, ngắm, bắn |
| A9 | Xe pha 2, két mở | sọc cam + chữ "KÉT ×1,5" | tư thế húc, càng cắm đất + két mở đỏ rực, xác xe |
| A10 | Khói nổ xe | 14 đốm khói tròn | dải khói nổ Flow (nền đen) |

## B · Dấu hiệu chơi (đề xuất: đổi nét vẽ, giữ phần đo bằng code)

| # | Chỗ | Đề xuất | Giữ code phần nào, vì sao |
|---|---|---|---|
| B1 | Vòng báo đòn 4 màu + chữ ĐỠ/CÚI/LƯỚT | vòng đồng khắc vạch vẽ tay, tô màu theo đòn | độ co và lúc khép phải khớp đúng mili giây với đòn → code vẫn co vòng; chữ giữ để đọc nhanh |
| B2 | Vạch ngắm pháo thủ / xe | tia ngắm vàng vẽ tay kéo dài (như tia laser lính súng đã có) | độ dài, hướng do code tính |
| B3 | Thanh máu nhỏ trên đầu | khung đồng nhỏ vẽ tay | ruột thanh (%) do code tô, hình không làm được |
| B4 | Vòng dưới chân (xanh lá luôn hiện, đỏ báo LƯỚT, vàng pin, xanh tấm chắn) | vệt sáng mặt đất vẽ tay, tô màu | nhịp phập phồng do code |
| B5 | Mũi tên đỏ kẻ phá hoại | mũi tên cảnh báo vẽ tay | nhấp nháy do code |
| B6 | Sóng xung kích, tia lửa, sét khi trúng đòn | **khuyên giữ code** | Duy đã duyệt ở 4.10 ("vòng thu hẹp, sóng hút vẽ bằng code"); đã có hình Flow chồng lên, vòng chỉ là viền mỏng |
| — | Chữ trong cảnh "MÁY PHÁT", "KÉT ×1,5" | khuyên bỏ | thanh máy phát ở góc trái và băng chữ to giữa màn đã ghi rồi |

Không đụng (phiên `-claude-tram` đang làm): các bảng giao diện, vòng nét đứt + đèn xe AN.

## C · Màn 1 dùng chung (hỏi Duy có làm luôn không)

| # | Chỗ | Đề xuất |
|---|---|---|
| C1 | Lửa thùng, lửa xe, lửa bùng (paintFlame, hiện ở cả 2 màn) | dải lửa Flow chuyển động (nền đen) |
| C2 | Nón đèn pin lính tuần | vệt đèn vẽ tay, code vẫn xoay và đổi màu theo thanh "!" |
| C3 | Bong bóng "Cứu với!" + 3 chấm | bong bóng giấy vẽ tay, chữ và chấm giữ code |
| C4 | Mảnh vỡ thùng (ô chữ nhật nhỏ), lõi bay (chấm sáng), dấu đường đi khi nhấp map, vòng HẠ GỌN | để sau |

## Chưa vẽ lúc này
Đồ vật bản đồ Màn 2 (máy biến áp, tháp làm mát, container, ray…), kỹ thuật viên: bản đồ Màn 2 chưa có (đợt code 4), sân thử đang mượn quảng trường Màn 1, nên chưa có chỗ đặt.

## Thứ tự vẽ đề xuất
1. Máy phát (6 trạng thái) + bệ chắn + mìn: chỗ Duy chê.
2. Pháo thủ, kẻ phá hoại.
3. Xe pháo (ô 448) + khói nổ.
4. Đạn vàng/lam/đạn lớn, tia ngắm vàng.
5. Dấu hiệu chơi B1–B5.
6. (nếu Duy cho) Màn 1 C1–C3.

Flow giới hạn ~25 ảnh/giờ, ≥45 giây/ảnh. Bước 1–4 khoảng 12 ảnh, mỗi món 2 bản để chọn → ~24 ảnh, khoảng 1 giờ Flow.
Hình mới là file mới (`assets/m2-*.webp`); thiếu file thì game về hình code cũ như Màn 1.
