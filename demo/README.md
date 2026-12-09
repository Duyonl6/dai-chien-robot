# Đại chiến Robot — Demo 2D màn 1

Bản v0.5 dựng phố Manchester United theo từng ô nền và sprite 2D trên Canvas trong Chrome. Robot Ronaldo bảo vệ thành phố Manchester United trước quân MU2026. Nhận cử chỉ chạy cục bộ bằng Python/MediaPipe Hand Landmarker. Màn 2 và 3 mới có thiết kế.

## Mở demo

Nhấp đúp `Mo_Demo.command`. Chrome mở http://127.0.0.1:8865. Giữ Terminal đang chạy; Ctrl+C để dừng máy chủ.

Hoặc chạy:

```sh
cd /Users/taducduy/Documents/DaiChienRobot/demo
/Users/taducduy/Documents/MediaPipe/.venv/bin/python server.py
```

## Chơi bằng bàn tay

1. Chọn **Chơi bằng cử chỉ tay**, cho phép camera.
2. Đưa một hoặc hai bàn tay vào khung, đủ sáng và thấy hết các ngón. Có thể ngồi; không cần đứng lùi hoặc thấy chân.
3. Bấm **Sẵn sàng → Đi tới khu phố**. Dùng WASD, phím mũi tên hoặc nhấp lên mặt đường để đi. Nút **Đến cổng** cho Ronaldo tự bám đường tới điểm giao tranh.
4. Trận bắt đầu khi tới cổng. Giơ một ngón trỏ (co ba ngón còn lại) để sẵn sàng đánh.

| Cử chỉ | Hành động |
|---|---|
| Giơ một ngón trỏ | Chờ, bỏ đỡ/né; dùng sau khi vào trận/tiếp tục |
| Nắm tay | Một cú đấm; nửa trái/phải ảnh camera phản chiếu chọn tay robot tương ứng |
| Xòe tay, duỗi bốn ngón | Đỡ đòn |
| Giữ chữ V bằng ngón trỏ và giữa tại chỗ | Cúi né |
| Giữ chữ V và đưa tay nhanh sang trái hoặc phải | Lướt theo hướng nhìn trong khung camera |
| Giơ ngón trỏ, giữa và áp út, co ngón út | Tung sóng xung kích khi địch vào tầm |

Giữ cử chỉ ổn định ít nhất 120 ms. Mở tay hoặc giơ một ngón rồi nắm lại để đấm tiếp. Để ra combo bằng một tay, đấm ở một nửa khung hình, đưa tay sang nửa kia, giơ một ngón rồi nắm lại để đấm bằng tay robot bên kia. Khi dùng hai tay, ưu tiên lướt → cúi → đỡ → sóng xung kích → đấm.

Mất dấu tay hơn 0,8 giây thì game tạm dừng. Đưa tay vào khung → Tiếp tục → giơ một ngón trỏ để chơi lại. Rời trang cũng tạm dừng. **Tắt camera** giải phóng camera. Ảnh được xử lý trong RAM trên máy, không ghi lại hoặc gửi tới dịch vụ bên ngoài.

## Luật màn 1

Hạ 4 địch lần lượt; robot 100 máu, mỗi địch 40 máu. Đấm thường 10 sát thương. Đỡ thường mất 5 máu, không đỡ mất 10; né đúng không mất máu. Bắt đầu xòe tay trong 0,6 giây trước khi đòn tới: đỡ hoàn hảo, không mất máu và nạp cú đấm ×2 trong 3 giây. Giữ xòe không liên tục tạo thưởng. Có thắng/thua, chơi lại và tạm dừng.

- **Combo đổi tay** xảy ra khi hai cú đấm bằng tay khác nhau cùng trúng một địch trong khoảng 1,6 giây. Địch khựng lại khoảng 0,45 giây.
- **Lướt ngang** tránh đòn trong lúc robot dịch sang bên. Có thể lướt lại sau 1,8 giây.
- **Sóng xung kích** ngắt đòn và đẩy lùi địch ở gần. Có thể dùng lại sau 5 giây. Đổi sang cử chỉ khác trước khi giơ ba ngón lần nữa.

Ngoài trận, dùng WASD, mũi tên hoặc nhấp lên map. Trong trận, dùng J/K để đấm trái/phải, Space để đỡ, S hoặc ↓ để cúi, ←/→ để lướt, F để tung sóng xung kích. Esc tạm dừng hoặc tiếp tục, R chơi lại ở màn kết quả.

## Kiểm tra và giới hạn

`npm test`: luật chiến đấu, nhận cử chỉ, chống đấm lặp và mất dấu; còn giữ kiểm tra Pose/retarget cũ để tham khảo. Mã đang chạy dùng `public/hand-input.js`, không dùng PoseInput. API hiện hành: `/api/hands`.

Đã chạy mô hình thật trên ảnh mẫu Google `woman_hands.jpg`: nhận hai bàn tay, mỗi tay 21 khớp. Luồng trình duyệt dùng video lặp ảnh mẫu để kiểm camera → Python → khớp tay; thay dữ liệu khớp tổng hợp để kiểm đấm/đỡ/né, mất dấu, tiếp tục và tắt camera. Đây không phải chơi thử webcam với người thật. Độ nhạy nắm/chữ V/ngón trỏ và độ trễ thực vẫn cần thử. Báo cáo mới: `output/verification-hands.json`; `output/verification.json` là báo cáo Pose lịch sử ngày 02/12.

## Thành phần và nguồn

- `server.py`: máy chủ 127.0.0.1, Hand Landmarker nhận tối đa hai tay, 21 khớp/tay.
- `public/hand-input.js`: cử chỉ và chống phát đòn lặp.
- `public/app.js`, `sprite-scene.js`, `game-core.js`: camera, giao diện, hoạt ảnh và luật đấu.
- Môi trường Python: `/Users/taducduy/Documents/MediaPipe/.venv/`.
- Model: `models/hand_landmarker.task`, chép từ bộ MediaPipe đã cài trên máy; không cần Internet khi chơi.
- Google model: https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
- Google sample: https://storage.googleapis.com/mediapipe-assets/woman_hands.jpg
- Tài liệu: https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Python
- Bản đồ và sprite gốc tạo bằng ImageGen, nằm ở `public/assets/`. Three.js chỉ còn trong mã và kiểm tra của bản dựng 3D cũ.
- Màn 1 (vẽ lại 09/12) dùng map mở 76×48 ô trong `public/city-map.js`. Nền là một tấm liền do `public/ground-painter.js` ghép lúc nạp từ vân vẽ tay `m1-dat*.webp`, `m1-da-lat.webp`, `m1-nhua.webp`, `m1-co.webp` và tờ vết `m1-vet.webp` (cháy, nứt, hố, gạch vụn). Đồ vật rời nằm trong atlas `m1-props.webp` + `m1-props.json` (đo sẵn chân hình thoi), gồm cả hình trạng thái cổng mở, cầu hạ, hầm mở. `m1-npc.webp` chứa lính MU2026 và dân thường chạy nền. `public/sprite-scene.js` vẽ lớp tối ban đêm, ánh lửa lập lòe, khói, tàn lửa, hiệu ứng đòn, tên và thanh máu, bản đồ nhỏ và bảng nhiệm vụ. Ronaldo đi qua đại lộ tới quảng trường trước cổng thành, rồi hạ bốn địch. AN dẫn sang trạm năng lượng khi thắng.
- Ảnh màn 1 vẽ bằng Google Flow (Nano Banana, 0 credit). Công cụ tách nền magenta, làm liền mạch và đóng atlas nằm ở `../tai-lieu/do-hoa-man1/cong-cu/`. Ảnh trước/sau và số đo: `../tai-lieu/do-hoa-man1/truoc-sau.jpg`, `sau/do.json`. Atlas cũ `mu-urban-*.webp` còn trong thư mục nhưng không dùng nữa.
- `manchester-power-station.webp` là nền màn 2, đặt máy phát bên trái và chừa đường bắn từ bên phải. `manchester-central-square.webp` là nền màn 3, đặt máy gây nhiễu phía sau khu vực đấu boss. Hai nền này chưa nối vào luồng chơi.
