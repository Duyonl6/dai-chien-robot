# Đại chiến Robot — Phòng tuyến cuối cùng

Game hành động 2.5D chạy trong trình duyệt, điều khiển robot bằng **cử chỉ bàn tay qua webcam** (nhận diện bằng MediaPipe Hand Landmarker) hoặc bằng bàn phím. Ba màn chơi liền nhau, lựa chọn ở mỗi màn dẫn tới một trong ba kết cục.

**Sinh viên thực hiện:** Tạ Đức Duy · Khoa Công nghệ thông tin · Đề tài số 19

![Chơi thử Màn 1: Ronaldo đánh binh khiên ở chốt Chester Road](tai-lieu/anh-chup/choi-thu.gif)

## Cốt truyện

Năm 2046, Manchester mất điện. Bộ chỉ huy robot MU2026 được trao quyền khẩn cấp rồi không chịu trả lại: chặn dân trong nơi trú ẩn, chiếm quảng trường, cắt khiên thành phố. Trợ lý AN đánh thức **Ronaldo**, mẫu robot cũ còn chạy bộ điều khiển độc lập, từng hỏng nặng vì giữ cổng cho dân sơ tán khi lệnh đóng cổng đã ban.

> “Giữ cổng mở. Bên ngoài vẫn còn người.”

| Màn | Nơi | Việc chính |
|---|---|---|
| 1 | Cổng thành phố | Phá ba chốt chặn trên đại lộ Chester, đi phố cứu dân, mở rương; ở cổng chọn **đón đội kỹ sư** hay **đưa đoàn dân ra ngoài**, rồi hạ TƯỚNG GÁC CỔNG. |
| 2 | Trạm năng lượng | Giữ máy phát qua bốn đợt: đỡ đạn pháo, gỡ mìn kẻ phá hoại, hạ XE PHÁO ĐIỆN TỪ; chọn cấp điện cho **bảng điều khiển** hay **tuyến sơ tán**. |
| 3 | Quảng trường trung tâm | Phá hàng rào rồi đánh KẺ PHÁ THÀNH ba pha; giữa trận chọn **giữ độc lập** hay **nối mạng MU2026**. |

Ba kết cục: **A** thành phố trở về, **B** cứu được người nhưng mất thành phố, **C** nối mạng. Chi tiết ở [`KICH_BAN_GAME_DAI_CHIEN_ROBOT.md`](KICH_BAN_GAME_DAI_CHIEN_ROBOT.md).

## Hình ảnh

| | |
|---|---|
| ![Màn hình chờ](tai-lieu/anh-chup/01-man-hinh-cho.jpg) | ![Màn 1: đi phố giữa các chốt](tai-lieu/anh-chup/02-man1-pho.jpg) |
| Màn hình chờ | Màn 1: đi phố giữa các chốt |
| ![Màn 1: trận ở chốt Chester Road](tai-lieu/anh-chup/03-man1-tran.jpg) | ![Chọn thẻ nâng cấp sau mỗi chốt](tai-lieu/anh-chup/06-chon-the.jpg) |
| Màn 1: trận ở chốt Chester Road | Chọn thẻ nâng cấp sau mỗi chốt |
| ![Màn 1: lựa chọn ở cổng thành](tai-lieu/anh-chup/04-man1-lua-chon-cong.jpg) | ![Màn 1: TƯỚNG GÁC CỔNG](tai-lieu/anh-chup/05-man1-trum.jpg) |
| Màn 1: lựa chọn ở cổng thành | Màn 1: TƯỚNG GÁC CỔNG |
| ![Màn 2: giữ máy phát](tai-lieu/anh-chup/07-man2-may-phat.jpg) | ![Màn 2: XE PHÁO ĐIỆN TỪ](tai-lieu/anh-chup/08-man2-xe-phao.jpg) |
| Màn 2: giữ máy phát | Màn 2: XE PHÁO ĐIỆN TỪ |
| ![Màn 3: KẺ PHÁ THÀNH](tai-lieu/anh-chup/09-man3-trum.jpg) | ![Màn 3: lựa chọn giữa trận](tai-lieu/anh-chup/10-man3-lua-chon.jpg) |
| Màn 3: KẺ PHÁ THÀNH | Màn 3: lựa chọn giữa trận |
| ![Cảnh kết A](tai-lieu/anh-chup/11-ket-cuc.jpg) | ![Bảng kết quả chiến dịch](tai-lieu/anh-chup/12-ket-qua.jpg) |
| Cảnh kết A | Bảng kết quả chiến dịch |

## Cách chạy

Cần **Python 3** và **Chrome** (hoặc Edge). Không cần Internet, không cần cài thư viện Python: nhận diện tay chạy ngay trong trình duyệt.

- **macOS:** nhấp đúp `Chay_Game.command`.
- **Windows:** nhấp đúp `Chay_Game.bat`.
- **Dòng lệnh:**

  ```sh
  cd demo
  python3 server.py --open
  ```

Trình duyệt tự mở http://127.0.0.1:8865 (cổng bận thì máy chủ thử 8866, 8867…). Giữ cửa sổ dòng lệnh mở khi chơi, Ctrl+C để dừng. Ở màn hình chờ nhấn phím bất kỳ → **Bắt đầu** → **Chơi bằng cử chỉ tay** (cho phép camera) hoặc **Thử bằng bàn phím**.

## Điều khiển

| Hành động | Cử chỉ tay | Bàn phím |
|---|---|---|
| Đi (ngoài phố) | Chỉ ngón trỏ trái theo hướng muốn đi, xòe tay trái để dừng | W A S D |
| Đấm | Nắm tay phải (robot tự đổi tay mỗi cú) | J / K |
| Đỡ | Xòe tay | Space |
| Cúi né | Tay trái giơ chữ V | C hoặc ↓ |
| Lướt | Chỉ ngón trỏ trái ngang sang trái/phải | ← / → |
| Đấm nạp lực | Giữ nắm tay phải 1 giây rồi xòe ra | Giữ L rồi thả |
| Sóng xung kích | Tay phải giơ ba ngón, gập hẳn ngón út | F |
| Dùng đồ ở ô nhanh | Giữ ngón trỏ phải 1 giây | Q |
| Tạm dừng | Rút tay khỏi khung hình | Esc |

Có thể ngồi chơi, chỉ cần thấy rõ hai bàn tay. Ảnh camera xử lý trong bộ nhớ trên máy, không ghi lại hay gửi đi đâu.

Màn hình chờ có **Luyện cử chỉ tay** (bãi tập 7 bước) và **Cài đặt** (âm lượng, độ nhạy đấm, độ khó, thuận tay trái). Tiến độ tự lưu trong trình duyệt, vào lại bấm **Chơi tiếp**.

## Kiểm thử

```sh
cd demo
npm run check   # kiểm cú pháp mọi file JS rồi chạy toàn bộ test (370 test)
npm test        # chỉ chạy test
```

Cần Node.js 18 trở lên. Test bao quát luật chiến đấu, ba trùm, lõi và thẻ, đi phố, găng và vật phẩm, bản đồ và va chạm, nhận cử chỉ, lưu tiến độ, Màn 2, Màn 3, kết cục, hình và âm thanh.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| `demo/server.py` | Máy chủ cục bộ (chỉ 127.0.0.1) phục vụ game |
| `demo/public/` | Mã game: `app.js` ghép giao diện, `game-core.js` luật trận, `sprite-scene.js` vẽ cảnh, `hand-*.js` nhận diện tay, `stage1-*`, `stage2-*`, `stage3-*`, `campaign-*` ba màn và kết cục |
| `demo/public/assets/` | Hình, atlas, âm thanh |
| `demo/tests/` | Test (`node --test`) |
| `demo/README.md` | Tài liệu kỹ thuật: luật từng màn, đồ họa, giới hạn |
| `KICH_BAN_GAME_DAI_CHIEN_ROBOT.md` | Kịch bản và thiết kế game |
| `tai-lieu/` | Kịch bản cũ, công cụ xử lý ảnh/âm thanh, ảnh chụp |

## Công nghệ và nguồn tài nguyên

- JavaScript (ES module) + Canvas 2D, không dùng engine. Máy chủ Python chuẩn (`http.server`).
- Nhận diện tay: [MediaPipe Tasks Vision](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker) 1.3.0 (Apache-2.0), chạy trong Web Worker, mô hình `hand_landmarker.task` đi kèm.
- Hình vẽ bằng Google Flow (Nano Banana), tách nền và đóng atlas bằng công cụ trong `tai-lieu/do-hoa-man1/cong-cu/`.
- Tiếng hiệu ứng: [Kenney](https://kenney.nl) (CC0), giấy phép ở `demo/public/assets/am-thanh/`. Nhạc nền tự soạn bằng mã (`tai-lieu/hoan-thien-12/am_thanh.py`).
- Phông chữ Fraunces và Barlow Condensed (SIL Open Font License), cắt gọn giữ chữ tiếng Việt.

## Giới hạn

- Nhận diện tay đã kiểm bằng ảnh mẫu và dữ liệu khớp tay tổng hợp; độ nhạy với từng người, ánh sáng và webcam khác nhau cần chỉnh thêm trong Cài đặt.
- Game cần trình duyệt hỗ trợ WebGL/WebAssembly (Chrome, Edge bản mới).
