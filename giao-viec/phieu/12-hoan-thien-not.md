# Phiếu 12 · Hoàn thiện nốt các mục còn dở

> Duy bảo làm trong chat ngày 24/12/2026: "hoàn thiện nốt các mục còn dở", rồi chọn cả bốn nhóm: vẽ lại hình tạm, kiểu B + lỗi lính súng, âm thanh thật, bản nộp bài.

Người làm: **Claude**, thư mục `~/Documents/DaiChienRobot-claude-12`, nhánh `claude/12-hoan-thien-not` (tách từ `main` cbc06ca). Chơi thử ở cổng 8875.

## Việc
1. **Vẽ lại hình ghép tạm bằng Flow** (phiếu 11 dừng vì Flow báo bất thường 23/12): 4 tranh kết B (b2–b5), 4 tranh kết C (c1–c4) + bản vắng người, thiết bị gây nhiễu 3 trạng thái, bảng điều khiển bật/tắt, đài phun nước, tượng, rào thép gai, toa xe điện, biểu tượng Lõi tinh khiết và Cầu chì. Hình mới là file mới (`assets/ket2/`, atlas `m3-props2`, `assets/tram/do-*-2.webp`), không đè hình cũ.
2. **Lỗi lính súng giật ~3 ô khi vào trận** (ghi từ phiếu 07).
3. **Giao diện kiểu B** cho ba màn còn thiếu: bãi tập, hồ sơ nhân vật, màn hình chờ.
4. **Âm thanh thật**: thay tiếng bíp bằng file âm thanh.
5. **Bản nộp bài** (`~/Documents/DaiChienRobot-nop`, phiên "Xem lại toàn bộ game" làm dở): dựng lại từ bản mới sau khi gộp.

## Không đụng
File trong `locked` của `giao-viec/moc.json`, test có sẵn, hình có sẵn.

## Các bước
- [x] Lính súng không giật: `stage1-arena.js` bỏ qua cú đặt tầm bắn 8 của Combat lúc lính súng mới vào trận (không phải lực đẩy). Test mới `tests/linh-sung-khong-giat.test.js`. Đo trên trình duyệt: khung đầu trùng chỗ đặt, dời tối đa 0,06 ô/khung (cũ 3,2 và 2,6 ô).
- [x] Hình Flow mới ghép vào game: 9 tranh kết `assets/ket2/` (`campaign-ending.js` REDRAWN_ENDINGS), atlas `m3-props2` (9 vật thể, nạp sau `m3-props`), 2 biểu tượng `assets/tram/do-loi-tinh-khiet.webp`, `do-cau-chi-2.webp` (qua `item-art.js`, vì test cũ khoá đường dẫn `iconSrc`). Test mới `tests/hinh-ve-lai-12.test.js`. Ảnh tham chiếu ở `~/Movies/Flow MCP/dcr-hoan-thien/`, lô Flow 74e3d8f2 + 4ff7b3e6 (ket-c4 vẽ lại quay lưng). Xử lý: `tai-lieu/hoan-thien-12/xu_ly_flow12.py`.
- [x] Kiểu B cho bãi tập, hồ sơ nhân vật, màn hình chờ: khối "Kiểu B đợt 3" cuối `giao-dien-b.css` (chip phím, ô số bước, nút, thẻ, ô chọn dùng bộ `assets/ui`), chỉ áp trong `body.bang-b`.
- [x] Âm thanh thật: 135 file hiệu ứng (35 loại) từ 4 gói Kenney CC0 + 5 bài nhạc tự soạn bằng mã (chờ, Màn 1, 2, 3, cảnh kết), dựng bằng `tai-lieu/hoan-thien-12/am_thanh.py` ra `assets/am-thanh/` (4,6 MB, có giấy phép + NGUON.txt). `sound-bank.js` phát file, chưa nạp kịp thì `beep()` cũ phát thay; nhạc đổi theo cảnh, mờ chéo. Test mới `tests/am-thanh.test.js`.
- [x] `npm run check` QUA ⟨check⟩ (24/12 14:46, 368 test)
- [x] Chơi thử ba màn trên trình duyệt, chụp ảnh: Màn 1 qua chốt 1, chốt 2 tới Màn 2 bằng `probe-07.mjs` (0 lỗi console; camera chốt 1 39,6 px, bằng main 39,3 px); Màn 3 + tranh kết B, C chụp bằng script; nhạc đổi đúng bài ở chờ/Màn 1/kết/Màn 3. Chỉ chơi bằng bàn phím, chưa thử camera thật, chưa ai nghe bằng tai.
- [x] Gửi Duy xem ⟨duyet⟩ (24/12 Duy: "Commit và gộp")
- [ ] Dựng lại bản nộp bài từ bản đã gộp
