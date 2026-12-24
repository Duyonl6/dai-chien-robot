# Đại chiến Robot — Demo 2D ba màn

Bản v0.6 thêm màn hình chờ, lưu tiến độ, chấm sao, thành tích, cài đặt và bài luyện cử chỉ tay (xem mục dưới). Bản v0.5 dựng phố Manchester United theo từng ô nền và sprite 2D trên Canvas trong Chrome. Robot Ronaldo bảo vệ thành phố Manchester United trước quân MU2026. Nhận cử chỉ chạy ngay trong trình duyệt bằng MediaPipe Tasks Vision (WebAssembly, GPU), khoảng 30 khung/giây; nếu trình duyệt không nạp được thì tự chuyển sang server Python/MediaPipe cục bộ. Từ 23/12/2026 chơi được cả ba màn liền nhau, có ba kết cục (xem mục Màn 2 và Màn 3).

## Mở game

Nhấp đúp `Chay_Game.command` (macOS) hoặc `Chay_Game.bat` (Windows) ở thư mục gốc, hoặc chạy:

```sh
cd demo
python3 server.py --open
```

Trình duyệt mở http://127.0.0.1:8865 (cổng bận thì máy chủ tự thử 8866, 8867…). Giữ cửa sổ dòng lệnh mở khi chơi, Ctrl+C để dừng. Không cần cài thư viện Python: nhận diện tay chạy trong trình duyệt. `requirements.txt` chỉ dành cho đường dự phòng `/api/hands`.

Mặc định Chống trôi WASD bật. Khi đổi hướng, sau 220 ms không có tín hiệu riêng, hướng cũ tạm ngừng. Khi giữ W và nhấn thêm D trong thời gian ngắn, nhả D sẽ đi tiếp theo W nếu W còn hiệu lực. Mỗi hướng có giới hạn riêng, tối đa 740 ms khi không có thêm tín hiệu. Nhịp lặp của S không thể giữ A vô hạn. Tắt tùy chọn này trong Cài đặt nếu bàn phím luôn báo nhả và cần giữ chéo lâu. Nhấn Esc để hủy tự đi ngoài phố hoặc tạm dừng trận. Trong trận dùng C hoặc ↓ để cúi, S đi xuống.

## Chơi bằng bàn tay

1. Chọn **Chơi bằng cử chỉ tay**, cho phép camera.
2. Đưa cả hai bàn tay vào khung, đủ sáng và thấy hết các ngón. Tay bên trái màn hình là tay trái (xương màu xanh), tay còn lại là tay phải (xương màu cam), kể cả khi cả hai ở gần giữa. Có thể ngồi; không cần đứng lùi hoặc thấy chân.
3. Bấm **Sẵn sàng → Đi tới khu phố**. Chỉ ngón trỏ trái theo hướng muốn đi, xòe tay trái để dừng. Cũng có thể dùng WASD, phím mũi tên hoặc nhấp lên mặt đường. Nút **Đến chốt kế** cho Ronaldo tự bám đường tới chốt chưa phá kế tiếp.
4. Trận bắt đầu khi bước vào vùng trước barie của chốt kế tiếp (hoặc trước cổng thành). Mở tay phải (không nắm) để vào trận.

| Tay | Cử chỉ | Hành động |
|---|---|---|
| Trái | Chỉ ngón trỏ | Ngoài phố: đi theo hướng chỉ. Trong trận: chỉ lên là chờ |
| Trái | Chỉ ngón trỏ ngang trái/phải | Lướt theo hướng chỉ |
| Trái | Xòe tay | Dừng đi / đỡ đòn; tay phải vẫn đấm được |
| Trái | Chữ V | Cúi né (đang cúi thì không đấm) |
| Phải | Nắm tay | Một cú đấm; robot tự đổi tay mỗi cú |
| Phải | Giữ nắm 1 giây (vòng sáng đầy) rồi xòe | Đấm nạp lực |
| Phải | Ba ngón, gập hẳn ngón út | Sóng xung kích khi địch vào tầm |
| Phải | Xòe tay | Đỡ đòn |

Đỡ, cúi và nắm tay nhận ngay; một ngón và ba ngón cần 70 ms. Đấm tính theo **độ nắm** của bàn tay (0 xòe … 1 nắm chặt, đo bằng khoảng đầu ngón–cổ tay so với gốc ngón–cổ tay của ngón trỏ, giữa, áp út): nắm thêm 0,3 so với lúc mở nhất là một cú; mở ra 0,3 so với lúc nắm chặt nhất trong 2 khung là nạp cú sau. Vì vậy đấm nhanh chỉ cần mở hờ, không phải xòe hẳn; tay để yên khép hờ không tự đấm. Hai cú cách tối thiểu 0,3 giây; nắm sớm hơn thì cú đấm được giữ lại và tự đánh khi đủ khoảng cách. Nhận diện chạy trong luồng phụ (Web Worker) nên không chặn vẽ game: ~25–30 khung/giây nhận diện, game giữ 60 khung/giây, trễ từ lúc chụp khung tới lúc có kết quả ~25 ms (hiện ở nhãn camera). Nếu worker không chạy được thì nhận diện ngay trên trang, rồi tới server Python. Vì robot tự đổi tay, nắm tay phải hai lần liền trong 1,6 giây là ra combo.

Mất dấu tay hơn 0,8 giây thì game tạm dừng. Đưa tay vào khung → Tiếp tục → mở tay phải để chơi lại. Rời trang cũng tạm dừng. **Tắt camera** giải phóng camera. Ảnh được xử lý trong RAM trên máy, không ghi lại hoặc gửi tới dịch vụ bên ngoài. Thư viện MediaPipe có sẵn bộ gửi số liệu sử dụng tới `odml.pa.googleapis.com` mỗi phút; `index.html` đặt chính sách `connect-src 'self'` nên trình duyệt chặn yêu cầu này (Console sẽ báo một lỗi CSP, đó là bình thường).

## Giao diện kiểu nhập vai PC (v0.7)

Bộ giao diện chung vẽ bằng Flow (Nano Banana 2.1), tách nền hồng tím bằng `tai-lieu/do-hoa-man1/cong-cu/xu_ly_asset.py tach`, lưu WebP ở `public/assets/ui/`:
nút tấm thép 3 trạng thái (`btn`, `btn-hover`, `btn-press`), khung chạm bánh răng (`frame`), huy hiệu logo (`emblem`), khung thanh máu (`bar`), khung bản đồ tròn (`ring`, đã khoét lòng), ô kỹ năng (`slot`), bảng nhiệm vụ (`plaque`), huy chương (`medal`, `medal-locked`). Nút và khung dùng `border-image` 9 mảnh nên co giãn được.
Ảnh gốc Flow nằm ở `tai-lieu/man-hinh-cho/`.

- Màn hình chờ mở bằng màn **Nhấn phím bất kỳ**: logo chữ kim loại (Fraunces) trên huy hiệu, thanh nạp có phần trăm và mẹo chơi đổi mỗi 6,5 giây. Mắt robot sáng theo nhịp thở, chớp giật kèm tiếng sấm, sương trôi, tranh lệch nhẹ theo chuột. Nút có tiếng tích khi rê chuột và tiếng cạch khi bấm.
- Chọn màn là thẻ có tranh từng màn; Cài đặt có thanh trượt núm đồng, công tắc kim loại; Thành tích dùng huy chương đồng (đã mở) và sắt (chưa mở).
- Bãi luyện tay vẽ trên tranh bãi tập đêm mưa (`train-ground.webp`): Ronaldo (sprite trận) ra đòn theo cử chỉ, hình nộm sắt vụn (`dummy.webp`) rung, nghiêng và toé tia lửa.
- Trong trận: thanh máu và bảng nhiệm vụ trong khung đồng, bản đồ nhỏ hình tròn, thanh 3 ô kỹ năng (Lướt, Nạp lực, Xung kích) có lớp quét hồi chiêu.
- Font tự chứa (CSP chỉ cho `self`): `public/fonts/` gồm Fraunces và Barlow Condensed, đã cắt chỉ giữ ký tự Latin + tiếng Việt (giấy phép OFL kèm theo).

## Màn hình chờ, lưu tiến độ, luyện tay (v0.6)

Mở game là vào **màn hình chờ**: tranh Ronaldo trước cổng thành (vẽ bằng Flow, bản gốc ở `tai-lieu/man-hinh-cho/`), mưa và tàn lửa chuyển động, tiếng mưa tạo bằng Web Audio. Trong lúc ở đây, game nạp sẵn đồ họa và bộ nhận diện bàn tay (dòng trạng thái góc dưới), nên bật camera là chơi được ngay. Nút **☰ Màn hình chờ** trên cùng đưa về đây bất cứ lúc nào (trận đang đánh sẽ tạm dừng, menu có **Quay lại trận**).

- **Chơi tiếp / Chơi mới**: tiến độ màn 1 được lưu sau mỗi chốt phá xong (chốt đã phá, máu mang sang). Chơi tiếp đặt Ronaldo ở chốt vừa phá. Chơi mới phải bấm hai lần, chỉ xoá tiến độ đang dở, giữ sao và thành tích.
- **Chọn màn**: Màn 1 hiện sao từng trận; Màn 2, 3 khoá (đang phát triển).
- **Sao mỗi trận**: ★ phá được; ★★ mất không quá 20 máu; ★★★ mất ≤ 20 máu và số lần đỡ hoàn hảo ≥ số địch. Giữ điểm cao nhất.
- **Thành tích**: 11 thành tích (hạ Tướng Gác Cổng, chốt đầu tiên, không trầy xước, hạ địch bằng đấm nạp lực, 10 lần đỡ hoàn hảo, 20 combo, hai lựa chọn ở cổng, phá vòng vây, 3 sao cả màn, xong bài luyện). Mở được thì hiện thông báo trên cùng.
- **Luyện cử chỉ tay**: bãi tập 7 bước (đi, đỡ, cúi, đấm ×3, nạp lực, xung kích, lướt) với hình nộm để đấm thử; làm đúng thì tự qua bước. Chơi bằng bàn phím thì bước hiện phím tương ứng.
- **Cài đặt**: âm lượng nhạc nền và hiệu ứng; độ nhạy cú đấm (thay `GRIP_SWING`, 0,2–0,4); độ khó Dễ/Thường/Khó (Màn 1 dùng bảng riêng trong `public/stage1-tuning.js`: máu binh xung kích 34/46/54, trúng đòn −11/−14/−18, vung đòn 1,35/1,1/0,95 giây; thua lặp lại cùng một chỗ thì mỗi lần sau được tiếp thêm 15 máu); ẩn/hiện hình camera; thuận tay trái (đổi vai hai tay).

Dữ liệu lưu trong `localStorage` của trình duyệt (khoá `dcr_save_v1`), chỉ trên máy này. Mã: `progress.js` (lưu, sao, thành tích), `title-screen.js`, `training.js`, `ambience.js`.

## Luật màn 1

Kịch bản v2.0 (13/12): map 110×70 ô, bốn trận nối nhau, tổng **16 địch** (13 lính + 2 lính phụ của trùm + trùm), tối đa hai địch cùng lúc.

| Trận | Chỗ | Địch |
|---|---|---|
| Chốt 1 · Trạm kiểm soát Chester Road | cuối phố Stretford | xung kích → khiên → liên hoàn |
| Chốt 2 · Cổng tây trại quân | sau sân vận động đổ nát | súng → (xung kích + súng) → khiên |
| Chốt 3 · Phòng tuyến trong trại | giữa trại quân MU2026 | nặng → (liên hoàn + súng) → khiên |
| Cổng thành MU | quảng trường cổng | (nặng + súng) → chọn cầu hàng / đường hầm → **TƯỚNG GÁC CỔNG** |

Đòn có bốn màu: vàng đỡ (xòe tay), lam cúi (chữ V), đỏ chỉ lướt, đạn lướt (đỡ thì mất ít máu). Vòng màu quanh vũ khí thu hẹp tới đúng lúc đòn chạm; lần đầu gặp mỗi màu game chậm lại và hiện chữ to.

**Trùm TƯỚNG GÁC CỔNG** (200 máu, sprite vẽ bằng Flow ở `public/assets/boss-sprites.webp`, 3×3 ô 448 px; ảnh gốc và hình tách ở `tai-lieu/do-hoa-man1/boss/`, ghép bằng `cong-cu/ghep_boss.py`):
- Mở màn 6 giây: trùm nhảy từ tường xuống, rung màn, thẻ tên và lời loa. Phím bất kỳ hoặc nắm tay phải để bỏ qua.
- Giai đoạn 1 (200→140): 4 mảnh giáp. Đấm lẻ chỉ kêu keng; cú thứ hai của combo đổi tay hoặc đấm nạp lực mới vỡ một mảnh (−15). Vỡ hết thì quỵ gối 2,5 giây.
- Giai đoạn 2 (140→70): nhảy lên cầu hàng, bắn tên lửa vai (vòng đỏ, chỉ lướt né, −12), gọi Binh khiên rồi Binh xung kích. Hạ đủ hai tên thì nhảy xuống, hết giáp.
- Giai đoạn 3 (≤70): đỏ rực, báo trước ngắn hơn, chuỗi vàng–lam–đỏ; sau mỗi chuỗi quá nhiệt 2,5 giây (đấm ×1,5).
- Sóng xung kích không đẩy được trùm, không tốn lượt. Kết liễu bằng đấm nạp lực có quay chậm 0,6 giây. Hạ trùm mở thành tích “Hạ Tướng Gác Cổng”.

Mỗi chốt có barie chắn ngang cả map; phá chốt thì barie mở, hồi 20 máu (tối đa 100), đi tiếp tự do. Máu mang qua các trận. Thua ở chốt nào thì **Thử lại chốt** đánh lại đúng trận đó với máu lúc vào trận, tối thiểu 50; chốt đã phá giữ nguyên. Thua ở trận trùm thì đánh lại **ngay từ trùm** với máu lúc trùm xuất hiện (tối thiểu 50), giữ lựa chọn và hai binh đã hạ. Thứ tự trận và luật nằm trong `public/stage1-run.js`, vị trí chốt và đồ vật trong `public/stage1-layout.js`.

Trong từng trận: robot 100 máu (đầu màn), mỗi địch 40 máu. Đấm thường 10 sát thương. Đỡ thường mất 5 máu, không đỡ mất 10; né đúng không mất máu. Bắt đầu xòe tay trong 0,78 giây (bàn phím 0,6 giây) trước khi đòn tới: đỡ hoàn hảo, không mất máu và nạp cú đấm ×2 trong 3 giây. Giữ xòe không liên tục tạo thưởng. Có thắng/thua, chơi lại và tạm dừng.

- **Combo đổi tay** xảy ra khi hai cú đấm bằng tay khác nhau cùng trúng một địch trong khoảng 1,6 giây. Địch khựng lại khoảng 0,45 giây.
- **Lướt ngang** tránh đòn trong lúc robot dịch sang bên. Có thể lướt lại sau 1,8 giây.
- **Đấm nạp lực** gây 20 sát thương, hồi 4 giây; ngoài tầm thì không tốn lượt hồi và không tiêu thưởng phản kích.
- **Sóng xung kích** ngắt đòn và đẩy lùi địch ở gần. Có thể dùng lại sau 5 giây. Đổi sang cử chỉ khác trước khi giơ ba ngón lần nữa.

### Lõi năng lượng và thẻ nâng cấp (v2.0 mục 4.5)

- Địch bị hạ rơi **lõi** (binh xung kích 3, lính súng 3, binh khiên 4, binh liên hoàn 4, lính nặng 6; trùm không rơi lõi); lõi bay vào Ronaldo, bộ đếm ◈ nằm cạnh máu. Lõi chỉ được giữ khi phá xong chốt: thua rồi thử lại chốt thì lõi về như lúc vào trận. Phá chốt 3 sao được thêm 5 lõi.
- Sau chốt 1, 2, 3 hiện **màn chọn thẻ**: 3 thẻ (mỗi ô 70% thẻ thường, 30% thẻ hiếm, viền vàng), chọn 1. Mỗi lần chơi có hạt giống rút thẻ riêng, nên mỗi lần ra bộ thẻ khác nhau. Thẻ đã lấy không ra lại, trừ Nắm đấm thép (chồng được 2 lần).
- **Đổi bộ thẻ**: lần đầu trong một lần chơi tốn 10 lõi, các lần sau 20 lõi.
- Điều khiển: phím 1/2/3, hoặc ←/→ rồi Enter, hoặc bấm chuột; R đổi bộ. Camera: chỉ ngón trỏ trái sang ngang để đổi thẻ đang sáng, nắm tay phải để chọn. Bảng chọn ở cổng thành cũng điều khiển được bằng camera như vậy.
- 16 thẻ (mã ở `public/perks.js`):
  - Thẻ thường: Nắm đấm thép (+3 sát thương đấm thường, chồng 2), Nhịp tim robot (đỡ hoàn hảo rộng thêm 0,12 giây), Lướt gió (hồi lướt 1,8 → 1,2 giây), Sóng rộng (tầm sóng 4,5 → 6, hồi 5 → 4 giây), Lõi nạp nhanh (giữ nạp 1 → 0,7 giây, hồi nạp lực 4 → 3 giây), Combo dài (cửa sổ combo 2 giây, địch khựng 0,7 giây), Tái chế giáp (hạ địch hồi 3 máu), Nam châm lõi (lõi rơi ×1,5), Đỡ thép (đỡ đòn vàng còn mất 2 máu, đỡ đạn không mất máu), Búa phá khiên (đấm nạp lực +10 lên lính nặng và trùm).
  - Thẻ hiếm: Phản kích sấm (phản kích 30), Lướt phản đòn (lướt né đòn đỏ, loạt đạn hay tên lửa cũng được thưởng phản kích ×2), Sóng điện (sóng gây 8 sát thương và làm vỡ khiên), Khung gia cố (máu tối đa 120, hồi ngay 20), Khiên gai (đỡ hoàn hảo trả 6 sát thương; giáp trùm chặn được), Cuồng nộ (dưới 30 máu mọi cú đấm +50%).
- Lõi, thẻ, hạt giống và bộ thẻ đang chờ chọn đều được lưu cho "Chơi tiếp". Thua ở trùm rồi đánh lại thì vẫn giữ lõi đã nhặt ở hai binh giữ cổng.

### Đi phố giữa các chốt (kịch bản v2.0 mục 4.6, `public/street.js`)

- **Đấm ngoài phố**: J/K (hoặc nắm tay phải) đấm vật trước mặt trong 1,5 ô.
  - 24 thùng gỗ/thùng phuy: vỡ một cú, rơi 1–2 lõi, 15% có bình sửa chữa nhỏ (+10 máu).
  - 8 xe hỏng: 3 cú thì cháy rồi tắt, +4 lõi. Hai xe chắn lối tắt (khe khán đài nam sân vận động, lối giữa bãi xe tăng): phá xe thì lối mở.
- **Dân kẹt** (một người mỗi khu, phát tín hiệu trắng trên bản đồ nhỏ khi ở trong 12 ô): đấm 3 cú để cứu.
  - Mỗi người được cứu cho 5 lõi và chỉ chỗ một rương ẩn.
  - Người kẹt dưới xe cháy (khu D) cần đủ 3 cú trong 4 giây, chậm thì lửa bùng lại và tính lại từ đầu.
  - Cứu đủ 4 người trong một lần chơi: thành tích "Không bỏ ai lại" và mở khóa Găng Tesla.
- **Rương ẩn** (4 cái): chỉ hiện khi tới gần 3 ô hoặc được dân chỉ. Mở ra 10–15 lõi và một vật phẩm.
  - Túi đầy (6 ô, mỗi loại tối đa 3) thì vật phẩm đổi thành 5 lõi.
  - Rương sân vận động cho Găng Búa Thủy Lực.
- **Lính tuần** (5 lính, khu A–C) cầm đèn pin. Nón sáng 60°, dài 6 ô, không chiếu xuyên tường.
  - Đứng trong nón thì thanh “!” đầy sau 0,8 giây (sát 2 ô: 0,4 giây).
  - **Lẻn**: giữ Shift, hoặc tay trái giơ chữ V chỉ hướng. Đi 55% tốc độ, nón chỉ thấy 4 ô, thanh đầy sau 1,6 giây.
  - **Hạ gọn**: đứng sau lưng trong 1,5 ô khi chưa bị phát hiện, đấm một cú được +6 lõi. Năm lần hạ gọn (cộng dồn mọi lần chơi) mở khóa Găng Phản Lực.
  - **Bị phát hiện** (hoặc đấm từ phía trước): đánh ngay tại chỗ với một lính. Trận này không tính vào 16 địch và không hồi máu. Chốt kế tiếp **báo động**: thêm một lính súng, tối đa một lính mỗi chốt.
- **Trạm tiếp tế AN** (3 xe, vòng xanh): bước vào vòng thì mở bảng.
  - Mua Bình sửa chữa 15, Lựu đạn EMP 20, Pin quá tải 18, Tấm chắn ion 12 lõi.
  - Dùng Bình sửa chữa ngay tại trạm (+30 máu).
  - Phím số, ↑/↓, Enter, Esc. Camera: chỉ ngón trỏ trái sang ngang để đổi mục, nắm tay phải để chọn.
  - Có mục "Kho đồ" để đổi găng và chọn đồ cho ô nhanh ngay tại trạm.
- Hạ trùm lần đầu mở khóa Găng Gác Cổng. Găng mở khóa được giữ mãi.
- Đồ đã phá, người đã cứu, rương đã mở, lính đã hạ, báo động và túi đồ đều được lưu cho "Chơi tiếp".
- Hình tạm: thùng, xe, xe tiếp tế lấy từ atlas đồ vật có sẵn; rương, nón đèn pin, bong bóng "Cứu với!" vẽ bằng code. Đợt 6 thay bằng hình vẽ Flow.

### Găng, vật phẩm và kho đồ (kịch bản v2.0 mục 4.7, `public/gloves.js`)

- **Găng**: đeo một đôi, đổi ở kho đồ hoặc trạm tiếp tế (không đổi trong trận). Găng đang đeo được lưu.

  | Găng | Đấm | Cách giữa hai cú | Nạp lực | Đặc tính |
  |---|---|---|---|---|
  | Tiêu Chuẩn | 10 | 0,30 giây | 20, giữ 1,0 giây | Cân bằng |
  | Búa Thủy Lực | 14 | 0,45 giây | 30, giữ 1,2 giây | Lính nặng khựng 1,2 giây khi trúng nạp lực; combo 1,3 giây |
  | Tesla | 8 | 0,28 giây | 18, giữ 1,0 giây | 5 cú trúng tích điện, cú thứ 6 phóng điện: địch khựng 0,8 giây (kể cả lính nặng), tia điện gây 6 cho tên còn lại |
  | Phản Lực | 9 | 0,22 giây | 20, giữ 1,0 giây | Combo 2,0 giây; mỗi combo đổi tay rút 0,5 giây hồi lướt |
  | Gác Cổng | 12 | 0,32 giây | 24, giữ 1,0 giây | Đỡ hoàn hảo đẩy địch cận chiến lùi 1 ô, không tốn sóng xung kích |

  - Thẻ tính chồng lên găng: Lõi nạp nhanh rút thời gian giữ ×0,7, Combo dài cộng 0,4 giây vào combo của găng, phản kích = 2 lần đấm thường của găng (Phản kích sấm ×3).
- **Ô nhanh**: một ô, chọn đồ ở kho đồ. Đầu mỗi lần chơi có sẵn 1 Bình sửa chữa trong ô nhanh.
  - Trong trận: phím **Q**, hoặc **giữ ngón trỏ phải 1 giây** (vòng xanh lá quanh đầu ngón).
    - Lần giơ ngón trỏ đầu tiên sau khi vào trận chỉ là thế chờ.
    - Hồi 2 giây giữa hai lần dùng; 0,4 giây dùng đồ không đấm được (cú bấm lúc đó chờ xong mới ra).
  - Đi phố: Q hoặc cùng cử chỉ, chỉ với đồ dùng được ngoài trận.
  - Đồ đã dùng trong trận được hoàn lại khi thử lại từ mốc vào trận. Trận trùm có mốc riêng khi trùm xuất hiện. Khi thắng, game lưu túi đồ và các nhóm địch đã hạ cùng với lõi.
- **Vật phẩm**:
  - Bình sửa chữa: +30 máu.
  - Lựu đạn EMP: mọi địch khựng 2,5 giây, khiên vỡ, loạt đạn đang ngắm bị hủy; trùm chỉ khựng 1,2 giây, giáp không vỡ.
  - Pin quá tải: ba kỹ năng sẵn sàng ngay, hồi nhanh gấp đôi trong 6 giây.
  - Tấm chắn ion: chặn trọn đòn kế tiếp, kể cả đòn đỏ (không bị choáng) và cả loạt đạn, trong tối đa 8 giây.
  - Lõi tinh khiết (chỉ có trong rương, dùng ngoài trận): lần chọn thẻ kế tiếp xem 4 thẻ.
- **Kho đồ**: phím **I** hoặc nút "Kho đồ" khi đi phố, hoặc từ trạm tiếp tế; không mở trong trận.
  - Cột trái: Ronaldo, ô găng, ô nhanh, bảng chỉ số đã tính găng và thẻ (chỉ số được thẻ nâng có màu xanh).
  - Cột giữa: túi 6 ô và mô tả. Cột phải: 5 găng (chưa mở thì tối, ghi cách mở). Dưới: thẻ đã chọn và lõi.
  - Phím: ←/→ đổi ô, ↑/↓ sang túi hoặc găng, Enter chọn, E trang bị, U dùng, Q đặt vào ô nhanh, Esc hoặc I đóng.
  - Camera: chỉ ngón trỏ trái sang ngang để đổi ô, nắm tay phải để chọn.
- Găng chỉ đổi màu vòng nạp lực trên khung camera; tay Ronaldo trên sprite chưa tô lại theo găng.

### Đồ họa Flow màn 1 (kịch bản v2.0 mục 4.10, đợt 6)

Vẽ bằng Flow (Nano Banana 2.1, 0 credit), nền hồng tím hoặc nền đen. Ảnh gốc ở `~/Movies/Flow MCP/images/f088b629-…/`, hình tách ở `tai-lieu/do-hoa-man1/xu-ly/dot6/`. Thiếu file nào thì game về hình cũ hoặc ký tự.

- **Địch** `public/assets/dich-<loại>.webp`: chuan (dùng cho binh thường và binh xung kích), khien, khien-mat (mất khiên), sung, nang, lien-hoan, tuan (lính tuần cầm đèn pin trên phố). Mỗi bảng 3×2 ô 224 px cùng thứ tự tư thế với Ronaldo, ghép bằng `cong-cu/ghep_dich.py <ảnh Flow> <ra.webp> --ti-le 0.52` (tỉ lệ chung để các loại cùng cỡ; `--chon` bỏ hình thừa).
- **Đồ vật phố** `public/assets/m1-pho.webp` + `.json` (đóng bằng `cong-cu/dong_atlas.py xu-ly/dot6/atlas-pho.json …`): thung, thung-vo (đống ván khi đã đấm vỡ), xe-1/xe-2/xe-3 (xe theo số cú đấm), ruong/ruong-mo, do-nat (người kẹt trong gạch đổ), xe-an (trạm tiếp tế), dan-vay/dan-nu/dan-chay (dân vừa cứu vẫy tay 3 giây rồi chạy đi).
- **Biểu tượng** `public/assets/icons/*.webp` (96 px): 5 găng `gang-<id>`, 5 vật phẩm theo id, `loi`, 8 huy hiệu `the-*` dùng chung cho 16 thẻ (bảng `PERK_ART` trong `app.js`). Dùng ở kho đồ, trạm, ô nhanh, thẻ nâng cấp, thông báo mở găng và ba ô kỹ năng.
- **Hiệu ứng** `public/assets/fx-*.webp` (tách nền đen theo độ sáng): khien-vo, laser (tia ngắm lính súng), hoi-nuoc (trùm giai đoạn 3), tia-dien (găng Tesla), hoi-mau (dùng đồ). Vòng thu hẹp và sóng hút vẫn vẽ bằng code.
- Vết mờ: bước xoá dấu Flow ở góc phải dưới để lại vết nhoè nhỏ trên ba lô ở tư thế gục của binh thường (chỉ hiện lúc địch mờ dần).

Ngoài trận, dùng WASD, mũi tên hoặc nhấp lên map; giữ Shift để lẻn, J/K để đấm đồ vật và hạ gọn, I mở kho đồ. Trong trận, Q dùng đồ ở ô nhanh, dùng J/K để đấm trái/phải, Space để đỡ, C hoặc ↓ để cúi, ←/→ để lướt, giữ L 1 giây rồi thả để đấm nạp lực, F để tung sóng xung kích. Esc tạm dừng hoặc tiếp tục, R chơi lại ở màn kết quả.

## Màn 2 và Màn 3

Thắng Màn 1 thì bấm Enter vào thẳng Màn 2. Lõi, thẻ, găng, túi đồ và lựa chọn ở cổng đi theo. Menu Chọn màn vào được Màn 2 khi đã xong Màn 1, Màn 3 khi đã xong Màn 2. Trò chơi lưu ở các lúc nghỉ, không lưu giữa trận.

- **Màn 2, Trạm năng lượng:** qua bãi biến áp tới sân máy phát, giữ máy phát qua bốn đợt. Đạn phải đỡ, lướt né thì đạn lọt vào máy phát. Lướt trái là lùi về máy phát để gỡ mìn, lướt phải là ra lại bệ chắn. Sau đợt 2 chọn cấp điện cho bảng điều khiển hoặc tuyến sơ tán.
- **Màn 3, Quảng trường trung tâm:** phá hàng rào rồi đánh KẺ PHÁ THÀNH. Lõi trên ngực đóng thì đấm vô ích; lõi mở thì đánh liền hai tay. Còn nửa máu thì chọn giữ độc lập hoặc nối mạng MU2026. Pha 2 đỡ đúng nhịp viên đạn nhiễu đầu tiên ba lần để thiết bị quá tải.
- **Kết cục:** nối mạng ra C. Giữ độc lập, đã đón kỹ sư và bảng có điện ra A. Còn lại ra B.
- **Mã:** `campaign-play.js` điều khiển hai màn, `campaign-carry.js` lưu tiến độ, `campaign-text.js` giữ toàn bộ chữ, `campaign-ending.js` là cảnh kết. Luật ở `stage2-battle.js`, `stage2-campaign.js`, `stage3-battle.js`, `stage3-run.js`. Bản đồ ở `stage-map.js`, `stage2-layout.js`, `stage3-layout.js`.
- **Hàm thử:** `__demo.campaign()`, `__demo.store()`, `__demo.screen()`.

## Âm thanh và hình vẽ lại (24/12/2026)

- **Tiếng hiệu ứng:** 135 file (35 loại tiếng: đấm, đỡ, bị đánh, lướt, nạp lực, xung kích, khiên, giáp, trùm, máy gây nhiễu, nút bấm, bước chân…) lấy từ bốn gói CC0 của Kenney (Impact, Sci-fi, RPG, Interface Sounds), cắt ngắn và cân độ to bằng `../tai-lieu/hoan-thien-12/am_thanh.py`. Giấy phép đi kèm ở `public/assets/am-thanh/GIAY-PHEP-*.txt`, file gốc của từng tiếng ở `NGUON.txt`.
- **Nhạc nền:** 5 bài tự soạn bằng mã trong cùng script (màn hình chờ, Màn 1, Màn 2, Màn 3, cảnh kết), lặp liền mép, đổi bài theo cảnh và mờ chéo. Âm lượng theo thanh Nhạc và Hiệu ứng trong Cài đặt.
- **Mã:** `public/sound-bank.js` nạp và phát file; file nào chưa nạp kịp thì `beep()` cũ trong `app.js` phát tiếng tổng hợp thay vào. Kiểm bằng `tests/am-thanh.test.js`.
- **Hình vẽ lại bằng Google Flow:** 9 tranh kết B/C (`public/assets/ket2/`), atlas vật thể Màn 3 `m3-props2` (máy gây nhiễu 3 trạng thái, bảng điều khiển, đài phun nước, tượng, rào thép gai, toa xe điện), biểu tượng Lõi tinh khiết và Cầu chì (`public/item-art.js`). Kiểm bằng `tests/hinh-ve-lai-12.test.js`.

## Kiểm tra và giới hạn

`npm test`: luật chốt màn 1 (`tests/stage1-run.test.js`), trùm cổng (`tests/boss.test.js`), lõi và thẻ (`tests/perks.test.js`), đi phố (`tests/street.test.js`), găng và vật phẩm (`tests/inventory.test.js`), kích thước map, barie chặn kín và đường đi qua đủ ba chốt (`tests/city-map.test.js`), luật chiến đấu, nhận cử chỉ, chống đấm lặp và mất dấu; còn giữ kiểm tra Pose/retarget cũ để tham khảo. Mã đang chạy dùng `public/hand-input.js`, không dùng PoseInput. API hiện hành: `/api/hands`.

Đã chạy mô hình thật trên ảnh mẫu Google `woman_hands.jpg`: nhận hai bàn tay, mỗi tay 21 khớp. Luồng trình duyệt dùng video lặp ảnh mẫu để kiểm camera → Python → khớp tay; thay dữ liệu khớp tổng hợp để kiểm đấm/đỡ/né, mất dấu, tiếp tục và tắt camera. Đây không phải chơi thử webcam với người thật. Độ nhạy nắm/chữ V/ngón trỏ và độ trễ thực vẫn cần thử. `npm run check` kiểm cú pháp mọi file JS rồi chạy toàn bộ test.

## Thành phần và nguồn

- `server.py`: máy chủ 127.0.0.1 phục vụ trang; `/api/hands` là đường nhận diện dự phòng bằng Python, tối đa hai tay, 21 khớp/tay.
- `public/hand-tracker.js`: `WorkerHandTracker` (mặc định, gửi khung camera dạng ImageBitmap sang worker, mỗi lúc một khung, bận thì bỏ khung) và `BrowserHandTracker` (dự phòng, chạy ngay trên trang). Cả hai chạy trước một lần lúc nạp để GPU không khựng giữa trận.
- `public/hand-worker.js`: MediaPipe trong Web Worker. Worker tạo từ `blob:` nên chịu cùng CSP với trang (`connect-src 'self'` vẫn chặn số liệu gửi ra ngoài; đã thử fetch ra ngoài trong worker và bị chặn).
- `public/vendor/mediapipe/`: `@mediapipe/tasks-vision` 1.3.0 (Apache-2.0) tải từ npm, mã băm ghi trong `NGUON.txt`. Mô hình ở `models/`, `server.py` phục vụ dưới đường `/models/`.
- `public/hand-input.js`: cử chỉ, độ nắm (`gripOf`) và chống phát đòn lặp.
- `public/app.js`, `sprite-scene.js`, `game-core.js`: camera, giao diện, hoạt ảnh và luật đấu.
- Môi trường Python cho đường dự phòng: `pip install -r requirements.txt`.
- Model: `models/hand_landmarker.task`, chép từ bộ MediaPipe đã cài trên máy; không cần Internet khi chơi.
- Google model: https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
- Google sample: https://storage.googleapis.com/mediapipe-assets/woman_hands.jpg
- Tài liệu: https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Python
- Bản đồ và sprite gốc tạo bằng ImageGen, nằm ở `public/assets/`. Three.js chỉ còn trong mã và kiểm tra của bản dựng 3D cũ.
- Màn 1 (vẽ lại 09/12, mở rộng 10/12) dùng map mở 110×70 ô: bố cục và chốt ở `public/stage1-layout.js`, va chạm, chốt, đường đi và đèn ở `public/city-map.js`. Bốn khu: phố Stretford, sân vận động đổ nát (sân cỏ cháy, khán đài nguyên/sập, đèn pha), trại quân MU2026 (lều, tháp canh có đèn pha quét, xe tăng, rào thép gai, nền bùn vết xích) và quảng trường cổng thành. Đồ vật mới nằm trong atlas thứ hai `m1-props2.webp/json`, vân sân cỏ `m1-san-co.webp`, vân bùn `m1-bun-trai.webp`, tờ vết trại `m1-vet2.webp/json`. Nền là một tấm liền do `public/ground-painter.js` ghép lúc nạp từ vân vẽ tay `m1-dat*.webp`, `m1-da-lat.webp`, `m1-nhua.webp`, `m1-co.webp` và tờ vết `m1-vet.webp` (cháy, nứt, hố, gạch vụn). Đồ vật rời nằm trong atlas `m1-props.webp` + `m1-props.json` (đo sẵn chân hình thoi), gồm cả hình trạng thái cổng mở, cầu hạ, hầm mở. `m1-npc.webp` chứa lính MU2026 và dân thường chạy nền. `public/sprite-scene.js` vẽ lớp tối ban đêm, ánh lửa lập lòe, khói, tàn lửa, hiệu ứng đòn, tên và thanh máu, bản đồ nhỏ và bảng nhiệm vụ. Ronaldo đi qua ba chốt tới quảng trường trước cổng thành, rồi hạ bốn địch ở cổng. AN dẫn sang trạm năng lượng khi thắng.
- Ảnh màn 1 vẽ bằng Google Flow (Nano Banana, 0 credit). Công cụ tách nền magenta, làm liền mạch và đóng atlas nằm ở `../tai-lieu/do-hoa-man1/cong-cu/`. Ảnh trước/sau và số đo: `../tai-lieu/do-hoa-man1/truoc-sau.jpg`, `sau/do.json`. Atlas cũ `mu-urban-*.webp` còn trong thư mục nhưng không dùng nữa.
- `manchester-power-station.webp` là nền màn 2, đặt máy phát bên trái và chừa đường bắn từ bên phải. `manchester-central-square.webp` là nền màn 3, đặt máy gây nhiễu phía sau khu vực đấu boss. Hai tranh này nay làm nền cho các bảng mở màn của Màn 2 và Màn 3.
