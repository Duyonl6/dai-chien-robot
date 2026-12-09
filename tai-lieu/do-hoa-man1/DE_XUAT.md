# Đề xuất đồ họa màn 1 — phong cách nhập vai 2.5D vẽ tay (bản chờ duyệt)

Ngày 09/12/2026. Chưa bấm vẽ ảnh nào. Chưa sửa code game.

## 1. Số đo: mẫu và bản hiện tại

Đo trên khung game rộng 800 px bằng `measure.py` (cùng thư mục). Bảng so sánh: `bang-so-sanh-truoc.png`. Ảnh chụp 5 cảnh bản hiện tại nằm trong `truoc/`.

| Chỉ số | Mẫu | Hiện tại (trung bình 5 cảnh) | Đích bản mới |
|---|---|---|---|
| Vùng phẳng một màu (ô 8×8, lệch chuẩn < 5) | 2% | 52% | ≤ 8% |
| Độ bão hòa trung bình | 49% | 31% | 42–52% |
| Độ sáng trung bình (xám) | 94 | 70 | 82–96 |
| Giữa màn / mép | 1,33 | 1,24 | 1,30–1,40 |
| Mật độ cạnh (Canny 85/170) | 15% | 9% | 12–17% |
| Điểm ảnh cam lửa | 8,8% | 0,4% | 4–9% |
| Màu chủ đạo | #695939 61% + #3e3622 21% (vàng đất / ô liu), cam #b35e30 + #dca35c 11% | #494127 + xám nhựa đường #3c3935 31% | vàng đất / ô liu ≥ 60%, không còn mảng xám nhựa đường |

Đã chỉnh ngưỡng đo để ra đúng số đo cũ của ảnh mẫu (2% / 48% / 94 / 1,33 / 15%). FPS bản hiện tại: 60 khung/giây khi đi và khi đánh (Chrome headless, cửa sổ 1440×900).

Lưu ý: đêm mất điện nhưng mặt đất vẫn phải sáng khoảng 90, vì mẫu sáng 94. Cách đạt: nền vàng đất ấm, ánh lửa lan rộng, chỉ tối hẳn ở mép (vignette), không phủ màu đen lên cả màn.

## 2. Hướng hình

- **Thể loại:** game nhập vai 2.5D đầu những năm 2000, hình vẽ tay dày chi tiết, nhìn chéo 2:1 (đúng lưới ô 96×48 của code). Chỉ lấy cách vẽ chung: mặt đất có vân, đồ vật dày, ánh lửa ấm, chữ tên và thanh máu nổi trên đầu. Không dùng kiến trúc, trang phục, chữ Hán, khung giao diện hay nhân vật của game nào có thật.
- **Bối cảnh giữ đúng kịch bản mục 2 và 4:** Manchester United năm 2046, đêm mất điện. Nhà gạch đỏ kiểu dãy phố Anh, mái đá đen, đại lộ, ngã tư, cổng thành gạch có cửa thép, cầu hàng (đội kỹ sư) và cửa hầm sơ tán. Quân MU2026 vây thành: xe thiết giáp, bao cát, trụ còi đỏ.
- **Ánh sáng:** không có đèn điện. Sáng từ xe cháy, thùng phuy lửa, chậu lửa, đèn dầu treo trên cột. Hướng sáng chính chung cho mọi món: trăng mờ từ trên trái, bóng đổ xuống dưới phải (khớp lớp bóng NW→SE trong code), cộng viền cam từ lửa gần.
- **Bảng màu:** vàng đất #74603f, ô liu #5c4f2f là chủ đạo; gạch đỏ sẫm #7a3a26; cam lửa #d07c3f, vàng lửa #e8b060; điểm xanh ngọc chỉ cho đồ của AN và cửa hầm khi được chọn.

## 3. Danh sách ảnh cần vẽ (Flow, Nano Banana 2.1)

Mọi ảnh đồ vật: nhìn chéo 2:1, cùng hướng sáng, nền hồng tím phẳng #ff00ff để tách nền bằng máy, không chữ, không logo.

**Đợt 0 — dựng thử (2 ảnh, 16:9).** Hai biến thể cùng cảnh ngã tư trước cổng thành: (a) lửa nhiều, khói dày; (b) lửa ít hơn, đèn dầu nhiều hơn. Duy chọn một bản làm chuẩn cho đợt 1. Prompt ở mục 5.

**Đợt 1 — bộ chính (19 ảnh).**

| Nhóm | Số ảnh | Nội dung | Thay cho |
|---|---|---|---|
| Mặt đất | 4 (1:1) | nhựa đường nứt phủ bụi đất; vỉa hè đá lát mòn; đất nện lẫn gạch vụn; cỏ khô ô liu cháy xém. Nhìn thẳng từ trên, lặp liền mép | `mu-urban-ground.webp` |
| Vết trên nền | 2 (1:1) | tờ 1: vết nứt, vệt cháy đen, hố nhỏ, vũng nước; tờ 2: đống gạch vụn, giấy, kính vỡ, mảnh tôn. Rải ngẫu nhiên trên ô | mới |
| Nhà | 3 (1:1) | nhà gạch đỏ dãy phố, tòa góc 3 tầng, xưởng gạch dài. Cửa sổ ván bịt hoặc le lói đèn dầu, mái sứt | 3 ô nhà trong 2 atlas |
| Cổng | 2 (1:1) | cổng thành 2 tháp gạch + cửa thép; đoạn tường thành gạch | `gate`, `wall` |
| Xe | 1 (gộp 3) | xe con cháy, xe buýt hai tầng lật cháy, xe thiết giáp MU2026 | `armoredVan` + mới |
| Chướng ngại | 1 (gộp 6) | bao cát, khối bê tông, thùng phuy lửa, chồng lốp, hòm gỗ, rào thép gai | `barrier` + mới |
| Đèn | 1 (gộp 4) | cột đèn dầu treo, cột đèn điện tắt, trụ còi MU2026, chậu lửa | `lamp`, `alarm` |
| Cây | 1 (gộp 3) | cây trụi cành, cây cháy đen, cây lá vàng úa | `tree` |
| Địa điểm cốt truyện | 1 (gộp 2) | cầu hàng đội kỹ sư, cửa hầm sơ tán bê tông | `cargoDock`, `tunnelHatch` |
| Người chạy nền | 2 (gộp 6/ảnh) | lính MU2026 giáp cam 6 tư thế; người dân áo khoác 6 tư thế (nam, nữ, mang túi). Không đánh được | mới |
| Hiệu ứng | 1 (nền đen) | 4 ngọn lửa, 3 tia sét, 1 vòng sóng, 2 cụm khói, 1 chùm tia lửa | dùng làm hạt cho hiệu ứng vẽ bằng code |

**Tổng:** 2 + 19 = 21 ảnh. Dự phòng vẽ lại tối đa 6 ảnh (chỉ khi lệch góc nhìn hoặc tách nền hỏng). Trần cả việc: **27 ảnh**.

**Credit:** Nano Banana 2.1 trong Flow hiện báo **0 credit**/ảnh; MCP chỉ gửi khi giao diện báo 0 credit (`max_credit_spend = 0`). Ước tính tổng: **0 credit**. Nếu Flow đổi giá, MCP tự dừng, không tốn credit.

**Nhịp vẽ (luật Flow MCP):** mỗi lô một ảnh, cách nhau ≥ 60 giây (trên mức 45 giây của MCP), tối đa 25 ảnh/giờ. Đợt 0 mất khoảng 3 phút. Đợt 1 mất khoảng 25–30 phút. Nếu Google báo "hoạt động bất thường" thì dừng hẳn, chờ hết khóa nghỉ, không đổi project, không làm stealth. Flow hiện không bị khóa nghỉ, 0 ảnh trong giờ qua.

## 4. Phần làm bằng code (không vẽ AI)

- **(a) Bản đồ:** ô nền lấy từ 4 texture mới, đổi chỗ cắt theo vị trí ô để không lặp; rải vết nứt, gạch vụn, vệt cháy theo băm ô; vùng sáng lửa nhấp nháy (2 tần số, lệch pha); lớp tối dần ra mép; khói bụi là hạt bay chậm. Thêm xe cháy, bao cát, thùng lửa dọc đại lộ và trước cổng.
- **(b) Hiệu ứng đánh:** lửa bùng ở điểm trúng, tia sét gấp khúc cho đấm nạp lực, vòng sóng sáng rực cho sóng xung kích, số sát thương bay lên rồi mờ (vàng, viền nâu đậm; nạp lực to hơn, màu cam).
- **(c) Giao diện:** tên và thanh máu nổi trên đầu (đã có, đổi sang kiểu chữ nhỏ viền đen, thanh đỏ/xanh), khung nhiệm vụ góc phải (mục tiêu màn 1, số địch đã hạ), bản đồ nhỏ góc trên phải vẽ từ dữ liệu ô (đường, nhà, cổng, chấm Ronaldo/địch). Chữ tiếng Việt, không chép khung của game nào.
- **(d) Phố đông:** 6–10 lính MU2026 và người dân chạy qua trên đường đi bộ (đi theo tuyến cố định, đổi ảnh tư thế 6 khung/giây, nhún nhẹ); không có va chạm, không đánh được. Nhân vật nhỏ lại khoảng 0,7 lần, camera lùi khoảng 0,8 lần để thấy rộng hơn (mẫu: nhân vật cao khoảng 10% chiều cao khung, bản hiện tại khoảng 14%).
- **Giữ nguyên:** sprite Ronaldo và binh xung kích (không thuộc phạm vi "nền và đồ vật"), chỉ thu nhỏ và hòa màu nhẹ cho hợp ánh lửa. Luật chơi, điều khiển, 38 test không đổi. Không đụng các thay đổi chưa commit từ sau `b1e8bbd`.

## 5. Prompt dựng thử (đợt 0)

> Hand-painted 2.5D isometric RPG game scene in the style of early-2000s PC online role-playing games: pre-rendered painterly look, dense hand-painted detail, 2:1 dimetric camera looking down at about 30 degrees, no perspective distortion. Setting: Manchester, England, in the year 2046, at night during a total blackout. A wide boulevard crossroads lined with Victorian red-brick terraced houses with dark slate roofs, boarded windows, some windows glowing faintly from oil lamps. At the right, a fortified red-brick city gate with two square towers and heavy riveted steel doors, sandbag barricades and an armoured van with orange markings in front of it. No electric light at all: the only light comes from burning car wrecks, oil drums on fire and hanging oil lanterns, making warm orange pools of light on the ground, with drifting smoke and dust. Ground: cracked asphalt and worn cobblestones covered in ochre dust, rubble, scorch marks and debris — no clean or flat surfaces. Small figures: a silver-green humanoid robot fighting an orange-armoured soldier robot near the gate, a few civilians in coats running away. Colour palette: dominant muted ochre and olive browns (#74603f, #5c4f2f), dark brick red, accents of fire orange (#d07c3f) and flame yellow; edges of the image fall off into darkness. No user interface, no text, no logos, no Asian architecture.

Biến thể (b) thay câu nguồn sáng bằng: "fewer fires — two burning oil drums and one burning car — and many hanging oil lanterns on iron posts along the sidewalks".

## 6. Cần Duy chốt

1. Duyệt danh sách trên (trần 27 ảnh, 0 credit) và cho vẽ 2 ảnh dựng thử đợt 0.
2. Sau khi xem ảnh dựng thử, chọn (a) hoặc (b) hoặc góp ý, rồi mới vẽ đợt 1.
