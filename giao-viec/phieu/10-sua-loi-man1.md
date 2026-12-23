# Phiếu 10 · Sửa lỗi nhỏ và độ khó Màn 1

> Duy bảo làm trong chat ngày 22/12/2026 ("Sửa Màn 1"), sau báo cáo kiểm tra game đã chơi chính thức được chưa.

Người làm: **Claude**, thư mục riêng `~/Documents/DaiChienRobot-claude-10`, nhánh `claude/10-sua-loi-man1` tách từ `main` (817093f). Chơi thử ở cổng 8873.

## Lỗi cần sửa và cách sửa
1. **Chơi bàn phím mà game nhắc bằng cử chỉ tay** ("xòe tay đỡ", "giơ chữ V"). `loi-nhac.js` (mới) đổi chữ lúc hiện theo cách điều khiển, cả hai chiều. `game.message` và lõi trận bị khoá giữ nguyên.
2. **Thua trùm rồi đánh lại thì cầu hàng / cửa hầm đóng lại.** `beginGame` mở lại đúng lựa chọn đã giữ sau `scene.reset()`.
3. **Lượt mới còn nhãn "ĐÃ ĐÓN ĐỘI KỸ SƯ" của lượt trước.** `beginApproach` cập nhật nhãn.
4. **Dòng kỹ thuật ở màn hình chờ.** Người chơi thấy "Bản thử 0.8"; mở kèm `?v=…` vẫn hiện dòng "… · Asset 2046 · R5" để kiểm bản. Mẹo chơi nằm hàng riêng khi cửa sổ hẹp.
5. **Điện thoại xoay ngang bị khuất nút menu.** Menu hai cột khi cửa sổ thấp hơn 520 điểm.
6. **Quá dễ, và Cài đặt ghi số cũ.** `stage1-tuning.js` (mới) là bảng độ khó riêng của Màn 1, Cài đặt đọc cùng bảng. Thua lặp lại một chỗ thì từ lần thứ hai được tiếp thêm 15 máu mỗi lần. Sân thử Màn 2 giữ bảng cũ trong `progress.js`.
7. **Kẹt ở bước nạp khi nhiều trang mở cùng lúc** (thấy trong lúc kiểm). `server.py` chỉ xếp hàng 5 kết nối, nay 128.
8. **Tự đi kẹt cạnh cột đèn** (bot kẹt 160 giây ở ô 42,4; 40,5). `city-map.js` (khoá) tìm đường chỉ kiểm tâm từng ô, 31/7.983 đoạn nối giữa hai ô bị vật chắn. `route-unstick.js` kiểm lại đường gốc, không đi được thì tìm đường vòng; chỗ bình thường giữ đúng đường gốc.
9. **Tướng Gác Cổng đè lên cổng thành** (Duy báo 23/12/2026, kèm ảnh). Trùm trước đây cố ý vẽ sau mọi đồ vật. Nay `boss-overlap.js` xếp trùm theo chiều sâu cùng tường, tháp và đồ vật; ai đứng phía trong tường thành thì luôn bị tường che. Ronaldo bị trùm hoặc tường che thì hiện bóng mờ như cũ.

## Được sửa
`app.js`, `title-screen.js`, `style.css`, `index.html`, `server.py`, `route-unstick.js`, `boss-overlap.js`, `sprite-scene.js`, `README.md`; file mới `loi-nhac.js`, `stage1-tuning.js`, `tests/man1-sua-22-12.test.js`, `tests/tu-di-cot-den.test.js`, `tests/trum-sau-tuong.test.js`.

## Không được sửa
Mọi file trong `locked` của `giao-viec/moc.json`, test có sẵn, hình.

## Các bước
- [x] Sửa chín mục trên, viết test mới
- [x] `npm run check` QUA ⟨check⟩
- [x] Chơi trọn Màn 1 bằng bàn phím ở cổng 8873 (bot, 23/12/2026): Dễ đỡ đúng 50% thắng, thua 1 lần · Thường 60% thắng, thua 3 · Thường 85% thắng, thua 0 · Khó 90% thắng, thua 1. Chưa kiểm camera ⟨check⟩
- [x] Gửi Duy xem ⟨duyet⟩ — Duy cho commit và gộp main 23/12/2026
