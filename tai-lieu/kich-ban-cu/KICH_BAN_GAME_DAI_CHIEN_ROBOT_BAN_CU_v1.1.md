# ĐẠI CHIẾN ROBOT: PHÒNG TUYẾN CUỐI CÙNG

**Phiên bản 1.1 — bản đơn giản để làm nhanh, ngày 02/12/2026.**

Đây là phạm vi hiện hành theo yêu cầu mới của Duy: “toàn bộ game đơn giản thôi game làm nhanh”. Thay thế phương án nhiều đợt, boss và kỹ năng trong bản 1.0; bản cũ được giữ tại `KICH_BAN_GAME_DAI_CHIEN_ROBOT_BAN_CU_v1.0.md` chỉ để tham khảo.

## 1. Phạm vi chốt

- Một game 3D, một người chơi, một đấu trường nhỏ trước thành phố.
- Một robot người chơi, một loại robot địch được dùng lại năm lần.
- Mỗi lần chỉ có một địch; hạ địch hiện tại rồi địch kế tiếp mới xuất hiện.
- Người chơi đứng tại chỗ, robot làm theo tư thế toàn thân.
- Ba hành động chiến đấu: đấm, đỡ và cúi né.
- Một thanh máu người chơi, một thanh máu địch, bộ đếm đã hạ 0/5, nút chơi lại.
- Một cảnh Unity với các bảng giao diện bắt đầu, hiệu chỉnh, chiến đấu và kết quả.

Không triển khai boss, năng lượng, kỹ năng đặc biệt, bắt/trả đạn, cứu hộ, ba tuyến di chuyển, độ bền máy phát hoặc nhiều loại địch trong bản này. Điểm sáng tạo chính là robot khổng lồ phản ánh cơ thể thật của người chơi.

## 2. Bám đề 19

Nguồn: hàng 19 trong ảnh `tai-lieu/de-bai-19.png`: khoa học viễn tưởng, robot khổng lồ bảo vệ nhân loại, ánh xạ chuyển động toàn thân sang nhân vật robot, Full-body Pose Tracking. Ảnh cũng định hướng game 3D dùng Unity/Unreal; chọn Unity để triển khai bản này.

Phải giữ việc tay, chân và thân robot bám theo tư thế liên tục, bao gồm khi người chơi chưa ra đòn. Động tác cúi né thể hiện hạ thân và gập chân. Khi trình diễn có thể bật hình người chơi/bộ xương nhỏ cạnh robot để chứng minh điều khiển toàn thân.

Cốt truyện và con số bên dưới là thiết kế, không phải tiêu chí chấm trong ảnh. Tab “Yêu cầu đồ án” chưa được cung cấp. Hiện mới có kịch bản; game và theo dõi toàn thân chưa được triển khai.

## 3. Cốt truyện và diễn biến

### Bắt đầu

Hiện ảnh nền thành phố và dòng chữ:

> Thành phố Hải Đăng đang bị tấn công. Bạn là người điều khiển Lạc Hồng-01. Hãy đánh bại 5 robot địch để giữ phòng tuyến.

Một nút “Bắt đầu”. Dùng chữ trên giao diện, không cần dựng phim hoặc thu lời thoại.

### Kết nối cơ thể

Mở camera, yêu cầu người chơi đứng để thấy cả đầu, tay và chân. Hiện robot làm theo cử động. Lưu tư thế đứng chuẩn và biên độ hạ người; người chơi có thể hiệu chỉnh lại. Hiển thị ba hình hướng dẫn đấm, đỡ, cúi né, rồi cho nhấn “Vào trận”.

### Chiến đấu

Robot người chơi giữ vị trí trước thành phố. Địch đầu tiên đi thẳng từ phía trước tới vị trí giao chiến trong tầm đấm. Camera thứ ba cố định, hơi chếch sang bên để nhìn thấy tay chân hai robot.

Địch giơ tay báo trước khi đánh. Người chơi đỡ hoặc cúi né, sau đó đứng lên và đấm trả. Địch hết máu thì biến mất, bộ đếm tăng một. Sau một giây, địch tiếp theo xuất hiện. Lặp đến đủ năm địch; dùng cùng mô hình, hành vi và thông số cho cả năm.

Dòng hướng dẫn ngắn khi địch báo đòn: “Đỡ hoặc cúi né!”. Không cần lời dẫn giữa các địch.

### Kết thúc

Thắng khi hạ đủ năm địch và robot vẫn còn máu: “CHIẾN THẮNG — Bạn đã bảo vệ thành phố!”. Thua khi robot hết máu: “ROBOT ĐÃ BỊ HẠ — Hãy thử lại!”. Có nút “Chơi lại” và “Về menu”.

Chơi lại đặt lại máu 100, số địch đã hạ 0 và mọi trạng thái ra đòn. Giữ hiệu chỉnh nếu người chơi vẫn đứng đúng vị trí; có nút hiệu chỉnh lại.

## 4. Ba hành động

| Hành động thật | Robot thể hiện | Luật game |
|---|---|---|
| Co rồi duỗi tay trái hoặc phải | Tay robot đấm theo | Nếu địch trong tầm giao chiến, một đòn hợp lệ gây 10 sát thương |
| Đưa hai cẳng tay trước ngực | Robot giữ tư thế đỡ | Đòn địch giảm từ 10 còn 5 sát thương |
| Gập gối, hạ thấp người | Robot gập chân, hạ thân | Né hoàn toàn đòn ngang của địch nếu đang đủ thấp tại lúc đòn chạm |

Ưu tiên xử lý: cúi né, rồi đỡ, rồi đấm. Khi đang cúi hoặc đỡ không phát đòn đấm; người chơi trở về tư thế đánh để tấn công.

Một cú đấm chỉ tính một lần; giữ tay duỗi không cộng sát thương tiếp. Phải thu tay trước đòn sau và có khoảng chờ tối thiểu 0,5 giây. Hai tay dùng cùng logic. Không yêu cầu nhận diện ngón tay hoặc thêm mô hình Hand Landmarker.

Ngưỡng nhận biết co/duỗi tay, đỡ và cúi lấy theo tỷ lệ cơ thể, có vùng trễ để tránh bật/tắt liên tục. Không chốt ngưỡng tuyệt đối trước khi thử camera thật.

## 5. Luật chiến đấu tối thiểu

- Máu robot người chơi: 100; không tự hồi trong lượt.
- Máu mỗi địch: 30; ba đòn đấm hợp lệ sẽ hạ một địch.
- Đòn địch: 10 sát thương, còn 5 nếu đỡ, bằng 0 nếu cúi né thành công.
- Khi vào tầm, địch lặp: chuẩn bị 1 giây → đánh một lần → nghỉ 2 giây. Không đánh khi còn đang tiến tới.
- Địch đứng cố định trong tầm ở lúc giao chiến; không cần tìm đường quanh chướng ngại vật.
- Chỉ cho người chơi gây sát thương khi địch còn sống và ở trong tầm; đấm lúc địch đang đi tới quá xa không có tác dụng.
- Mỗi đòn địch chỉ trừ máu một lần. Địch hết máu ngừng đánh ngay và chỉ tăng bộ đếm một lần.
- Nếu robot hết máu cùng thời điểm hạ địch cuối, xét thua trước để kết quả nhất quán.
- Không cần tính điểm riêng hoặc bảng xếp hạng; hiển thị số địch đã hạ là đủ.

Thông số là giá trị khởi đầu, chưa chơi thử. Có thể sửa trong Inspector để cân bằng mà không thêm cơ chế.

## 6. Camera và mất dấu

Camera theo dõi toàn thân; robot giữ vị trí gốc trong đấu trường nhưng các xương tay, chân và thân vẫn làm theo người chơi. Người chơi hạ người thì robot hạ thân tương ứng; không cần xây hệ thống đi/chạy hoặc chuyển tuyến.

Khi camera mất dấu hoặc không còn đủ khớp để điều khiển, dừng phát đòn mới; mất dấu liên tục hơn 0,5 giây thì tạm dừng toàn game. Địch, sát thương và thời gian chờ xuất hiện đều dừng. Hiện “Đứng vào khung hình để tiếp tục”.

Khi hình ổn định trở lại, người chơi nhấn “Tiếp tục”. Xóa trạng thái đấm cũ và yêu cầu thu tay, tránh phát sinh đòn do dữ liệu nhảy. Esc cũng mở bảng tạm dừng. Các thời gian và ngưỡng theo dõi cần thử thực tế.

## 7. Tài nguyên và công việc cần làm

Tài nguyên: một nền đấu trường với thành phố ở xa, một mô hình robot có bộ xương. Có thể dùng cùng mô hình cho địch rồi đổi màu. Thêm một âm va chạm, một hiệu ứng lóe khi trúng và chữ kết quả; không cần lồng tiếng hoặc phim chuyển cảnh.

Luồng dự kiến: camera → Python/MediaPipe Pose → tư thế gửi cục bộ sang Unity → robot làm theo → nhận ba hành động → cập nhật máu và tiến độ. Bản demo bàn tay hiện có chưa phải phần điều khiển toàn thân này.

Thứ tự thực hiện:

1. Cho robot bám tay, chân và thân qua camera; có hiệu chỉnh và xử lý mất dấu.
2. Cho một địch tiến tới, nhận đấm, gây sát thương, đỡ và cúi né.
3. Lặp cùng địch năm lần, thêm thắng/thua và chơi lại.
4. Thêm nền thành phố, thanh máu, bộ đếm và hiệu ứng tối thiểu.

## 8. Điều kiện hoàn thành bản đầu

Robot bám toàn thân; ba hành động hoạt động; đấm giữ tay không lặp sát thương; địch chết không đánh tiếp; đủ năm địch thì thắng; hết máu thì thua; mất dấu thì tạm dừng; chơi lại khôi phục đúng trạng thái ban đầu.

Kiểm tra đấm trái/phải, đỡ, cúi né nhiều lần và thử đứng yên để tìm kích hoạt nhầm. Đo trên máy thật trước khi công bố tốc độ hoặc độ chính xác. Chỉ mở rộng nội dung sau khi vòng chơi tối thiểu này hoạt động.
