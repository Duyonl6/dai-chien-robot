# Phiếu 11 · Hoàn thiện Màn 2 và Màn 3

> Duy bảo làm trong chat ngày 23/12/2026: "hoàn thiện màn 2 màn 3 chi tiết nào thiếu có thể tạo thêm".
> Thiết kế theo kịch bản v2.2 (mục 5 Duy duyệt 16/12, mục 6 Duy duyệt 22/12). Bản kịch bản v2.2 đang nằm ở thư mục `DaiChienRobot-claude-05`, chưa vào `main`.

Người làm: **Claude**, thư mục `~/Documents/DaiChienRobot-claude-10`, nhánh `claude/10-sua-loi-man1`, chung thư mục với phiếu 10. Chơi thử ở cổng 8873.

## Đã làm
- **Màn 2:** đi qua bãi biến áp (thùng, xe, rương, hai kỹ thuật viên, hai lính tuần, trạm tiếp tế có Cầu chì), bốn đợt giữ máy phát, thẻ sau đợt 1 và 3, chọn mạch điện sau đợt 2, xe pháo ở đợt 4.
- **Màn 3:** đại lộ, hàng rào, quảng trường, KẺ PHÁ THÀNH ba pha, thiết bị gây nhiễu, bảng lá chắn, ba kết cục có cảnh kết và màn kết quả.
- **Nối ba màn:** lõi, thẻ, găng, túi đồ và lựa chọn đi theo. Thắng Màn 1 thì vào thẳng Màn 2. Menu có Chơi tiếp, Chọn màn, Chiến dịch mới. Lưu lúc nghỉ, không lưu giữa trận. Tám thành tích mới.
- **Âm thanh:** máy phát rì rầm to dần theo % khởi động, thiết bị gây nhiễu rít to dần khi lại gần.

## Lỗi tự tìm ra lúc kiểm và đã sửa
1. Thua lính tuần ở Màn 2 rồi bấm "Thử lại" không ăn (bảng mở lại mỗi khung hình).
2. Đánh lính tuần ở bãi biến áp mà lướt né thì đạn vẫn "lọt vào máy phát", lướt trái vẫn tính là lùi về máy phát.
3. Ở phòng tuyến, chữ trên đầu lính súng ghi "LƯỚT" trong khi phải đỡ.
4. Trận KẺ PHÁ THÀNH trôi ra khỏi quảng trường sau nhiều lần lướt.
5. Kết cục C không ai ra được mà tranh vẫn vẽ đông người.
6. Bảng lá chắn: đẩy phải lại sáng ô trái. Màn hình thấp: thanh máu trùm đè nhân vật.

## Chỗ tự quyết (kịch bản không ghi, Duy xem giúp)
**Số**
- Thiết bị gây nhiễu nhắm 0,5 giây trước khi lõi đóng, bắn sau khi lõi đóng 0,4 giây, ba viên cách nhau 0,2 giây, nghỉ 3,5–6 giây giữa hai loạt.
- Đòn nhử ở mức Khó: 22%. Nghỉ 1,2 giây sau khi chọn lá chắn, 1,1 giây lúc vào pha 3. Đòn thứ hai của pha 2 luôn là đòn đỏ.
- Đèn sân trạm: 2, 3, 4 bóng ở 50, 75, 100%.
- Dừng ngắn: 1,1 giây trước xe pháo, 1,4 giây sau khi thắng, 0,7 giây trước bảng lá chắn.
- Trận trùm giữ trong vòng bán kính 7 ô quanh giữa quảng trường.
- Thua lặp lại một chỗ thì được tiếp +15 máu mỗi lần, giống Màn 1.

**Luật**
- Bản lưu cũ đã xong Màn 1 thì vào Màn 2 tay trắng, giữ lựa chọn cổng.
- Ở Màn 3, Cầu chì không dùng được, bán lại ở trạm được 8 lõi.

**Chữ:** các câu nối giữa cảnh, chữ bảng nghỉ, bảng xác nhận và chữ cảnh kết nằm trong `campaign-text.js`.

## Hình
- Vẽ bằng Flow (0 credit): tám đồ vật Màn 2, tòa thị chính, bốn tranh kết cục A, một tranh kết cục B.
- **23/12 khoảng 8:36 Flow báo hoạt động bất thường.** Đã dừng hẳn theo luật, không thử lại.
- Phần còn lại ghép từ hình đã có hoặc vẽ bằng code: thiết bị gây nhiễu, bảng điều khiển, đài phun nước, tượng, rào thép gai, bốn tranh kết cục B, bốn tranh kết cục C và bản vắng người. Toa xe điện là xe buýt lật Màn 1 sơn xanh. Muốn đồng đều thì vẽ lại bằng Flow sau.
- Công cụ: `tai-lieu/do-hoa-man1/cong-cu/ghep_man23.py`, `ghep_ket.py`, `nen_man2.py`.

## Độ khó đo bằng mô phỏng luật (60 lượt mỗi ô, 23/12/2026)
Số lần thua trung bình cả màn, máy chơi đỡ đúng 45% / 75% / 95% số đòn. Lượt nào cũng thắng được, không lượt nào kẹt.

| | Dễ | Thường | Khó |
|---|---|---|---|
| Màn 2 | 0,1 / 0 / 0 | 0,6 / 0,1 / 0,1 | 4,6 / 0,7 / 0,4 |
| Màn 3 | 0 / 0 / 0 | 0,9 / 0,2 / 0 | 3,9 / 0,6 / 0,2 |

## Gộp với `main`
`main` nay ở 5395020 (phiếu 07, camera), còn nhánh này tách từ 817093f. Đã thử gộp trên bản nháp ở thư mục tạm ngày 23/12: không chỗ nào chồng nhau, 358 test qua, Màn 3 và lính tuần chơi được trên trình duyệt. Chưa gộp thật.

## Không đụng
File trong `locked` của `giao-viec/moc.json`, test có sẵn, hình có sẵn.

## Các bước
- [x] Luật, bản đồ, trùm, nối màn, cảnh kết
- [x] Test mới: `stage2-campaign`, `stage-map`, `stage3-battle`, `stage3-run`, `campaign-ui`
- [x] `npm run check` QUA ⟨check⟩
- [ ] Người thật chơi thử bằng camera, nghe âm thanh
- [x] Gửi Duy xem ⟨duyet⟩ — Duy cho commit và gộp main 23/12/2026
