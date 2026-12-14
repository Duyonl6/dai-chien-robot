# Phiếu 01 · Hoàn thiện nốt Màn 1

Kịch bản: `KICH_BAN_GAME_DAI_CHIEN_ROBOT.md` mục 4.9 và 4.11. Màn 1 đã chơi được trọn; phiếu này chỉ thêm phần giao diện còn thiếu, KHÔNG đổi luật chơi.

## Được sửa
- `demo/public/sprite-scene.js` (bản đồ nhỏ), `demo/public/app.js` (màn kết quả), `demo/public/index.html`, `demo/public/style.css`.
- Test MỚI ở file mới, vd `demo/tests/man1-giao-dien.test.js`.

## Không được sửa
- Mọi file trong `locked` của `giao-viec/moc.json` (luật trận, đi phố, găng, thẻ, lưu tiến độ, nhận diện tay).
- Test có sẵn. Hình trong `demo/public/assets/`.

## Các bước
- [ ] Đọc `AGENTS.md`, mục 4.9 và 4.11 kịch bản, rồi chạy `npm run check` (trong `demo/`) để chắc bản gốc đang QUA ⟨check⟩
- [ ] Bản đồ nhỏ (hàm vẽ minimap trong `sprite-scene.js`): thêm dân còn kẹt (chấm trắng), rương đã biết và chưa mở (chấm vàng), lính tuần còn tuần tra (chấm đỏ), trạm tiếp tế (chấm xanh). Lấy dữ liệu từ `street.js` (CIVILIANS, CHESTS, STATIONS, `activePatrols()`, `chestKnown()`), không sửa `street.js`.
- [ ] Màn kết quả khi thắng Màn 1 (`app.js`, đoạn `showOverlay` lúc `game.phase==='won'`): thêm số dân đã cứu (x/4) và các găng mới mở trong lần chơi này.
- [ ] Ô "ĐỊCH ĐÃ HẠ" trong `index.html` đang ghi sẵn "00 / 15": sửa thành 16 cho khớp tổng thật (`run.total`).
- [ ] Viết test mới cho phần logic tách được (vd hàm gom chấm bản đồ nhỏ hoặc hàm tạo dòng tổng kết), rồi `npm run check` QUA ⟨check⟩
- [ ] Chơi thử trên trình duyệt (`cd demo && python server.py --port 8866`, mở http://127.0.0.1:8866): đi phố xem chấm trên bản đồ nhỏ, thắng màn bằng `__demo.winEncounter()` xem màn kết quả. Chụp ảnh màn hình làm bằng chứng.
- [ ] Gửi Duy ảnh chụp + khối kết quả check để duyệt ⟨duyet⟩
