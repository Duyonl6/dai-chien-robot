# Đề xuất mở rộng màn 1 (chờ Duy duyệt)

Ngày 10/12/2026. Chưa vẽ ảnh nào, chưa sửa code game. Ảnh phác bố cục: `bo-cuc-map-moi.png` (cùng thư mục; vẽ lại bằng `phac_bo_cuc.py`).

## 1. Bố cục map mới: 110×70 ô (cũ 76×48, rộng gấp ~2,1 lần)

Đi từ tây sang đông theo đại lộ Chester, qua 4 khu. Mỗi khu có 2 lối đi, các lối gặp lại ở barie của chốt kế tiếp. Ở mỗi chốt, một dãy nhà, rào thép gai hoặc bao cát chặn kín cả chiều ngang map, chỉ chừa khe ở barie, nên không đi vòng qua chốt được.

| Khu | Ô (x) | Nội dung | Rẽ nhánh |
|---|---|---|---|
| A · Phố Stretford | 3–27 | Nơi xuất phát. Dãy nhà gạch đỏ, 2 phố ngang, 2 phố dọc, vườn cỏ khô. Giữ cây và góc tường để thử che khuất | đi thẳng đại lộ, hoặc vòng qua phố Bắc |
| **Chốt 1** · Trạm kiểm soát Chester Road | 28–30 | Dãy nhà chặn ngang, có xe thiết giáp, bao cát, còi đỏ và barie trên đại lộ. **2 binh** | — |
| B · Sân vận động đổ nát | 31–58 | Sân vận động đỏ nằm phía bắc đại lộ. Khán đài bắc và tây còn nguyên, khán đài nam và đông đã sập. 4 cột đèn pha tắt, sân cỏ cháy còn vạch vôi mờ, ghế đỏ và dầm thép vương vãi. Phía nam đại lộ là dãy nhà và xe buýt cháy | đi đại lộ, hoặc chui khe khán đài nam, băng qua sân cỏ rồi ra ở khe khán đài đông |
| **Chốt 2** · Cổng tây trại quân | 59–61 | Hàng rào thép gai bao quanh trại, 2 tháp canh có đèn pha quét, barie. **2 binh** | — |
| C · Trại quân MU2026 | 62–90 | Nửa bắc là khu lều, nửa nam là bãi xe gồm xe tăng, xe thiết giáp, container và máy phát. Ở giữa trại có phòng tuyến thứ hai: rào thép gai, 2 xe tăng chắn và barie | đi qua khu lều, hoặc qua bãi xe tăng |
| **Chốt 3** · Phòng tuyến trong trại (chốt lớn) | 78–80 | Sau chốt là sân tập trung, kho đạn, tháp canh và đèn pha quét. **3 binh** | — |
| D · Cổng thành | 91–104 | Quảng trường đá lát trước cổng (như bản hiện tại), cầu hàng ở phía bắc, hầm sơ tán ở phía nam, tường thành và cổng ở x 104. **Trận cổng: 4 binh** | — |

Thời gian ước tính: đi bộ thuần khoảng 20–30 giây (100–150 ô với tốc độ 7,4 ô/giây). Cộng 3 trận chốt (7 địch, mỗi tên 8–12 giây), từ đầu tới cổng mất khoảng **1,5–2 phút**. Nếu Duy muốn chỉ riêng phần đi bộ đã dài hơn, có thể giảm tốc đi từ 7,4 xuống khoảng 5,5 ô/giây.

## 2. Thay đổi luật (kịch bản lên v1.9)

1. Màn 1 có **4 trận nối nhau**: Chốt 1 (2 địch) → Chốt 2 (2) → Chốt 3 (3) → Cổng thành (4). **Tổng 11 địch.** Thanh tiến độ đếm `00/11` trên cả màn.
2. Binh xung kích đứng gác sẵn sau barie, nên nhìn thấy từ xa. Bước vào vùng trước barie (khoảng 2 ô) là vào trận. Giống bản hiện tại: khi chơi bằng camera, phải đưa tay vào khung camera trước thì trận mới bắt đầu.
3. Trong trận, robot đứng yên và địch lên **từng tên một**. Tên sau xuất hiện sau khi tên trước chết 1,1 giây. Luật đánh giữ nguyên: 40 máu, báo trước 1,2 giây, đỡ, cúi né, phản kích, combo, lướt, đấm nạp lực, sóng xung kích.
4. Hạ hết binh ở một chốt thì barie mở, AN báo một câu ngắn và người chơi đi tiếp tự do. Mỗi chốt có một câu AN riêng. Bảng nhiệm vụ hiện chốt đang tới và số địch còn lại.
5. **Máu giữ nguyên giữa các trận.** Mỗi lần phá xong một chốt, robot hồi **+20 máu**, tối đa 100 (AN thả pin vá giáp). Không hồi sau trận cổng. Đầu mỗi trận, thời gian hồi kỹ năng và chuỗi combo đặt lại.
6. Điểm chọn đón kỹ sư hay mở hầm vẫn ở **sau địch thứ 2 của trận cổng** (địch thứ 9 của cả màn).
7. Thua ở trận nào thì **"Thử lại chốt"** đánh lại đúng trận đó, không mất các chốt đã phá. Máu lấy bằng lúc vào trận, tối thiểu 50. Vẫn có nút chơi lại cả màn.
8. Hạ đủ 11 địch mà robot còn máu thì cổng mở, câu kết giữ như cũ.

*Mục 5 và 7 cần Duy chốt. Đây là cách tôi đề xuất: 11 địch mà không hồi máu thì quá khó với người mới, còn bắt đánh lại từ đầu màn thì rất nản.*

## 3. Ảnh cần vẽ trên Flow (Nano Banana 2.1, 0 credit)

Dùng lại toàn bộ 28 hình đồ vật cũ (nhà, cổng, tường, xe, bao cát, lửa, đèn, cây, cầu hàng, hầm) và lính/dân chạy nền. Mọi ảnh mới đều nhìn chéo 2:1, cùng hướng sáng (trăng từ trên trái, ánh lửa cam), nền magenta thuần, không chữ, không logo hay huy hiệu CLB có thật. Mỗi ảnh đưa kèm 1–2 ảnh cũ cùng bộ làm tham chiếu để giữ đúng nét vẽ.

| # | Ảnh | Dùng cho |
|---|---|---|
| 1 | Khán đài nguyên: một đoạn thẳng, ghế nhựa đỏ bậc thang, mái thép đen, mặt ghế quay về phía người xem | khán đài bắc; lật ngang thành khán đài tây |
| 2 | Khán đài sập thấp: cùng đoạn đó nhưng mái đổ, dầm cong, ghế cháy đen, bê tông vỡ | khán đài nam và đông (sập thấp để không che sân) |
| 3 | Cột đèn pha sân vận động đã tắt: tháp thép cao, giàn đèn vỡ | 4 góc sân |
| 4 | Tờ đổ nát sân vận động (gộp 4 món): đống ghế đỏ, dầm thép gãy, khung cầu môn cong, bảng tỉ số vỡ | rải trong và quanh sân |
| 5 | Vân cỏ sân bóng cháy, nhìn thẳng từ trên, lặp liền mép | nền sân cỏ; vạch vôi vẽ bằng code |
| 6 | Lều bạt quân sự lớn, le lói đèn bên trong | khu lều |
| 7 | Tháp canh thép, trên đỉnh có bao cát và đèn pha | cổng trại, góc trại |
| 8 | Đèn pha di động trên chân, nối máy phát | trại quân; vệt sáng quét vẽ bằng code |
| 9 | Đoạn hàng rào thép gai: cọc sắt và cuộn thép gai, ghép nối liền được | quanh trại; lật cho hướng kia |
| 10 | Xe tăng MU2026, sơn cam đen | bãi xe, chặn chốt 3 |
| 11 | Barie chốt **đóng**: thanh sọc đỏ trắng hạ xuống, cạnh có chòi gác nhỏ | 3 chốt |
| 12 | Barie chốt **mở**: cùng barie đó, thanh dựng lên (vẽ theo ảnh 11) | sau khi phá chốt |
| 13 | Tờ hậu cần (gộp 4 món): container quân sự, máy phát điện, chồng thùng đạn, ụ súng bao cát tròn | trại quân |
| 14 | Vân bùn đất trại có vết bánh xích, lặp liền mép | nền trại quân |
| 15 | Tờ vết trên nền trại: vết bánh xích, vũng bùn, vệt dầu, ván lót | rải trên nền trại |
| 16 | Quán rượu hoặc cửa hàng góc phố gạch đỏ, mái hiên rách, không chữ | khu A và khu nam đại lộ cho bớt lặp nhà |

**Tổng 16 ảnh, dự phòng vẽ lại 2 ảnh, tối đa 18.** Theo luật Flow: mỗi lần một ảnh, ảnh trước xong mới gửi ảnh sau, cách nhau ít nhất 60 giây, tối đa 25 ảnh/giờ, `max_credit_spend` 0, khoảng 25–30 phút. Google báo "hoạt động bất thường" thì dừng ngay.

## 4. Phần làm bằng code

- `city-map.js`: map 110×70, vật liệu nền theo 4 khu (thêm sân cỏ cháy và bùn trại), sắp lại vị trí khoảng 250–300 đồ vật, thêm danh sách `encounters` (4 trận: vị trí vùng vào trận, số địch, barie). Thêm dải chặn theo chốt để không lọt qua khe giữa các đồ vật. Barie mở khi phá xong chốt.
- `game-core.js` (sửa chồng lên bản đang có trên đĩa): thêm lớp điều phối màn gồm danh sách trận, máu mang sang trận sau, +20 máu khi phá chốt, thử lại chốt và tổng số địch. `Combat` vẫn đánh từng tên một như cũ.
- `sprite-scene.js`: binh gác đứng ở chốt (dùng hình binh xung kích lúc đứng), vệt đèn pha quét, thêm lính tuần trong trại và dân chạy ở khu A/B, bản đồ nhỏ hiện 4 chốt, bảng nhiệm vụ theo chốt.
- `ground-painter.js`: thêm 2 vật liệu nền. Nền 110×70 × 40 px = 4400×2800 điểm ảnh, nên cắt thành khối 1024 px và chỉ vẽ khối đang thấy trên màn. Lớp viền ngoài map bỏ cách vẽ 8 bản lật gương, thay bằng vân lặp, rẻ hơn. Đo fps trước và sau.
- Test: luật nhiều trận (11 địch, hồi máu, thử lại chốt, điểm chọn ở địch 9), cỡ map, đường tới cổng đi qua đủ 3 barie theo thứ tự, không vòng được qua chốt khi barie đóng, đồ vật không chồng nhau. Sửa các test cũ đang ghi cứng 4 địch và cỡ 76×48.
- `capture.mjs`: chụp các cảnh xuất phát, sân vận động, trại quân, đánh ở chốt, cổng thành, kèm đo fps.
