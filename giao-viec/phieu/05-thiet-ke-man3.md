# Phiếu 05 · Thiết kế chi tiết Màn 3 · Quảng trường trung tâm (CHƯA code)

> Duy duyệt và giao cho Claude ngày 22/12/2026 (cùng lúc với phiếu 04, chạy song song ở thư mục khác).

Kịch bản: mục 6 (Màn 3, hiện vẫn là bản ngắn từ trước bản 2.0: một trận boss KẺ PHÁ THÀNH 160 máu, hai đòn, giáp phản ứng), mục 2 (ba quyết định, ba cảnh kết, bảng tám chuỗi), mục 7 (tài nguyên, thử lại), mục 5.9 (lõi/thẻ/đồ mang sang Màn 3). Duy luôn duyệt thiết kế trước khi code. Phiếu này chỉ viết thiết kế, như phiếu 02 đã làm cho Màn 2.

Người làm: **Claude**, thư mục riêng (`git worktree add ../DaiChienRobot-claude-05 -b claude/05-thiet-ke-man3 main`).

## Được sửa
- `KICH_BAN_GAME_DAI_CHIEN_ROBOT.md`: chỉ thêm/sửa mục 6, và mục 7/10 nếu phải sửa cho khớp. Trước khi sửa, lưu bản hiện tại thành `KICH_BAN_GAME_DAI_CHIEN_ROBOT_BAN_CU_v2.1.md`.

## Không được sửa
- Bất kỳ file nào trong `demo/`. Mục 4 (Màn 1) và mục 5 (Màn 2) của kịch bản.

## Các bước
- [x] Đọc `AGENTS.md`, toàn bộ kịch bản (nhất là mục 2, 4, 5, 6, 7) và `demo/README.md` để biết Màn 1–2 đã có gì (địch, màu đòn, thẻ, găng, vật phẩm, đi phố, sân ngoài, trùm)
- [x] Viết thiết kế Màn 3 bản 2.2 theo cách đã làm cho Màn 1 (4.1–4.12) và Màn 2 (5.1–5.16): có làm thêm đoạn đi tới quảng trường và địch thường trước trận boss hay giữ "chỉ một boss"; boss KẺ PHÁ THÀNH đổi theo bốn màu đòn của bản 2.0 thế nào; giáp phản ứng; bảng chọn lá chắn MU2026 ở pha hai; lõi/thẻ/đồ dùng ở Màn 3; thua và thử lại; ba cảnh kết và màn kết quả; bản đồ và đồ họa cần vẽ (Flow); file mới; các đợt code. Chỗ tự diễn giải ghi rõ "chờ Duy xác nhận".
- [x] Đối chiếu đủ tám chuỗi quyết định của mục 2 với luật mới, ghi bảng kiểm
- [x] Gửi Duy bản tóm tắt thiết kế và danh sách chỗ chờ xác nhận ⟨duyet⟩

> 22/12/2026: Duy trả lời trong chat “Duyệt cả 10”. Mục 6.17 ghi 10 quyết định; câu “còn 80” ở mục 2 sửa thành “còn một nửa (160)” theo quyết định 2.
