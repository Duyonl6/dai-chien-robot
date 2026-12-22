# Phiếu 08 · Không thua khi vắng mặt (lỗi A1, A2 của đợt soi Màn 1)

> Duy chọn làm phiếu này trước, trong chat ngày 22/12/2026 ("Làm phiếu 08 trước"), sau báo cáo soi lỗi Màn 1.

Người làm: **Claude**, trong thư mục riêng `~/Documents/DaiChienRobot-claude-08`, nhánh `claude/08-khong-thua-khi-vang` tách từ `main` (eceb3a3). Chơi thử ở cổng 8870.

## Lỗi cần sửa
- **A1 · Trận chạy ngầm sau màn hình chờ.** Đang giới thiệu Tướng Gác Cổng mà bấm ☰ thì màn giới thiệu vẫn chạy hết, trận bắt đầu sau menu, trùm đánh Ronaldo từ 36 xuống 0 máu. Menu cũng không có nút "Quay lại trận" lúc đó.
- **A2 · Không dừng được ngoài phố.** Ngoài phố không có tạm dừng: Esc chỉ dừng tự đi, nút Tạm dừng bị tắt, rời cửa sổ cũng không dừng. Địch lang thang đi tới kéo Ronaldo đang đứng yên vào trận (đứng ở chỗ xuất phát chết sau 29 giây). Khoảng 30% hạt giống có địch lang thang tới được chỗ xuất phát; ở 3 trạm tiếp tế là 42%, 64%, 57%.

## Cách sửa (phương án (a) + (b) đã đề xuất trong báo cáo soi)
- (a) Esc và rời cửa sổ (blur, chuyển trang) đều dừng được cả phố; ☰ vốn đã làm phố đứng yên. Nút "Tạm dừng" ở thanh dưới bị `style.css` ẩn hẳn khi đi phố (bố cục thanh dưới), phiếu này giữ nguyên CSS; mã nút đã biết dừng phố nếu sau này cho hiện. Trong lúc dừng, Ronaldo, địch lang thang và lính tuần đứng yên, không ai kéo Ronaldo vào trận. Esc lúc đang tự đi thì chỉ dừng tự đi như cũ; đứng yên bấm Esc mới hiện bảng tạm dừng.
- Người chơi đang rời cửa sổ thì trận nào vừa bắt đầu (hết màn giới thiệu trùm…) cũng tự tạm dừng ngay.
- Đang mở màn hình chờ thì trận không chạy ngầm. Menu có nút quay lại cả lúc giới thiệu trùm và lúc chọn kỹ sư/đường hầm.
- (b) Vùng an toàn bán kính **8 ô** quanh chỗ xuất phát (6,2; 37) và 3 trạm tiếp tế. Địch lang thang không sinh ra trong vùng, không bước vào vùng, và không kéo Ronaldo vào trận khi Ronaldo đứng trong vùng. Cụm địch chính dọc đường đứng yên nên giữ nguyên.
- Chỗ "Chơi tiếp" đặt Ronaldo (chốt vừa phá) vốn đã an toàn: địch lang thang của khu kế không ra khỏi khu của mình, cách xa hơn tầm 4,5 ô.

## Được sửa
- `demo/public/app.js` (dùng chung): tạm dừng phố, cờ vắng mặt, không chạy trận khi mở menu, nhãn quay lại. `style.css` không đổi.
- `demo/public/stage1-road.js` (không khoá): vùng an toàn cho địch lang thang.
- Test MỚI ở file mới: `demo/tests/vang-mat.test.js`.

## Không được sửa
- Mọi file trong `locked` của `giao-viec/moc.json` (`street.js`, `stage1-run.js`, `city-map.js`, `game-core.js`…). Test có sẵn. Hình. Kịch bản.

## Ngoài phạm vi (để phiếu sau)
- Lướt kéo Ronaldo trôi xa, lính nặng đè Ronaldo ở chốt 3 (phiếu 09).
- Giao diện và chữ (phiếu 10), dời trạm 1 và thùng b4 (phiếu 11, cần mở khoá `street.js`).
- Địch lang thang ở quảng trường cổng sinh lại liên tục, lõi vô hạn (B9, chờ Duy chọn luật).

## Các bước
- [x] Đọc lại báo cáo soi, `app.js` (vòng frame, phím, menu, tạm dừng) và `stage1-road.js` (sinh, đi tuần, kích trận của địch lang thang)
- [x] `app.js`: tạm dừng phố bằng Esc / rời cửa sổ; trận bắt đầu lúc vắng mặt tự dừng; menu mở thì không chạy trận; nút quay lại lúc giới thiệu trùm và lúc chọn
- [x] `stage1-road.js`: vùng an toàn 8 ô quanh chỗ xuất phát và 3 trạm cho địch lang thang
- [x] Test mới `tests/vang-mat.test.js` (kiểm ngược: 4/8 test hỏng trên luật cũ, 8/8 qua trên luật mới), rồi `npm run check` QUA ⟨check⟩
- [x] Chơi thử bằng bàn phím ở cổng 8870: đứng yên ở chỗ xuất phát và trạm, Esc / rời cửa sổ ngoài phố, ☰ lúc giới thiệu trùm rồi quay lại, đi một chốt xem Màn 1 không hỏng; rồi `npm run check` QUA ⟨check⟩
- [x] Gửi Duy: ảnh chụp, khối "KẾT QUẢ npm run check" dán nguyên văn, `git status --short`, những gì chưa kiểm được (camera thật) ⟨duyet⟩ · Duy cho commit 22/12/2026
