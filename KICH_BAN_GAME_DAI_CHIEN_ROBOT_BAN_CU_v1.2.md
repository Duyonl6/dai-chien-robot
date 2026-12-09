# ĐẠI CHIẾN ROBOT: PHÒNG TUYẾN CUỐI CÙNG

**Phiên bản 1.2 — ba màn chơi, cơ chế vừa phải, có điểm sáng tạo — 02/12/2026.**

Phạm vi hiện hành theo yêu cầu mới của Duy: vẫn cần ba màn chơi, cơ chế mức trung bình và có sáng tạo. Bản này thay thế bản một màn v1.1; v1.0 và v1.1 được giữ trong các file BAN_CU tương ứng. Đây là thiết kế, chưa có game chạy thật hoặc kết quả chơi thử.

## 1. Phạm vi chốt

Một game hành động 3D, một người chơi điều khiển robot khổng lồ bằng tư thế toàn thân. Ba màn có tên, bối cảnh và điều kiện hoàn thành riêng: Cổng thành phố → Trạm năng lượng → Quảng trường trung tâm. Mỗi màn là một màn chơi độc lập, không chỉ là ba đợt địch trên cùng màn.

Dùng chung một robot, ba hành động đấm/đỡ/cúi né, một hệ thống đồng bộ cơ thể, hai vai trò địch thường và một boss. Chỉ có một địch đang giao chiến tại mỗi thời điểm để giảm xử lý chọn mục tiêu và đường đi. Các màn dùng chung bộ công trình/robot/hiệu ứng, đổi bố cục, màu và đạo cụ chủ đạo.

Điểm sáng tạo gồm: đỡ đúng nhịp để phản kích; phản đạn để bảo vệ công trình; boss có giáp buộc đổi tay đánh. Cả ba đều dựa trên bộ động tác chung, không thêm hệ thống nhận diện cử chỉ mới cho từng màn.

## 2. Căn cứ đề bài và cốt truyện

Ảnh nguồn: `tai-lieu/de-bai-19.png`, hàng 19. Nội dung thấy được gồm khoa học viễn tưởng, điều khiển robot khổng lồ bảo vệ nhân loại, ánh xạ chuyển động toàn thân sang robot và Full-body Pose Tracking; định hướng game 3D dùng Unity/Unreal. Chọn Unity để triển khai. Nội dung tab “Yêu cầu đồ án” chưa được cung cấp; tên màn, cốt truyện và luật dưới đây là thiết kế bổ sung.

Năm 2089, quân cơ giới HẮC TRIỀU tiến đánh thành phố HẢI ĐĂNG. Người chơi điều khiển LẠC HỒNG-01 qua chế độ Đồng bộ Cơ thể. Muốn cứu thành phố, robot phải phá vòng vây ở cổng, khởi động trạm năng lượng, rồi đánh bại cỗ máy chỉ huy đang gây nhiễu tại quảng trường.

Kể chuyện bằng bảng chữ ngắn ở đầu/cuối màn. Không cần dựng phim, lồng tiếng hoặc thêm nhân vật có mô hình riêng. Trợ lý AN cung cấp hướng dẫn bằng chữ và âm báo.

## 3. Bộ điều khiển dùng chung

Robot giữ vị trí giao chiến và làm theo hai tay, hai chân, hông và thân người liên tục, kể cả động tác chậm chưa phải đòn đánh. Khi người chơi cúi, robot hạ thân và gập chân tương ứng. Phần này là trọng tâm toàn thân của đề; việc phát animation chiến đấu theo vài lệnh đơn lẻ không thay thế được phần bám tư thế.

| Người chơi | Robot và tác dụng |
|---|---|
| Co rồi duỗi tay trái/phải | Đấm bằng tay tương ứng; đòn hợp lệ gây sát thương khi mục tiêu ở trong tầm và không được giáp chặn |
| Đưa hai cẳng tay trước ngực | Giữ tư thế đỡ; bắt đầu tư thế đúng thời điểm sẽ được đỡ hoàn hảo |
| Gập gối, hạ thân | Robot cúi né; tránh được đòn ngang nếu đủ thấp vào lúc đòn chạm |

Giữ tay duỗi không phát thêm cú đấm; phải thu tay rồi đánh tiếp, khoảng cách tối thiểu giữa hai lần kích hoạt là 0,5 giây. Khi đang đỡ hoặc cúi không được phát đòn đấm; ưu tiên cúi → đỡ → đấm. Tay chân vẫn bám tư thế kể cả khi hành động bị chặn theo luật game.

Đỡ hoàn hảo: đòn địch chạm trong 0,6 giây đầu sau khi người chơi bắt đầu tư thế đỡ. Phải hạ tay khỏi tư thế đỡ trước khi mở cửa sổ mới. Giữ nguyên tư thế không liên tục tạo đỡ hoàn hảo. Mốc 0,6 giây là giá trị khởi đầu cần thử camera và điều chỉnh theo độ trễ thực tế.

Người chơi đứng tại chỗ; địch tới vị trí giao chiến phía trước. Không xây di chuyển tự do, nhảy, đổi ba tuyến, động tác đá hoặc nhận diện ngón tay cho phạm vi này. Menu dùng chuột; Esc tạm dừng.

## 4. Màn 1 — Cổng thành phố

**Mục tiêu:** hạ bốn binh xung kích để mở đường tới trạm năng lượng.

Bối cảnh: cổng thành phố, chướng ngại vật và đại lộ. Camera thứ ba cố định hơi chếch bên để thấy tay chân robot. Robot đứng trước cổng; từng binh xung kích tiến vào tầm đánh. Địch tiếp theo xuất hiện sau khi địch trước chết và nghỉ một giây.

Đầu màn hiện: “Vòng vây đã tới cổng. Đánh bại 4 robot địch để mở đường.” Lần đầu vào game có bảng hướng dẫn ba động tác và phần hiệu chỉnh; không tách thành màn chơi thứ tư.

Binh xung kích có 40 máu. Chu kỳ khi vào tầm: giơ tay báo trước một giây → đánh ngang một lần → nghỉ hai giây. Đấm thường gây 10 sát thương; đỡ thường giảm đòn địch từ 10 còn 5; cúi né đúng thì không mất máu.

**Điểm sáng tạo: phản kích đồng bộ.** Đỡ hoàn hảo không mất máu và làm nắm đấm robot phát sáng. Cú đấm hợp lệ tiếp theo trong ba giây gây 20 sát thương thay vì 10. Phần thưởng không cộng dồn, không sinh thêm thưởng từ chính cú đấm và chỉ dùng một lần. Đánh hụt ra ngoài tầm không tiêu thưởng. Một đỡ hoàn hảo mới đặt lại thời hạn ba giây.

Lần đầu đỡ hoàn hảo, hiện: “Đúng nhịp! Đấm để phản kích.” Người chơi vẫn có thể hoàn thành màn bằng đấm thường; phản kích là cách chơi hiệu quả hơn.

Hạ đủ bốn địch và robot còn máu thì màn hoàn thành. Hiện: “Đã mở đường. Trạm Hải Đăng đang bị tấn công!” cùng nút “Màn tiếp theo”.

## 5. Màn 2 — Trạm năng lượng

**Mục tiêu:** bảo vệ máy phát và hạ bốn địch để khởi động trạm.

Bối cảnh: sân trạm năng lượng, máy phát ở sau lưng robot. Máy phát có 100 độ bền. Một đường tấn công thẳng duy nhất giúp người chơi dễ quan sát và không cần hệ thống chuyển tuyến.

Đầu màn: “Máy phát cần được bảo vệ. Đỡ đạn để giữ an toàn cho trạm; đỡ đúng nhịp để bắn trả!”

Bốn địch xuất hiện lần lượt: xung kích → pháo thủ → xung kích → pháo thủ. Xung kích dùng nguyên luật màn 1. Mỗi pháo thủ có 60 máu, đứng ngoài tầm đấm và bắn một viên đạn năng lượng mỗi ba giây; có đường ngắm và dấu báo trước. Pháo thủ chỉ nhận sát thương từ viên đạn bị phản lại trong bản thiết kế này.

**Điểm sáng tạo: dùng chính đạn địch để bảo vệ thành phố.**

- Đỡ hoàn hảo đúng lúc đạn chạm: robot không mất máu, viên đạn đổi màu rồi tự bay ngược về pháo thủ đã bắn, gây 30 sát thương. Hai lần phản đạn sẽ hạ một pháo thủ.
- Đỡ thường: viên đạn bị phá hủy, robot mất 5 máu, máy phát an toàn.
- Đứng thẳng không đỡ: robot chặn viên đạn bằng thân và mất 10 máu; máy phát an toàn.
- Cúi né: đạn đi qua robot, máy phát mất 20 độ bền. Trên màn hình phải nhắc rõ “Phía sau bạn là máy phát — hãy đỡ đạn!”.

Đạn phản lại tự chọn đúng người bắn, không yêu cầu thêm động tác ngắm. Đỡ hoàn hảo một viên đạn chỉ tạo phản đạn, không đồng thời nạp cú đấm phản kích của màn 1. Địch cận chiến vẫn cho phản kích đấm như màn 1.

Pháo thủ không bắn viên tiếp theo khi viên trước vẫn đang bay, chạm mục tiêu hoặc phản lại; chỉ có tối đa một viên đạn đang hoạt động. Khi người bắn chết, hủy viên đạn còn lại. Trạng thái phản đạn chỉ đổi một lần, không bật qua lại vô hạn.

Mỗi địch hạ được tăng tiến độ khởi động 25%. Hạ đủ bốn địch, máy phát và robot còn máu thì trạm đạt 100%, qua màn. Máy phát bằng 0 hoặc robot hết máu là thua màn này.

Kết màn: “Trạm đã hoạt động, nhưng thiết bị gây nhiễu tại quảng trường vẫn còn. Hãy hạ robot chỉ huy!”

## 6. Màn 3 — Quảng trường trung tâm

**Mục tiêu:** đánh bại boss KẺ PHÁ THÀNH để kích hoạt khiên thành phố.

Bối cảnh: quảng trường có thiết bị gây nhiễu ở giữa. Chỉ một boss, không sinh thêm địch thường. Có thể lấy bộ khung địch sẵn có, tăng kích thước và thêm các mảng giáp để tiết kiệm tài nguyên.

Đầu màn: “Chỉ huy địch đang khóa hệ thống khiên. Né đòn, chờ lõi mở và luân phiên hai tay để phá giáp.”

Boss có 160 máu, hai kiểu tấn công luân phiên, sau mỗi đòn đều mở lõi ba giây:

| Đòn | Báo trước | Cách xử lý |
|---|---|---|
| Vung tay ngang | Tay boss sáng đỏ | Đỡ hoặc cúi né; trúng nhận 15 sát thương, đỡ thường còn 5, đỡ hoàn hảo không mất máu |
| Tia quét ngang tầm ngực | Vạch cảnh báo và âm báo | Phải cúi né; khiên không chặn tia, trúng nhận 20 sát thương |

Tia là hiệu ứng trên một vùng ngang cố định, không cần ngắm bắn phức tạp. Mỗi đòn chỉ gây sát thương một lần. Lõi đóng thì boss không nhận sát thương từ đòn đấm. Sau khi đánh xong, boss ngừng tấn công trong cửa sổ lõi mở để người chơi có thời gian phản công.

**Điểm sáng tạo: giáp phản ứng buộc đổi tay.** Cú đấm gây sát thương gần nhất quyết định tay bị giáp khắc chế. Ví dụ đấm trái trúng thì boss hiện “Giáp chặn tay trái — dùng tay phải”; chỉ cú đấm phải tiếp theo mới gây sát thương và chuyển trạng thái giáp ngược lại. Đòn bị chặn không đổi trạng thái này. Cú đầu tiên có thể dùng bất kỳ tay nào. Robot vẫn bám cơ thể khi cú đấm bị giáp chặn, kèm tiếng kim loại và chữ “Đổi tay!”.

Cơ chế giáp là quy tắc nhớ tay vừa đánh, không cần huấn luyện mô hình mới hoặc thêm hệ thống học hành vi. Phản kích đồng bộ từ đỡ hoàn hảo vẫn áp dụng, nhưng cú đấm thưởng chỉ gây sát thương khi lõi đang mở và dùng tay không bị chặn; nếu không hợp lệ, thưởng còn tới hết thời hạn ban đầu.

Pha một, trên 80 máu: mỗi đòn báo trước 1,5 giây. Pha hai, từ 80 máu trở xuống: giáp đổi màu và báo trước còn 1,2 giây. Giữ nguyên hai kiểu đòn, cửa sổ lõi mở ba giây và luật giáp; không tạo bộ chiêu mới.

Boss hết máu và robot còn máu: phá gây nhiễu, hiện vòm khiên xanh quanh thành phố bằng hiệu ứng đơn giản. Dòng kết: “Hải Đăng an toàn. Bạn đã giữ được phòng tuyến.” Sau đó hiện kết quả chiến dịch và nút chơi lại từ màn 1 hoặc về menu.

## 7. Tài nguyên, tiến trình và giao diện

Máu người chơi 100 ở đầu mỗi màn. Không hồi tự động trong màn. Khi qua màn đặt lại 100 máu và xóa đòn đang chờ, đạn, thưởng phản kích, trạng thái giáp; chỉ màn 2 có độ bền máy phát, đặt lại 100 khi bắt đầu hoặc thử lại màn đó.

Chọn “Thử lại màn” sau thất bại để chơi lại đúng màn hiện tại; không bắt chơi lại cả chiến dịch. Qua màn bằng nút “Màn tiếp theo”, không tự chuyển khi camera chưa sẵn sàng. Trong một phiên chơi giữ tiến độ màn đã mở; không bắt buộc lưu tiến độ sau khi đóng ứng dụng.

Một điểm hạ địch chỉ được ghi một lần. Khi hết máu robot/máy phát cùng lúc đạt mục tiêu cuối, xử lý sát thương của bước mô phỏng rồi xét thua trước thắng. Địch chết hoặc màn kết thúc ngừng mọi đòn đang chờ. Các thanh tiến độ khởi động là theo số địch, không chạy thêm theo thời gian.

Giao diện chung: máu robot, máu mục tiêu, tên màn và tiến độ. Màn 2 thêm độ bền máy phát; màn 3 thay bộ đếm bằng thanh máu boss. Gợi ý chỉ hiện “Đỡ!”, “Cúi né!”, “Phản kích!”, “Dùng tay trái/phải”. Có thể bật hình camera/bộ xương thu nhỏ để trình diễn toàn thân.

Không dùng năng lượng, nâng cấp trang bị, kỹ năng tối đa hoặc hệ thống điểm nhiều công thức. Thành tích cuối hiển thị ba màn hoàn thành, tổng đỡ hoàn hảo và thời gian chiến đấu; không cần bảng xếp hạng.

## 8. Mất dấu, hiệu chỉnh và độ trễ

Hiệu chỉnh tư thế đứng, biên độ co/duỗi tay và hạ thân trước màn 1; dùng lại cho màn sau nếu vị trí người chơi không đổi. Robot phải bám cả chân và thân, không chỉ phần tay. Góc camera người chơi phải thấy đủ đầu tới bàn chân; góc camera trong game độc lập với camera thật.

Nếu tay không đủ rõ thì ngừng tạo đấm/đỡ mới; nếu chân hoặc hông không rõ thì không xác nhận cúi né mới. Nếu dữ liệu ngừng hoặc cơ thể không đủ điều kiện hơn 0,5 giây, tạm dừng toàn bộ mô phỏng gồm địch, đạn, cửa sổ phản kích, thời gian đỡ hoàn hảo và đồng hồ. Không trừ máu vì lỗi camera.

Hiện yêu cầu đứng vào khung, chờ tư thế ổn định rồi người chơi nhấn Tiếp tục. Xóa lịch sử vận tốc và đòn cũ, yêu cầu trở về tư thế trung tính để tránh đòn giả sau mất dấu. Esc cũng tạm dừng. Các ngưỡng, mốc thời gian và thông số sát thương là giá trị khởi đầu chưa được đo hay chơi thử.

Cần thử cửa sổ đỡ theo độ trễ thực tế; không quảng bá là cơ chế phản xạ chính xác trước khi kiểm thử. Nếu cần tăng độ dễ, tăng cửa sổ đỡ hoặc kéo dài báo hiệu, giữ nguyên các luật để không phát sinh nhánh gameplay mới.

## 9. Khối lượng thực hiện và tài nguyên dùng lại

- Một hệ thống theo dõi toàn thân và điều khiển robot dùng xuyên suốt.
- Một bộ hành động đấm/đỡ/cúi né; phản kích và phản đạn dựa trên thời điểm đỡ sẵn có.
- Hai vai trò địch thường: xung kích và pháo thủ; có thể dùng chung mô hình đổi màu/đạo cụ.
- Một boss, hai kiểu đòn, một trạng thái nhớ tay vừa đánh.
- Ba màn có bố cục và mục tiêu riêng, cùng bộ mô-đun thành phố. Chỉ cần thêm cổng ở màn 1, máy phát ở màn 2, thiết bị gây nhiễu ở màn 3.
- Hiệu ứng tối thiểu: trúng đòn, đỡ, tay phản kích sáng, đạn đổi màu, lõi boss mở/đóng và vòm khiên kết thúc.
- Ba bảng chữ mở màn, một hệ thống UI chung. Không cần phim cắt cảnh hoặc thu lời thoại.

Khối lượng gameplay được giữ ở mức vừa phải theo thiết kế; phần ánh xạ toàn thân vẫn là hạng mục kỹ thuật chính cần làm trước. Không cam kết số ngày hoàn thành khi chưa có bản robot bám cơ thể chạy được.

## 10. Thứ tự làm và nghiệm thu

1. Cho robot bám tay, chân, thân; hoàn thành hiệu chỉnh và xử lý mất dấu.
2. Hoàn thành một binh cận chiến với ba hành động và đỡ hoàn hảo; lắp thành màn 1.
3. Thêm một loại đạn có thể phản lại, độ bền máy phát và điều kiện màn 2.
4. Dùng lại đỡ/cúi né, thêm lõi mở và giáp nhớ tay để làm boss màn 3.
5. Hoàn thiện chuyển màn, thử lại màn, UI và hiệu ứng dùng chung.

Kiểm tra: đấm giữ tay không lặp; đỡ giữ tay không liên tục nhận hoàn hảo; phản đạn chỉ đổi hướng một lần; cúi né đạn gây đúng sát thương máy phát; boss chỉ nhận đòn đúng tay khi lõi mở; mất dấu giữa lúc đạn bay không gây thiệt hại; thử lại màn đặt lại đúng trạng thái. Thử nhiều lần từng động tác và đo độ trễ trước khi chốt thông số.

Tiêu chí hoàn thành: ba màn có thể chơi liên tiếp và thử lại độc lập; mỗi màn thể hiện điểm sáng tạo tương ứng; robot thể hiện rõ chuyển động toàn thân từ camera. Đây là tài liệu thiết kế hiện hành, chưa phải xác nhận sản phẩm đã được triển khai.
