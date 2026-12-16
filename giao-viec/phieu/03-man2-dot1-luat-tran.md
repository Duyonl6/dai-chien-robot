# Phiếu 03 · Màn 2, đợt code 1 · Luật trận Trạm năng lượng

> Duy duyệt và giao cho Claude ngày 16/12/2026.

Người làm: **Claude**, trong thư mục riêng `~/Documents/DaiChienRobot-claude`, nhánh `claude/03-man2-dot1` tách từ `claude/02-thiet-ke-man2`. Nhánh này chứa thiết kế Màn 2 đã duyệt, commit e841cb0. Nếu Duy đã gộp nhánh đó vào `main` thì tách từ `main`. Chỉ sửa file trong thư mục của mình.

Kịch bản: `KICH_BAN_GAME_DAI_CHIEN_ROBOT.md` **mục 5** (Màn 2, bản 2.1, Duy duyệt 16/12), chủ yếu 5.3–5.7, 5.10 và 5.15. Luật đòn và địch dùng lại mục 4.1–4.2. Đây là **đợt code 1 trong 6 đợt** ở mục 5.14. Đợt này làm luật trận ba đợt đầu và nửa đầu đợt 4 trên một sân thử, dùng hình tạm. Mọi con số lấy từ kịch bản; thấy thiếu hoặc mâu thuẫn thì hỏi Duy, không tự đặt số.

## Được sửa
- File MỚI:
  - `demo/public/stage2-battle.js`: lớp con của `Combat` trong `game-core.js`.
  - `demo/public/stage2-run.js`: 4 đợt, nghỉ giữa đợt, thử lại, sao.
- Test MỚI ở file mới: `demo/tests/stage2-battle.test.js`, `demo/tests/stage2-run.test.js`.
- File dùng chung, chỉ phần cần cho sân thử: `demo/public/app.js` (thêm `__demo.stage2(...)` và nối sân thử), `demo/public/sprite-scene.js` (vẽ tạm máy phát, mìn, đạn, vạch ngắm), `demo/public/index.html` và `demo/public/style.css` (thanh máy phát tạm). Sửa file dùng chung thì phải chơi thử lại Màn 1.

## Không được sửa
- Mọi file trong `locked` của `giao-viec/moc.json`. Riêng `game-core.js` thì kế thừa (`extends Combat`), không sửa.
- Test có sẵn. Hình trong `demo/public/assets/`. Kịch bản.
- Thư mục của AI khác. Mã R7 ở `~/Documents/DaiChienRobot-anti/demo/public/` chỉ được **đọc** để chép ý, không sửa, không commit hộ.

## Ngoài phạm vi (để các phiếu sau)
Không làm trong phiếu này, dù thấy tiện tay:
- XE PHÁO ĐIỆN TỪ (đợt code 2).
- Lõi, thẻ, vật phẩm mang sang, 4 thẻ mới, Cầu chì dự phòng (đợt code 3).
- Bản đồ trạm, sân ngoài, kỹ thuật viên (đợt code 4).
- Đồ họa Flow (đợt code 5).
- Cảnh truyện, bảng chọn mạch đẹp, nối chiến dịch Màn 1 → 2 → 3, `campaign-story.js` và `render-budget.js` (đợt code 6).

## Các bước
- [x] Đọc `AGENTS.md`, mục 4.1–4.2 và toàn bộ mục 5 kịch bản; đọc `game-core.js` (lớp `Combat`) và `campaign-battle.js` của R7 trong thư mục Anti (chỉ đọc). Chạy `npm run check` (trong `demo/`) để chắc bản gốc đang QUA ⟨check⟩
- [x] `stage2-battle.js`, phần đạn và máy phát (mục 5.4–5.6). Gồm: máy phát 100 độ bền; **Pháo thủ** (60 máu, khoảng cách 12, báo trước 1,0 giây, đạn bay 0,9 giây, mỗi 3 giây một phát, chỉ nhận sát thương từ phản đạn); bảng bốn cách xử lý đạn (phản 30 / −5 / −10 / máy phát −20); mỗi người bắn tối đa một viên đang bay; phản đạn chỉ đổi hướng một lần; người bắn chết thì hủy đạn; đỡ hoàn hảo đạn không nạp phản kích ×2; **lính súng lọt đạn khi lướt né thì máy phát −4 mỗi viên**; luật nhường nhịp 0,6 giây. Chép ý phản đạn từ `campaign-battle.js` của R7 nhưng theo đúng số của mục 5.
- [x] `stage2-battle.js`, phần **Kẻ phá hoại** và lướt về sau (mục 5.3, 5.6). Gồm: 20 máu; chạy làn bên 3,2 ô/giây; không bao giờ đánh Ronaldo; đặt mìn 4 giây rồi máy phát −25; bị đấm ngã 0,6 giây; sóng xung kích đẩy về mép sân; **lướt về phía máy phát** đưa Ronaldo sát máy phát, một cú đấm gỡ mìn, lướt về phía đại lộ trở lại bệ chắn; địch cận chiến bám theo sau 0,8 giây; **tối đa 3 địch** (1 cận chiến + 1 đứng xa + 1 kẻ phá hoại), không bao giờ hai cận chiến.
- [x] `stage2-run.js` (mục 5.7, 5.10). Gồm:
  - 4 đợt đúng thứ tự bảng 5.7. Đợt 4 tạm dừng sau cặp Binh xung kích + Pháo thủ và **chưa có xe pháo**.
  - Tiến độ +25% mỗi đợt.
  - Nghỉ giữa đợt: hồi 20 máu, máy phát không hồi, chờ lệnh “Đợt tiếp theo”.
  - Sau đợt 2 chuyển sang trạng thái chọn mạch (`panel` / `evacuation`). Chỉ cần logic, giao diện tạm dùng phím 1/2.
  - Hai hỗ trợ theo lựa chọn Màn 1 truyền vào: kỹ sư sửa máy phát +20 sau đợt 3; hầm báo sớm 0,4 giây phát đầu của mỗi pháo thủ.
  - Thử lại đợt: máu lấy lúc vào đợt, tối thiểu 50; máy phát lấy lúc vào đợt, tối thiểu 40.
  - Sao mỗi đợt.
  - Độ khó: sát thương lên máy phát ×0,7 ở mức Dễ, ×1,3 ở mức Khó.
  - Máy phát và Ronaldo cùng về 0 trong một bước thì xét thua trước.
- [x] Viết test mới cho mọi dòng của mục 5.15 thuộc phạm vi phiếu này (bỏ các dòng về xe pháo và mang sang), rồi `npm run check` QUA ⟨check⟩
- [x] Sân thử: `__demo.stage2(dot, {gate:'engineers'|'civilians', difficulty})` trong `app.js`.
  - Đặt Ronaldo ở quảng trường trước cổng Màn 1, vẽ tạm máy phát bằng code sau lưng, thêm thanh độ bền và % khởi động tạm trên giao diện.
  - Pháo thủ dùng tạm sprite lính súng; kẻ phá hoại dùng tạm sprite binh xung kích thu nhỏ 0,8.
  - Không gọi `__demo.stage2` thì Màn 1 phải chạy y như cũ.
- [x] Chơi thử bằng bàn phím trên cổng riêng (`cd demo && ~/Documents/MediaPipe/.venv/bin/python server.py --port 8868`, mở http://127.0.0.1:8868; không dùng 8865, 8866, 8867, vì đó là bản của người khác), rồi `npm run check` QUA ⟨check⟩
  - Màn 1: đi phố, đánh một chốt, xác nhận không có gì hỏng.
  - Sân thử: chơi đợt 1, 2, 3 và nửa đầu đợt 4 với cả hai lựa chọn Màn 1; thử phản đạn, để đạn lọt vào máy phát, gỡ mìn, thua rồi thử lại đợt.
  - Chụp ảnh làm bằng chứng.
- [x] Gửi Duy: ảnh chụp, khối “KẾT QUẢ npm run check” dán nguyên văn, `git status --short`, và những gì chưa kiểm được (camera thật, cảm giác nhịp đỡ đạn) ⟨duyet⟩
