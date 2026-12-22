# Phiếu 04 · Màn 2, đợt code 2 · Trùm nhỏ XE PHÁO ĐIỆN TỪ

> Duy duyệt và giao cho Claude ngày 22/12/2026 (cùng lúc với phiếu 05, chạy song song ở thư mục khác).

Người làm: **Claude**, trong thư mục riêng (`git worktree add ../DaiChienRobot-claude-04 -b claude/04-man2-xe-phao main`). Chỉ sửa file trong thư mục của mình.

Kịch bản: `KICH_BAN_GAME_DAI_CHIEN_ROBOT.md` **mục 5.8** (Xe pháo điện từ), cùng 5.7 (đợt 4), 5.10 (thua, thử lại) và 5.15 (kiểm tra). Đây là **đợt code 2 trong 6 đợt** ở mục 5.14. Đợt 1 (phiếu 03, commit c07573d) đã làm 3 đợt đầu và nửa đầu đợt 4 trên sân thử `__demo.stage2`. Mọi con số lấy từ kịch bản; thấy thiếu hoặc mâu thuẫn thì hỏi Duy, không tự đặt số.

## Được sửa
- `demo/public/stage2-battle.js`, `demo/public/stage2-run.js` (file của Màn 2, không khoá).
- Test MỚI ở file mới: `demo/tests/stage2-xe-phao.test.js`.
- File dùng chung, chỉ phần cần cho sân thử: `app.js` (đoạn mở màn bỏ qua được, nút "Thử lại" từ xe pháo), `sprite-scene.js` (vẽ tạm xe, đạn lớn, vòng báo to, két tản nhiệt, khói), `index.html` và `style.css` (thanh máu lớn có vạch 75). Sửa file dùng chung thì phải chơi thử lại Màn 1.

## Không được sửa
- Mọi file trong `locked` của `giao-viec/moc.json`; `game-core.js` chỉ kế thừa.
- Test có sẵn (kể cả `stage2-battle.test.js`, `stage2-run.test.js`). Hình trong `demo/public/assets/`. Kịch bản.

## Ngoài phạm vi
- Lõi, thẻ, vật phẩm mang sang; 4 thẻ mới; Cầu chì dự phòng (đợt 3).
- Bản đồ trạm, sân ngoài (đợt 4). Đồ họa Flow cho xe (đợt 5, giờ dùng hình tạm).
- Nối chiến dịch, thành tích "Pháo đội im tiếng" hiện trong menu (đợt 6). Đợt này chỉ ghi sự kiện hạ xe lần đầu và cộng 15 lõi vào trạng thái của lần chơi.

## Các bước
- [x] Đọc `AGENTS.md`, mục 5.7, 5.8, 5.10, 5.15; đọc `stage2-battle.js`, `stage2-run.js` và cách Màn 1 làm trùm (`tickBoss`, `punchBoss`, `bossEntry` trong `game-core.js`, chỉ đọc). Chạy `npm run check` để chắc bản gốc QUA ⟨check⟩
- [x] `stage2-battle.js`, **pha 1 · Pháo kích** (150 → 75): đứng ở khoảng cách 12; đạn lớn mỗi 3,5 giây, báo trước 1,2 giây; sau mỗi 2 đạn lớn xen 1 loạt nhỏ 3 viên; đỡ hoàn hảo đạn lớn phản 35, đỡ thường −8 máu, cúi/lướt máy phát −25; viên đầu loạt nhỏ đỡ hoàn hảo bật ngược 10; ở 110 máu thả 1 Kẻ phá hoại; hầm báo sớm 0,4 giây cho đạn lớn đầu tiên của pha.
- [x] **Pha 2 · Húc ủi** (75 → 0): ở 75 lao vào khoảng cách 2,5; húc vàng báo trước 1,0–1,4 giây, đập càng đỏ 1,3–1,7 giây, không quá 2 đòn cùng màu liền nhau; đòn đỏ mở két tản nhiệt 2,5 giây, mọi cú vào két ×1,5; không khựng vì combo; ở 40 máu thả thêm 1 Kẻ phá hoại; hầm báo sớm: kịch bản ghi "đạn lớn đầu tiên của mỗi pha xe pháo" nhưng bảng 5.8 không cho pha 2 bắn đạn lớn → **Duy chọn A (22/12): pha 2 không có báo sớm.**
- [x] Luật chung của xe: sóng xung kích không tác dụng, hiện "Giáp chặn sóng xung kích", không tốn lượt hồi; hết máu thì xe nổ, khói che nửa sân, khởi động 100%, qua màn.
- [x] `stage2-run.js`: đợt 4 chơi đủ (Binh xung kích + Pháo thủ → xe pháo), bộ đếm 16; "Thử lại" từ đoạn xe pháo với máu và độ bền lúc xe vào (tối thiểu 50 và 40); đoạn mở màn 4 giây, đồng hồ đòn đứng yên khi đang chiếu.
- [x] Viết test cho mọi dòng 5.15 về xe pháo (pha 2 đúng ở 75, két chỉ mở sau đòn đỏ, đạn lớn −25 máy phát, sóng không tốn lượt hồi, thử lại từ xe), rồi `npm run check` QUA ⟨check⟩
- [x] Chơi thử bằng bàn phím ở cổng **8869** (`cd demo && ~/Documents/MediaPipe/.venv/bin/python server.py --port 8869`; 8865–8868 là bản của người khác): Màn 1 đi phố + đánh một chốt; sân thử đợt 4 đủ hai pha với cả hai lựa chọn Màn 1, thua rồi thử lại từ xe. Chụp ảnh. `npm run check` QUA ⟨check⟩
- [x] Gửi Duy: ảnh, khối "KẾT QUẢ npm run check" dán nguyên văn, `git status --short`, những gì chưa kiểm được ⟨duyet⟩

> Duy duyệt đợt 2 và cho commit trong chat ngày 22/12/2026 ("Duyệt, cho commit"). Các số tự đặt: "Đồng ý cả 6" và "Duyệt cả 4".
