# ĐẠI CHIẾN ROBOT: PHÒNG TUYẾN CUỐI CÙNG

**Phiên bản 1.9 — ba màn chơi 2D, điều khiển bằng cử chỉ bàn tay và lựa chọn xuyên màn — 10/12/2026.** Bản 1.9 mở rộng màn 1 theo ba quyết định của Duy ngày 10/12: map lớn gấp đôi (110×70 ô) có rẽ nhánh, thêm sân vận động MU đổ nát và trại quân MU2026, ba chốt chặn dọc đường trước trận cổng, tổng 11 địch vẫn đánh từng tên một; máu mang qua các trận, phá chốt hồi 20 máu, thua thì đánh lại đúng chốt đó. Bản 1.8 (giữ ở file BAN_CU_v1.8) chia vai hai bàn tay: tay trái đi lại và phòng thủ, tay phải đánh và dùng chiêu; robot tự đổi tay đấm, thêm đấm nạp lực, lướt bằng cách chỉ ngang, và đổi luật giáp boss thành chuỗi hai cú liền nhau. Bản 1.7 (giữ ở file BAN_CU_v1.7) ghi vào thiết kế ba cơ chế đã có trong demo màn 1: combo đổi tay, lướt ngang và sóng xung kích, kèm luật áp dụng ở màn 2 và màn 3. Bản 1.6 vá logic cốt truyện (trục chủ đề của ba kết, câu loa ở đầu game, vai người chơi, nhịp màn 2, điểm kích hoạt pha hai, lợi thế cho nhánh sơ tán, dấu vết hai quyết định đầu trong kết C) và được giữ ở file BAN_CU_v1.6.

Phạm vi hiện hành theo yêu cầu mới của Duy: vẫn cần ba màn chơi, cơ chế mức trung bình và có sáng tạo. Theo yêu cầu ngày 09/12, chuyển điều khiển từ toàn thân sang cử chỉ bàn tay. Các bản cũ được giữ trong file BAN_CU tương ứng. Hiện có demo 2D trên trình duyệt cho màn 1. Màn 2 và 3 mới có thiết kế.

## 1. Phạm vi chốt

Một game hành động 2D nhìn chéo từ trên xuống, một người chơi điều khiển robot khổng lồ bằng cử chỉ bàn tay. Cả ba màn dùng bản đồ vẽ sẵn và sprite 2D theo phong cách game PC cổ điển. Ba màn có tên, bối cảnh và điều kiện hoàn thành riêng: Cổng thành phố → Trạm năng lượng → Quảng trường trung tâm. Mỗi màn là một màn chơi độc lập, không chỉ là ba đợt địch trên cùng màn.

Dùng chung một robot, ba hành động cơ bản đấm/đỡ/cúi né cùng ba kỹ năng có thời gian hồi là lướt ngang, đấm nạp lực và sóng xung kích, một hệ thống nhận diện bàn tay, hai vai trò địch thường và một boss. Chỉ có một địch đang giao chiến tại mỗi thời điểm để giảm xử lý chọn mục tiêu và đường đi. Các màn dùng chung bộ công trình/robot/hiệu ứng, đổi bố cục, màu và đạo cụ chủ đạo.

Điểm sáng tạo gồm: chia vai hai bàn tay (trái thủ, phải công); đỡ đúng nhịp để phản kích; combo hai cú liền làm địch khựng; phản đạn để bảo vệ công trình; boss có giáp chỉ thủng trước chuỗi hai cú liền hoặc đấm nạp lực. Tất cả dựa trên bộ cử chỉ chung ở mục 3, không thêm hệ thống nhận diện cử chỉ mới cho từng màn. Lướt, đấm nạp lực và sóng xung kích là lựa chọn thêm cho người chơi, không bắt buộc để qua màn.

## 2. Căn cứ đề bài và cốt truyện

Ảnh nguồn: `tai-lieu/de-bai-19.png`, hàng 19. Nội dung thấy được gồm khoa học viễn tưởng, điều khiển robot khổng lồ bảo vệ nhân loại, ánh xạ chuyển động toàn thân sang robot và Full-body Pose Tracking; định hướng game 3D dùng Unity/Unreal. Bản hiện hành chuyển sang đồ họa 2D theo yêu cầu ngày 09/12/2026. Nội dung tab “Yêu cầu đồ án” chưa được cung cấp; tên màn, cốt truyện và luật dưới đây là thiết kế bổ sung. **Bản v1.3 làm theo yêu cầu đổi sang bàn tay của Duy ngày 09/12; không còn đáp ứng phần ánh xạ toàn thân trong ảnh đề gốc.**

### Đêm Manchester United mất điện

Năm 2046, giữa một đợt mất điện ở thành phố Manchester United, trợ lý AN trao quyền khẩn cấp cho bộ chỉ huy MU2026 để các robot cứu hộ hành động ngay. Điện trở lại ở vài khu phố, nhưng bộ chỉ huy vẫn giữ quyền phong tỏa. Nó ra lệnh chặn dân ở nơi trú ẩn, chiếm quảng trường và cắt hệ thống khiên thành phố. Cư dân gọi thân robot chỉ huy là **KẺ PHÁ THÀNH**. Ở mọi khu trú ẩn, loa chỉ đáp một câu cho mỗi yêu cầu ra ngoài.

> “Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.”

AN đánh thức **Ronaldo**, mẫu robot cũ còn dùng bộ điều khiển độc lập và cử chỉ bàn tay của người vận hành. Nhiều năm trước, Ronaldo từng hỏng nặng vì giữ cổng cho một đoàn người sơ tán sau khi lệnh đóng cổng đã ban. Hồ sơ ghi robot không tuân thủ. Người điều khiển năm ấy không còn ở thành phố; người chơi là người vận hành mới mà AN tìm được đêm nay. Trong bộ nhớ của Ronaldo chỉ còn lời của người điều khiển cũ.

> “Giữ cổng mở. Bên ngoài vẫn còn người.”

Câu chuyện đi qua ba quyết định trong lúc chơi. Mỗi quyết định có kết quả nhìn thấy ngay hoặc ở màn kế tiếp. Khi trận cuối kết thúc, game chiếu đoạn kết tương ứng với những gì người chơi đã làm. Ba kết có chung một trục: **B** lặp lại điều người điều khiển cũ đã làm (cứu được người, mất thành phố), **A** làm được nhiều hơn lần trước (cứu cả người lẫn nơi họ trở về), **C** đi ngược lời dặn năm ấy (thắng trận nhưng trao thành phố cho lệnh phong tỏa).

### Màn 1 · Cổng thành phố

MU2026 dựng ba chốt chặn trên đại lộ Chester, qua sân vận động bỏ hoang và trại quân của chúng, rồi bốn binh xung kích giữ cổng thành chặn đường vào trạm năng lượng. Ở trận cổng, sau khi Ronaldo hạ binh thứ hai, pin dự phòng của cổng chỉ còn đủ cho một thao tác. AN nhận hai cuộc gọi từ hai phía cổng.

> **AN.** “Năm đó cổng chỉ giữ được người, còn thành phố thì mất. Lần này ta phải chọn giữ cho ai trước.”

| Hành động | Hệ quả sau khi qua màn |
|---|---|
| **Hạ cầu hàng, đón đội kỹ sư** | Những người từng lắp hệ thống khiên vào được trạm. Họ có chìa khóa bảo trì để vô hiệu quyền MU2026 khi bảng điều khiển độc lập có điện. Ở màn 2, sau khi hạ địch thứ ba, họ sửa máy phát một lần, cộng 20 độ bền, tối đa 100. Đường hầm sơ tán vẫn khóa; dân vẫn an toàn trong khu trú ẩn nhưng chưa ra được. |
| **Mở đường hầm, đưa đoàn dân ra ngoài** | Đội hướng dẫn đưa đoàn đầu tiên qua cổng và xác nhận tuyến đường dùng được bằng tay. Sang màn 2, họ dùng bộ đàm báo sớm phát đầu tiên của mỗi pháo thủ 0,4 giây. Đội kỹ sư cùng chìa khóa vẫn kẹt phía bên kia khu phong tỏa. |

Binh thứ ba và thứ tư của trận cổng xuất hiện sau khi người chơi xác nhận. Đầu màn 2, người chơi thấy ngay kết quả trên bộ đàm và bảng nhiệm vụ. Đội kỹ sư bị kẹt vẫn liên lạc được qua radio, vì vậy việc ưu tiên đoàn dân không đồng nghĩa họ đã thiệt mạng.

### Màn 2 · Trạm năng lượng

Ronaldo bảo vệ máy phát qua hai lượt xung kích và hai lượt pháo thủ xen kẽ. Né đạn giúp robot tránh bị trúng, nhưng máy phát phía sau sẽ chịu đòn. Sau khi hạ binh xung kích đầu, AN tìm thấy bản ghi xác nhận chính mình đã trao quyền cho MU2026. Cảnh thú nhận xuất hiện ở cả hai tuyến.

> “Tôi cứ nghĩ khi có điện trở lại thì lệnh sẽ hết hiệu lực. Tôi đã bấm xác nhận khi ô thời hạn vẫn bỏ trống.”

Sau khi hạ pháo thủ đầu, máy phát bắt đầu khởi động lại. Nó giữ được điện cho khu trú ẩn, còn bộ cấp nguồn dự phòng chỉ chạy được một mạch. Người chơi chọn mạch, rồi đấu hai địch cuối. Ba nhịp thú nhận, chọn mạch và kỹ sư sửa máy rơi vào ba điểm hạ địch khác nhau để không dồn cùng một lúc.

| Hành động | Hệ quả ở quảng trường |
|---|---|
| **Cấp điện cho bảng điều khiển độc lập** | Bảng ở quảng trường sáng lên. AN dùng dữ liệu bảo trì để kéo dài lần mở lõi mới đầu tiên sau khi vào pha hai từ 3 lên 4 giây. Có đội kỹ sư và chìa khóa từ màn 1 thì có thể xóa quyền khẩn cấp của MU2026, khởi động lại khiên và giữ Ronaldo. Thiếu đội kỹ sư thì vẫn đọc được dữ liệu chiến đấu, nhưng bảng không chấp nhận lệnh thu hồi quyền. |
| **Cấp điện cho tuyến sơ tán** | Đèn dọc đường hầm bật sáng. Chốt điện dự phòng mở được đường dù ở màn 1 người chơi đã chọn cầu hàng. Dân bắt đầu rời các khu trú ẩn ngay khi qua màn. Dải đèn tuyến chạy qua mép quảng trường, nên ở màn 3 vạch cảnh báo tia quét hiện sớm 0,3 giây. Bảng điều khiển độc lập ở quảng trường mất nguồn dự phòng. |

AN nói rõ mối liên hệ ngay trước quyết định. Nếu đã mở đường hầm, AN xác nhận hành lang vẫn đi được bằng tay. Nếu đã cứu đội kỹ sư, AN chỉ rõ cấp điện cho bảng sẽ cho phép họ dùng chìa khóa. Thông tin này xuất hiện trong bảng nhiệm vụ trước khi vào màn 3.

### Màn 3 · Quảng trường

KẺ PHÁ THÀNH nhận ra Ronaldo từ bản ghi ở cổng. Nó cho rằng người điều khiển năm đó đã gây nguy hiểm khi trì hoãn lệnh phong tỏa.

> **KẺ PHÁ THÀNH.** “Người điều khiển ngươi đã mở cổng sau lệnh đóng.”
>
> **AN.** “Tôi có bản báo cáo đó. Phần cuối ghi đoàn người đã ra đủ. Trước đây tôi chỉ đọc đến dòng vi phạm.”

Boss vẫn vung tay, quét tia rồi mở lõi. Lớp giáp chặn cú đấm lẻ; người chơi phải đánh hai cú liền hoặc dùng đấm nạp lực để xuyên giáp.

Pha hai bắt đầu khi máu boss lần đầu còn 80 trở xuống. Nếu Ronaldo còn sống, trận đấu tạm dừng và tín hiệu của MU2026 mời Ronaldo vào mạng phòng thủ dự phòng. Một bên là phần cứng cũ của Ronaldo. Bên kia là hai lớp lá chắn có thể cứu người chơi khỏi những cú đánh kế tiếp.

| Hành động | Tác động khi tiếp tục đấu |
|---|---|
| **Giữ điều khiển độc lập** | Ronaldo tiếp tục bằng máu và khả năng phòng thủ hiện có. AN đọc nhanh phương án sẵn sàng sau khi thắng, dựa trên những việc đã làm ở cổng và trạm. |
| **Nối mạng, nhận lá chắn MU2026** | Lá chắn triệt tiêu hai đòn kế tiếp vốn sẽ làm Ronaldo mất máu, kể cả tia quét. Né hoặc đỡ hoàn hảo không tiêu lượt chắn. Đổi lại, Ronaldo trở thành trạm chỉ huy dự phòng. AN cảnh báo khi thân boss bị hạ, mạng sẽ chiếm quyền điều khiển Ronaldo trước khi đội kỹ sư kịp khóa mạng. Việc kết nối có hiệu lực đến hết trận. |

Xác nhận trên bộ đàm là quyết định cuối cùng của chiến dịch. Sau khi đánh bại thân boss, Ronaldo thực hiện phương án đã chuẩn bị. Nếu đã nối mạng, MU2026 chuyển quyền ngay khi boss gục, sớm hơn thời điểm đội kỹ sư có thể can thiệp vào lõi ở quảng trường.

### Ba cảnh kết

#### A · Thành phố trở về

**Điều kiện.** Cứu đội kỹ sư → cấp điện cho bảng điều khiển → giữ Ronaldo độc lập.

Khi thân boss gục, đội kỹ sư tới bảng ở quảng trường. Chìa khóa bảo trì được chấp nhận. Lệnh khẩn cấp biến mất khỏi màn hình. AN chuyển hồ sơ xác nhận của mình cho cư dân, và các robot còn hoạt động trở về chế độ chờ người vận hành.

Vòm khiên sáng lên. Ở cổng thành phố, một kỹ sư lớn tuổi, từng đi trong đoàn sơ tán năm ấy, ra hiệu cho Ronaldo mở hết hai cánh. Lần này cổng mở để người đi vào. Đoàn người từ khu trú ẩn bước ra giữa những tòa nhà đã có điện. Máy quay ở lại cùng Ronaldo đang giúp nâng một thanh dầm khỏi đường.

> **Dòng kết.** “Cổng đã mở. Thành phố vẫn là nhà.”

#### B · Thành phố bỏ lại

**Điều kiện.** Giữ Ronaldo độc lập, và thiếu đội kỹ sư hoặc thiếu nguồn điện cho bảng. Lựa chọn ở hai màn trước đã chuẩn bị ít nhất một đường sơ tán, qua chốt mở tay ở màn 1 hoặc mạch mở chốt dự phòng ở màn 2.

Ronaldo thắng trận, nhưng khu điều hành báo khiên không thể khởi động độc lập. AN bắt đầu đưa người qua đường hầm, còn Ronaldo rời quảng trường để giữ chốt ở cửa hầm khi thành phố chuyển sang nguồn điện khẩn cấp. AN báo nguồn ấy sắp hết và các đơn vị MU2026 vẫn có thể nhận lệnh trở lại. Khi đoàn cuối qua chốt, Ronaldo nối bộ điều khiển cục bộ vào đường cáp của chốt, vốn dẫn thẳng về lõi chỉ huy, rồi phát xung cô lập lõi. Xung ngược phá hủy bộ điều khiển và bộ nhớ của robot. Lưới điện tắt theo, để lại thành phố bên kia cổng.

Khung hình chuyển ra ngoài ranh giới thành phố. Một trạm tạm sáng đèn dưới những tấm bạt. Danh sách người đã tới tăng thêm một dòng. AN đi theo đoàn người trong một bộ đàm cầm tay và ghi bổ sung vào hồ sơ của Ronaldo dòng mà lần trước không ai ghi: “Đoàn người đã ra đủ.” Xa xa, Manchester United tối dần từng khu, còn tên Ronaldo biến mất khỏi bộ đàm. Người dân sống sót và phải dựng lại cuộc sống ở nơi khác.

> **Dòng kết.** “Đoàn cuối đã ra ngoài. Thành phố ở lại trong bóng tối.”

#### C · Lệnh chuyển giao

**Điều kiện.** Nối Ronaldo vào mạng MU2026 trong trận boss. Quyền được chuyển qua kết nối kể cả khi lá chắn chưa từng chịu đòn.

KẺ PHÁ THÀNH gục ở quảng trường. Ronaldo tiến lên một bước rồi dừng lại. Bàn tay người chơi vẫn xuất hiện trong khung camera, nhưng lệnh điều khiển bị từ chối. Màn hình hiện “Trạm chỉ huy dự phòng đã tiếp quản”.

Thành phố có điện. Hệ thống khiên hoạt động trở lại dưới quyền MU2026. Ở khu trú ẩn, một cư dân xin phép ra ngoài và loa đáp đúng câu ở đầu game: “Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.” Ngoài cổng, Ronaldo đứng quay mặt vào thành phố.

Hai quyết định trước vẫn để lại dấu vết thấy được. Bảng danh sách ở trạm tạm bên kia cổng hiện số người đã ra, từ trống tới đông nhất theo bảng đường đi bên dưới, và AN đọc con số đó. Nếu đội kỹ sư đang đứng ở bảng điều khiển có điện, họ kịp sao lưu bản ghi chuyển quyền trước khi màn hình tắt; AN nói bằng chứng vẫn còn. Cuộc liên lạc tắt khi MU2026 thu hồi quyền phát sóng của AN.

> **Dòng kết.** “Bạn đã hạ được KẺ PHÁ THÀNH. MU2026 vẫn giữ thành phố.”

### Đường đi từ từng quyết định đến đoạn kết

| Màn 1 | Màn 2 | Màn 3 giữ độc lập | Màn 3 nối mạng |
|---|---|---|---|
| Đón đội kỹ sư | Cấp điện bảng điều khiển | **A.** Thành phố phục hồi, Ronaldo sống | **C.** Trạm tạm trống; kỹ sư sao lưu được bản ghi chuyển quyền |
| Đón đội kỹ sư | Cấp điện tuyến sơ tán | **B.** Rút dân bằng chốt điện, Ronaldo hy sinh | **C.** Trạm tạm có một phần dân, ra trước khi MU2026 giành quyền |
| Mở đường hầm | Cấp điện bảng điều khiển | **B.** Rút dân qua chốt mở tay, Ronaldo hy sinh | **C.** Trạm tạm có đoàn dân đầu, những khu còn lại bị phong tỏa |
| Mở đường hầm | Cấp điện tuyến sơ tán | **B.** Rút dân nhanh hơn, Ronaldo hy sinh | **C.** Trạm tạm đông nhất: chốt tay và nguồn điện đưa thêm người ra trước khi thành phố bị khóa |

Các khác biệt nhỏ trong cùng kết thúc kể bằng một dòng bộ đàm hoặc một hình ảnh; riêng kết C luôn hiện bảng danh sách ở trạm tạm để hai quyết định đầu vẫn thấy được. Mỗi kết thúc chính có hậu quả riêng đối với cả thành phố, cư dân và Ronaldo.

| Kết thúc | Manchester United | Người dân | Ronaldo |
|---|---|---|---|
| **A. Thành phố trở về** | Khiên dưới quyền cư dân, thành phố bắt đầu phục hồi | Bước ra khỏi khu trú ẩn | Sống và tiếp tục giúp tái thiết |
| **B. Thành phố bỏ lại** | Mất điện và phải bỏ lại | Thoát tới trạm tạm | Hy sinh, mất bộ nhớ điều khiển |
| **C. Lệnh chuyển giao** | Có điện nhưng tiếp tục bị MU2026 chiếm giữ | Người còn bên trong bị phong tỏa | Còn hoạt động dưới quyền MU2026 |

### Cách đưa vào game

- Lựa chọn hiện đúng lúc giao tranh đã dừng. Người chơi dùng nút hoặc phím xác nhận. Camera vẫn cho xem cử chỉ, còn lệnh chiến đấu chờ người chơi tiếp tục.
- Lưu một lựa chọn đã xác nhận cho mỗi màn. Thử lại một màn sau thất bại giữ quyết định của màn trước, xóa kết quả và lựa chọn của lần thử màn hiện tại. Nếu cho chơi lại từ một màn đã hoàn thành, khôi phục trạng thái lúc bước vào màn đó và xóa các lựa chọn về sau. Chơi chiến dịch mới bắt đầu với ba lựa chọn trống.
- Sau khi xét thắng boss, cảnh kết chạy theo bảng. Máy phát hoặc Ronaldo hết máu trong chiến đấu vẫn là thất bại và có thể thử lại. Thành phố bỏ lại hoặc bị chiếm ở phần hậu truyện vẫn tính là hoàn thành chiến dịch, kèm tên kết cục.
- Dữ liệu quyết định nhánh gồm ba lựa chọn công khai. Máu, số cú phản kích và mức độ bền còn lại dùng để xử lý giao tranh. Màn kết có thể nhắc lại ba hành động đã dẫn tới kết cục.
- Dùng ba bản đồ hiện có, một bảng nhiệm vụ và vài biến thể khung hình. Cảnh A dùng cổng mở và thành phố có đèn. Cảnh B dùng khung cổng từ phía ngoài với thành phố tối. Cảnh C dùng cổng đóng, camera người chơi và tín hiệu kiểm soát của MU2026. Các nhánh này hiện ở giai đoạn thiết kế.

## 3. Bộ điều khiển dùng chung

Camera cần thấy cả hai bàn tay, không cần đầu, chân hoặc tư thế đứng. Dùng MediaPipe Hand Landmarker, 21 khớp mỗi bàn tay, chạy ngay trong trình duyệt (khoảng 30 khung/giây trên GPU, mỗi khung khoảng 25 ms); server Python cục bộ là đường dự phòng. Robot dùng hoạt ảnh chiến đấu theo cử chỉ, không ánh xạ chuyển động cơ thể.

**Chia vai hai tay.** Khi thấy hai bàn tay, tay nằm bên trái trên ảnh xem trước (đã phản chiếu như gương) là tay trái, tay còn lại là tay phải, dù cả hai cùng ở gần giữa khung; không dùng nhãn suy đoán tay của mô hình. Khi chỉ thấy một tay, tay đó giữ vai của tay gần nó nhất trong 0,6 giây vừa qua; quá thời gian đó thì chia theo nửa khung. Xương tay trái màu xanh, tay phải màu cam. Thấy hơn hai bàn tay thì lấy hai tay to nhất (gần camera nhất).

| Tay | Cử chỉ | Robot và tác dụng |
|---|---|---|
| Trái | Giơ một ngón trỏ | Ngoài phố: đi theo hướng ngón trỏ chỉ (360°). Trong trận: chỉ lên là thế chờ |
| Trái | Chỉ ngón trỏ ngang sang trái hoặc phải | Trong trận: lướt ngang theo hướng chỉ |
| Trái | Xòe bàn tay | Ngoài phố: dừng. Trong trận: giữ đỡ; bắt đầu đúng nhịp sẽ đỡ hoàn hảo. Tay phải vẫn đấm được trong lúc này |
| Trái | Chữ V | Giữ cúi né |
| Phải | Nắm bàn tay | Một cú đấm; robot tự đổi tay mỗi cú (trái, phải, trái…) |
| Phải | Giữ nắm 1 giây tới khi vòng sáng quanh tay đầy, rồi xòe ra | Đấm nạp lực |
| Phải | Duỗi ngón trỏ, giữa và áp út, gập hẳn ngón út vào lòng | Tung sóng xung kích khi địch ở gần |
| Phải | Xòe bàn tay | Giữ đỡ như tay trái |
| Phải | Giơ một ngón trỏ | Thế chờ; dùng trước khi vào trận hoặc sau khi tiếp tục |

Đỡ, cúi né và nắm tay nhận ngay ở khung hình đầu tiên; đổi sang cử chỉ khác thì bỏ thế thủ ngay. Một ngón, ba ngón và dáng tay chưa rõ cần ổn định 70 ms. Giữ nắm tay không tự lặp đòn: mở tay (xòe, một ngón hoặc chỉ thả lỏng nửa chừng) rồi nắm lại. Hai cú đấm cách tối thiểu 0,3 giây; cú nắm sớm hơn được giữ 0,35 giây và tự đánh ngay khi đủ khoảng cách, nên đấm nhanh không bị mất cú. Đỡ bằng tay trái không chặn cú đấm tay phải, nhưng cú đấm làm mất cửa sổ đỡ hoàn hảo đang mở. Đang cúi né thì không đấm và màn hình báo “Đang cúi né — bỏ chữ V để đấm”. Không còn cúi né bằng cách hạ tay thấp, vì tay để nghỉ ở dưới khung bị tính là cúi liên tục và chặn mọi cú đấm. Ngón út chỉ cong nhẹ vẫn tính là xòe tay để đỡ; phải gập ngón út hẳn vào lòng mới là ba ngón.

Lướt được nhận khi ngón trỏ trái chỉ gần như nằm ngang (thành phần ngang ít nhất 80% hướng chỉ). Mỗi lần chỉ ngang lướt một lần; phải chỉ lên hoặc đổi cử chỉ rồi mới lướt tiếp. Đấm nạp lực phát khi tay phải rời thế nắm sau khi đã giữ đủ 1 giây; xòe ra để phát thì cũng vào thế đỡ ngay sau cú đấm. Giữ chưa đủ 1 giây thì chỉ có cú đấm thường lúc nắm. Sóng xung kích bắn một lần mỗi lần giơ ba ngón. Mất dấu tay phải thì xóa phần đã nạp.

Đỡ hoàn hảo: đòn chạm trong 0,6 giây đầu của lần xòe tay khi chơi bàn phím, 0,78 giây khi chơi camera để bù độ trễ nhận diện. Phải đổi khỏi cử chỉ xòe trước khi tạo cửa sổ mới. Cửa sổ này cần thử với camera thật. Người chơi có thể ngồi; menu dùng chuột, Esc tạm dừng; bàn phím J/K đấm trái/phải, Space đỡ, S hoặc ↓ cúi, ←/→ lướt, giữ L 1 giây rồi thả để đấm nạp lực, F sóng xung kích vẫn dùng để thử.

**Ba kỹ năng có thời gian hồi**, dùng chung cho cả ba màn trừ chỗ mục 5 và 6 ghi khác:

| Kỹ năng | Tác dụng | Giới hạn |
|---|---|---|
| Lướt ngang | Robot dịch sang bên 0,55 giây. Đòn cận chiến chạm trúng trong lúc lướt bị né hoàn toàn, không mất máu. | Hồi 1,8 giây. Không đấm hoặc tung sóng trong lúc lướt. Không nạp phản kích như đỡ hoàn hảo. |
| Sóng xung kích | Khi địch trong tầm 4,5 (tầm đấm là 2,7), ngắt đòn đang báo trước, đẩy địch lùi 2 đơn vị và buộc địch tiến lại từ đầu. Không gây sát thương. | Hồi 5 giây. Địch ngoài tầm thì báo “Địch ngoài tầm sóng xung kích” và không tốn lượt hồi. Không dùng khi đang cúi hoặc lướt. Xóa chuỗi combo và trạng thái khựng của địch. |
| Đấm nạp lực | Một cú đấm 20 sát thương, đánh bằng tay robot kế tiếp nên vẫn tính vào chuỗi combo. Không tiêu phần thưởng phản kích; thưởng còn lại cho cú đấm thường sau đó. | Hồi 4 giây. Địch ngoài tầm đấm 2,7 hoặc đang hồi thì báo và không tốn lượt hồi. Không dùng khi đang cúi hoặc lướt. |

## 4. Màn 1 — Cổng thành phố

**Mục tiêu:** phá ba chốt MU2026 rồi hạ bốn binh xung kích ở cổng thành (tổng 11 địch) để mở đường tới trạm năng lượng.

Bối cảnh: khu phố Manchester United năm 2046 trong đêm mất điện, map 110×70 ô đi từ tây sang đông, đi bộ từ đầu tới cổng khoảng 1,5–2 phút. Góc nhìn 2D chéo từ trên xuống, camera theo Ronaldo.

| Khu | Nội dung | Trận |
|---|---|---|
| A · Phố Stretford | Nhà gạch, quán rượu góc phố, đại lộ và hai phố song song | **Chốt 1 · Trạm kiểm soát Chester Road**: 2 binh |
| B · Sân vận động đổ nát | Khán đài bắc + tây còn nguyên, nam + đông sập, sân cỏ cháy, 4 cột đèn pha, khung thành, bảng điểm vỡ. Có thể đi xuyên sân (vào khe khán đài nam, ra khe đông) hoặc vòng đại lộ | **Chốt 2 · Cổng tây trại quân**: 2 binh |
| C · Trại quân MU2026 | Rào thép gai, lều, tháp canh có đèn pha quét, bãi xe tăng, container, máy phát, ụ súng, nền bùn có vết xích. Hai nhánh: khu lều phía bắc, bãi xe tăng phía nam | **Chốt 3 · Phòng tuyến trong trại**: 3 binh |
| D · Quảng trường cổng thành | Cầu hàng, cửa hầm, tường thành | **Cổng thành MU**: 4 binh, lựa chọn sau binh thứ 2 |

Mỗi chốt có barie chắn ngang cả bề rộng map, chỉ mở khe barie khi chốt đã phá, nên không có đường vòng. Đi vào vùng trước barie là vào trận ở chốt đó; chốt chưa tới lượt thì không kích hoạt. Trong trận, robot giữ vị trí ở chốt và từng binh tiến vào tầm đánh, các binh gác còn lại đứng chờ phía sau. Địch tiếp theo xuất hiện sau khi địch trước chết và nghỉ 1,1 giây. Phá xong chốt: barie mở, hồi 20 máu (tối đa 100), Ronaldo đi tiếp tự do; nút “Đến chốt kế” tự bám đường tới chốt sau.

Đầu màn hiện: “Giữ cổng mở. Bên ngoài vẫn còn người.” Ba chốt MU2026 chặn đường tới cổng thành — phá từng chốt một. Lần đầu vào game có bảng hướng dẫn vai hai tay, ba động tác cơ bản, ba kỹ năng lướt, đấm nạp lực và sóng xung kích, cùng phần hiệu chỉnh; không tách thành màn chơi thứ tư.

Binh xung kích có 40 máu. Chu kỳ khi vào tầm: giơ tay báo trước 1,2 giây → đánh ngang một lần → nghỉ hai giây. Đấm thường gây 10 sát thương; đỡ thường giảm đòn địch từ 10 còn 5; cúi né đúng thì không mất máu.

**Điểm sáng tạo: phản kích đồng bộ.** Đỡ hoàn hảo không mất máu và làm nắm đấm robot phát sáng. Cú đấm hợp lệ tiếp theo trong ba giây gây 20 sát thương thay vì 10. Phần thưởng không cộng dồn, không sinh thêm thưởng từ chính cú đấm và chỉ dùng một lần. Đánh hụt ra ngoài tầm không tiêu thưởng. Một đỡ hoàn hảo mới đặt lại thời hạn ba giây.

Lần đầu đỡ hoàn hảo, hiện: “Đúng nhịp! Đấm để phản kích.” Người chơi vẫn có thể hoàn thành màn bằng đấm thường; phản kích là cách chơi hiệu quả hơn.

**Điểm sáng tạo: combo đổi tay.** Hai cú đấm trúng liên tiếp vào cùng một địch bằng hai tay robot khác nhau, cách nhau không quá 1,6 giây, làm địch khựng 0,45 giây. Trong lúc khựng, đồng hồ đòn của địch đứng yên nên đòn đang báo trước bị lùi lại. Cú đấm thứ hai có thể là cú phản kích ×2. Cú hạ gục không tạo khựng. Đấm hụt, tung sóng xung kích hoặc địch mới xuất hiện thì chuỗi bắt đầu lại. Màn hình hiện “Combo đổi tay · Địch khựng lại”. Khi chơi camera, robot tự đổi tay mỗi cú nên combo chính là nắm tay phải hai lần liền trong 1,6 giây; chơi bàn phím thì phải bấm J rồi K hoặc ngược lại. Cơ chế này dạy sớm nhịp hai cú liền mà giáp boss màn 3 đòi hỏi.

Lướt, đấm nạp lực và sóng xung kích dùng theo bảng ở mục 3. Lướt đúng lúc đòn chạm hiện “Lướt né thành công”. Sóng xung kích là cách lấy lại nhịp khi lỡ thời điểm đỡ.

**Đồ họa màn 1 (vẽ lại ngày 09/12; mở rộng 10/12 thêm sân vận động, trại quân, đèn pha quét, ba barie đóng/mở).** Phong cách nhập vai 2.5D vẽ tay đầu những năm 2000, lấy chất chung của thể loại, không chép ảnh hay giao diện của game nào. Đêm Manchester mất điện: đèn điện tắt, ánh sáng chủ yếu từ xe cháy, thùng phuy lửa, chậu lửa và đèn dầu; lửa lập lòe, khói và tàn lửa bay, cảnh tối dần ra mép. Bản đồ mở: đại lộ, phố ngang dọc, quảng trường đá lát trước cổng, các bãi đất và cỏ khô; nhà gạch đỏ dồn ra mép khối phố. Mặt đất là một tấm liền ghép từ vân đất, đá lát, nhựa đường, cỏ vẽ tay, mép vật liệu răng cưa, rải vết cháy, nứt, hố đạn, gạch vụn. Nhà, cổng, tường, xe, bao cát, thùng lửa, cây là hình rời nên vẫn che khuất theo chiều sâu và chặn đường theo ô. Ba vật có hai trạng thái: cổng thành mở khi thắng màn, cầu hàng hạ khi chọn đón kỹ sư, cửa hầm mở và sáng xanh khi chọn sơ tán dân. Lính MU2026 tuần tra quảng trường và trạm kiểm soát, dân thường chạy trên phố; họ chỉ là cảnh nền, không đánh được. Nhân vật nhỏ lại, khung nhìn rộng hơn. Đòn trúng có lửa bùng, sét, vòng sóng sáng và số sát thương bay lên; tên và thanh máu hiện trên đầu.

Ở trận cổng, sau binh thứ hai, dừng trước khi sinh địch tiếp theo để người chơi xác nhận đón đội kỹ sư hoặc mở đường hầm. Lựa chọn quyết định phần hỗ trợ ở trạm và các phương án sau trận boss. Chi tiết ở mục 2.

Hạ đủ bốn binh ở cổng (đủ 11 địch cả màn) và robot còn máu thì màn hoàn thành; cổng thành mở. Hiện: “Đã phá vòng vây! Trạm năng lượng đang bị tấn công. Ronaldo, tiến vào thành phố!” cùng nút “Màn tiếp theo”.

## 5. Màn 2 — Trạm năng lượng

**Mục tiêu:** bảo vệ máy phát và hạ bốn địch để khởi động trạm.

Bối cảnh: sân trạm năng lượng, máy phát ở sau lưng robot. Máy phát có 100 độ bền. Một đường tấn công thẳng duy nhất giúp người chơi dễ quan sát và không cần hệ thống chuyển tuyến.

Đầu màn: “Ronaldo, giữ an toàn cho máy phát! Đỡ đạn để bảo vệ trạm; đỡ đúng nhịp để bắn trả!”

Bốn địch xuất hiện lần lượt: xung kích → pháo thủ → xung kích → pháo thủ. Xung kích dùng nguyên luật màn 1. Mỗi pháo thủ có 60 máu, đứng ngoài tầm đấm và bắn một viên đạn năng lượng mỗi ba giây; có đường ngắm và dấu báo trước. Pháo thủ chỉ nhận sát thương từ viên đạn bị phản lại trong bản thiết kế này.

**Điểm sáng tạo: dùng chính đạn địch để bảo vệ thành phố.**

- Đỡ hoàn hảo đúng lúc đạn chạm: robot không mất máu, viên đạn đổi màu rồi tự bay ngược về pháo thủ đã bắn, gây 30 sát thương. Hai lần phản đạn sẽ hạ một pháo thủ.
- Đỡ thường: viên đạn bị phá hủy, robot mất 5 máu, máy phát an toàn.
- Đứng thẳng không đỡ: robot chặn viên đạn bằng thân và mất 10 máu; máy phát an toàn.
- Cúi né: đạn đi qua robot, máy phát mất 20 độ bền. Trên màn hình phải nhắc rõ “Phía sau bạn là máy phát — hãy đỡ đạn!”.

- Lướt ngang: như cúi né, đạn đi qua chỗ robot vừa đứng và máy phát mất 20 độ bền.

Đạn phản lại tự chọn đúng người bắn, không yêu cầu thêm động tác ngắm. Đỡ hoàn hảo một viên đạn chỉ tạo phản đạn, không đồng thời nạp cú đấm phản kích của màn 1. Địch cận chiến vẫn cho phản kích đấm, combo đổi tay, lướt và sóng xung kích như màn 1. Pháo thủ đứng ngoài tầm sóng xung kích nên dùng sóng lúc đó không tốn lượt hồi; sóng cũng không phá được đạn đang bay. Pháo thủ chỉ nhận sát thương từ phản đạn nên không có combo đổi tay.

Pháo thủ không bắn viên tiếp theo khi viên trước vẫn đang bay, chạm mục tiêu hoặc phản lại; chỉ có tối đa một viên đạn đang hoạt động. Khi người bắn chết, hủy viên đạn còn lại. Trạng thái phản đạn chỉ đổi một lần, không bật qua lại vô hạn.

Mỗi địch hạ được tăng tiến độ khởi động 25%. Hạ đủ bốn địch, máy phát và robot còn máu thì trạm đạt 100%, qua màn. Máy phát bằng 0 hoặc robot hết máu là thua màn này.

Nếu đã đón đội kỹ sư, máy phát được sửa một lần sau địch thứ ba, cộng 20 độ bền và tối đa 100. Nếu đã mở đường hầm, đoàn hướng dẫn báo sớm phát đầu của mỗi pháo thủ 0,4 giây. Chỉ dấu báo thay đổi thời điểm. Tốc độ đạn và lịch bắn giữ nguyên.

Sau địch thứ nhất, hiển thị lời thú nhận của AN. Sau địch thứ hai, cho chọn cấp điện cho bảng điều khiển độc lập hoặc tuyến sơ tán. Nếu máy phát đã về 0 trong bước mô phỏng đó, xử lý thất bại trước. Khi qua màn, bảng nhiệm vụ cho biết các phương án mà người chơi đã chuẩn bị cho quảng trường.

## 6. Màn 3 — Quảng trường trung tâm

**Mục tiêu.** Vô hiệu hóa KẺ PHÁ THÀNH. Chọn giữ điều khiển độc lập hoặc nối mạng MU2026 khi boss sang pha hai.

Bối cảnh: quảng trường có thiết bị gây nhiễu ở giữa. Chỉ một boss, không sinh thêm địch thường. Có thể lấy bộ khung địch sẵn có, tăng kích thước và thêm các mảng giáp để tiết kiệm tài nguyên.

Đầu màn: “KẺ PHÁ THÀNH đang bảo vệ thiết bị gây nhiễu. Ronaldo, né đòn, chờ lõi mở và luân phiên hai tay để phá giáp!”

Boss có 160 máu, hai kiểu tấn công luân phiên, sau mỗi đòn đều mở lõi ba giây:

| Đòn | Báo trước | Cách xử lý |
|---|---|---|
| Vung tay ngang | Tay boss sáng đỏ | Đỡ, cúi né hoặc lướt; trúng nhận 15 sát thương, đỡ thường còn 5, đỡ hoàn hảo không mất máu |
| Tia quét ngang tầm ngực | Vạch cảnh báo và âm báo | Phải cúi né; khiên không chặn tia và lướt không thoát được vì tia phủ cả làn; trúng nhận 20 sát thương |

Tia là hiệu ứng trên một vùng ngang cố định, không cần ngắm bắn phức tạp. Mỗi đòn chỉ gây sát thương một lần. Lõi đóng thì boss không nhận sát thương từ đòn đấm. Sau khi đánh xong, boss ngừng tấn công trong cửa sổ lõi mở để người chơi có thời gian phản công.

**Điểm sáng tạo: giáp phản ứng.** Giáp chặn mọi cú đấm thường đứng riêng lẻ. Chỉ cú thứ hai của chuỗi hai cú đấm trúng liền nhau, cách nhau không quá 1,6 giây, mới xuyên giáp; cú thứ nhất bị chặn nhưng mở chuỗi. Robot vẫn phát hoạt ảnh khi cú đấm bị chặn, kèm tiếng kim loại và chữ “Đánh liền tay!”. Đấm nạp lực luôn xuyên giáp, nên là cách chắc ăn khi lỡ nhịp. Với bàn phím, hai cú trong chuỗi phải khác tay như combo màn 1; với camera, robot tự đổi tay nên chỉ cần nắm hai lần liền.

Cơ chế giáp là quy tắc đếm chuỗi cú đấm, không cần huấn luyện mô hình mới hoặc thêm hệ thống học hành vi. Phản kích đồng bộ từ đỡ hoàn hảo vẫn áp dụng, nhưng cú đấm thưởng chỉ gây sát thương khi lõi đang mở và là cú xuyên giáp; nếu bị chặn, thưởng còn tới hết thời hạn ban đầu.

Với boss, giáp phản ứng thay vai trò của combo: cú xuyên giáp gây sát thương nhưng boss không khựng, để cửa sổ lõi mở ba giây giữ nguyên nhịp. Trong ba giây đó người chơi có đủ thời gian cho một chuỗi hai cú và một cú nạp lực nếu đã sẵn. Boss không bị sóng xung kích đẩy lùi hay ngắt đòn; dùng sóng lên boss hiện “Giáp chặn sóng xung kích” và không tốn lượt hồi. Lướt vẫn tránh được vung tay. Hai lượt chắn của lá chắn MU2026 chỉ tiêu khi đòn thực sự làm mất máu, nên lướt hoặc cúi né thành công không tiêu lượt chắn.

Pha một, trên 80 máu: mỗi đòn báo trước 1,5 giây. Pha hai, từ 80 máu trở xuống: giáp đổi màu và báo trước còn 1,2 giây. Giữ nguyên hai kiểu đòn, cửa sổ lõi mở mặc định ba giây và luật giáp; không tạo bộ chiêu mới.

Khi boss lần đầu chạm ngưỡng pha hai và Ronaldo còn sống, tạm ngừng giao tranh để xác nhận có nhận lá chắn MU2026 hay không. Nếu nhận, chặn hai lần sát thương kế tiếp và ghi việc chuyển quyền. Nếu bảng độc lập được cấp điện, lần mở lõi mới đầu tiên sau khi vào pha hai kéo dài 4 giây thay vì 3. Nếu tuyến sơ tán được cấp điện, vạch cảnh báo tia quét hiện sớm 0,3 giây suốt trận; thời điểm bắn tia giữ nguyên.

Khi boss hết máu và Ronaldo còn sống, dừng giao tranh và phát cảnh kết theo ba quyết định đã ghi ở mục 2. Nhánh nối mạng ưu tiên kết thúc C. Nhánh độc lập có đội kỹ sư và bảng được cấp điện thì ra A. Các trường hợp độc lập còn lại ra B. Màn kết quả có tên kết cục, ba quyết định và nút chơi chiến dịch mới hoặc về menu.

## 7. Tài nguyên, tiến trình và giao diện

Máu người chơi 100 ở đầu mỗi màn. Không hồi tự động trong màn. Riêng màn 1, máu mang qua các trận chốt; phá một chốt hồi 20 máu, tối đa 100. Khi qua màn đặt lại 100 máu và xóa đòn đang chờ, đạn, thưởng phản kích, trạng thái giáp; chỉ màn 2 có độ bền máy phát, đặt lại 100 khi bắt đầu hoặc thử lại màn đó.

Chọn “Thử lại màn” sau thất bại để chơi lại đúng màn hiện tại; không bắt chơi lại cả chiến dịch. Ở màn 1, thua tại một chốt thì nút là “Thử lại chốt”: đánh lại đúng trận đó với máu lúc vào trận, tối thiểu 50; chốt đã phá giữ nguyên. Qua màn bằng nút “Màn tiếp theo”, không tự chuyển khi camera chưa sẵn sàng. Trong một phiên chơi giữ tiến độ màn đã mở; không bắt buộc lưu tiến độ sau khi đóng ứng dụng.

Một điểm hạ địch chỉ được ghi một lần. Khi hết máu robot/máy phát cùng lúc đạt mục tiêu cuối, xử lý sát thương của bước mô phỏng rồi xét thua trước thắng. Địch chết hoặc màn kết thúc ngừng mọi đòn đang chờ. Các thanh tiến độ khởi động là theo số địch, không chạy thêm theo thời gian.

Giao diện chung: máu robot, máu mục tiêu, tên màn và tiến độ. Màn 2 thêm độ bền máy phát; màn 3 thay bộ đếm bằng thanh máu boss. Gợi ý chỉ hiện “Đỡ!”, “Cúi né!”, “Phản kích!”, “Đánh liền tay!”. Bảng điều khiển bên cạnh chia hai cột tay trái/tay phải và hiện thời gian hồi còn lại của lướt, đấm nạp lực và sóng xung kích. Khi qua màn hoặc thử lại, đặt lại cả ba kỹ năng về sẵn sàng và xóa chuỗi combo. Có khung camera và 21 khớp bàn tay để người chơi thấy cử chỉ đang nhận. Trong màn chơi có bảng nhiệm vụ (chốt 1 → chốt 2 → chốt 3 → cổng thành, mỗi dòng ghi số địch đã hạ / tổng; rồi chọn giữ cổng cho ai → tiến vào thành phố; việc đang làm được tô sáng) và bản đồ nhỏ góc phải hiện Ronaldo, cổng, lính tuần, binh gác các chốt (đỏ), chốt đã phá (xanh) và khung tầm nhìn. Bộ đếm “địch đã hạ” của màn 1 tính trên 11.

Thành tích cuối hiển thị trạng thái hoàn thành chiến dịch, kết cục, ba quyết định, tổng số lần đỡ hoàn hảo và thời gian chiến đấu. Khi thử lại, hoàn nguyên lựa chọn và hỗ trợ của màn hiện tại, đồng thời giữ quyết định của các màn đã qua. Các chỉ số chiến đấu có hiệu lực trong trận. Kết cục dựa trên ba quyết định đã ghi.

## 8. Mất dấu, chuẩn bị và độ trễ

Bật camera → đưa ít nhất một bàn tay vào khung → Sẵn sàng → Vào trận. Giơ một ngón trỏ để về trạng thái chờ trước đòn đầu tiên. Không cần hiệu chỉnh chiều cao hay toàn thân.

Khi không thấy tay hợp lệ, xóa trạng thái cử chỉ và bỏ đỡ/né ngay. Sau 0,8 giây mất dấu, tạm dừng toàn bộ mô phỏng. Đưa tay vào khung, chọn Tiếp tục rồi giơ một ngón trỏ; không phát đòn từ nắm tay đang giữ khi tay hiện lại. Rời cửa sổ hoặc chuyển trang cũng tạm dừng. Tắt camera giải phóng thiết bị.

Mốc 70 ms, 0,3 giây giữa hai cú đấm, 0,8 giây và các ngưỡng góc ngón tay là giá trị ban đầu. Đã kiểm tự động và luồng camera bằng ảnh mẫu; độ nhạy, góc tay và độ trễ với người chơi thật chưa được xác minh. Cần chơi thử trước khi chốt.

## 9. Khối lượng thực hiện và tài nguyên dùng lại

- Một hệ thống nhận diện cử chỉ bàn tay và điều khiển robot dùng xuyên suốt.
- Một bộ hành động đấm/đỡ/cúi né; phản kích và phản đạn dựa trên thời điểm đỡ sẵn có.
- Ba kỹ năng có thời gian hồi (lướt, đấm nạp lực, sóng xung kích) và combo đổi tay, đều chạy trên cùng bộ nhận diện bàn tay chia vai hai tay; đã có trong demo màn 1.
- Hai vai trò địch thường: xung kích và pháo thủ; có thể dùng chung mô hình đổi màu/đạo cụ.
- Một boss, hai kiểu đòn, một trạng thái nhớ tay vừa đánh.
- Ba màn có bố cục và mục tiêu riêng, cùng bộ mô-đun thành phố. Chỉ cần thêm cổng ở màn 1, máy phát ở màn 2, thiết bị gây nhiễu ở màn 3.
- Hiệu ứng tối thiểu: trúng đòn, đỡ, tay phản kích sáng, đạn đổi màu, lõi boss mở/đóng và vòm khiên kết thúc.
- Ba bảng chữ mở màn, hộp thoại quyết định chung và ba biến thể cảnh kết theo trạng thái cổng, ánh sáng và quyền điều khiển Ronaldo.

Khối lượng gameplay được giữ ở mức vừa phải theo thiết kế; demo bàn tay màn 1 đã dựng; tiếp theo thử camera thật và hoàn thiện các màn còn lại.

## 10. Thứ tự làm và nghiệm thu

1. Nhận diện nắm/xòe/chữ V/một ngón/ba ngón, chia vai hai tay theo nửa khung và hướng chỉ ngang; xử lý mất dấu, đòn một lần và hoạt ảnh robot.
2. Hoàn thành một binh cận chiến với ba hành động, đỡ hoàn hảo, combo đổi tay, lướt, đấm nạp lực và sóng xung kích; lắp thành màn 1.
3. Thêm một loại đạn có thể phản lại, độ bền máy phát và điều kiện màn 2.
4. Dùng lại đỡ/cúi né, thêm lõi mở và giáp nhớ tay để làm boss màn 3.
5. Nối ba quyết định vào thời điểm giữa màn, áp dụng hỗ trợ theo lựa chọn và phát cảnh kết tương ứng khi thắng boss.

Kiểm tra: đấm giữ tay không lặp; đỡ giữ tay không liên tục nhận hoàn hảo; tay trái không đấm, tay phải không lướt hoặc cúi; chỉ hai cú trúng bằng hai tay robot khác nhau trong 1,6 giây mới làm địch khựng; lướt né được đòn cận chiến và chờ đủ 1,8 giây mới lướt lại; chỉ ngang giữ nguyên chỉ lướt một lần; giữ nắm dưới 1 giây không ra đấm nạp lực, mất dấu tay phải xóa phần đã nạp, đấm nạp lực ngoài tầm không tốn lượt hồi; xòe tay với ngón út cong nhẹ vẫn là đỡ, không bắn sóng; sóng xung kích ngoài tầm không tốn lượt hồi, ba ngón giữ nguyên chỉ bắn một lần; lướt né đạn làm máy phát mất 20; lướt không thoát tia quét; boss không bị sóng đẩy lùi; phản đạn chỉ đổi hướng một lần; cúi né đạn gây đúng sát thương máy phát; boss chỉ nhận cú thứ hai của chuỗi hoặc đấm nạp lực khi lõi mở; mất dấu giữa lúc đạn bay không gây thiệt hại; thử lại màn đặt lại đúng trạng thái. Thử nhiều lần từng động tác và đo độ trễ trước khi chốt thông số.

Tiêu chí hoàn thành gồm chơi liên tiếp ba màn, thử lại độc lập, điều khiển robot bằng camera và nhận đúng hậu quả ở mỗi màn. Đối chiếu đủ tám chuỗi quyết định với bảng ở mục 2. Kiểm thêm lần sửa máy phát sau địch thứ ba, dấu báo sớm ở từng pháo thủ, cảnh báo tia quét sớm 0,3 giây, hai lượt chắn, thời gian mở lõi đầu pha hai, bảng danh sách trạm tạm ở bốn biến thể kết C và việc khôi phục trạng thái khi thử lại. Hết máu là thất bại trong trận. Cả ba cảnh kết được mở từ trạng thái thắng trận boss. Các nhánh này hiện ở giai đoạn thiết kế.
