# Đại chiến Robot — Demo 2D màn 1

Bản v0.6 thêm màn hình chờ, lưu tiến độ, chấm sao, thành tích, cài đặt và bài luyện cử chỉ tay (xem mục dưới). Bản v0.5 dựng phố Manchester United theo từng ô nền và sprite 2D trên Canvas trong Chrome. Robot Ronaldo bảo vệ thành phố Manchester United trước quân MU2026. Nhận cử chỉ chạy ngay trong trình duyệt bằng MediaPipe Tasks Vision (WebAssembly, GPU), khoảng 30 khung/giây; nếu trình duyệt không nạp được thì tự chuyển sang server Python/MediaPipe cục bộ. Màn 2 và 3 mới có thiết kế.

## Mở demo

Nhấp đúp `Mo_Demo.command`. Chrome mở http://127.0.0.1:8865. Giữ Terminal đang chạy; Ctrl+C để dừng máy chủ.

Hoặc chạy:

```sh
cd /Users/taducduy/Documents/DaiChienRobot/demo
/Users/taducduy/Documents/MediaPipe/.venv/bin/python server.py
```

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
- **Thành tích**: 10 thành tích (chốt đầu tiên, không trầy xước, hạ địch bằng đấm nạp lực, 10 lần đỡ hoàn hảo, 20 combo, hai lựa chọn ở cổng, phá vòng vây, 3 sao cả màn, xong bài luyện). Mở được thì hiện thông báo trên cùng.
- **Luyện cử chỉ tay**: bãi tập 7 bước (đi, đỡ, cúi, đấm ×3, nạp lực, xung kích, lướt) với hình nộm để đấm thử; làm đúng thì tự qua bước. Chơi bằng bàn phím thì bước hiện phím tương ứng.
- **Cài đặt**: âm lượng nhạc nền và hiệu ứng; độ nhạy cú đấm (thay `GRIP_SWING`, 0,2–0,4); độ khó Dễ/Thường/Khó (máu địch 30/40/50, sát thương, thời gian vung đòn 1,5/1,2/0,95 giây; Thường = số cũ); ẩn/hiện hình camera; thuận tay trái (đổi vai hai tay).

Dữ liệu lưu trong `localStorage` của trình duyệt (khoá `dcr_save_v1`), chỉ trên máy này. Mã: `progress.js` (lưu, sao, thành tích), `title-screen.js`, `training.js`, `ambience.js`.

## Luật màn 1

Bản mở rộng 10/12 (kịch bản v1.9): map 110×70 ô, bốn trận nối nhau, tổng **11 địch**, vẫn đánh từng tên một.

| Trận | Chỗ | Số địch |
|---|---|---|
| Chốt 1 · Trạm kiểm soát Chester Road | cuối phố Stretford | 2 |
| Chốt 2 · Cổng tây trại quân | sau sân vận động đổ nát | 2 |
| Chốt 3 · Phòng tuyến trong trại | giữa trại quân MU2026 | 3 |
| Cổng thành MU | quảng trường cổng | 4, chọn cầu hàng / đường hầm sau binh thứ 2 |

Mỗi chốt có barie chắn ngang cả map; phá chốt thì barie mở, hồi 20 máu (tối đa 100), đi tiếp tự do. Máu mang qua các trận. Thua ở chốt nào thì **Thử lại chốt** đánh lại đúng trận đó với máu lúc vào trận, tối thiểu 50; chốt đã phá giữ nguyên. Bộ đếm trên cùng tính số địch đã hạ trên 11. Thứ tự trận và luật nằm trong `public/stage1-run.js`, vị trí chốt và đồ vật trong `public/stage1-layout.js`.

Trong từng trận: robot 100 máu (đầu màn), mỗi địch 40 máu. Đấm thường 10 sát thương. Đỡ thường mất 5 máu, không đỡ mất 10; né đúng không mất máu. Bắt đầu xòe tay trong 0,78 giây (bàn phím 0,6 giây) trước khi đòn tới: đỡ hoàn hảo, không mất máu và nạp cú đấm ×2 trong 3 giây. Giữ xòe không liên tục tạo thưởng. Có thắng/thua, chơi lại và tạm dừng.

- **Combo đổi tay** xảy ra khi hai cú đấm bằng tay khác nhau cùng trúng một địch trong khoảng 1,6 giây. Địch khựng lại khoảng 0,45 giây.
- **Lướt ngang** tránh đòn trong lúc robot dịch sang bên. Có thể lướt lại sau 1,8 giây.
- **Đấm nạp lực** gây 20 sát thương, hồi 4 giây; ngoài tầm thì không tốn lượt hồi và không tiêu thưởng phản kích.
- **Sóng xung kích** ngắt đòn và đẩy lùi địch ở gần. Có thể dùng lại sau 5 giây. Đổi sang cử chỉ khác trước khi giơ ba ngón lần nữa.

Ngoài trận, dùng WASD, mũi tên hoặc nhấp lên map. Trong trận, dùng J/K để đấm trái/phải, Space để đỡ, S hoặc ↓ để cúi, ←/→ để lướt, giữ L 1 giây rồi thả để đấm nạp lực, F để tung sóng xung kích. Esc tạm dừng hoặc tiếp tục, R chơi lại ở màn kết quả.

## Kiểm tra và giới hạn

`npm test`: luật chốt màn 1 (`tests/stage1-run.test.js`), kích thước map, barie chặn kín và đường đi qua đủ ba chốt (`tests/city-map.test.js`), luật chiến đấu, nhận cử chỉ, chống đấm lặp và mất dấu; còn giữ kiểm tra Pose/retarget cũ để tham khảo. Mã đang chạy dùng `public/hand-input.js`, không dùng PoseInput. API hiện hành: `/api/hands`.

Đã chạy mô hình thật trên ảnh mẫu Google `woman_hands.jpg`: nhận hai bàn tay, mỗi tay 21 khớp. Luồng trình duyệt dùng video lặp ảnh mẫu để kiểm camera → Python → khớp tay; thay dữ liệu khớp tổng hợp để kiểm đấm/đỡ/né, mất dấu, tiếp tục và tắt camera. Đây không phải chơi thử webcam với người thật. Độ nhạy nắm/chữ V/ngón trỏ và độ trễ thực vẫn cần thử. Báo cáo mới: `output/verification-hands.json`; `output/verification.json` là báo cáo Pose lịch sử ngày 02/12.

## Thành phần và nguồn

- `server.py`: máy chủ 127.0.0.1 phục vụ trang; `/api/hands` là đường nhận diện dự phòng bằng Python, tối đa hai tay, 21 khớp/tay.
- `public/hand-tracker.js`: `WorkerHandTracker` (mặc định, gửi khung camera dạng ImageBitmap sang worker, mỗi lúc một khung, bận thì bỏ khung) và `BrowserHandTracker` (dự phòng, chạy ngay trên trang). Cả hai chạy trước một lần lúc nạp để GPU không khựng giữa trận.
- `public/hand-worker.js`: MediaPipe trong Web Worker. Worker tạo từ `blob:` nên chịu cùng CSP với trang (`connect-src 'self'` vẫn chặn số liệu gửi ra ngoài; đã thử fetch ra ngoài trong worker và bị chặn).
- `public/vendor/mediapipe/`: `@mediapipe/tasks-vision` 1.3.0 (Apache-2.0) tải từ npm, mã băm ghi trong `NGUON.txt`. `public/models` là liên kết tới `models/`.
- `public/hand-input.js`: cử chỉ, độ nắm (`gripOf`) và chống phát đòn lặp.
- `public/app.js`, `sprite-scene.js`, `game-core.js`: camera, giao diện, hoạt ảnh và luật đấu.
- Môi trường Python: `/Users/taducduy/Documents/MediaPipe/.venv/`.
- Model: `models/hand_landmarker.task`, chép từ bộ MediaPipe đã cài trên máy; không cần Internet khi chơi.
- Google model: https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
- Google sample: https://storage.googleapis.com/mediapipe-assets/woman_hands.jpg
- Tài liệu: https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Python
- Bản đồ và sprite gốc tạo bằng ImageGen, nằm ở `public/assets/`. Three.js chỉ còn trong mã và kiểm tra của bản dựng 3D cũ.
- Màn 1 (vẽ lại 09/12, mở rộng 10/12) dùng map mở 110×70 ô: bố cục và chốt ở `public/stage1-layout.js`, va chạm, chốt, đường đi và đèn ở `public/city-map.js`. Bốn khu: phố Stretford, sân vận động đổ nát (sân cỏ cháy, khán đài nguyên/sập, đèn pha), trại quân MU2026 (lều, tháp canh có đèn pha quét, xe tăng, rào thép gai, nền bùn vết xích) và quảng trường cổng thành. Đồ vật mới nằm trong atlas thứ hai `m1-props2.webp/json`, vân sân cỏ `m1-san-co.webp`, vân bùn `m1-bun-trai.webp`, tờ vết trại `m1-vet2.webp/json`. Nền là một tấm liền do `public/ground-painter.js` ghép lúc nạp từ vân vẽ tay `m1-dat*.webp`, `m1-da-lat.webp`, `m1-nhua.webp`, `m1-co.webp` và tờ vết `m1-vet.webp` (cháy, nứt, hố, gạch vụn). Đồ vật rời nằm trong atlas `m1-props.webp` + `m1-props.json` (đo sẵn chân hình thoi), gồm cả hình trạng thái cổng mở, cầu hạ, hầm mở. `m1-npc.webp` chứa lính MU2026 và dân thường chạy nền. `public/sprite-scene.js` vẽ lớp tối ban đêm, ánh lửa lập lòe, khói, tàn lửa, hiệu ứng đòn, tên và thanh máu, bản đồ nhỏ và bảng nhiệm vụ. Ronaldo đi qua ba chốt tới quảng trường trước cổng thành, rồi hạ bốn địch ở cổng. AN dẫn sang trạm năng lượng khi thắng.
- Ảnh màn 1 vẽ bằng Google Flow (Nano Banana, 0 credit). Công cụ tách nền magenta, làm liền mạch và đóng atlas nằm ở `../tai-lieu/do-hoa-man1/cong-cu/`. Ảnh trước/sau và số đo: `../tai-lieu/do-hoa-man1/truoc-sau.jpg`, `sau/do.json`. Atlas cũ `mu-urban-*.webp` còn trong thư mục nhưng không dùng nữa.
- `manchester-power-station.webp` là nền màn 2, đặt máy phát bên trái và chừa đường bắn từ bên phải. `manchester-central-square.webp` là nền màn 3, đặt máy gây nhiễu phía sau khu vực đấu boss. Hai nền này chưa nối vào luồng chơi.
