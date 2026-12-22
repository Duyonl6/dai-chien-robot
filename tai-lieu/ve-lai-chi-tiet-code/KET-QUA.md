# Vẽ lại các chi tiết đang dựng bằng code · Bước 2: kết quả (22/12/2026)

Duy duyệt "Làm cả A + B + C". Nhánh `claude/ve-lai-chi-tiet-code` (từ main ad98f6b). Duy cho commit 22/12.
Ảnh so: `truoc-sau.jpg` (18 chỗ, phóng to). Ảnh nguyên khung `truoc/`, `sau/` (71 MB) và ảnh trung gian `xu-ly/` (4 MB)
chỉ để ở máy, không đưa vào git: tạo lại bằng các script ở cuối file (ảnh Flow gốc nằm trong `~/Movies/Flow MCP`).

## Hình vẽ (Google Flow, Nano Banana 2.1, 0 credit)
Lô `96c0cf11-709d-4832-809b-07cbb86e30c3`: 14 ảnh ở `~/Movies/Flow MCP/images/<lô>/`. Tham chiếu ở `~/Movies/Flow MCP/dcr-ve-lai-code/`
và `~/Movies/Flow MCP/dai-chien-robot-ref/`. Máy phát, pháo thủ, kẻ phá hoại, xe pháo: mỗi món vẽ 2 bản (a/b), chọn bản a:

| Món | Chọn | Vì sao |
|---|---|---|
| Máy phát | a | lõi kính tắt/sáng tương phản rõ, đọc được đèn bật ở 50% |
| Pháo thủ | a | ba lô to + pháo vác vai, khác hẳn lính súng Màn 1 |
| Kẻ phá hoại | a | thân bạc khăn đỏ, nổi trên nền đêm (bản b tối màu, chìm) |
| Xe pháo | a | vòng cuộn xanh đúng chất "điện từ"; khói bản b bị ám hồng |

## 25 file mới trong `demo/public/assets/` (~0,8 MB, không đè file cũ)
- Vật thể Màn 2: `m2-may-phat.webp/.json` (lưới 3×2: êm/tóe lửa/khói × đèn tắt/sáng), `m2-be-chan.webp`, `m2-min-tat.webp`, `m2-min-sang.webp`, `m2-mui-ten.webp`, `xe-phao.webp/.json` (lưới 3×2: đi, ngắm, bắn, húc, két mở, xác).
- Địch Màn 2: `dich-phao-thu.webp`, `dich-pha-hoai.webp` (3×2 ô 224 px như địch Màn 1).
- Hiệu ứng (nền đen, alpha theo độ sáng): `fx-dan-vang`, `fx-dan-lam`, `fx-dan-lon`, `fx-tia-ngam`, `fx-no`, `fx-khoi-1`, `fx-khoi-2`, `fx-khoi-nho`, `fx-lua` (7 khung), `fx-den-pin`.
- Dấu hiệu: `ui-vong-bao`, `ui-vong-trong`, `ui-vet-chan`, `ui-khung-mau` (lòng khoét trong suốt), `ui-bong-bong`.

## Code
- `demo/public/hand-art.js` (mới, thuần): tên file, cỡ theo ô, chọn khung theo trạng thái trận (`generatorCell`, `truckCell`, `saboteurPose`, `projectileArt`, `flameFrame`).
- `demo/public/sprite-scene.js` (dùng chung): nạp hình, mỗi chỗ vẽ hình nếu có, **thiếu file thì về đúng hình code cũ**.
- `demo/public/app.js` (dùng chung): 1 dòng, đưa tiến độ khởi động cho máy phát bật đèn.
- `demo/tests/hand-art.test.js` (mới): 7 test, có 1 test chạy luật xe pháo thật. Tổng 289 test.

## Chỗ tự quyết (cần Duy xem)
1. Máy phát rộng 2,0 ô (hộp cũ 1,15 ô), vì kịch bản gọi "máy phát khổng lồ". Bệ chắn 1,6 ô.
2. Đèn máy phát bật khi khởi động ≥ 50% (mục 5.2 "đèn nhà máy bật"); hình theo độ bền >60% / 30–60% / <30% (mục 5.4).
3. Bỏ chữ "MÁY PHÁT", "MÌN 3.6s" (còn số đếm ngược), "KÉT ×1,5". Thanh máy phát trên bảng vẫn còn tên.
4. Kẻ phá hoại vẽ riêng thu 0,92 (hình tạm thu 0,8), vì hình mới đã gầy sẵn.
5. Xe pha 2 vẽ lùi thêm 0,2 bề ngang xe để lưỡi ủi không che Ronaldo; khung húc kéo lùi 30 px trong lưới.
6. Nón đèn pin: hình vẽ tay nhưng **cắt đúng hình quạt phát hiện 60° × 6 ô** như cũ, để không sai luật lẻn.
7. Giữ code: độ co vòng báo đòn, % thanh máu, sóng xung kích, tia lửa, tia điện, chữ ĐỠ/CÚI/LƯỚT. Đây là phần phải khớp mili giây hoặc đọc nhanh.
8. Bỏ khung lửa thứ 8 (dấu Flow đè lên ngọn lửa).
9. Khác nhẹ, khó thấy ở cỡ thật: B3 khung thanh máu, B4/C4 vệt dưới chân (hình nhỏ ~25–60 px nên nét khắc gần như mất).

## Cách làm lại
```bash
# tách / ghép (Python có OpenCV: ~/Documents/MediaPipe/.venv/bin/python -I)
tai-lieu/do-hoa-man1/cong-cu/ghep_luoi.py   # ảnh Flow nhiều phiên bản → lưới 3×2 + json (chân, bề ngang)
tai-lieu/do-hoa-man1/cong-cu/tach_den.py    # ảnh hiệu ứng nền đen → từng món
tai-lieu/ve-lai-chi-tiet-code/cat_lua.py    # 8 khung lửa → dải
python3 tai-lieu/ve-lai-chi-tiet-code/dong_goi.py may-phat be-chan-min dich xe-phao fx giao-dien   # ghi vào assets (từ chối đè file đã có trong git)
# chụp / chơi thử (máy chủ cổng 8872)
node tai-lieu/ve-lai-chi-tiet-code/chup-san-thu.mjs <ra> http://127.0.0.1:8872/   # sân thử Màn 2 đợt 1, 2, 4
node tai-lieu/ve-lai-chi-tiet-code/chup-man1.mjs <ra>     # 2 chỗ Màn 1 cùng góc máy
node tai-lieu/ve-lai-chi-tiet-code/choi-man1.mjs <ra>     # đi phố bằng phím, trận chốt 1, thắng
python3 tai-lieu/ve-lai-chi-tiet-code/ghep_truoc_sau.py truoc sau truoc-sau.jpg
```
