# ĐẠI CHIẾN ROBOT: PHÒNG TUYẾN CUỐI CÙNG

**Kịch bản game và thiết kế màn chơi — phiên bản 1.0, ngày 02/12/2026**

Hướng cốt truyện được chốt theo yêu cầu của Duy. Chi tiết dưới đây là bản thiết kế để triển khai; các thông số chiến đấu và thời lượng là giá trị khởi đầu, chưa được kiểm chứng bằng bản game chạy thật.

## 1. Căn cứ và phạm vi

Nguồn yêu cầu: hàng số 19 trong ảnh người dùng cung cấp, lưu tại [tai-lieu/de-bai-19.png](tai-lieu/de-bai-19.png).

| Nội dung trong ảnh | Cam kết của bản thiết kế |
|---|---|
| Nhóm khoa học viễn tưởng | Thành phố tương lai, robot khổng lồ và đạo quân xâm lược |
| Tên game: Đại chiến Robot | Giữ tên chính; bổ sung phụ đề Phòng tuyến cuối cùng |
| Điều khiển robot khổng lồ để bảo vệ nhân loại | Bảo vệ máy phát khiên che chở khu dân cư cuối cùng |
| Ánh xạ chuyển động toàn thân sang nhân vật robot | Tay, chân, hông và thân robot liên tục phản ánh tư thế người chơi |
| Full-body Pose Tracking | Camera theo dõi toàn thân để điều khiển nhân vật và nhận biết hành động |
| Định hướng game 3D, Unity/Unreal Engine | Chốt triển khai bằng Unity, Python và MediaPipe Pose |

Ảnh ghi độ khó đề xuất 4/5 và ưu tiên Đề xuất. Đây không phải tiêu chí chấm điểm đã xác minh. Nội dung tab “Yêu cầu đồ án” chưa được cung cấp. Nhân vật, lời thoại, boss, số lượng địch và thông số bên dưới là thiết kế bổ sung của kịch bản này.

## 2. Ý tưởng trung tâm

Người chơi đứng trước camera và trở thành người điều khiển LẠC HỒNG-01, robot khổng lồ cuối cùng còn hoạt động. Cơ thể người chơi là bộ điều khiển: xoay tay, nâng gối, hạ người và nghiêng thân sẽ được thể hiện trên robot. Những chuyển động đủ điều kiện trở thành đòn đánh, tư thế phòng thủ hoặc động tác né.

Một người chơi, chơi cục bộ, một màn chiến đấu 3D hoàn chỉnh. Thời lượng thiết kế một lượt khoảng 8–12 phút gồm hiệu chỉnh, huấn luyện, hai đợt địch và boss; cần đo lại khi chơi thử. Góc nhìn thứ ba từ phía sau, hơi chếch lên cao, luôn thấy được toàn thân robot và hướng địch tiến đến.

Trải nghiệm mong muốn: “Mình đang dùng chính cơ thể để lái robot khổng lồ; mỗi lần đỡ được đòn là giữ thêm cơ hội sống cho thành phố.”

## 3. Bối cảnh và nhân vật

Năm 2089, đạo quân cơ giới HẮC TRIỀU tấn công Trái Đất. Sau nhiều tháng chiến đấu, khu dân cư Hải Đăng trở thành nơi trú ẩn cuối cùng của hàng nghìn người.

Máy phát khiên HẢI ĐĂNG cần hoàn thành quá trình khởi động để bảo vệ khu dân cư. Quân xâm lược đang tiến tới phá hủy nó. LẠC HỒNG-01 còn nguyên bộ khung chiến đấu nhưng hệ thống điều khiển truyền thống đã hỏng. Chế độ Đồng bộ Cơ thể cho phép một người trực tiếp điều khiển robot qua chuyển động.

| Nhân vật | Vai trò | Đặc điểm |
|---|---|---|
| Người điều khiển | Vai do người chơi đảm nhận | Không cần tên hoặc tiểu sử cố định; câu chuyện tập trung vào hành động của người chơi |
| LẠC HỒNG-01 | Robot người chơi | Dáng người, giáp trắng–xanh, lõi năng lượng sáng ở ngực, tay chân có khớp rõ ràng |
| Chỉ huy Linh | Dẫn truyện qua bộ đàm | Nói ngắn gọn, giao mục tiêu và báo tình hình thành phố |
| AN | Trợ lý của robot | Hướng dẫn hiệu chỉnh, nhắc động tác và cảnh báo mất đồng bộ |
| KẺ PHÁ THÀNH | Boss | Cỗ máy công thành có lõi đỏ, một cánh tay búa và một bộ phát tia ngang |

## 4. Không gian chơi

Bản đồ duy nhất là quảng trường phòng thủ trước máy phát HẢI ĐĂNG. Phía sau là khu dân cư và máy phát; phía trước là đại lộ bị phá hủy, nơi địch xuất hiện.

Tuyến phòng thủ được chia thành ba vị trí: trái, giữa và phải. Robot có thể chuyển ngang giữa ba vị trí bằng dịch chuyển hông của người chơi so với vị trí hiệu chỉnh. Camera luôn giữ robot và khu vực địch trong khung hình; hướng nhìn chính của robot vẫn hướng về phía địch.

Người chơi đứng trong vùng camera đã hiệu chỉnh và chỉ cần bước ngang nhỏ, nâng gối, cúi nhẹ hoặc nghiêng thân. Game không yêu cầu chạy quanh phòng, nhảy hoặc xoay người ra sau. Chuyển động tay, chân và thân vẫn được ánh xạ liên tục khi robot đang giữ vị trí phòng thủ.

Địch tự tiến vào phạm vi giao chiến. Chọn tuyến phòng thủ và đánh đúng lúc tạo thành bài toán chiến thuật, không cần bổ sung bản đồ di chuyển tự do cho phiên bản này.

## 5. Điều khiển và nguyên tắc toàn thân

### 5.1. Tư thế liên tục

Robot phải phản ánh chuyển động của hai cánh tay, hai chân, hông và thân người ngay cả khi động tác chưa được tính thành đòn chiến đấu. Ví dụ, người chơi mới đưa tay ngang vai thì robot cũng nâng tay tới tư thế tương ứng; người chơi hạ người thì robot gập gối và hạ thân.

Chiều dài xương giữ theo mô hình robot. Cần giới hạn khớp và làm mượt để robot không biến dạng khi điểm theo dõi dao động. Tư thế ban đầu được hiệu chỉnh trước mỗi lượt chơi.

### 5.2. Hành động trong game

| Chuyển động người chơi | Biểu hiện robot | Luật tác dụng |
|---|---|---|
| Co tay rồi duỗi nhanh về phía trước | Đấm bằng tay tương ứng | Gây sát thương khi nắm đấm chạm địch trong cửa sổ ra đòn |
| Nâng một đầu gối lên | Robot thực hiện đòn gối bằng chân tương ứng | Đòn cận chiến mạnh hơn đấm, thời gian chờ dài hơn |
| Đưa hai cẳng tay trước ngực, khuỷu tay co | Robot giữ tư thế khiên | Giảm sát thương của đòn có thể đỡ, tiêu hao năng lượng |
| Nghiêng thân sang một bên | Robot nghiêng phần thân theo | Né đòn nếu vùng bị đánh không còn chạm thân robot |
| Gập gối và hạ thân vừa phải | Robot hạ thân, gập chân | Né tia quét ngang ở độ cao ngực |
| Dịch hông khỏi vùng giữa sang trái/phải | Robot chuyển sang vị trí phòng thủ tương ứng | Chặn địch hoặc đạn trên tuyến đó; có vùng trễ để tránh đổi tuyến liên tục |
| Đưa hông về vùng giữa | Robot trở về tuyến giữa | Các vị trí được xác định tương đối từ lần hiệu chỉnh |
| Giơ hai tay qua đầu, giữ khoảng 0,7 giây khi năng lượng đầy | Robot nâng tay, lõi ngực phát sáng và bắn Xung Hải Đăng | Tiêu hao 100 năng lượng, phát một lần rồi yêu cầu hạ tay để kích hoạt lại |

Đòn gối được chọn để có thao tác chân rõ ràng mà người chơi có thể thực hiện tại chỗ. Ngưỡng nâng gối và cúi người điều chỉnh theo biên độ hiệu chỉnh cá nhân; chưa chốt ngưỡng độ hoặc khoảng cách tuyệt đối trước khi thử camera.

Một cú đấm chỉ gây sát thương một lần cho mỗi mục tiêu trong lần ra đòn. Giữ tay duỗi không gây sát thương lặp lại. Muốn đánh tiếp phải thu tay về rồi ra đòn mới. Đòn gối cũng phải hạ chân trước lần tiếp theo. Khi đang giữ khiên, đòn đấm và đòn gối không kích hoạt. Kỹ năng tối đa có ưu tiên cao hơn khiên và đòn thường; chuyển động né vẫn được cập nhật.

Các thao tác menu dùng chuột; Esc tạm dừng. Phần chiến đấu chính dùng cơ thể.

## 6. Mục tiêu, tài nguyên và nhịp chơi

Vòng lặp chính: quan sát tuyến địch → chọn vị trí → đọc dấu hiệu tấn công → đỡ hoặc né → phản công → bảo vệ máy phát → chuẩn bị đợt tiếp theo.

| Thông số | Giá trị thiết kế ban đầu |
|---|---|
| Máu robot | 100 |
| Độ bền máy phát | 100 |
| Năng lượng | Tối đa 100, bắt đầu mỗi lượt chiến đấu ở 40 |
| Đấm | 15 sát thương; cách nhau tối thiểu 0,45 giây trên cùng tay và phải thu tay |
| Đòn gối | 25 sát thương; cách nhau tối thiểu 1 giây và phải hạ chân |
| Khiên | Giảm 75% sát thương của đòn được phép đỡ; tiêu hao 12 năng lượng/giây |
| Khi năng lượng bằng 0 | Tư thế tay vẫn được thể hiện nhưng khiên năng lượng tắt |
| Hồi năng lượng | 3/giây khi không giữ khiên; +8 cho một đòn đấm trúng, +12 cho đòn gối trúng |
| Xung Hải Đăng | Tiêu hao 100 năng lượng; gây 80 sát thương cho mỗi địch đang hoạt động trong đấu trường, bỏ qua giáp boss |
| Chống sát thương liên tục lên robot | Tối đa một lần nhận sát thương trong 0,5 giây; vẫn hiển thị đòn bị chặn trong khoảng này |
| Nghỉ giữa hai đợt | 10 giây, hồi 15 máu robot tới tối đa 100; năng lượng mang sang, máy phát không tự hồi |

Hồi năng lượng và thời gian chờ dùng thời gian trong game, đều dừng khi tạm dừng. Sát thương diện rộng không làm tăng năng lượng cho từng mục tiêu; kỹ năng không tự hoàn trả năng lượng. Một đòn thường chỉ nhận thưởng năng lượng một lần khi trúng, dù chạm nhiều địch.

Các con số này phục vụ dựng bản đầu và cần cân bằng sau khi chơi thử; không phải thông số do đề bài quy định.

## 7. Kẻ địch và quy tắc bảo vệ máy phát

### Binh xung kích

45 máu. Tiến theo một trong ba tuyến. Khi tới điểm giao chiến, nếu robot đang chặn tuyến thì tấn công robot, gây 10 sát thương. Nếu tuyến không có robot trong 3 giây, bắt đầu tấn công máy phát qua điểm tiếp cận của tuyến đó, gây 8 sát thương mỗi 2,5 giây. Trước mỗi đòn có động tác vung tay báo hiệu khoảng 1,2 giây.

Địch đánh máy phát dừng hành vi này khi robot quay lại chặn tuyến và chuyển sang giao chiến với robot. Địch không xuyên qua robot hoặc tiếp tục đánh máy phát qua người robot.

### Pháo thủ

60 máu. Dừng ở vị trí khai hỏa phía trước, bắn đạn theo tuyến sau khoảng báo hiệu 1,5 giây. Mỗi phát cách nhau tối thiểu 3 giây. Robot đứng trên tuyến sẽ chặn đường đạn: giữ khiên để giảm sát thương, không giữ khiên nhận 10 sát thương. Nếu tuyến bỏ trống, đạn gây 12 sát thương cho máy phát.

Pháo thủ đứng trong tầm đánh của robot khi robot chọn cùng tuyến; không yêu cầu người chơi đi sâu vào màn hình để tiếp cận. Đạn có thể bị Xung Hải Đăng phá hủy.

### Quy tắc xuất hiện

Tối đa hai địch thường hoạt động cùng lúc; không xếp hai địch lên cùng điểm giao chiến. Nếu vị trí chưa trống thì hoãn lần xuất hiện tiếp theo. Bản đồ phải cho thấy rõ địch đang ở tuyến nào và tuyến nào đang bị bỏ trống.

## 8. Kịch bản màn chơi và lời thoại

### Cảnh 1 — Thành phố trước giờ thất thủ

**Thời lượng dự kiến:** 20–30 giây, cho phép bỏ qua.

Toàn cảnh thành phố lúc chạng vạng. Những cột khói phía chân trời, đoàn xe sơ tán đi qua cầu. Máy phát HẢI ĐĂNG nhấp nháy trong quảng trường; robot LẠC HỒNG-01 quỳ một gối phía trước.

Linh qua bộ đàm: “Hải Đăng là nơi trú ẩn cuối cùng. Nếu máy phát bị phá hủy, chúng ta không còn phòng tuyến nào nữa.”

Camera tiến tới đầu robot. Ánh sáng trong mắt robot bật lên.

AN: “Điều khiển truyền thống không phản hồi. Chuyển sang Đồng bộ Cơ thể.”

Linh: “Chúng tôi cần bạn giữ quảng trường. Chỉ cần máy phát khởi động được, thành phố sẽ có cơ hội.”

Màn hình hiện tên game, rồi chuyển sang bước kết nối camera.

### Cảnh 2 — Kết nối và hiệu chỉnh

Màn hình chia hai vùng: hình người chơi có khung toàn thân và robot đang chờ. Hiển thị từng hướng dẫn ngắn: “Đứng để camera thấy từ đầu tới bàn chân”; “Đứng thẳng”; “Dang hai tay”; “Nghiêng nhẹ hai bên”; “Nâng gối và hạ người trong biên độ thoải mái”.

AN: “Hãy đứng vào vùng đánh dấu. Tôi sẽ điều chỉnh robot theo chuyển động của bạn.”

Khi thấy đủ các nhóm khớp cần thiết và tư thế ổn định, lưu vị trí giữa, tỷ lệ cơ thể và biên độ thao tác. Chỉ hiện “Sẵn sàng” sau khi hoàn tất hiệu chỉnh. Người chơi nhấn Tiếp tục bằng chuột; không tự bắt đầu chiến đấu khi vừa xuất hiện trong camera.

AN: “Đồng bộ hoàn tất. Lạc Hồng đã sẵn sàng.”

### Cảnh 3 — Huấn luyện tại quảng trường

**Thời lượng dự kiến:** 60–120 giây, không có giới hạn bắt buộc. Có nút Thử lại và về màn hiệu chỉnh.

| Bài tập | Hình ảnh và tác vụ | Điều kiện hoàn thành | Lời hướng dẫn |
|---|---|---|---|
| Làm quen cơ thể | Robot hiện toàn thân, người chơi nâng tay, nghiêng thân, nâng từng gối | Các nhóm động tác được nhận thành công | AN: “Cử động chậm. Tôi đang theo sát bạn.” |
| Đấm | Mục tiêu huấn luyện hiện trước robot | Một đấm trái và một đấm phải trúng | AN: “Thu tay về, rồi đấm ra phía trước.” |
| Đòn gối | Mục tiêu thấp xuất hiện | Nâng gối trái và phải thành công | AN: “Nâng từng đầu gối. Robot sẽ ra đòn cùng bạn.” |
| Khiên | Một viên đạn tập bay chậm tới | Chặn được một phát | AN: “Đưa hai cẳng tay trước ngực.” |
| Chuyển tuyến | Điểm đứng trái và phải lần lượt sáng | Tới đúng hai tuyến rồi trở về giữa | AN: “Dịch người theo dấu sáng, sau đó trở về vị trí giữa.” |
| Cúi né | Tia tập quét ngang, có âm báo | Hạ thân tránh được một lần | AN: “Co gối và hạ thấp người khi tia sáng tới.” |
| Kỹ năng | Năng lượng huấn luyện được nạp đầy | Kích hoạt Xung Hải Đăng một lần | AN: “Giơ hai tay qua đầu và giữ tới khi vòng sáng đầy.” |

Mục tiêu huấn luyện không gây sát thương, không cộng điểm. Khi bài tập kết thúc, đặt lại máu robot 100, máy phát 100 và năng lượng 40; tài nguyên huấn luyện không mang sang trận thật.

### Cảnh 4 — Đợt 1: Giữ phòng tuyến

Linh: “Địch đã vượt đại lộ. Giữ chúng ở ngoài quảng trường!”

Xuất hiện tổng cộng bốn binh xung kích theo thứ tự giữa → trái → phải → giữa. Khoảng cách xuất hiện tối thiểu 6 giây, tuân thủ giới hạn hai địch đồng thời. Lần đầu một tuyến bị bỏ trống quá 2 giây, hiện nhắc một lần: “Địch đang tiếp cận máy phát ở tuyến trái/phải/giữa”.

Mục đích: người chơi học đổi tuyến, đấm và đòn gối trong chiến đấu thật. Mỗi binh bị hạ tăng tiến độ khởi động máy phát 8,75 điểm phần trăm. Hạ đủ bốn binh thì tiến độ đạt 35%.

AN: “Khu vực trước mắt đã sạch. Máy phát đạt ba mươi lăm phần trăm.”

Nghỉ 10 giây và thực hiện quy tắc sửa chữa giữa đợt. Linh: “Tốt lắm. Chúng đang đưa pháo thủ tới, hãy để ý cả ba hướng.”

### Cảnh 5 — Đợt 2: Hỏa lực áp đảo

Sáu địch xuất hiện theo thứ tự: xung kích trái → pháo thủ phải → xung kích giữa → xung kích phải → pháo thủ trái → xung kích giữa. Khoảng cách xuất hiện tối thiểu 5 giây, vẫn tối đa hai địch hoạt động. Chỉ xuất hiện tiếp khi còn điểm giao chiến trống.

Mục đích: phối hợp chọn tuyến, giữ khiên và ra đòn; lần đầu cho thấy giá trị của Xung Hải Đăng khi có nhiều địch. Kỹ năng là lựa chọn, không bắt buộc để qua đợt.

Pháo thủ đầu tiên xuất hiện: AN: “Hỏa lực tầm xa. Đứng đúng tuyến và nâng khiên trước khi đạn tới.”

Năng lượng lần đầu đầy: AN: “Xung Hải Đăng đã sẵn sàng. Giơ hai tay khi bạn muốn khai hỏa.”

Tiến độ máy phát tính bằng 35 + 40 × số địch đã hạ trong đợt / 6; đạt 75% khi hạ đủ sáu địch. Không cộng tiến độ vượt mức nếu một địch bị nhận nhiều va chạm lúc chết.

Linh: “Máy phát sắp hoạt động. Giữ thêm một chút nữa…”

Nghỉ 10 giây, sửa chữa theo cùng quy tắc. Một rung chấn lớn cắt ngang tiếng bộ đàm.

### Cảnh 6 — Boss: Kẻ Phá Thành

**Đoạn vào boss:** khoảng 10 giây. Khóa sát thương và đồng hồ chiến đấu trong đoạn này. Kẻ Phá Thành bước ra khỏi lớp khói, cắm bộ gây nhiễu xuống quảng trường. Máy phát dừng ở 75%.

AN: “Phát hiện gây nhiễu. Máy phát không thể tiếp tục khởi động.”

Linh: “Đó là đơn vị công thành. Phá hủy nó, chúng ta mới kích hoạt được khiên!”

Thanh máu boss xuất hiện. Đoạn vào kết thúc, mở lại điều khiển chiến đấu. Không sinh thêm địch thường trong trận boss.

**Boss có 300 máu.** Giáp đóng giảm 80% sát thương đấm và gối. Sau mỗi đòn đánh, lõi đỏ ở ngực mở trong 3 giây; đòn thường đánh trúng lõi trong khoảng này gây sát thương gốc nhân 1,5. Xung Hải Đăng gây 80 sát thương bất kể giáp mở hay đóng.

| Đòn boss | Báo hiệu | Cách xử lý | Hậu quả nếu không xử lý |
|---|---|---|---|
| Búa dọc | Một tuyến sáng đỏ, boss giơ tay búa | Chuyển khỏi tuyến bị đánh hoặc giữ khiên nếu còn năng lượng | 20 sát thương robot nếu ở trong vùng; búa đánh xuống mặt đất không gây sát thương máy phát |
| Tia quét ngang | Vạch đỏ ở độ cao ngực, âm báo kéo dài | Gập gối, hạ thân đủ thấp để tia không chạm thân robot | 25 sát thương robot; khiên không chặn loại tia này. Tia không gây sát thương máy phát trong bố cục màn chơi |
| Nạp pháo công thành | Boss hướng vũ khí về máy phát, lõi ngực sáng và hiện đếm ngược 3 giây | Trong lúc nạp, đánh trúng lõi hai lần bằng hai đòn thường hợp lệ, hoặc dùng Xung Hải Đăng | Máy phát mất 15 độ bền nếu nạp hoàn tất. Chặn đúng làm hủy phát bắn |

Khi boss nạp pháo, lõi được coi là mở ngay từ đầu. Nếu phát nạp bị hủy, boss choáng và lõi tiếp tục mở thêm 3 giây. Hai đòn phải thuộc hai lần ra đòn riêng, không được tính hai collider của một đòn. Đòn đấm và gối đều có thể dùng; luôn có cách vượt qua cơ chế này khi chưa đầy năng lượng.

**Pha 1, trên 150 máu:** theo thứ tự búa dọc → tia ngang → nạp pháo; lặp lại. Búa và tia báo trước 1,8 giây; khoảng nghỉ an toàn 3 giây sau đòn. Nạp pháo luôn có đủ 3 giây.

**Pha 2, từ 150 máu trở xuống:** giáp chuyển sang đỏ, bộ đàm nhiễu. Thứ tự đổi thành tia ngang → búa dọc → nạp pháo. Búa và tia báo trước 1,3 giây; khoảng nghỉ và cửa sổ lõi mở vẫn 3 giây. Thời gian nạp pháo giữ 3 giây.

Linh khi vào pha 2: “Nó đang quá tải. Giữ bình tĩnh, chờ lõi ngực mở rồi phản công!”

Đòn boss không chồng lên nhau. Boss ngừng quay về phía người chơi khi đã khóa vùng đánh; vùng cảnh báo hiển thị đúng vùng va chạm. Mỗi lần ra đòn chỉ gây sát thương một lần.

### Cảnh 7A — Chiến thắng

Khi boss hết máu, hủy toàn bộ đòn đang chuẩn bị, vô hiệu hóa sát thương và chuyển sang đoạn kết. Nếu robot và máy phát còn máu sau khi giải quyết toàn bộ sát thương của cùng khung hình, xác nhận thắng.

Boss khựng lại, lõi đỏ nứt rồi tắt. AN: “Gây nhiễu đã chấm dứt. Khởi động khiên Hải Đăng.”

Tiến độ máy phát tăng từ 75 lên 100% trong đoạn kết. Một vòm sáng xanh lan ra, che phủ khu dân cư. Robot đứng trước quảng trường trong ánh bình minh; có thể giữ phản hồi tư thế nhẹ nhưng bỏ qua mọi hành động chiến đấu.

Linh: “Khiên đã hoạt động… Hải Đăng an toàn. Bạn đã giữ được phòng tuyến.”

Hiện kết quả: “NHIỆM VỤ HOÀN THÀNH — Thành phố đã được bảo vệ”, điểm, thời gian chiến đấu, địch hạ, máu còn lại và tỷ lệ đỡ/né thành công. Nút Chơi lại và Về menu.

### Cảnh 7B — Thất bại

Nếu máu robot bằng 0: robot quỳ xuống, ánh sáng lõi tắt. AN: “Đồng bộ gián đoạn. Lạc Hồng không thể tiếp tục chiến đấu.”

Nếu độ bền máy phát bằng 0: máy phát ngừng hoạt động, đèn thành phố tắt dần. Linh: “Máy phát đã bị phá hủy. Chúng ta mất phòng tuyến rồi…”

Hiện đúng nguyên nhân thất bại, điểm hiện tại, nút Thử lại và Về menu. Thử lại đặt lại toàn bộ trận từ đợt 1; giữ hiệu chỉnh hiện tại nếu người chơi vẫn trong khung và chọn Giữ hiệu chỉnh, hoặc cho chọn Hiệu chỉnh lại. Có thể bỏ qua đoạn mở đầu và huấn luyện trong lần chơi lại.

## 9. Thắng, thua và xử lý đồng thời

Thắng: boss bị hạ, robot còn trên 0 máu và máy phát còn trên 0 độ bền. Không thắng chỉ vì đứng chờ đủ lâu hoặc tiến độ máy phát đạt một mốc giữa trận.

Thua ngay khi robot hoặc máy phát bằng 0. Khi boss chết cùng thời điểm với sát thương kết liễu robot/máy phát, xử lý toàn bộ sự kiện sát thương của bước mô phỏng trước rồi xét thua trước thắng; kết quả phải nhất quán giữa các lần chơi.

Địch chết không tiếp tục tấn công. Chỉ chuyển đợt sau khi toàn bộ địch của đợt đã xuất hiện và bị hạ; không coi thời gian chờ xuất hiện là đợt đã hoàn tất. Cảnh báo và đoạn kể chuyện không tự tạo thêm sát thương.

## 10. Điểm và thống kê

- Địch thường: 100 điểm mỗi đơn vị, tổng 10 đơn vị trong cả hai đợt.
- Boss: 1.000 điểm.
- Đỡ thành công: 20 điểm mỗi đòn địch bị khiên giảm sát thương; giữ khiên không chạm đòn không cộng điểm.
- Né thành công: 30 điểm khi một đòn đã khóa vào robot kết thúc mà robot tránh được nhờ chuyển tuyến, nghiêng thân hoặc hạ người. Một đòn địch chỉ có tối đa một thưởng đỡ hoặc né; ưu tiên đỡ nếu đã có tiếp xúc khiên.
- Chỉ khi chiến thắng: cộng 5 × máu robot còn lại và 10 × độ bền máy phát còn lại, dùng giá trị nguyên hiển thị cuối trận.
- Huấn luyện, thời gian tạm dừng và thao tác không gặp địch không sinh điểm.

Tỷ lệ đỡ/né = số đòn địch người chơi đỡ hoặc né thành công / số đòn đã khóa vào robot × 100%. Nếu mẫu số bằng 0 thì hiện “Chưa có dữ liệu”. Đòn chỉ nhắm máy phát không nằm trong mẫu số. Hủy nạp pháo hiển thị thành một thống kê riêng.

Thời gian kết quả chỉ tính lúc chiến đấu đang chạy; không tính hiệu chỉnh, huấn luyện, đoạn kể chuyện, nghỉ giữa đợt hoặc tạm dừng. Điểm và thống kê lưu cục bộ; không cần bảng xếp hạng trực tuyến cho phạm vi này.

## 11. Giao diện và phản hồi

Menu: Bắt đầu, Hướng dẫn, Cài đặt camera, Thoát. Màn hiệu chỉnh có xem trước toàn thân và nút Hiệu chỉnh lại.

Trong trận: góc trái hiển thị máu robot và năng lượng; góc phải hiển thị độ bền máy phát và tiến độ khởi động; phía trên giữa hiển thị đợt hoặc thanh máu boss. Dưới chân robot có dấu tuyến trái–giữa–phải. Cảnh báo đòn địch dùng vùng màu kết hợp biểu tượng và âm báo.

Góc dưới có chỉ báo đồng bộ và hình cơ thể thu nhỏ có thể bật/tắt để người chơi biết có bị ra khỏi khung. Chữ gợi ý dùng hành động dễ hiểu như “Hạ người”, “Đổi tuyến”, “Lõi đang mở”; không hiện tên mô hình, tọa độ khớp hoặc thông tin lập trình trong giao diện chơi.

Khi đánh trúng: âm va chạm kim loại, tia lửa và một nhịp rung camera nhẹ có thể tắt. Khi đỡ đúng: khiên lóe xanh. Khi nhận sát thương: viền đỏ ngắn, thanh máu giảm rõ. Khi năng lượng đầy: âm báo một lần và biểu tượng kỹ năng sáng. Nhạc chuyển từ căng thẳng trong đợt thường sang nhịp mạnh khi boss xuất hiện.

## 12. Mất dấu và tạm dừng

Chất lượng theo dõi phải được xét theo nhóm khớp cần cho hành động. Nếu một tay tạm mất dấu thì tay đó ngừng sinh đòn; nếu hông hoặc chân không rõ thì ngừng đổi tuyến và đòn gối. Không lấy tọa độ cũ làm chuyển động mới, không tính vận tốc đột biến khi khớp xuất hiện trở lại.

Nếu cơ thể không đủ điều kiện điều khiển trong hơn 0,5 giây hoặc dữ liệu camera ngừng cập nhật, tạm dừng toàn bộ mô phỏng chiến đấu: địch, đạn, sát thương, hồi năng lượng, xuất hiện địch và đồng hồ đều dừng. Hiện “Đứng lại vào khung hình để tiếp tục”. Thời gian 0,5 giây là tham số ban đầu cần thử nghiệm.

Sau khi tư thế ổn định trở lại ít nhất 1 giây, hiển thị đếm ngược 3–2–1 rồi mới tiếp tục; xóa trạng thái đấm/gối cũ và yêu cầu trở về tư thế trung tính. Nếu người chơi đã đổi chỗ nhiều, yêu cầu hiệu chỉnh lại. Không trừ máu vì lỗi mất camera. Esc cũng tạm dừng và có nút Tiếp tục, Hiệu chỉnh lại, Về menu.

## 13. Kiến trúc triển khai dự kiến

Camera → chương trình Python/MediaPipe Pose → dữ liệu tư thế có thời gian và độ tin cậy → truyền cục bộ sang Unity → cập nhật bộ xương robot → nhận biết hành động → va chạm và luật chiến đấu → giao diện/phản hồi.

Phần theo dõi cần mô hình Pose Landmarker; bản demo bàn tay đã cài trước đó chưa phải chương trình điều khiển toàn thân của game này. Môi trường cài MediaPipe hiện có tại `/Users/taducduy/Documents/MediaPipe/` có thể được dùng cho bước phát triển tiếp theo, sau khi kiểm tra lại trạng thái thực tế.

Tách chuyển động vị trí gốc của robot trên ba tuyến khỏi tư thế các xương. Vị trí tuyến dựa trên độ lệch hông trong ảnh so với vị trí giữa và vùng hiệu chỉnh; tư thế dùng các hướng khớp sau khi đổi hệ tọa độ. Không coi tọa độ tương đối quanh hông là vị trí tuyệt đối của người chơi trong căn phòng.

Lưu thời gian và số thứ tự khung để bỏ dữ liệu cũ, làm mượt theo thời gian và tránh tăng tốc giả sau mất dấu. Unity cập nhật đối tượng trong luồng chính; phần nhận dữ liệu chỉ cung cấp trạng thái mới nhất. Cần giới hạn khớp, tư thế nghỉ và xử lý bàn chân chạm nền khi chuyển động để hạn chế trượt chân. Đây là các hạng mục cần triển khai và kiểm thử, chưa có mã game tương ứng.

Tài liệu tham khảo cho bước kỹ thuật:

- MediaPipe Pose Landmarker: https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Python
- Unity Humanoid Avatar: https://docs.unity3d.com/Manual/ConfiguringtheAvatar.html

## 14. Danh sách tài nguyên cần chuẩn bị

Một robot người chơi có bộ xương hình người; một mẫu địch xung kích, một mẫu pháo thủ và một boss; một quảng trường với máy phát, công trình nền và ba tuyến rõ ràng. Địch có thể dùng chung khung rồi đổi giáp và màu để giảm khối lượng dựng.

Animation phía địch: di chuyển, chuẩn bị đánh, đánh, trúng đòn, chết; boss thêm ba động tác đặc trưng. Robot người chơi cần tư thế nghỉ và các phản ứng phụ như trúng đòn, đoạn mở đầu/kết thúc; tay chân trong chế độ chiến đấu do hệ thống theo dõi tư thế điều khiển.

Hiệu ứng: khiên, đạn, tia quét, vùng cảnh báo, va chạm, kỹ năng, máy phát và vòm khiên thành phố. Âm thanh: bộ đàm, động cơ, bước chân, va chạm, cảnh báo và nhạc nền. Cần ghi nguồn và quyền sử dụng khi chọn tài nguyên thật; tài liệu này chưa chỉ định asset đã có.

## 15. Mốc triển khai và tiêu chí nghiệm thu

| Mốc | Kết quả cần chứng minh |
|---|---|
| 1. Theo dõi toàn thân | Hiện bộ xương qua camera; thấy hai tay, hai chân, hông và thân; có hiệu chỉnh và xử lý mất dấu |
| 2. Robot làm theo | Video người chơi cạnh robot cho thấy chuyển động liên tục của tay, chân và thân, bao gồm động tác chậm chưa phải đòn đánh |
| 3. Điều khiển chiến đấu | Đấm hai bên, đòn gối hai bên, khiên, chuyển tuyến, hạ người và kỹ năng hoạt động; không lặp sát thương khi giữ tư thế |
| 4. Một vòng chiến đấu | Địch đánh robot/máy phát, máu và năng lượng cập nhật, kết quả thắng/thua đúng |
| 5. Toàn màn | Đủ mở đầu, huấn luyện, hai đợt, boss, kết thúc và chơi lại |
| 6. Đánh giá | Ghi số lần thử, nhận đúng/nhầm từng động tác, độ trễ, FPS và hành vi mất dấu; phân biệt số đo với mục tiêu |

Mỗi động tác thử ít nhất 20 lần cho mỗi người tham gia kiểm thử, bao gồm thử đứng yên để tìm kích hoạt nhầm. Nếu có điều kiện, dùng ít nhất ba người với vóc dáng khác nhau và hơn một điều kiện chiếu sáng. Thử riêng các tình huống một tay khuất, chân ra ngoài hình, camera ngắt, mất dấu giữa cú đấm và đạn đang bay khi tạm dừng. Đây là kế hoạch kiểm thử, không phải kết quả đã đạt.

Kiểm tra boss và máy phát còn 1 máu, boss chết cùng lúc robot chết, đòn đánh đang chờ khi boss chết, địch chưa xuất hiện hết và nghỉ giữa đợt bị tạm dừng. Không chuyển sang thắng khi máy phát đã bị phá hủy.

## 16. Phạm vi chốt của phiên bản 1.0

Một người chơi, một bản đồ, một robot bám chuyển động toàn thân, hai loại địch thường, hai đợt tổng cộng mười địch và một boss hai pha. Có hiệu chỉnh, huấn luyện, máu, năng lượng, bảo vệ máy phát, điểm, thắng/thua, tạm dừng và chơi lại. Trình diễn được người chơi thật và robot cùng khung để chứng minh cơ chế của đề 19.

Các phần mở rộng để sau: nhiều bản đồ, nhiều robot, thay trang bị, chơi mạng, chế độ cốt truyện dài hoặc chạy tự do trong thế giới mở. Hoàn thành phiên bản đã mô tả là mục tiêu triển khai đầu tiên.

Tài liệu này hoàn thành phần kịch bản và luật thiết kế. Game, mô hình nhân vật, liên kết camera–Unity và các thông số cân bằng vẫn cần được xây dựng, thử nghiệm ở các mốc trên.
