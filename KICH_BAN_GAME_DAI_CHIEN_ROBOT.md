# ĐẠI CHIẾN ROBOT: PHÒNG TUYẾN CUỐI CÙNG

**Phiên bản 2.0 — ba màn chơi 2D, điều khiển bằng cử chỉ bàn tay và lựa chọn xuyên màn — 13/12/2026.** Bản 2.0 làm sâu lối chơi màn 1 theo yêu cầu của Duy ngày 13/12, chỉ dùng lại cử chỉ tay đang có: bốn màu đòn (vàng đỡ, lam cúi, đỏ và đạn lướt) với vòng báo trước thu hẹp và nhịp ngẫu nhiên; năm loại địch thường (binh xung kích, binh khiên, lính súng, lính nặng, binh liên hoàn), tối đa hai địch cùng lúc; trùm cổng thành TƯỚNG GÁC CỔNG ba giai đoạn; lõi năng lượng và thẻ nâng cấp sau mỗi chốt; đi phố có thùng/xe phá được, cứu dân bị kẹt, lính tuần tra để đánh hoặc lẻn qua, rương ẩn; kho găng và vật phẩm (giữ ngón trỏ phải 1 giây để dùng). Bản 1.9 (giữ ở file BAN_CU_v1.9) mở rộng màn 1 theo ba quyết định của Duy ngày 10/12: map lớn gấp đôi (110×70 ô) có rẽ nhánh, thêm sân vận động MU đổ nát và trại quân MU2026, ba chốt chặn dọc đường trước trận cổng, tổng 11 địch vẫn đánh từng tên một; máu mang qua các trận, phá chốt hồi 20 máu, thua thì đánh lại đúng chốt đó. Bản 1.8 (giữ ở file BAN_CU_v1.8) chia vai hai bàn tay: tay trái đi lại và phòng thủ, tay phải đánh và dùng chiêu; robot tự đổi tay đấm, thêm đấm nạp lực, lướt bằng cách chỉ ngang, và đổi luật giáp boss thành chuỗi hai cú liền nhau. Bản 1.7 (giữ ở file BAN_CU_v1.7) ghi vào thiết kế ba cơ chế đã có trong demo màn 1: combo đổi tay, lướt ngang và sóng xung kích, kèm luật áp dụng ở màn 2 và màn 3. Bản 1.6 vá logic cốt truyện (trục chủ đề của ba kết, câu loa ở đầu game, vai người chơi, nhịp màn 2, điểm kích hoạt pha hai, lợi thế cho nhánh sơ tán, dấu vết hai quyết định đầu trong kết C) và được giữ ở file BAN_CU_v1.6.

Phạm vi hiện hành theo yêu cầu mới của Duy: vẫn cần ba màn chơi, cơ chế mức trung bình và có sáng tạo. Theo yêu cầu ngày 09/12, chuyển điều khiển từ toàn thân sang cử chỉ bàn tay. Các bản cũ được giữ trong file BAN_CU tương ứng. Hiện có demo 2D trên trình duyệt cho màn 1. Màn 2 và 3 mới có thiết kế.

## 1. Phạm vi chốt

Một game hành động 2D nhìn chéo từ trên xuống, một người chơi điều khiển robot khổng lồ bằng cử chỉ bàn tay. Cả ba màn dùng bản đồ vẽ sẵn và sprite 2D theo phong cách game PC cổ điển. Ba màn có tên, bối cảnh và điều kiện hoàn thành riêng: Cổng thành phố → Trạm năng lượng → Quảng trường trung tâm. Mỗi màn là một màn chơi độc lập, không chỉ là ba đợt địch trên cùng màn.

Dùng chung một robot, ba hành động cơ bản đấm/đỡ/cúi né cùng ba kỹ năng có thời gian hồi là lướt ngang, đấm nạp lực và sóng xung kích, một hệ thống nhận diện bàn tay, các vai trò địch thường và một boss cuối. Từ bản 2.0, màn 1 có năm loại địch thường và một trùm cổng thành; tối đa hai địch giao chiến cùng lúc (một cận chiến trước mặt, một đứng xa), đấm luôn trúng địch gần nhất nên không cần chọn mục tiêu. Các màn dùng chung bộ công trình/robot/hiệu ứng, đổi bố cục, màu và đạo cụ chủ đạo.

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

MU2026 dựng ba chốt chặn trên đại lộ Chester, qua sân vận động bỏ hoang và trại quân của chúng, rồi hai binh và TƯỚNG GÁC CỔNG, robot chỉ huy MU2026, giữ cổng thành chặn đường vào trạm năng lượng. Ở trận cổng, sau khi Ronaldo hạ binh thứ hai, pin dự phòng của cổng chỉ còn đủ cho một thao tác. AN nhận hai cuộc gọi từ hai phía cổng.

> **AN.** “Năm đó cổng chỉ giữ được người, còn thành phố thì mất. Lần này ta phải chọn giữ cho ai trước.”

| Hành động | Hệ quả sau khi qua màn |
|---|---|
| **Hạ cầu hàng, đón đội kỹ sư** | Những người từng lắp hệ thống khiên vào được trạm. Họ có chìa khóa bảo trì để vô hiệu quyền MU2026 khi bảng điều khiển độc lập có điện. Ở màn 2, sau khi hạ địch thứ ba, họ sửa máy phát một lần, cộng 20 độ bền, tối đa 100. Đường hầm sơ tán vẫn khóa; dân vẫn an toàn trong khu trú ẩn nhưng chưa ra được. |
| **Mở đường hầm, đưa đoàn dân ra ngoài** | Đội hướng dẫn đưa đoàn đầu tiên qua cổng và xác nhận tuyến đường dùng được bằng tay. Sang màn 2, họ dùng bộ đàm báo sớm phát đầu tiên của mỗi pháo thủ 0,4 giây. Đội kỹ sư cùng chìa khóa vẫn kẹt phía bên kia khu phong tỏa. |

TƯỚNG GÁC CỔNG nhảy từ tường thành xuống sau khi người chơi xác nhận. Đầu màn 2, người chơi thấy ngay kết quả trên bộ đàm và bảng nhiệm vụ. Đội kỹ sư bị kẹt vẫn liên lạc được qua radio, vì vậy việc ưu tiên đoàn dân không đồng nghĩa họ đã thiệt mạng.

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

Pha hai bắt đầu khi máu boss lần đầu còn một nửa (160) trở xuống. Nếu Ronaldo còn sống, trận đấu tạm dừng và tín hiệu của MU2026 mời Ronaldo vào mạng phòng thủ dự phòng. Một bên là phần cứng cũ của Ronaldo. Bên kia là hai lớp lá chắn có thể cứu người chơi khỏi những cú đánh kế tiếp.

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
| Phải | Giơ một ngón trỏ | Thế chờ; dùng trước khi vào trận hoặc sau khi tiếp tục. **Từ bản 2.0:** giữ 1 giây tới khi vòng xanh lá đầy thì dùng vật phẩm ở ô nhanh (mục 4.7) |
| Phải | Nắm bàn tay khi đi phố | **Từ bản 2.0:** đấm vật hoặc người trước mặt trong 1,5 ô: phá thùng/xe, mở rương, gỡ đổ nát cứu dân, hạ gọn lính tuần (mục 4.6) |
| Trái | Chữ V khi đi phố | **Từ bản 2.0:** lẻn, đi theo hướng chữ V với 55% tốc độ (mục 4.6) |

Đỡ, cúi né và nắm tay nhận ngay ở khung hình đầu tiên; đổi sang cử chỉ khác thì bỏ thế thủ ngay. Một ngón, ba ngón và dáng tay chưa rõ cần ổn định 70 ms. Giữ nắm tay không tự lặp đòn: mở tay (xòe, một ngón hoặc chỉ thả lỏng nửa chừng) rồi nắm lại. Hai cú đấm cách tối thiểu 0,3 giây; cú nắm sớm hơn được giữ 0,35 giây và tự đánh ngay khi đủ khoảng cách, nên đấm nhanh không bị mất cú. Đỡ bằng tay trái không chặn cú đấm tay phải, nhưng cú đấm làm mất cửa sổ đỡ hoàn hảo đang mở. Đang cúi né thì không đấm và màn hình báo “Đang cúi né — bỏ chữ V để đấm”. Không còn cúi né bằng cách hạ tay thấp, vì tay để nghỉ ở dưới khung bị tính là cúi liên tục và chặn mọi cú đấm. Ngón út chỉ cong nhẹ vẫn tính là xòe tay để đỡ; phải gập ngón út hẳn vào lòng mới là ba ngón.

Lướt được nhận khi ngón trỏ trái chỉ gần như nằm ngang (thành phần ngang ít nhất 80% hướng chỉ). Mỗi lần chỉ ngang lướt một lần; phải chỉ lên hoặc đổi cử chỉ rồi mới lướt tiếp. Đấm nạp lực phát khi tay phải rời thế nắm sau khi đã giữ đủ 1 giây; xòe ra để phát thì cũng vào thế đỡ ngay sau cú đấm. Giữ chưa đủ 1 giây thì chỉ có cú đấm thường lúc nắm. Sóng xung kích bắn một lần mỗi lần giơ ba ngón. Mất dấu tay phải thì xóa phần đã nạp.

Đỡ hoàn hảo: đòn chạm trong 0,6 giây đầu của lần xòe tay khi chơi bàn phím, 0,78 giây khi chơi camera để bù độ trễ nhận diện. Phải đổi khỏi cử chỉ xòe trước khi tạo cửa sổ mới. Cửa sổ này cần thử với camera thật. Người chơi có thể ngồi; menu dùng chuột, Esc tạm dừng; bàn phím J/K đấm trái/phải, Space đỡ, S hoặc ↓ cúi, ←/→ lướt, giữ L 1 giây rồi thả để đấm nạp lực, F sóng xung kích vẫn dùng để thử. Từ bản 2.0 thêm Q dùng vật phẩm ô nhanh, I mở kho đồ, giữ Shift để lẻn khi đi phố; ở màn chọn thẻ và bảng lựa chọn, chỉ ngón trỏ trái sang ngang để chuyển ô sáng, nắm tay phải để chọn.

**Ba kỹ năng có thời gian hồi**, dùng chung cho cả ba màn trừ chỗ mục 5 và 6 ghi khác:

| Kỹ năng | Tác dụng | Giới hạn |
|---|---|---|
| Lướt ngang | Robot dịch sang bên 0,55 giây. Đòn cận chiến chạm trúng trong lúc lướt bị né hoàn toàn, không mất máu. | Hồi 1,8 giây. Không đấm hoặc tung sóng trong lúc lướt. Không nạp phản kích như đỡ hoàn hảo. |
| Sóng xung kích | Khi địch trong tầm 4,5 (tầm đấm là 2,7), ngắt đòn đang báo trước, đẩy địch lùi 2 đơn vị và buộc địch tiến lại từ đầu. Không gây sát thương. Ở màn 1 từ bản 2.0, lính súng đứng xa (4,5–10) bị hút về 2,5 và khựng 1,2 giây (mục 4.2). | Hồi 5 giây. Địch ngoài tầm thì báo “Địch ngoài tầm sóng xung kích” và không tốn lượt hồi. Không dùng khi đang cúi hoặc lướt. Xóa chuỗi combo và trạng thái khựng của địch. |
| Đấm nạp lực | Một cú đấm 20 sát thương, đánh bằng tay robot kế tiếp nên vẫn tính vào chuỗi combo. Không tiêu phần thưởng phản kích; thưởng còn lại cho cú đấm thường sau đó. | Hồi 4 giây. Địch ngoài tầm đấm 2,7 hoặc đang hồi thì báo và không tốn lượt hồi. Không dùng khi đang cúi hoặc lướt. |

## 4. Màn 1 — Cổng thành phố

**Mục tiêu:** phá ba chốt MU2026, hạ hai binh giữ cổng rồi đánh bại **TƯỚNG GÁC CỔNG** để mở đường tới trạm năng lượng.

Bối cảnh: khu phố Manchester United năm 2046 trong đêm mất điện, map 110×70 ô đi từ tây sang đông, đi bộ từ đầu tới cổng khoảng 1,5–2 phút nếu không làm việc phụ. Góc nhìn 2D chéo từ trên xuống, camera theo Ronaldo.

| Khu | Nội dung | Trận |
|---|---|---|
| A · Phố Stretford | Nhà gạch, quán rượu góc phố, đại lộ và hai phố song song | **Chốt 1 · Trạm kiểm soát Chester Road**: 3 địch |
| B · Sân vận động đổ nát | Khán đài bắc + tây còn nguyên, nam + đông sập, sân cỏ cháy, 4 cột đèn pha, khung thành, bảng điểm vỡ. Có thể đi xuyên sân (vào khe khán đài nam, ra khe đông) hoặc vòng đại lộ | **Chốt 2 · Cổng tây trại quân**: 4 địch |
| C · Trại quân MU2026 | Rào thép gai, lều, tháp canh có đèn pha quét, bãi xe tăng, container, máy phát, ụ súng, nền bùn có vết xích. Hai nhánh: khu lều phía bắc, bãi xe tăng phía nam | **Chốt 3 · Phòng tuyến trong trại**: 4 địch |
| D · Quảng trường cổng thành | Cầu hàng, cửa hầm, tường thành | **Cổng thành MU**: 2 binh → lựa chọn → TƯỚNG GÁC CỔNG (gọi thêm 2 lính phụ) |

Mỗi chốt có barie chắn ngang cả bề rộng map, chỉ mở khe barie khi chốt đã phá, nên không có đường vòng. Đi vào vùng trước barie là vào trận ở chốt đó; chốt chưa tới lượt thì không kích hoạt. Trong trận, robot giữ vị trí ở chốt; địch tiến vào theo thứ tự ở mục 4.3, các binh gác còn lại đứng chờ phía sau. Địch tiếp theo xuất hiện sau khi địch trước chết và nghỉ 1,1 giây. Phá xong chốt: barie mở, hồi 20 máu (tối đa theo máu tối đa hiện có), chọn một thẻ nâng cấp (mục 4.5), rồi Ronaldo đi tiếp tự do; nút “Đến chốt kế” tự bám đường tới chốt sau.

Đầu màn hiện: “Giữ cổng mở. Bên ngoài vẫn còn người.” Ba chốt MU2026 chặn đường tới cổng thành — phá từng chốt một. Lần đầu vào game có bảng hướng dẫn vai hai tay, ba động tác cơ bản, ba kỹ năng lướt, đấm nạp lực và sóng xung kích, cùng phần hiệu chỉnh; không tách thành màn chơi thứ tư.

Đấm thường gây 10 sát thương (găng mặc định). Mọi con số trong mục này là mức **Thường**. Mức Dễ nhân máu địch ×0,75, sát thương địch ×0,7, thời gian báo trước ×1,25; mức Khó nhân ×1,25, ×1,4 và ×0,8, và mở thêm các dòng “Khó:” ghi trong bảng.

### 4.1 Bốn màu đòn — mỗi động tác thủ có việc riêng

Bản cũ chỉ có một đòn và cứ đỡ là xong; cúi né đúng cũng né được tất cả. Bản 2.0 chia đòn địch thành bốn loại. Mỗi loại có một cách xử lý tốt nhất, nên đỡ, cúi và lướt đều có lúc bắt buộc.

| Loại đòn | Dấu hiệu nhìn thấy | Đỡ (xòe tay) | Đỡ hoàn hảo | Cúi (chữ V) | Lướt (chỉ ngang) | Sát thương khi trúng |
|---|---|---|---|---|---|---|
| **Vàng** · chém chéo xuống | Vũ khí sáng vàng, vòng vàng thu hẹp quanh vũ khí | Còn 5 | 0 máu, thưởng phản kích ×2 | **Không né** — lưỡi chém đi xuống | Né | 10 |
| **Lam** · quét ngang tầm đầu | Vũ khí kéo ra sau ngang vai, vệt lam ngang qua đầu Ronaldo | **Không chặn** — phá thế đỡ, nhận đủ | Không áp dụng | Né | **Không né** — vệt quét phủ cả hai bên | 14 |
| **Đỏ** · đập xuyên giáp | Thân địch nháy đỏ, vòng đỏ dưới chân Ronaldo, tiếng còi rè | **Không chặn**, nhận đủ và choáng 0,4 giây | Không áp dụng | **Không né** — đập từ trên xuống | Né | 18 |
| **Đạn** · loạt 3 viên | Tia laser đỏ mảnh chiếu lên ngực Ronaldo, chấm laser nháy nhanh dần | Mỗi viên còn 2 | Viên đầu bật ngược (0 máu), hai viên sau còn 2 | Không né — súng ngắm theo | Né cả loạt (loạt bắn trong 0,4 giây, lướt kéo dài 0,55 giây) | 4 mỗi viên |

Ghi chú:
- **Cúi né đổi luật.** Chữ V giờ chỉ né đòn lam, giống tia quét của boss màn 3. Trước đây giữ chữ V là né được mọi đòn; giờ không còn cách giữ một tư thế cho qua hết.
- **Vòng thu hẹp.** Mọi đòn cận chiến có một vòng màu quanh vũ khí, thu nhỏ dần và khép lại đúng lúc đòn chạm. Thời gian báo trước thay đổi ngẫu nhiên trong khoảng ghi ở bảng địch, hai đòn liền nhau lệch nhau ít nhất 0,15 giây. Người chơi không đoán được nhịp, nhưng vẫn đọc được bằng mắt.
- **Báo trước không ngắn hơn 0,8 giây** ở mức Thường (0,65 giây ở mức Khó). Lý do: nhận diện camera trễ 100–150 ms, cửa sổ đỡ hoàn hảo khi chơi camera là 0,78 giây.
- **Lần đầu gặp mỗi màu** thì game chậm còn 30% trong 1,2 giây và hiện chữ to: “Đòn VÀNG — XÒE TAY ĐỠ”, “Đòn LAM — GIƠ CHỮ V”, “Đòn ĐỎ — CHỈ NGANG ĐỂ LƯỚT”, “ĐẠN — LƯỚT HOẶC KÉO NÓ LẠI”.
- **Đòn nhử** (vòng thu hẹp rồi dừng giữa chừng, 0,4 giây sau mới đánh) chỉ có ở mức Khó. Ở mức Thường không có, vì camera trễ làm đòn nhử thành bất công.

### 4.2 Năm loại địch thường

Tầm đấm vẫn là 2,7 và địch cận chiến đứng đánh ở khoảng cách 2,5. Tầm đẩy của sóng xung kích là 4,5.

| Địch | Máu | Đòn và thời gian báo trước | Điểm riêng | Cách đánh hay nhất | Lõi rơi |
|---|---|---|---|---|---|
| **Binh xung kích** (bản cũ, nâng cấp) | 40 | Vàng, báo trước 0,9–1,5 giây; nghỉ 1,6–2,4 giây | Không có. Là địch “chuẩn” để học vòng thu hẹp | Đỡ hoàn hảo → phản kích ×2, combo đổi tay | 3 |
| **Binh khiên** | 50 | Húc khiên (vàng), báo trước 1,0–1,4 giây; nghỉ 2 giây | Khiên đỡ hết đấm thường (0 sát thương, tiếng keng, chữ “KHIÊN CHẶN — ĐẤM NẠP LỰC!”); combo không tính khi trúng khiên. Đấm nạp lực làm vỡ khiên và gây 10 sát thương. Sau đó binh đánh như binh xung kích, mất khiên đến khi chết | Tay trái đỡ, tay phải giữ nắm 1 giây để nạp; xòe ra lúc nó vừa húc xong | 4 |
| **Lính súng** | 30 | Đạn: ngắm 0,8–1,3 giây → loạt 3 viên trong 0,4 giây; nạp đạn 2,2 giây | Đứng ở khoảng cách 8, ngoài tầm đấm và tầm đẩy. Bắn 3 loạt mà chưa bị kéo lại thì tự tiến lên đập báng súng (vàng, báo trước 1,0 giây) rồi lùi về khoảng cách 8 | Lướt né loạt đạn; giơ ba ngón để **sóng hút** kéo nó về khoảng cách 2,5 và làm nó khựng 1,2 giây, rồi đấm. Bị kéo về mà sống quá 4 giây thì nó chạy lùi về (1,2 giây, lúc chạy vẫn đấm trúng) | 3 |
| **Lính nặng** | 90 | Quét búa ngang đầu (lam), báo trước 1,1–1,6 giây; búa đỏ, báo trước 1,3–1,8 giây; không ra quá 2 đòn cùng màu liền nhau; búa đỏ cắm đất làm nó đứng yên 2,4 giây | To gấp 1,4 lần, tiến chậm (1,4/giây so với 2,1). Siêu giáp: combo đổi tay không làm khựng. Chỉ đấm nạp lực làm khựng (0,8 giây). Sóng xung kích chỉ đẩy 1 đơn vị, vẫn ngắt đòn đang báo trước | Cúi khi thấy vệt lam, lướt khi thấy đỏ, dồn đấm trong 2,4 giây búa cắm đất | 6 |
| **Binh liên hoàn** | 45 | Chuỗi 2–3 nhát. Nhát đầu báo trước 0,9–1,3 giây; nhát vàng sau cách 0,5 giây; nhát lam sau cách 0,7 giây để kịp đổi tay. Ba kiểu chuỗi chọn ngẫu nhiên: vàng-vàng · vàng-lam · vàng-vàng-lam. **Khó:** thêm vàng-lam-đỏ | Đỡ giữ tay: mỗi nhát vàng còn 4. **Khóa nhịp:** đỡ hoàn hảo nhát đầu thì hủy cả chuỗi, có thưởng phản kích và binh lảo đảo 1 giây | Canh nhát đầu để khóa nhịp. Lỡ nhịp thì đỡ các nhát vàng và đổi sang chữ V khi thấy vệt lam | 4 |

**Sóng xung kích hai tác dụng.** Giơ ba ngón tay phải tạo một vòng sóng tròn. Địch cận chiến trong tầm 4,5 bị đẩy lùi 2 và bỏ đòn đang báo trước, như bản cũ. Lính súng ở xa (khoảng cách 4,5–10) bị **hút** về 2,5 và khựng 1,2 giây. Nếu có cả hai thì một lần sóng làm cả hai việc: đẩy tên trước mặt ra, kéo tên bắn súng vào, nên hai tên đổi chỗ cho nhau. Hồi vẫn là 5 giây. Không có địch nào trong 10 thì báo “Không có mục tiêu cho sóng” và không tốn lượt hồi.

**Tối đa hai địch cùng lúc.** Một trận có thể có một cặp: một địch cận chiến đứng trước mặt và một lính súng (hoặc boss ở giai đoạn 2) đứng xa. Không bao giờ có hai địch cận chiến cùng lúc. Đấm luôn trúng địch gần nhất trong tầm 2,7, nên không cần cử chỉ chọn mục tiêu. **Luật nhường nhịp:** đạn và đòn cận chiến không chạm cùng lúc; lính súng hoãn loạt bắn nếu đòn cận chiến sẽ chạm trong vòng 0,6 giây tới (0,3 giây ở mức Khó). Mỗi địch có thanh máu nhỏ trên đầu; giao diện bên cạnh hiện máu địch gần nhất.

### 4.3 Thành phần từng trận

Mỗi chốt dạy thêm một thứ, trận sau trộn lại những thứ đã học. Dấu “+” là cặp đánh cùng lúc.

| Trận | Thứ tự địch | Dạy gì | AN nhắc khi vào trận |
|---|---|---|---|
| Chốt 1 · Trạm kiểm soát Chester Road | Binh xung kích → Binh khiên → Binh liên hoàn | Vòng thu hẹp, đấm nạp lực phá khiên, khóa nhịp | “Nhìn vòng sáng quanh vũ khí — nó khép lại là đòn tới.” |
| Chốt 2 · Cổng tây trại quân | Lính súng → Binh xung kích **+** Lính súng → Binh khiên | Lướt né đạn, sóng hút, đánh hai tên cùng lúc | “Có súng trên ụ! Lướt khi thấy laser, giơ ba ngón để kéo nó xuống.” |
| Chốt 3 · Phòng tuyến trong trại | Lính nặng → Binh liên hoàn **+** Lính súng → Binh khiên | Đòn lam (cúi) và đòn đỏ (lướt), siêu giáp | “Lính nặng! Vệt lam thì cúi, nháy đỏ thì lướt — đừng đỡ.” |
| Cổng thành MU | Lính nặng **+** Lính súng → **lựa chọn** → TƯỚNG GÁC CỔNG | Trận trùm | “Hai tên cuối giữ cổng. Sau chúng là chỉ huy.” |

Tổng cộng 13 địch thường, 2 lính phụ của boss và 1 boss. Bộ đếm “địch đã hạ” tính trên 16. Lính tuần tra hạ ở ngoài phố không tính vào số này.

Lựa chọn vẫn diễn ra sau binh thứ hai của trận cổng, như cũ: dừng giao tranh, người chơi chọn đón đội kỹ sư hay mở đường hầm (mục 2). Xác nhận xong thì phát đoạn mở màn boss.

**Báo động.** Nếu người chơi bị lính tuần tra phát hiện trên đường tới một chốt (mục 4.6), chốt đó có thêm một Lính súng đứng ụ, ghép cặp với địch cận chiến đầu tiên. Mỗi chốt chỉ thêm tối đa một tên.

### 4.4 Trùm cổng thành: TƯỚNG GÁC CỔNG

Robot chỉ huy MU2026 giữ cổng, to gấp đôi binh thường, cầm búa thủy lực và mang giáp vai. Hắn khác KẺ PHÁ THÀNH ở màn 3: đây là trận đầu tiên dạy luật “đánh liền tay mới thủng giáp” mà KẺ PHÁ THÀNH sẽ dùng lại ở dạng khó hơn.

**Máu 200**, thanh máu lớn ngang đỉnh màn hình, chia ba đoạn bằng hai vạch ở 140 và 70, có tên “TƯỚNG GÁC CỔNG · CHỈ HUY MU2026”. Boss không bị sóng xung kích đẩy hay hút; dùng sóng lên boss hiện “Giáp chặn sóng xung kích” và không tốn lượt hồi, giống màn 3. Boss không khựng vì combo.

**Mở màn (khoảng 6 giây, nắm tay phải hoặc phím bất kỳ để bỏ qua).** Sau lựa chọn, tường thành rung, đèn pha trên tường bật đỏ, máy quay kéo lên cổng. Boss nhảy từ tường xuống: rung màn hình, bụi và tia lửa. Thẻ tên trượt vào, thanh máu lớn trượt từ trên xuống. Loa trên ngực boss phát câu quen thuộc của bộ chỉ huy: “Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.” AN: “Giáp nó dày lắm — đánh liền tay hai cú mới thủng!”

| Giai đoạn | Máu | Luật | Đòn | Kết thúc |
|---|---|---|---|---|
| **1 · Giáp chỉ huy** | 200 → 140 | 4 mảnh giáp hiện thành 4 ô trên thanh máu. Đấm thường riêng lẻ: 0 sát thương, tiếng keng, chữ “ĐÁNH LIỀN TAY!”, nhưng mở chuỗi. Cú thứ hai của combo đổi tay (khác tay, cách cú trước không quá 1,6 giây) làm vỡ 1 mảnh và trừ 15 máu. Đấm nạp lực luôn vỡ 1 mảnh. Cú phản kích ×2 chỉ xuyên giáp khi nó là cú thứ hai của chuỗi | Vung búa (vàng, báo trước 1,1–1,6 giây) hai lần, rồi búa đỏ (báo trước 1,4–1,8 giây); nghỉ 1,8 giây sau mỗi đòn | Vỡ mảnh thứ tư: boss quỵ 2,5 giây (“GIÁP VỠ!”), đấm thường lúc này trúng bình thường |
| **2 · Gọi viện binh** | 140 → 70 | Boss nhảy lùi lên cầu hàng (khoảng cách 9), không đấm tới được, gầm loa gọi **Binh khiên** rồi **Binh xung kích** lên lần lượt. Trong lúc đó boss là “tên đứng xa”: cứ 5–7 giây bắn tên lửa vai (vòng đỏ dưới chân Ronaldo, báo trước 1,2 giây, chỉ lướt né được, 12 sát thương), theo luật nhường nhịp. Hạ đủ hai lính phụ thì boss nhảy xuống, không còn giáp | Cận chiến xen kẽ vàng và lam (quét búa ngang đầu, báo trước 1,1–1,5 giây), cứ ba đòn có một búa đỏ | Máu xuống 70 |
| **3 · Nổi giận** | 70 → 0 | Thân boss đỏ rực, phun hơi nước, nhạc nhanh hơn, gầm “KHÔNG AI ĐƯỢC RA NGOÀI!”. Mọi thời gian báo trước nhân 0,7 (vàng và lam 0,8–1,1 giây, đỏ 1,0–1,3 giây). Thêm chuỗi liên hoàn vàng-lam-đỏ. Nghỉ chỉ 1,2 giây | Sau mỗi chuỗi liên hoàn, boss **quá nhiệt** 2,5 giây: lỗ thông hơi trên lưng mở, mọi cú đấm trúng ×1,5 | Hết máu: boss quỵ, cổng thành mở. Cú kết liễu bằng đấm nạp lực có quay chậm 0,6 giây |

Thua ở trận boss thì “Thử lại chốt” đánh lại **ngay từ đoạn boss**, không phải đánh lại hai binh giữ cổng. Máu bằng lúc boss xuất hiện, tối thiểu 50; lựa chọn đã chọn giữ nguyên. Hạ boss lần đầu mở khóa vĩnh viễn **Găng Gác Cổng** (mục 4.7).

### 4.5 Lõi năng lượng và thẻ nâng cấp

**Lõi năng lượng** là tiền của một lần chơi. Địch hạ gục văng ra lõi xanh, tự bay vào Ronaldo (số lõi của từng địch ở bảng 4.2). Ngoài phố có thêm lõi từ thùng, xe, rương và lính tuần (mục 4.6). Phá chốt đạt 3 sao được thêm 5 lõi. Một lần chơi trọn vẹn có khoảng 50 lõi từ trận và 40–60 lõi từ đi phố.

Lõi dùng ở hai chỗ:
- Đổi bộ thẻ khi đang chọn thẻ: 10 lõi lần đầu, 20 lõi lần sau.
- Mua vật phẩm ở trạm tiếp tế của AN (mục 4.6).

**Chọn thẻ sau mỗi chốt.** Phá xong chốt 1, 2 và 3 thì hiện 3 thẻ rút ngẫu nhiên. Người chơi chọn 1 thẻ. Thẻ đã lấy không ra lại, trừ thẻ ghi “chồng 2” (lấy được tối đa 2 lần). Xác suất mỗi thẻ: Thường 70%, Hiếm 30%. Ba thẻ trong một bộ luôn khác nhau. Mỗi lần chơi rút từ một hạt giống ngẫu nhiên riêng, nên bộ thẻ mỗi lần một khác. Thẻ có hiệu lực tới hết Màn 1.

| # | Thẻ | Độ hiếm | Hiệu ứng |
|---|---|---|---|
| 1 | Nắm đấm thép | Thường, chồng 2 | Đấm thường +3 sát thương |
| 2 | Phản kích sấm | Hiếm | Cú phản kích gây 30 thay vì 20 |
| 3 | Nhịp tim robot | Thường | Cửa sổ đỡ hoàn hảo +0,12 giây |
| 4 | Lướt gió | Thường | Hồi lướt 1,8 → 1,2 giây |
| 5 | Lướt phản đòn | Hiếm | Lướt né được đòn đỏ hoặc loạt đạn cũng cho thưởng phản kích như đỡ hoàn hảo |
| 6 | Sóng rộng | Thường | Tầm đẩy 4,5 → 6, hồi sóng 5 → 4 giây |
| 7 | Sóng điện | Hiếm | Sóng xung kích gây 8 sát thương cho mỗi địch trúng sóng và làm vỡ khiên |
| 8 | Lõi nạp nhanh | Thường | Giữ nạp 1,0 → 0,7 giây; hồi đấm nạp lực 4 → 3 giây |
| 9 | Combo dài | Thường | Cửa sổ combo 1,6 → 2,0 giây; địch khựng 0,45 → 0,7 giây |
| 10 | Tái chế giáp | Thường | Hạ mỗi địch hồi 3 máu |
| 11 | Khung gia cố | Hiếm | Máu tối đa +20 và hồi ngay 20 |
| 12 | Nam châm lõi | Thường | Lõi rơi +50% |
| 13 | Đỡ thép | Thường | Đỡ đòn vàng còn 2 thay vì 5; đỡ đạn còn 0 |
| 14 | Khiên gai | Hiếm | Đỡ hoàn hảo trả ngược 6 sát thương |
| 15 | Búa phá khiên | Thường | Đấm nạp lực +10 sát thương lên lính nặng và boss |
| 16 | Cuồng nộ | Hiếm | Máu dưới 30 thì mọi cú đấm +50% |

Màn chọn thẻ: ba lá thẻ đứng trên tấm thép, viền đồng là thẻ Thường, viền vàng là thẻ Hiếm. Mỗi thẻ có hình minh họa, tên và một dòng hiệu ứng. Chọn bằng chuột hoặc phím 1/2/3. Chơi camera thì chỉ ngón trỏ trái sang ngang để chuyển thẻ đang sáng, nắm tay phải để chọn. Đây là cử chỉ lướt và đấm đang có, chỉ đổi nghĩa trong màn chọn. Cùng cách chọn này dùng cho bảng lựa chọn kỹ sư/dân.

### 4.6 Đi phố có việc để làm

Ngoài trận, tay phải được dùng thêm (trước đây bị bỏ qua): **nắm tay phải là đấm** vào vật hoặc người đứng trước mặt trong 1,5 ô. **Giơ chữ V tay trái là lẻn**: Ronaldo đi theo hướng chữ V (hướng giữa hai ngón) với 55% tốc độ. Bàn phím: J/K đấm, giữ Shift để lẻn. Không có cử chỉ mới.

| Việc | Số lượng | Cách làm | Phần thưởng |
|---|---|---|---|
| **Thùng gỗ, thùng phuy** | ~24, rải khắp map | 1 cú đấm | 1–2 lõi; 15% ra Bình sửa chữa nhỏ (hồi 10, dùng ngay) |
| **Xe hỏng** | 8 | 3 cú; mỗi cú xe lún xuống, cú cuối xe bốc cháy rồi tắt | 4 lõi. Hai xe chặn hai lối tắt: khe khán đài nam (khu B) và lối giữa bãi xe tăng (khu C) |
| **Dân bị kẹt** (nhiệm vụ phụ “Không bỏ ai lại”) | 4, mỗi khu một người | Có bong bóng “Cứu với!” và ánh sáng trắng nhấp nháy, hiện trên bản đồ nhỏ khi tới gần 12 ô. Đấm 3 cú vào đống đổ nát. Khu A: dưới biển quảng cáo đổ. Khu B: kẹt trong khán đài nam, phải đi xuyên sân mới tới. Khu C: bị trói gần lều, có một lính tuần canh. Khu D: dưới xe cháy, phải đấm đủ 3 cú trong 4 giây trước khi lửa bùng lại (bùng lại thì làm lại) | Mỗi người: 5 lõi, và người đó chỉ chỗ một rương ẩn (đánh dấu lên bản đồ nhỏ). Cứu đủ 4 người trong một lần chơi: mở khóa Găng Tesla và thành tích “Không bỏ ai lại”. AN: “Bên ngoài vẫn còn người — và ta vừa đưa họ về.” |
| **Lính tuần tra lẻ** | 5 (2 ở khu A–B, 3 ở khu C) | Đi theo tuyến cố định, cầm đèn pin chiếu hình nón dài 6 ô, góc 60°. Đứng trong nón thì thanh “!” trên đầu lính đầy dần: 0,8 giây (0,4 giây nếu đứng trong 2 ô). Đang lẻn thì mất 1,6 giây và nón chỉ thấy tới 4 ô. Ra khỏi nón thì thanh tụt dần | **Hạ gọn:** lẻn ra sau lưng trong 1,5 ô mà chưa bị phát hiện thì hiện “HẠ GỌN” → nắm tay phải là hạ ngay, được 6 lõi. **Bị phát hiện:** lính thổi còi, vào một trận nhỏ ngay tại chỗ với chính tên đó (2 tên đầu là Binh xung kích, 3 tên sau là Lính súng), được 3 lõi, và chốt kế tiếp bị **báo động** (mục 4.3). **Lẻn qua** không đụng thì không được gì, không mất gì |
| **Rương ẩn** | 4: sau khán đài tây, giữa hai container, sau lều chỉ huy, trong ngõ sau quán rượu | Chỉ hiện khi đứng trong 3 ô (lấp lánh vàng) hoặc khi được dân chỉ chỗ. 1 cú đấm để mở | 10–15 lõi và 1 vật phẩm. Lần đầu mở rương sân vận động được thêm **Găng Búa Thủy Lực** (mở khóa vĩnh viễn) |
| **Trạm tiếp tế AN** | 3, ngay sau barie mỗi chốt | Xe tải nhỏ có đèn xanh. Bước vào vòng sáng thì mở bảng tiếp tế | Mua vật phẩm bằng lõi, đổi găng, đổi đồ ở ô nhanh |

Lính tuần trên bản đồ nhỏ là chấm đỏ có nón sáng mờ. Vì vậy người chơi chọn được: đánh để lấy lõi, hạ gọn để lấy nhiều lõi hơn, hoặc lẻn qua để chốt sau không bị báo động.

### 4.7 Kho vũ khí và vật phẩm

**Găng (vũ khí của Ronaldo).** Mỗi lần chỉ đeo một đôi. Đổi găng ở kho đồ hoặc trạm tiếp tế, không đổi được trong trận. Găng đã mở khóa thì giữ vĩnh viễn qua mọi lần chơi.

| Găng | Đấm thường | Khoảng cách tối thiểu giữa hai cú | Đấm nạp lực | Đặc tính | Mở khóa |
|---|---|---|---|---|---|
| **Găng Tiêu Chuẩn** | 10 | 0,30 giây | 20, giữ 1,0 giây | Cân bằng | Có sẵn |
| **Găng Búa Thủy Lực** | 14 | 0,45 giây | 30, giữ 1,2 giây | Đấm nạp lực vỡ khiên và làm lính nặng khựng 1,2 giây. Cửa sổ combo ngắn lại còn 1,3 giây | Rương ẩn sân vận động |
| **Găng Tesla** | 8 | 0,28 giây | 18, giữ 1,0 giây | Mỗi cú trúng tích 1 điện. Đủ 5 điện thì cú kế phóng điện: địch khựng 0,8 giây (kể cả lính nặng), tia điện nhảy sang tên đứng xa gây 6 | Cứu đủ 4 dân trong một lần chơi |
| **Găng Phản Lực** | 9 | 0,22 giây | 20, giữ 1,0 giây | Cửa sổ combo 2,0 giây. Mỗi combo đổi tay giảm 0,5 giây hồi lướt | Hạ gọn 5 lính tuần (cộng dồn qua các lần chơi) |
| **Găng Gác Cổng** | 12 | 0,32 giây | 24, giữ 1,0 giây | Đỡ hoàn hảo bắn ra sóng nhỏ đẩy địch lùi 1, không tốn hồi sóng xung kích | Hạ TƯỚNG GÁC CỔNG lần đầu |

Găng chưa mở hiện bóng đen kèm điều kiện mở. Găng đổi cả hình tay trên sprite Ronaldo (tô màu lại cùng một khung hình) và đổi màu vòng sáng nạp lực.

**Vật phẩm tiêu hao.** Túi có 6 ô, mỗi loại xếp tối đa 3. Có **1 ô nhanh** để dùng trong trận, chọn đồ cho ô này ở kho đồ hoặc trạm tiếp tế.

Cách dùng trong trận: **giữ ngón trỏ tay phải 1 giây**, vòng xanh lá quanh tay đầy thì dùng đồ ở ô nhanh. Phím Q. Ngay sau khi vào trận hoặc tiếp tục, lần giơ ngón trỏ đầu tiên chỉ là thế chờ và không tính. Sau một lần dùng phải chờ 2 giây mới dùng tiếp. Dùng đồ mất 0,4 giây hoạt ảnh, trong lúc đó không đấm được. Ngoài trận thì dùng bằng chuột trong kho đồ, hoặc cùng cử chỉ đó lúc đang đi phố.

| Vật phẩm | Tác dụng | Dùng ở đâu | Giá ở trạm |
|---|---|---|---|
| **Bình sửa chữa** | Hồi 30 máu, không vượt máu tối đa | Trong và ngoài trận | 15 lõi |
| **Lựu đạn EMP** | Mọi địch trong trận khựng 2,5 giây, khiên vỡ, loạt đạn đang ngắm bị hủy. Boss chỉ khựng 1,2 giây và giáp không vỡ | Trong trận | 20 lõi |
| **Pin quá tải** | Ba kỹ năng sẵn sàng ngay, rồi hồi nhanh gấp đôi trong 6 giây | Trong trận | 18 lõi |
| **Tấm chắn ion** | Chặn trọn đòn kế tiếp, kể cả lam, đỏ và đạn, trong tối đa 8 giây | Trong trận | 12 lõi |
| **Lõi tinh khiết** | Lần chọn thẻ kế tiếp được xem 4 thẻ thay vì 3 | Ngoài trận | Không bán, chỉ có trong rương |

Đầu mỗi lần chơi Màn 1 có sẵn 1 Bình sửa chữa trong ô nhanh, để người chơi học cách dùng ngay ở chốt 1.

**Màn hình kho đồ.** Mở bằng phím I, nút “Kho đồ” trên thanh hành động khi đi phố, hoặc từ bảng tạm dừng. Không mở được trong trận. Dùng bộ giao diện nhập vai đã có:
- Khung chạm `frame` bao ngoài, tiêu đề trên `plaque`.
- **Cột trái:** hình Ronaldo đứng (sprite lớn) với hai ô trang bị `slot`: Găng và Ô nhanh. Dưới là bảng chỉ số đã tính cả găng và thẻ: Máu x/tối đa, Đấm thường, Khoảng cách cú, Đấm nạp lực, Cửa sổ đỡ hoàn hảo, Hồi lướt / nạp lực / sóng. Chỉ số được thẻ nâng lên có màu xanh.
- **Cột giữa:** túi 6 ô `slot`, mỗi ô có hình vật phẩm và số lượng. Bấm chọn thì hiện bảng mô tả.
- **Cột phải:** danh sách 5 găng, găng đang đeo có viền vàng, găng chưa mở là bóng đen.
- **Hàng dưới:** các thẻ đã chọn trong lần chơi này (thẻ nhỏ) và số lõi đang có.
- Nút thép `btn`: Trang bị · Dùng · Đặt vào ô nhanh · Đóng. Có phím tắt.

### 4.8 Điểm sáng tạo giữ nguyên

**Phản kích đồng bộ.** Đỡ hoàn hảo không mất máu và làm nắm đấm robot phát sáng. Cú đấm hợp lệ tiếp theo trong ba giây gây 20 sát thương thay vì 10. Thưởng không cộng dồn, không sinh thêm thưởng từ chính cú đấm và chỉ dùng một lần. Đánh hụt ra ngoài tầm không tiêu thưởng. Một đỡ hoàn hảo mới đặt lại thời hạn ba giây. Với găng có sát thương khác 10, cú phản kích gây gấp đôi sát thương đấm thường của găng đó. Lần đầu đỡ hoàn hảo, hiện: “Đúng nhịp! Đấm để phản kích.”

**Combo đổi tay.** Hai cú đấm trúng liên tiếp vào cùng một địch bằng hai tay robot khác nhau, cách nhau không quá 1,6 giây, làm địch khựng 0,45 giây. Lính nặng và boss không khựng. Trong lúc khựng, đồng hồ đòn của địch đứng yên nên đòn đang báo trước bị lùi lại. Cú thứ hai có thể là cú phản kích ×2. Cú hạ gục không tạo khựng. Đấm hụt, trúng khiên, tung sóng xung kích hoặc địch mới xuất hiện thì chuỗi bắt đầu lại. Khi chơi camera, robot tự đổi tay mỗi cú nên combo chính là nắm tay phải hai lần liền trong 1,6 giây. Chơi bàn phím thì phải bấm J rồi K hoặc ngược lại. Cơ chế này giờ là chìa khóa phá giáp TƯỚNG GÁC CỔNG, rồi tới KẺ PHÁ THÀNH ở màn 3.

Lướt, đấm nạp lực và sóng xung kích dùng theo bảng ở mục 3 và luật sóng hai tác dụng ở mục 4.2. Lướt đúng lúc đòn chạm hiện “Lướt né thành công”.

### 4.9 Giao diện mới trong trận và ngoài phố

- **Thanh máu boss lớn:** khung `bar` dài ngang đỉnh màn hình, tên boss, hai vạch chia giai đoạn, 4 ô mảnh giáp ở giai đoạn 1. Nháy đỏ khi boss sang giai đoạn 3.
- **Ô kỹ năng thứ tư:** ô nhanh vật phẩm, nằm cạnh ba ô kỹ năng (`.skillbar`). Hiện hình đồ và số lượng; vòng xanh lá chạy quanh ô khi đang giữ ngón trỏ phải.
- **Trên đầu mỗi địch:** thanh máu nhỏ, biểu tượng khiên (nếu còn khiên) và vòng thu hẹp có màu khi đang báo trước.
- **Bộ đếm lõi** cạnh thanh máu Ronaldo. Lõi bay vào thì số nảy lên.
- **Bản đồ nhỏ:** thêm dân bị kẹt (chấm trắng), rương đã biết (hình rương vàng), lính tuần (chấm đỏ có nón), trạm tiếp tế (chấm xanh).
- **Bảng nhiệm vụ:** chốt 1 → chốt 2 → chốt 3 → cổng thành → TƯỚNG GÁC CỔNG, và dòng phụ “Cứu dân 0/4”.

### 4.10 Đồ họa cần vẽ thêm (Flow, nền hồng tím, tách nền như cũ)

Sprite địch dùng cùng khung với sprite hiện có: lưới 3 cột, ô 224 px, 6 tư thế (đứng, đi, báo trước, đánh, cúi hoặc trúng đòn, ngã).

| Nhóm | Hình |
|---|---|
| Địch mới | Binh khiên (thêm tư thế mất khiên), Lính súng (thêm tư thế ngắm có laser), Lính nặng (to 1,4 lần, búa), Binh liên hoàn (gầy, hai lưỡi dao tay), Lính tuần cầm đèn pin (2 tư thế đi) |
| Boss | TƯỚNG GÁC CỔNG: 6 tư thế ở ô 448 px, cộng tư thế nổi giận (đỏ) và quỵ gối; mảnh giáp văng ra; tên lửa vai |
| Đồ vật phố | Thùng gỗ còn và vỡ, xe hỏng 3 mức hư, đống đổ nát có người kẹt, rương ẩn đóng và mở, xe tiếp tế AN, dân được cứu (2 tư thế) |
| Biểu tượng | 5 găng, 5 vật phẩm, lõi năng lượng, 16 hình thẻ nâng cấp (có thể dùng chung 8 hình, đổi màu theo nhóm) |
| Hiệu ứng | Vòng thu hẹp 4 màu (vẽ bằng code), khiên vỡ, tia laser, sóng hút (vẽ bằng code), hơi nước boss |

### 4.11 Kết thúc màn

Hạ TƯỚNG GÁC CỔNG mà robot còn máu thì màn hoàn thành. Boss quỵ, cổng thành mở. Hiện: “Đã phá vòng vây! Trạm năng lượng đang bị tấn công. Ronaldo, tiến vào thành phố!” cùng nút “Màn tiếp theo”, kèm bảng tổng kết: sao từng trận, số dân đã cứu, lõi thu được, thẻ đã chọn, găng đã mở mới.

**Đồ họa màn 1 (vẽ lại ngày 09/12; mở rộng 10/12 thêm sân vận động, trại quân, đèn pha quét, ba barie đóng/mở).** Phong cách nhập vai 2.5D vẽ tay đầu những năm 2000, lấy chất chung của thể loại, không chép ảnh hay giao diện của game nào. Đêm Manchester mất điện: đèn điện tắt, ánh sáng chủ yếu từ xe cháy, thùng phuy lửa, chậu lửa và đèn dầu; lửa lập lòe, khói và tàn lửa bay, cảnh tối dần ra mép. Bản đồ mở: đại lộ, phố ngang dọc, quảng trường đá lát trước cổng, các bãi đất và cỏ khô; nhà gạch đỏ dồn ra mép khối phố. Mặt đất là một tấm liền ghép từ vân đất, đá lát, nhựa đường, cỏ vẽ tay, mép vật liệu răng cưa, rải vết cháy, nứt, hố đạn, gạch vụn. Nhà, cổng, tường, xe, bao cát, thùng lửa, cây là hình rời nên vẫn che khuất theo chiều sâu và chặn đường theo ô. Ba vật có hai trạng thái: cổng thành mở khi thắng màn, cầu hàng hạ khi chọn đón kỹ sư, cửa hầm mở và sáng xanh khi chọn sơ tán dân. Dân thường chạy trên phố là cảnh nền; lính MU2026 đứng gác ở quảng trường cũng là cảnh nền, còn 5 lính tuần tra ở mục 4.6 thì đánh được. Nhân vật nhỏ lại, khung nhìn rộng hơn. Đòn trúng có lửa bùng, sét, vòng sóng sáng và số sát thương bay lên; tên và thanh máu hiện trên đầu.

### 4.12 Các đợt làm (sau khi Duy duyệt thiết kế)

Mỗi đợt chơi thử được, có test tự động (`node --test tests/*.test.js`), Duy duyệt xong mới sang đợt sau.

| Đợt | Nội dung | Chơi thử được gì |
|---|---|---|
| 1 · Lõi chiến đấu mới | Bốn màu đòn, vòng thu hẹp, báo trước ngẫu nhiên, năm loại địch, tối đa hai địch, sóng hai tác dụng, thành phần các chốt. Dùng tạm sprite địch cũ đổi màu và gắn đạo cụ vẽ bằng code | Bốn chốt với địch đa dạng |
| 2 · Trùm cổng thành | Ba giai đoạn, thanh máu lớn, đoạn mở màn, thử lại từ boss. Vẽ boss bằng Flow | Cả màn 1 tới hết boss |
| 3 · Lõi và thẻ | Lõi rơi, màn chọn thẻ, 16 thẻ, đổi bộ thẻ | Mỗi lần chơi ra một bộ thẻ khác |
| 4 · Đi phố | Đấm ngoài phố, thùng, xe, dân kẹt, lính tuần, lẻn, hạ gọn, báo động, rương, trạm tiếp tế | Có việc để làm giữa các chốt |
| 5 · Kho đồ | Găng, vật phẩm, ô nhanh và cử chỉ giữ ngón trỏ, màn hình kho đồ, lưu găng đã mở | Đổi găng, dùng đồ |
| 6 · Đồ họa | Vẽ bằng Flow toàn bộ sprite địch mới, đồ vật và biểu tượng còn lại, thay hình tạm | Hình hoàn chỉnh |

## 5. Màn 2 — Trạm năng lượng

> **Bản thiết kế chi tiết 2.1 (16/12/2026), viết theo phiếu 02. Duy đã duyệt cả 11 điểm ngày 16/12/2026, chưa code.** Bản ngắn cũ của mục này nằm ở `tai-lieu/kich-ban-cu/KICH_BAN_GAME_DAI_CHIEN_ROBOT_BAN_CU_v2.0.md`. Các quyết định đã chốt được ghi ở mục 5.16. Bản R6/R7 đang nằm chưa commit ở nhánh `anti/01-hoan-thien-man1` (đánh theo làn ngang, 4 địch, bỏ thẻ và vật phẩm) chỉ được coi là bản nháp. Mục 5.13 ghi phần mã của R7 được dùng lại.

**Mục tiêu:** đi qua sân ngoài của trạm, giữ máy phát qua bốn đợt tấn công, hạ **XE PHÁO ĐIỆN TỪ** ở đợt cuối để trạm khởi động 100%.

**Thời lượng nhắm:** 8–12 phút cho lần chơi đầu, gồm khoảng 1 phút ở sân ngoài, mỗi đợt 1,5–2,5 phút và các cảnh truyện. Màn 1 dài khoảng 15–20 phút. Màn 2 ngắn hơn nhưng phải đủ dày, không phải một trận 1 phút như R7.

Đầu màn: “Ronaldo, giữ an toàn cho máy phát! Đỡ đạn để bảo vệ trạm; đỡ đúng nhịp để bắn trả!”

### 5.1 Giữ gì, đổi gì so với bản ngắn

| Giữ nguyên (theo kịch bản mục 2 và bản ngắn) | Đổi hoặc thêm |
|---|---|
| Máy phát 100 độ bền ở sau lưng Ronaldo | Đổi “4 địch lần lượt” thành **4 đợt**, mỗi đợt 3–6 địch, tổng 16 địch. Thứ tự đợt vẫn là xung kích → pháo thủ → xung kích → pháo thủ như mục 2 |
| Phản đạn: đỡ hoàn hảo làm đạn bay ngược trúng pháo thủ, 30 sát thương. Đỡ thường −5 máu, đứng chịu −10 máu, cúi hoặc lướt thì máy phát −20 | Thêm 2 địch mới (**Pháo thủ**, **Kẻ phá hoại**) và 1 trùm nhỏ (**Xe pháo điện từ**). Năm loại địch của Màn 1 quay lại với nguyên luật |
| Ba nhịp truyện ở ba thời điểm khác nhau: AN thú nhận → chọn mạch điện → kỹ sư sửa máy | Ba nhịp chuyển sang **sau đợt 1, đợt 2 và đợt 3** thay cho “sau địch thứ 1, 2, 3” |
| Hai hỗ trợ từ lựa chọn Màn 1 (kỹ sư sửa máy +20, đoàn dẫn đường báo sớm 0,4 giây) | Có thêm một **sân ngoài** đi bộ ngắn, dùng lại việc đi phố của Màn 1 |
| Tiến độ khởi động tăng theo mốc hạ địch, không chạy theo thời gian | Tiến độ +25% **mỗi đợt** thay vì mỗi địch |
| Góc nhìn 2D chéo từ trên xuống như mục 1 | Không dùng làn đánh ngang của R7. Màn 2 vẽ bằng cùng bộ dựng hình và cùng phong cách với Màn 1 |
| — | **Lõi, thẻ và vật phẩm mang từ Màn 1 sang** (mục 5.9). Thêm 4 thẻ mới và 1 vật phẩm mới |

### 5.2 Bố cục bản đồ

Bản đồ khoảng 64×44 ô, bằng chừng một phần tư Màn 1, đi từ tây sang đông. Đêm vẫn mất điện, chỉ có đèn khẩn cấp đỏ và tia lửa điện xanh lam. Máy phát sáng dần theo tiến độ: 0% tối om, 50% đèn trong nhà máy bật, 100% đèn sân bật vàng. Nhờ vậy người chơi thấy tiến độ ngay trên cảnh.

| Khu | Nội dung | Việc để làm |
|---|---|---|
| E · Cổng trạm | Cổng sắt bị húc đổ, xe tải MU2026 cháy, chòi gác, đèn khẩn cấp đỏ quay | Điểm vào màn. **Trạm tiếp tế AN** đặt ngay sau cổng |
| F · Bãi biến áp | Hàng máy biến áp, cột điện cao thế đổ chéo, container, bồn dầu, dây cáp tóe lửa | ~10 thùng, 2 xe hỏng (1 xe chắn lối tắt qua hàng container), 2 lính tuần, 1 rương ẩn, **2 kỹ thuật viên bị kẹt** |
| G · Sân máy phát | Máy phát khổng lồ giữa sân có rào lưới, tháp làm mát phía sau. Đường ray chở hàng chạy phía bắc, rãnh thoát nước chạy phía nam, đại lộ vào từ phía đông | 4 đợt phòng thủ |

Đi thẳng từ cổng tới sân máy phát mất 35–45 giây. Việc ở sân ngoài dùng đúng luật mục 4.6: đấm thùng và xe, lẻn, hạ gọn, rương, trạm tiếp tế. Riêng dân bị kẹt được thay bằng **kỹ thuật viên bị kẹt**. Nhiệm vụ phụ “Không bỏ ai lại” tính riêng ở Màn 2 (0/2). Mỗi người cứu được cho 5 lõi và chỉ chỗ rương ẩn. Cứu đủ 2 người được thêm 1 **Cầu chì dự phòng** (mục 5.9). Nếu bị lính tuần phát hiện thì **đợt 1 có thêm một Kẻ phá hoại**, tối đa một lần.

Bước vào vùng trước bệ chắn ở sân máy phát là bắt đầu phòng thủ. Từ lúc đó Ronaldo không quay lại sân ngoài được nữa. Màn hình hỏi xác nhận trước khi bắt đầu: “Vào phòng thủ? Sau khi bắt đầu không quay lại bãi biến áp được.”

### 5.3 Sân máy phát: Ronaldo đứng ở đâu, địch tới từ đâu

- Ronaldo đứng trên **bệ chắn**, cách máy phát 3 ô về phía đông, mặt quay ra đại lộ. Giống trận chốt ở Màn 1, robot giữ vị trí suốt đợt.
- **Địch cận chiến** tiến vào từ đại lộ phía đông và đánh ở khoảng cách 2,5 như Màn 1.
- **Pháo thủ** và **lính súng** đứng trên ụ ở đường ray, khoảng cách 12 với pháo thủ và 8 với lính súng.
- **Kẻ phá hoại** chạy dọc làn bên (đường ray hoặc rãnh thoát nước) về phía máy phát.
- **Lướt đổi nghĩa ở Màn 2** (Duy duyệt 16/12): chỉ ngang **về phía máy phát** (sau lưng) là lướt lùi sát máy phát trong 0,55 giây để chặn kẻ phá hoại hoặc gỡ mìn. Chỉ ngang **về phía đại lộ** là lướt trở lại bệ chắn. Lướt vẫn né được đòn như mục 3. Rời bệ chắn thì địch cận chiến bám theo sau 0,8 giây. Đây là lựa chọn có giá: chạy về gỡ mìn thì để lộ lưng.

### 5.4 Máy phát

- **Độ bền 100.** Thanh độ bền nằm ngay dưới thanh máu Ronaldo, có số % khởi động. Hình máy phát đổi theo độ bền: trên 60 chạy êm, 30–60 tóe lửa, dưới 30 bốc khói đen và kêu còi.
- **Mất độ bền khi:**
  - Đạn pháo thủ đi qua vì cúi hoặc lướt: −20.
  - Loạt đạn lính súng lọt vì lướt né: −4 mỗi viên.
  - Mìn của kẻ phá hoại nổ: −25.
  - Đạn lớn của xe pháo đi qua: −25.
- **Hồi độ bền:** kỹ sư sửa sau đợt 3 (+20, chỉ khi đã đón kỹ sư), vật phẩm Cầu chì dự phòng (+25) và thẻ Tụ bù máy phát. Tối đa 100, hoặc 120 với thẻ. Không hồi tự động, giữa các đợt cũng không hồi.
- Máy phát về 0 hoặc Ronaldo hết máu là thua đợt đó. Nếu cả hai cùng xảy ra với điều kiện thắng trong một bước mô phỏng thì xét thua trước, như mục 7.

### 5.5 Đạn và phản đạn

Pháo thủ bắn **đạn năng lượng vàng**. Báo trước 1,0 giây: nòng pháo sáng vàng, vạch ngắm vàng chạy từ nòng tới ngực Ronaldo, và một vòng thu hẹp quanh đầu nòng khép lại đúng lúc bắn (cùng kiểu vòng ở mục 4.1). Đạn bay 0,9 giây. Đỡ hoàn hảo được tính theo lúc đạn chạm: cửa sổ 0,6 giây khi chơi bàn phím, 0,78 giây khi chơi camera.

| Ronaldo làm gì lúc đạn chạm | Ronaldo | Máy phát | Đạn |
|---|---|---|---|
| Đỡ hoàn hảo | 0 máu | An toàn | Đổi màu lam, bay ngược 0,55 giây, trúng người bắn 30 sát thương |
| Đỡ thường | −5 | An toàn | Vỡ |
| Đứng chịu | −10 | An toàn | Vỡ |
| Cúi né hoặc lướt | 0 | **−20** | Bay qua. Lần đầu xảy ra, hiện chữ to “Phía sau bạn là máy phát — hãy đỡ đạn!” |

Giữ nguyên các luật của bản ngắn:
- Mỗi người bắn chỉ có tối đa một viên đang bay.
- Phản đạn tự tìm đúng người bắn và chỉ đổi hướng một lần.
- Người bắn chết thì viên đang bay bị hủy.
- Đỡ hoàn hảo đạn không nạp cú phản kích ×2 của Màn 1.
- **Luật nhường nhịp** của mục 4.2 vẫn áp dụng: đạn không chạm trong 0,6 giây quanh lúc đòn cận chiến chạm.

### 5.6 Địch của Màn 2

| Địch | Máu | Đòn | Điểm riêng | Cách đánh hay nhất | Lõi |
|---|---|---|---|---|---|
| **Pháo thủ** (mới) | 60 | Đạn năng lượng vàng, báo trước 1,0 giây, mỗi 3 giây một phát | Đứng ở khoảng cách 12, ngoài tầm đấm và tầm sóng. Chỉ nhận sát thương từ phản đạn. Đứng một mình chỉ ở lần gặp đầu (đợt 2) để dạy phản đạn; các lần sau luôn đi cặp với một địch cận chiến, để người chơi không phải đứng chờ không | Tay trái đỡ hoàn hảo đạn, tay phải lo địch trước mặt | 4 |
| **Kẻ phá hoại** (mới) | 20 | Không đánh Ronaldo | Chạy dọc làn bên 3,2 ô/giây, mất khoảng 3 giây từ mép sân tới máy phát. Có mũi tên đỏ nhấp nháy ở mép màn hình khi nó vào sân. Tới máy phát thì đặt mìn: đồng hồ 4 giây hiện trên máy phát, hết giờ máy phát −25. Bị đấm thì ngã 0,6 giây. Sóng xung kích đẩy nó về mép sân và bắt chạy lại | Giơ ba ngón đẩy nó về khi còn ở xa. Nếu nó đã đặt mìn: lướt về phía máy phát, đấm 1 cú để gỡ mìn, rồi lướt về bệ chắn | 2 |
| Binh xung kích, binh khiên, binh liên hoàn, lính nặng | Như 4.2 | Như 4.2 | Nguyên luật Màn 1 | Như 4.2 | Như 4.2 |
| Lính súng | 30 | Như 4.2 | Như 4.2, thêm: lướt né loạt đạn thì đạn lọt trúng máy phát (−4 mỗi viên). Vì vậy ở Màn 2 sóng hút lính súng xuống là cách an toàn nhất | Giơ ba ngón kéo nó xuống rồi đấm | 3 |

**Tối đa ba địch cùng lúc ở Màn 2** (Duy duyệt 16/12): một cận chiến, một đứng xa (pháo thủ hoặc lính súng) và một kẻ phá hoại. Kẻ phá hoại không đánh Ronaldo nên không phá luật “không bao giờ hai cận chiến”. Đấm vẫn trúng địch gần nhất trong tầm 2,7.

### 5.7 Bốn đợt phòng thủ

Dấu “+” là đánh cùng lúc. Địch tiếp theo xuất hiện sau khi địch trước chết và nghỉ 1,1 giây, như Màn 1.

| Đợt | Thứ tự địch | Dạy gì | Sau đợt |
|---|---|---|---|
| **1 · Xung kích mở màn** | Binh xung kích → Binh khiên **+** Kẻ phá hoại → Binh liên hoàn | Ôn lại Màn 1; học chặn kẻ phá hoại | Khởi động 25%. **AN thú nhận** (lời ở mục 2). Chọn thẻ |
| **2 · Pháo thủ** | Pháo thủ (một mình) → Binh xung kích **+** Pháo thủ | Phản đạn; vừa đỡ đạn vừa đánh cận chiến | Khởi động 50%. Máy phát chạy lại nhưng nguồn dự phòng chỉ đủ một mạch → **chọn mạch điện** (mục 2) |
| **3 · Xung kích nặng** | Lính nặng **+** Kẻ phá hoại → Binh liên hoàn **+** Lính súng → Binh khiên **+** Kẻ phá hoại | Ba việc cùng lúc; lướt về gỡ mìn | Khởi động 75%. **Kỹ sư sửa máy +20** nếu đã đón kỹ sư; nếu đã mở hầm thì đoàn dẫn đường báo tin qua bộ đàm. Chọn thẻ |
| **4 · Pháo đội** | Binh xung kích **+** Pháo thủ → **XE PHÁO ĐIỆN TỪ** | Trùm nhỏ (mục 5.8) | Khởi động 100%, qua màn |

Tổng cộng 4 + 3 + 6 + 3 = **16 địch**, gồm 15 địch thường và 1 trùm nhỏ. Bộ đếm “địch đã hạ” của Màn 2 tính trên 16. Lính tuần ở sân ngoài không tính vào số này.

**Nghỉ giữa đợt.** Sau mỗi đợt Ronaldo hồi 20 máu, giống phá chốt ở Màn 1. Máy phát không hồi. Đợt kế chỉ bắt đầu khi người chơi bấm “Đợt tiếp theo” (hoặc nắm tay phải), nên có thời gian mở kho đồ bằng phím I để đổi ô nhanh. Găng chỉ đổi được ở trạm tiếp tế sau cổng.

**Hai hỗ trợ từ Màn 1:**
- **Đón kỹ sư:** sửa máy phát một lần sau đợt 3, +20, tối đa theo độ bền tối đa.
- **Mở hầm:** đoàn dẫn đường báo sớm 0,4 giây phát đầu tiên của **mỗi pháo thủ** và phát đạn lớn đầu tiên của **mỗi pha xe pháo**. Chỉ dấu báo đổi thời điểm; tốc độ đạn và lịch bắn giữ nguyên.

### 5.8 Trùm nhỏ: XE PHÁO ĐIỆN TỪ

Xe bánh xích MU2026 mang khẩu pháo điện từ, chạy vào theo đường ray phía bắc. **Máu 150.** Thanh máu lớn ngang đỉnh màn hình như TƯỚNG GÁC CỔNG, có một vạch ở 75. Có đoạn mở màn 4 giây (bỏ qua được): xe phá rào chạy vào, loa phát “Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.” Sóng xung kích không tác dụng lên xe, hiện “Giáp chặn sóng xung kích” và không tốn lượt hồi.

| Pha | Máu | Xe làm gì | Người chơi làm gì | Kết thúc |
|---|---|---|---|---|
| **1 · Pháo kích** | 150 → 75 | Đứng xa ở khoảng cách 12. Cứ 3,5 giây bắn một **đạn lớn** (báo trước 1,2 giây, vòng thu hẹp to). Cứ sau 2 đạn lớn xen 1 **loạt nhỏ 3 viên** giống lính súng. Ở 110 máu thả 1 Kẻ phá hoại | Đỡ hoàn hảo đạn lớn → phản 35 sát thương. Đỡ thường −8. Cúi hoặc lướt → máy phát −25. Loạt nhỏ đỡ được, viên đầu đỡ hoàn hảo thì bật ngược 10 sát thương | Máu xuống 75: pháo quá nhiệt, xe lao vào khoảng cách 2,5 |
| **2 · Húc ủi** | 75 → 0 | Đánh cận chiến bằng càng ủi: húc vàng (báo trước 1,0–1,4 giây) và đập càng đỏ (báo trước 1,3–1,7 giây), không ra quá 2 đòn cùng màu liền nhau. Đòn đỏ cắm càng xuống đất làm xe đứng yên và **mở két tản nhiệt 2,5 giây**. Ở 40 máu thả thêm 1 Kẻ phá hoại | Đỡ đòn vàng, lướt né đòn đỏ, đấm dồn vào két tản nhiệt (mọi cú ×1,5). Xe không khựng vì combo, giống lính nặng | Hết máu: xe nổ, khói che nửa sân, máy phát lên 100% |

Thua ở xe pháo thì “Thử lại” bắt đầu **ngay từ đoạn xe pháo**. Máu và độ bền lấy theo lúc xe vào, tối thiểu 50 máu và 40 độ bền. Hạ xe lần đầu được 15 lõi và thành tích “Pháo đội im tiếng”. Không có găng mới ở Màn 2 (Duy duyệt 16/12), nên không phải mở khoá `gloves.js`.

### 5.9 Lõi, thẻ, vật phẩm, găng: mang sang Màn 2

**“Một lần chơi” kéo dài cả chiến dịch** (Duy duyệt 16/12). Lõi, các thẻ đã chọn, túi đồ và ô nhanh giữ từ lúc thắng Màn 1 sang Màn 2, rồi sang Màn 3. Lý do: Duy chê R7 bỏ phí toàn bộ phần lối chơi đã làm ở Màn 1. Găng vẫn giữ vĩnh viễn như cũ. Máu đầu Màn 2 vẫn là 100 (120 nếu có thẻ Khung gia cố), giữ đúng mục 7.

- **Lõi ở Màn 2:** rơi từ địch theo bảng 5.6 và 4.2 (khoảng 50), sân ngoài cho 20–30, mỗi đợt đạt 3 sao cho thêm 5.
- **Chọn thẻ:** 2 lần, sau đợt 1 và sau đợt 3. Rút từ 16 thẻ cũ cộng 4 thẻ mới. Thẻ mới chỉ xuất hiện từ Màn 2 trở đi; luật rút, đổi bộ và độ hiếm giữ như mục 4.5.

| # | Thẻ mới | Độ hiếm | Hiệu ứng |
|---|---|---|---|
| 17 | Phản đạn cường hóa | Hiếm | Phản đạn 30 → 45 sát thương (đạn lớn của xe 35 → 50) |
| 18 | Tụ bù máy phát | Thường | Độ bền tối đa của máy phát +20 và hồi đầy ngay; mỗi đợt xong hồi 10 |
| 19 | Cảm biến đạn | Thường | Cửa sổ đỡ hoàn hảo **với đạn** +0,15 giây |
| 20 | Lưới chặn | Thường | Sóng xung kích làm kẻ phá hoại ngã 2 giây và gỡ luôn mìn đang đếm. Máy phát cách 3 ô, nằm trong tầm sóng 4,5 |

- **Vật phẩm mới, Cầu chì dự phòng:** máy phát +25 độ bền, dùng trong trận, chỉ có tác dụng ở Màn 2. Bán ở trạm tiếp tế giá 15 lõi, và được tặng khi cứu đủ 2 kỹ thuật viên.
- **Lưu:** sau mỗi đợt, “Chơi tiếp” vào đúng đợt kế. Phần mang sang ghi vào `progress.data.completed.campaign`. Hàm `normalize` trong `progress.js` chép nguyên khối `completed`, nên **không cần mở khoá `progress.js`**. Chơi lại Màn 1 hoặc bắt đầu chiến dịch mới thì xoá phần mang sang.
- Thua rồi thử lại đợt: lõi, thẻ và vật phẩm trở về đúng như lúc vào đợt, như mục 7.

### 5.10 Thua, thử lại, sao, độ khó

- Thua ở một đợt thì nút “Thử lại đợt” đánh lại **đúng đợt đó**, không bắt chơi lại cả màn. Máu lấy theo lúc vào đợt, tối thiểu 50. Độ bền máy phát lấy theo lúc vào đợt, tối thiểu 40. Đợt đã qua và mạch đã chọn giữ nguyên. Đợt 4 nếu đã tới xe pháo thì thử lại từ xe pháo.
- **Sao mỗi đợt:**
  - ★: qua đợt.
  - ★★: Ronaldo mất không quá 20 máu **và** máy phát mất không quá 20.
  - ★★★: thêm điều kiện số lần đỡ hoàn hảo (đòn và đạn) ít nhất bằng số địch của đợt.

  Giữ điểm cao nhất.
- **Độ khó** áp như Màn 1 (mục 4). Thêm: mức Dễ nhân sát thương lên máy phát ×0,7, mức Khó nhân ×1,3. Báo trước của đạn không dưới 0,8 giây ở mức Thường.

### 5.11 Giao diện

Dùng **đúng bộ giao diện nhập vai của Màn 1** (khung đồng, `bar`, `ring`, `slot`, `plaque`). Không làm giao diện riêng như R7.
- Thanh máu Ronaldo, bộ đếm lõi, **thanh máy phát** (biểu tượng máy phát, độ bền, % khởi động), bộ đếm “địch đã hạ / 16”.
- Bảng nhiệm vụ: Sân ngoài → Đợt 1 → Đợt 2 → Chọn mạch → Đợt 3 → Đợt 4 → Xe pháo. Dòng phụ “Cứu kỹ thuật viên 0/2”.
- Bản đồ nhỏ tròn như Màn 1: Ronaldo, máy phát, lính tuần, kỹ thuật viên, rương, trạm.
- Thanh 3 ô kỹ năng và ô nhanh như Màn 1.
- Cảnh báo riêng của Màn 2: mũi tên đỏ ở mép làn khi kẻ phá hoại vào sân; biểu tượng mìn và đồng hồ 4 giây trên máy phát; vạch ngắm vàng của pháo thủ.
- Bảng chọn mạch dùng lại bảng lựa chọn của cổng thành: phím 1/2, hoặc chỉ ngón trỏ trái sang ngang rồi nắm tay phải.
- **Sửa lỗi thấy ở R7:**
  - Đồng hồ đòn không chạy khi bảng giới thiệu hoặc bảng truyện còn mở.
  - Bảng chọn tay hay bàn phím không hiện đè lên bản đồ và giao diện Màn 1.
- **Kết màn:** “Trạm năng lượng đã khởi động! Quảng trường đang chờ.” kèm bảng tổng kết (sao 4 đợt, độ bền máy phát còn, lõi, thẻ đã chọn, kỹ thuật viên đã cứu, mạch đã chọn) và nút “Màn tiếp theo”.

### 5.12 Đồ họa cần vẽ (Flow, nền hồng tím, tách nền như Màn 1)

Cùng phong cách 2.5D vẽ tay đầu những năm 2000, nhìn chéo, đêm mất điện như Màn 1. Bảng màu chủ đạo đổi từ lửa cam sang **đỏ đèn khẩn cấp + xanh lam tia điện + vàng khi máy phát chạy**. Sprite dùng cùng khung với Màn 1: lưới 3 cột, ô 224 px, 6 tư thế. Trùm nhỏ dùng ô 448 px.

| Nhóm | Hình |
|---|---|
| Vân nền (ghép bằng `ground-painter.js`) | Bê tông nứt, sỏi, vạch sơn vàng, vũng dầu, ray tàu |
| Đồ vật (atlas mới `m2-props`) | Cổng trạm đổ, chòi gác, máy biến áp 2 cỡ, cột cao thế đổ, container, bồn dầu, tháp làm mát, rào lưới, bệ chắn, ụ pháo, toa hàng, rãnh thoát nước; **máy phát lớn** ở 3 mức hư hại × 2 trạng thái đèn (tắt/sáng) |
| Địch | Pháo thủ (6 tư thế + tư thế ngắm có nòng sáng); Kẻ phá hoại (chạy, cúi đặt mìn, ngã); XE PHÁO ĐIỆN TỪ ô 448 px (đi xích, ngắm, bắn, húc, càng cắm đất có két tản nhiệt mở, nổ) |
| Người | Kỹ thuật viên bị kẹt và được cứu (2 tư thế); đội kỹ sư sửa máy (cảnh nền) |
| Biểu tượng | Cầu chì dự phòng; 4 thẻ mới dùng chung huy hiệu cũ qua `PERK_ART`; mìn |
| Hiệu ứng | Đạn vàng và đạn phản lam, vạch ngắm (vẽ bằng code); mìn nháy; tia điện; khói máy phát |

Tranh nền vẽ theo làn ngang của R7 (sân trạm, quảng trường) không dùng làm sân chơi. Dùng làm tranh cho màn tải và bảng giới thiệu màn (Duy duyệt 16/12).

### 5.13 Phần mã: file mới, không đụng file khoá

| File mới | Việc |
|---|---|
| `stage2-layout.js` | Bản đồ 64×44, va chạm, bệ chắn, làn của kẻ phá hoại. Làm theo cách của `stage1-layout.js` / `city-map.js` nhưng ở file mới |
| `stage2-yard.js` | Sân ngoài: thùng, xe, rương, 2 lính tuần, 2 kỹ thuật viên, trạm tiếp tế. Viết gọn theo luật 4.6, vì `street.js` gắn chặt với dữ liệu Màn 1 (CRATES, CARS… là hằng của file đó) |
| `stage2-battle.js` | Lớp con của `Combat` (`game-core.js`): pháo thủ, kẻ phá hoại, máy phát, lướt về sau, xe pháo. Cách này R7 đã làm ở `campaign-battle.js`, nên không phải sửa `game-core.js` |
| `stage2-run.js` | 4 đợt, nghỉ giữa đợt, thử lại đợt, sao, ba nhịp truyện |
| `stage2-perks.js` | 4 thẻ mới và Cầu chì dự phòng, gộp với `perkMods` của `perks.js` mà không sửa file đó |
| `campaign-carry.js` | Lõi, thẻ, túi đồ mang sang; lưu trong `completed.campaign` |

- **Dùng lại từ bản thử R7 (Duy duyệt 16/12)**: chép sang nhánh làm Màn 2 ở đợt code 1, giữ test của chúng; `campaign-story.js` (route, ending, rewind, recordVictory); phần phản đạn và máy phát trong `campaign-battle.js`; `render-budget.js`. **Không dùng** `campaign-scene.js`, `campaign-ui.js` và `campaign.css`, vì chúng dựng làn ngang và giao diện riêng.
- File dùng chung phải sửa: `app.js`, `sprite-scene.js`, `index.html`, `style.css` để vẽ Màn 2 bằng bộ dựng hình của Màn 1. Theo `AGENTS.md`, mỗi lần sửa phải chơi thử lại Màn 1.
- File khoá: **không cần đụng**. Chỉ đụng `gloves.js` nếu Duy muốn thêm găng mới.

### 5.14 Các đợt code (sau khi Duy duyệt thiết kế)

Mỗi đợt có test mới ở file mới (`demo/tests/stage2-*.test.js`), `npm run check` phải QUA, Duy duyệt xong mới sang đợt sau.

| Đợt code | Nội dung | Chơi thử được gì |
|---|---|---|
| 1 · Lõi trận Màn 2 | `stage2-battle.js` + `stage2-run.js`: pháo thủ, kẻ phá hoại, máy phát, lướt về sau gỡ mìn, tối đa 3 địch, 4 đợt (chưa có xe pháo), nghỉ giữa đợt, thử lại đợt. Dùng tạm sprite địch cũ trên một sân thử | 3 đợt đầu đủ luật |
| 2 · Xe pháo điện từ | Hai pha, thanh máu lớn, đoạn mở màn, thử lại từ xe. Hình tạm | Cả 4 đợt |
| 3 · Mang sang và thẻ | `campaign-carry.js`, 4 thẻ mới, Cầu chì, chọn thẻ sau đợt 1 và 3, Chơi tiếp theo đợt | Lõi/thẻ/đồ từ Màn 1 dùng được ở Màn 2 |
| 4 · Bản đồ trạm và sân ngoài | `stage2-layout.js`, `stage2-yard.js`, trạm tiếp tế, kỹ thuật viên, lính tuần, báo động, xác nhận vào phòng thủ | Đi từ cổng trạm tới sân máy phát |
| 5 · Đồ họa | Vẽ bằng Flow toàn bộ mục 5.12, thay hình tạm. Thiếu file thì về hình tạm như Màn 1 | Hình hoàn chỉnh |
| 6 · Nối chiến dịch | Chọn mạch, hai hỗ trợ, ba nhịp truyện, bảng nhiệm vụ, kết màn, sang Màn 3; chơi thử lại Màn 1 | Màn 1 → Màn 2 → Màn 3 liền mạch |

### 5.15 Kiểm tra cho Màn 2

- Đỡ hoàn hảo đạn thì phản đúng một lần và trúng đúng người bắn.
- Cúi hoặc lướt khi đạn pháo thủ chạm làm máy phát mất đúng 20; đạn lớn của xe làm mất đúng 25.
- Mỗi người bắn có tối đa một viên đang bay; người bắn chết thì đạn bị hủy.
- Đạn không chạm trong 0,6 giây quanh lúc đòn cận chiến chạm.
- Kẻ phá hoại không bao giờ đánh Ronaldo; mìn nổ đúng 4 giây sau khi đặt; một cú đấm sau khi lướt về gỡ được mìn; sóng đẩy kẻ phá hoại về mép sân.
- Không bao giờ có hai địch cận chiến cùng lúc; tổng số địch cùng lúc không quá 3.
- Tiến độ khởi động chỉ tăng khi xong đợt (25/50/75/100).
- Ba nhịp truyện đúng thứ tự: sau đợt 1, 2, 3. Kỹ sư sửa máy chỉ khi đã đón kỹ sư; báo sớm 0,4 giây chỉ khi đã mở hầm, và chỉ áp cho phát đầu của mỗi pháo thủ và mỗi pha xe pháo.
- Xe pháo sang pha 2 đúng ở 75; két tản nhiệt chỉ mở sau đòn đỏ; sóng không tác dụng và không tốn lượt hồi.
- Thử lại đợt khôi phục đúng máu (≥50), độ bền (≥40), lõi, thẻ và vật phẩm như lúc vào đợt.
- Lõi, thẻ và túi đồ từ Màn 1 có mặt ở đầu Màn 2. Chiến dịch mới xoá phần mang sang.
- Đồng hồ đòn đứng yên khi bảng truyện hoặc bảng giới thiệu đang mở.
- Mất dấu tay trong lúc đạn bay thì tạm dừng ngay, không gây thiệt hại.

### 5.16 Quyết định đã chốt (Duy duyệt cả 11 điểm ngày 16/12/2026)

1. Màn 2 có **4 đợt, 16 địch**, đợt cuối là trùm nhỏ **Xe pháo điện từ**.
2. **Tối đa 3 địch cùng lúc**: một cận chiến, một đứng xa, một kẻ phá hoại. Kẻ phá hoại không đánh Ronaldo.
3. **Lướt về phía máy phát** để chặn kẻ phá hoại hoặc gỡ mìn. Lướt chỉ đổi nghĩa ở Màn 2.
4. **Lõi, thẻ, vật phẩm mang sang Màn 2 và Màn 3.** Mục 7 đã sửa cho khớp.
5. Máu đầu Màn 2 **là 100** (120 với thẻ Khung gia cố), không mang máu từ Màn 1.
6. Thua thì **thử lại đúng đợt đó** (máu ≥50, máy phát ≥40). Mục 7 đã sửa cho khớp.
7. Đạn lính súng lọt khi lướt né **trúng máy phát, −4 mỗi viên**.
8. **Không có găng mới** ở Màn 2; `gloves.js` giữ nguyên khoá.
9. **Giữ sân ngoài** (khoảng 40 giây đi, có việc phụ và 2 kỹ thuật viên).
10. **Dùng lại mã R7**: `campaign-story.js`, phần phản đạn và máy phát trong `campaign-battle.js`, `render-budget.js`. Không dùng phần dựng làn ngang.
11. **Tranh làn ngang của R7** dùng cho màn tải và bảng giới thiệu màn, không làm sân chơi.

## 6. Màn 3 — Quảng trường trung tâm

> **Bản thiết kế chi tiết 2.2 (22/12/2026), viết theo phiếu 05. Duy duyệt cả 10 điểm ngày 22/12/2026, chưa code.** Bản ngắn cũ của mục này (một trận boss 160 máu, hai đòn) nằm ở `tai-lieu/kich-ban-cu/KICH_BAN_GAME_DAI_CHIEN_ROBOT_BAN_CU_v2.1.md`. Các quyết định đã chốt ghi ở mục 6.17; chỗ ghi **(quyết định N)** là chỗ đã được Duy chọn. Các số ghi **(tự đặt)** là số ban đầu, chỉnh tiếp khi chơi thử ở đợt code 1–2.

**Mục tiêu:** đi qua đại lộ vào quảng trường, phá hàng rào MU2026, hạ **KẺ PHÁ THÀNH**, chọn giữ điều khiển độc lập hay nối mạng MU2026 khi boss sang pha hai, rồi xem cảnh kết theo ba quyết định.

**Thời lượng nhắm:** 7–10 phút cho lần chơi đầu: khoảng 40 giây đi đại lộ, 1,5–2 phút trận hàng rào, 2,5–4 phút trận boss, 40–60 giây cảnh kết. Màn 1 dài 15–20 phút, Màn 2 dài 8–12 phút. Màn 3 ngắn nhất nhưng là trận khó nhất **(quyết định 1)**.

Đầu màn: “KẺ PHÁ THÀNH đang giữ thiết bị gây nhiễu ở giữa quảng trường. Chờ lõi mở, đánh liền tay hai cú để phá giáp!”

### 6.1 Giữ gì, đổi gì so với bản ngắn

| Giữ nguyên (theo mục 2 và bản ngắn) | Đổi hoặc thêm |
|---|---|
| Một boss KẺ PHÁ THÀNH; **trận boss chỉ có boss**, không gọi lính phụ (khác TƯỚNG GÁC CỔNG) | Thêm **đoạn đại lộ ngắn** và **một trận hàng rào** 5 địch thường trước trận boss (quyết định 1) |
| Boss đánh rồi **mở lõi 3 giây**; lõi đóng thì đấm không gây sát thương; lõi mở thì boss ngừng tấn công | Máu boss **160 → 320**, ba pha, pha hai ở **160** (vẫn là “còn một nửa”), pha ba ở **64** (quyết định 2) |
| **Giáp phản ứng**: cú lẻ bị chặn nhưng mở chuỗi, cú thứ hai của chuỗi hoặc đấm nạp lực xuyên giáp; boss không khựng, không bị sóng | Hai đòn cũ đổi theo **bốn màu đòn** của 2.0: vung tay = **vàng** (cúi không còn né), tia quét = **lam** (quyết định 3) |
| Tia quét chỉ cúi né được; khiên không chặn, lướt không thoát | Thêm đòn **đỏ** ở pha 2, **chuỗi liên hoàn** ở pha 3, **đạn nhiễu** bắn từ thiết bị gây nhiễu ở pha 2 (quyết định 3, 4) |
| Lựa chọn lá chắn MU2026 khi boss **lần đầu** chạm ngưỡng pha hai và Ronaldo còn sống. Lá chắn chặn **hai** đòn làm mất máu, né và đỡ hoàn hảo không tiêu lượt | Bảng chọn có chống chọn nhầm bằng camera (mục 6.9); làm rõ đỡ thường có tiêu lượt hay không (quyết định 5) |
| Bảng độc lập có điện: lần mở lõi mới đầu tiên sau khi vào pha hai dài **4 giây**. Tuyến sơ tán có điện: vạch cảnh báo tia quét hiện sớm **0,3 giây** suốt trận | Hai hỗ trợ này còn **thấy được trên bản đồ** (bảng sáng/tối, dải đèn tuyến sáng/tối, đội kỹ sư đứng chờ ở mép quảng trường) |
| Ba cảnh kết A/B/C theo bảng mục 2, màn kết quả có tên kết cục, ba quyết định, nút chiến dịch mới hoặc về menu | Cảnh kết dựng bằng **tranh Flow lia chậm + phụ đề** (quyết định 8); thêm nút “Chơi lại Màn 3” để thử nhánh khác, đúng luật mục 2 |
| Góc nhìn 2D chéo, cùng bộ dựng hình Màn 1–2 | **Lõi, thẻ, vật phẩm mang sang** từ Màn 2 (mục 6.10). Thêm 2 thẻ mới (quyết định 7) |

### 6.2 Bố cục bản đồ

Bản đồ khoảng **56×40 ô** **(quyết định 1)**, nhỏ hơn Màn 2, đi từ nam lên bắc. Thành phố vẫn mất điện; ánh sáng đến từ xe cháy, màn hình lớn MU2026 đỏ trên tòa thị chính và ánh lam của thiết bị gây nhiễu giữa quảng trường. Càng gần thiết bị, bản đồ nhỏ càng nhiễu sọc (chỉ là hình, không chặn thông tin).

| Khu | Nội dung | Việc để làm |
|---|---|---|
| H · Đại lộ vào | Phố thương mại hai bên, xe điện bánh ray đổ ngang, xe MU2026 cháy, biển quảng cáo rơi, loa phát thanh trên cột | Điểm vào màn. **Trạm tiếp tế AN** đặt ngay đầu đại lộ. ~8 thùng, 2 xe hỏng, 2 lính tuần, 1 rương ẩn, **2 dân bị kẹt** |
| I · Hàng rào quảng trường | Hàng rào bê tông + thép gai chắn ngang đại lộ, hai ụ súng, xe tăng hỏng | **Trận hàng rào** (mục 6.6). Phá xong thì barie mở, hồi 20 máu, chọn thẻ. Có **trạm tiếp tế thứ hai** ngay sau barie, trạm cuối trước boss |
| J · Quảng trường trung tâm | Sân đá lát hoa văn tròn, **thiết bị gây nhiễu** cao ba tầng ở giữa, tòa thị chính tháp đồng hồ phía bắc, bồn phun nước cạn, **bảng điều khiển độc lập** ở góc tây bắc, **cửa hầm sơ tán** ở mép đông với dải đèn tuyến chạy dọc mép sân | **Trận boss** (mục 6.7) |

Ba thứ trên bản đồ J đổi theo lựa chọn trước, để người chơi thấy hậu quả trước khi đánh:
- **Bảng điều khiển độc lập:** sáng xanh nếu Màn 2 cấp điện cho bảng; tối, có biển “MẤT NGUỒN DỰ PHÒNG” nếu cấp cho tuyến.
- **Dải đèn tuyến sơ tán:** sáng vàng chạy dọc mép đông nếu Màn 2 cấp điện cho tuyến; tối nếu không.
- **Đội kỹ sư:** đứng chờ sau hàng rào đã phá, cạnh trạm tiếp tế thứ hai, nếu Màn 1 đã đón họ. Nếu Màn 1 mở hầm thì chỗ đó là hai người hướng dẫn của đoàn dân cầm bộ đàm.

Việc ở đại lộ dùng đúng luật mục 4.6 (đấm thùng, xe, lẻn, hạ gọn, rương, trạm), như sân ngoài Màn 2. Nhiệm vụ phụ “Không bỏ ai lại” tính riêng ở Màn 3 (0/2). Mỗi người cứu được cho 5 lõi và chỉ chỗ rương ẩn. Bị lính tuần phát hiện thì **trận hàng rào có thêm một Lính súng**, tối đa một lần. Đi thẳng từ đầu đại lộ tới hàng rào mất 35–45 giây.

Bước qua barie đã mở vào quảng trường là bắt đầu trận boss. Màn hình hỏi trước: “Vào quảng trường? Sau khi bắt đầu không quay lại đại lộ được.” Lần hỏi này là lúc cuối mua đồ và đổi găng.

**Hiện trạng trước trận.** Khi vào màn, bảng nhiệm vụ có một khung “Hiện trạng” do AN đọc, đúng lời mục 2: đội kỹ sư có hay không và có chìa khóa không, bảng điều khiển có điện hay không, tuyến sơ tán có điện hay không, và mỗi thứ dẫn tới điều gì ở quảng trường.

### 6.3 Sân boss: Ronaldo đứng ở đâu, boss ở đâu

- Ronaldo đứng ở **vòng đá lát phía nam** của thiết bị gây nhiễu, mặt quay lên bắc. Như trận chốt, robot giữ vị trí suốt trận; lướt dịch sang bên rồi trở lại như Màn 1.
- **KẺ PHÁ THÀNH** đứng ở khoảng cách 2,5 như mọi địch cận chiến. Thân to gấp **2,4 lần** binh thường (TƯỚNG GÁC CỔNG gấp 2). Boss không lùi, không nhảy lên chỗ cao như TƯỚNG GÁC CỔNG.
- **Thiết bị gây nhiễu** đứng sau lưng boss ở khoảng cách **8**. Ở pha 2 nó là “tên đứng xa” theo luật mục 4.2: tối đa hai nguồn đòn cùng lúc (boss cận chiến + thiết bị đứng xa), áp **luật nhường nhịp** (đạn không chạm trong 0,6 giây quanh lúc đòn cận chiến chạm).
- Sóng xung kích không tới thiết bị (8 > 4,5) và không hút được nó: hiện “Không có mục tiêu cho sóng”, không tốn lượt hồi. Dùng sóng lên boss hiện “Giáp chặn sóng xung kích”, không tốn lượt hồi, như bản ngắn.

### 6.4 Bốn màu đòn ở Màn 3

Màn 3 không thêm màu mới. Mỗi đòn của boss gán vào một trong bốn màu của mục 4.1, nên người chơi dùng lại đúng phản xạ đã học.

| Đòn | Màu | Dấu hiệu | Đỡ | Đỡ hoàn hảo | Cúi | Lướt | Trúng | Có từ |
|---|---|---|---|---|---|---|---|---|
| **Vung tay ngang** (đòn cũ) | Vàng | Cánh tay phải boss sáng vàng, vòng vàng thu hẹp quanh nắm tay | Còn 5 | 0 máu, thưởng phản kích | **Không né** (bản ngắn ghi né được; đổi theo luật 2.0, quyết định 3) | Né | 15 | Pha 1 |
| **Tia quét ngang tầm ngực** (đòn cũ) | Lam | Hai mắt boss sáng lam, **vạch cảnh báo lam** kéo ngang qua ngực Ronaldo, âm báo rít lên | **Không chặn**, nhận đủ | Không áp dụng | **Né** | **Không né**, tia phủ cả làn | 20 | Pha 1 |
| **Nện lõi** (mới) | Đỏ | Boss giơ hai tay chụm lên đầu, thân nháy đỏ, vòng đỏ dưới chân Ronaldo, còi rè | **Không chặn**, nhận đủ, choáng 0,4 giây | Không áp dụng | **Không né** | **Né** | 22 **(tự đặt)** | Pha 2 |
| **Đạn nhiễu** (mới, của thiết bị) | Đạn | Một trong ba đèn tụ trên thiết bị sáng tím, chấm ngắm tím nháy nhanh dần trên ngực Ronaldo | Mỗi viên còn 2 | **Viên đầu bật ngược vào thiết bị**, hai viên sau còn 2 | Không né | Né cả loạt | 4 mỗi viên | Pha 2 |

- **Báo trước** đổi ngẫu nhiên trong khoảng ghi ở mục 6.7, hai đòn liền nhau lệch ít nhất 0,15 giây, không dưới 0,8 giây ở mức Thường (0,65 giây ở mức Khó), như mục 4.1.
- **Lần đầu gặp đòn nện lõi và đạn nhiễu** thì chậm còn 30% trong 1,2 giây và hiện chữ to, như mục 4.1: “Đòn ĐỎ — CHỈ NGANG ĐỂ LƯỚT”, “ĐẠN NHIỄU — ĐỠ ĐÚNG NHỊP VIÊN ĐẦU ĐỂ BẮN TRẢ THIẾT BỊ”. Vung tay và tia quét đã gặp ở Màn 1–2 nên không chậm lại; riêng lần đầu boss vung tay, AN nhắc “Vàng là xòe tay đỡ, cúi không tránh được!”.
- **Hỗ trợ tuyến sơ tán** (mục 2): vạch cảnh báo lam của tia quét hiện sớm **0,3 giây** suốt trận, kể cả nhát lam trong chuỗi pha 3; thời điểm tia bắn giữ nguyên. Chỉ áp cho tia quét, không áp cho đòn khác.
- **Đòn nhử** chỉ có ở mức Khó, như Màn 1.

### 6.5 Địch ở đại lộ và trận hàng rào

Không có loại địch mới ngoài boss và thiết bị. Năm loại địch thường của Màn 1 quay lại với nguyên luật mục 4.2. Pháo thủ và Kẻ phá hoại của Màn 2 **không** có ở Màn 3, vì chúng sinh ra để đánh vào máy phát; ở quảng trường không có máy phát nên đạn pháo thủ đi qua chẳng gây hại gì.

- **Lính tuần** ở đại lộ: 2 tên, luật mục 4.6. Tên thứ nhất là Binh xung kích, tên thứ hai là Lính súng khi bị phát hiện.
- Lõi rơi theo bảng 4.2.

### 6.6 Trận hàng rào quảng trường

Một trận như một chốt Màn 1. Địch tiếp theo xuất hiện sau khi địch trước chết và nghỉ 1,1 giây. Dấu “+” là đánh cùng lúc. Tối đa hai địch cùng lúc: một cận chiến, một đứng xa.

| Thứ tự địch | Dạy gì | AN nhắc khi vào trận |
|---|---|---|
| Binh khiên **+** Lính súng → Lính nặng **+** Lính súng → Binh liên hoàn | Ôn đủ vàng, lam, đỏ, đạn, khiên, sóng hút trước trận boss | “Hàng rào cuối trước quảng trường. Qua được đây là tới nó.” |

Tổng 5 địch (6 nếu bị báo động). Bộ đếm “địch đã hạ” của Màn 3 tính trên **6**: 5 địch hàng rào và KẺ PHÁ THÀNH. Lính tuần ở đại lộ không tính.

Phá xong hàng rào: barie mở, **hồi 20 máu** (tối đa theo máu tối đa), **chọn một thẻ** (mục 6.10), sao như chốt Màn 1. Trận này là trận cuối có lõi rơi.

### 6.7 Boss: KẺ PHÁ THÀNH

Thân robot chỉ huy của MU2026, cao gấp rưỡi TƯỚNG GÁC CỔNG, ngực có **lõi** tròn sau bốn cánh giáp xếp kiểu cánh cửa. Loa trên vai phát câu của bộ chỉ huy. Lớp giáp ngoài nháy vân lục giác mỗi khi chặn cú đấm.

**Máu 320** **(quyết định 2)**. Thanh máu lớn ngang đỉnh màn hình như TƯỚNG GÁC CỔNG và XE PHÁO ĐIỆN TỪ, tên “KẺ PHÁ THÀNH · THÂN CHỈ HUY MU2026”, hai vạch ở **160** và **64**. Bên dưới thanh máu là **biểu tượng lõi** (đóng xám / mở xanh, có vòng đếm ngược) và **hai chấm chuỗi** (sáng một chấm khi cú mở chuỗi đã vào).

Lý do tăng máu: ở 160 máu, mỗi lần lõi mở người chơi lấy được khoảng 20–40 máu (hai đến ba cặp cú, có khi thêm một cú nạp lực), nên trận chỉ khoảng 5–6 lần lõi mở, chưa tới một phút, ngắn và dễ hơn TƯỚNG GÁC CỔNG 200 máu ở Màn 1. Ở 320 máu trận khoảng 2,5–4 phút cho lần đầu.

**Mở màn (khoảng 8 giây, nắm tay phải hoặc phím bất kỳ để bỏ qua).** Đèn đỏ trên tòa thị chính bật, màn hình lớn hiện huy hiệu MU2026, boss bước ra từ sau thiết bị gây nhiễu, rung màn hình. Thẻ tên và thanh máu lớn trượt vào. Hai dòng thoại của mục 2 hiện trong hộp thoại:

> **KẺ PHÁ THÀNH.** “Người điều khiển ngươi đã mở cổng sau lệnh đóng.”
>
> **AN.** “Tôi có bản báo cáo đó. Phần cuối ghi đoàn người đã ra đủ. Trước đây tôi chỉ đọc đến dòng vi phạm.”

Rồi AN: “Chờ lõi trên ngực nó mở, rồi đánh liền tay hai cú!”

| Pha | Máu | Đòn và báo trước | Luật riêng | Kết thúc |
|---|---|---|---|---|
| **1 · Giáp phản ứng** | 320 → 160 | Vung tay (vàng) và tia quét (lam) **luân phiên** đúng như bản ngắn. Báo trước **1,3–1,7 giây** (bản ngắn 1,5 giây). Sau mỗi đòn: **lõi mở 3 giây**, boss đứng yên. Lõi đóng xong boss nghỉ 0,5 giây rồi báo đòn kế | Dạy giáp phản ứng (mục 6.8). Thiết bị gây nhiễu chỉ là cảnh nền, chưa bắn | Máu lần đầu chạm 160: **dừng giao tranh, bảng chọn lá chắn MU2026** (mục 6.9) |
| **2 · Thiết bị gây nhiễu** | 160 → 64 | Giáp boss đổi màu từ xám sang **đỏ cam** (bản ngắn: “giáp đổi màu”). Báo trước **1,0–1,4 giây** (bản ngắn 1,2 giây). Đòn chọn ngẫu nhiên trong vàng, lam và **đỏ nện lõi**, không quá 2 đòn cùng màu liền nhau, đỏ không ra hai lần liền. Sau mỗi đòn lõi mở 3 giây. **Bảng độc lập có điện:** lần lõi mở đầu tiên của pha 2 dài **4 giây** | **Thiết bị gây nhiễu bắn đạn nhiễu** cứ 6–8 giây một loạt, nhưng **không bắn khi lõi đang mở**, để cửa sổ phản công giữ sạch như bản ngắn. Phản trúng thiết bị đủ 3 lần thì **thiết bị quá tải 8 giây** (mục 6.8) | Máu xuống 64 |
| **3 · Lệnh không thời hạn** | 64 → 0 | Boss rút hết điện của thiết bị gây nhiễu: thiết bị tắt hẳn, không bắn nữa. Thân boss đỏ rực, loa gầm “**Lệnh phong tỏa không có thời hạn.**” (nhắc lại ô thời hạn bỏ trống AN thú nhận ở Màn 2). Báo trước nhát đầu **0,9–1,2 giây**. Xen kẽ một đòn lẻ rồi một **chuỗi liên hoàn**: vàng-lam-đỏ hoặc vàng-vàng-lam, nhát sau cách 0,5 giây (vàng) / 0,7 giây (lam, đỏ) như binh liên hoàn | Đòn lẻ: lõi mở 3 giây như cũ. Sau chuỗi: **lõi quá tải 3 giây**, mọi cú xuyên giáp ×1,5. Khóa nhịp của binh liên hoàn **không** áp cho boss | Hết máu: boss quỵ, lõi nổ sáng, thiết bị gây nhiễu đổ. Cú kết liễu bằng đấm nạp lực quay chậm 0,6 giây như TƯỚNG GÁC CỔNG |

- **Không cho vượt mốc bằng một cú.** Đang ở pha 1, một cú không đẩy máu boss xuống dưới 160; đang ở pha 2, không xuống dưới 64. Phần thừa bỏ đi. Lý do: bảng chọn phải hiện đúng ở ngưỡng, và pha 3 phải có ít nhất một chuỗi.
- **Boss không khựng** vì combo, không bị sóng đẩy hay ngắt đòn. **Lựu đạn EMP**: boss khựng 1,2 giây, giáp không vỡ, lõi không tự mở (như TƯỚNG GÁC CỔNG); thiết bị gây nhiễu tắt 5 giây **(tự đặt)**.
- Mất dấu tay thì tạm dừng ngay như mục 8, cả lúc đạn nhiễu đang bay.

### 6.8 Giáp phản ứng, lõi và thiết bị gây nhiễu

**Lõi đóng** (lúc boss báo đòn và ra đòn): mọi cú đấm, kể cả đấm nạp lực, gây 0 sát thương, tiếng keng trầm, chữ “LÕI ĐÓNG — CHỜ LÕI MỞ”. Cú đấm lúc lõi đóng **không** mở chuỗi. Đấm nạp lực lúc lõi đóng không phát: báo như đấm ngoài tầm và **không tốn lượt hồi** (giữ nạp chờ lõi mở). Robot vẫn phát hoạt ảnh đấm để người chơi biết cử chỉ đã được nhận.

**Lõi mở** (3 giây, 4 giây ở lần đầu pha 2 nếu bảng có điện): bốn cánh giáp ngực tách ra, lõi xanh sáng, vòng đếm ngược quanh lõi.
- **Cú mở chuỗi**: 0 sát thương, keng, chữ “ĐÁNH LIỀN TAY!”, sáng một chấm chuỗi.
- **Cú thứ hai của chuỗi** (khác tay robot, cách cú trước không quá 1,6 giây, hoặc theo cửa sổ combo của găng và thẻ): **xuyên giáp**, gây sát thương đấm thường của găng. Xong cú này chuỗi bắt đầu lại, nên trong một lần lõi mở cứ hai cú thì một cú vào. Cách đếm này giống TƯỚNG GÁC CỔNG trong `game-core.js`.
- **Đấm nạp lực**: luôn xuyên giáp (20, hoặc theo găng và thẻ Búa phá khiên +10); sau cú này chuỗi bắt đầu lại.
- **Phản kích đồng bộ**: cú thưởng ×2 chỉ được tính khi nó là cú xuyên giáp; nếu rơi vào cú mở chuỗi thì thưởng **còn nguyên** tới hết 3 giây ban đầu, đúng bản ngắn.
- **Khiên gai** (đỡ hoàn hảo trả 6): chỉ trúng khi lõi đang mở. **Găng Tesla**: chỉ tích điện bằng cú xuyên giáp; phóng điện không làm boss khựng. **Găng Gác Cổng**: sóng nhỏ khi đỡ hoàn hảo không đẩy được boss.
- Chơi bàn phím thì hai cú phải khác tay (J rồi K); chơi camera thì robot tự đổi tay nên chỉ cần nắm hai lần liền.

**Thiết bị gây nhiễu** (pha 2) **(quyết định 4)**:
- Có **3 đèn tụ** trên thân. Mỗi loạt đạn nhiễu bắn từ một đèn đang sáng.
- Đỡ hoàn hảo **viên đầu** của loạt thì viên đó đổi màu lam, bay ngược 0,55 giây và **tắt một đèn tụ** (dùng lại phần phản đạn của Màn 2). Thẻ Cảm biến đạn (+0,15 giây cửa sổ với đạn) có tác dụng.
- Tắt đủ 3 đèn: **thiết bị quá tải 8 giây** **(tự đặt)**, tia lửa xanh, hiện “THIẾT BỊ QUÁ TẢI — GIÁP MẤT PHẢN ỨNG!”. Trong 8 giây đó **mọi cú đấm trúng lúc lõi mở đều xuyên giáp** (không cần đánh liền tay) và thiết bị không bắn. Hết 8 giây thì ba đèn sáng lại.
- Thẻ Phản đạn cường hóa: một viên phản tắt luôn 2 đèn.
- Đây là phần thưởng cho người chơi giỏi, không bắt buộc: không phản viên nào vẫn thắng được bằng giáp phản ứng thường.

### 6.9 Bảng chọn lá chắn MU2026

**Khi nào hiện.** Khi máu boss lần đầu chạm 160 và Ronaldo còn máu. Nếu cùng một bước mô phỏng Ronaldo hết máu thì xét thua trước (mục 7), bảng không hiện. Mọi nguồn sát thương đều có thể chạm ngưỡng (đấm, phản kích, Khiên gai, tia điện Tesla).

**Khi hiện.** Giao tranh dừng, đồng hồ đòn đứng yên, đòn đang báo bị hủy. Màn hình nhiễu sọc đỏ, tín hiệu MU2026 chen vào kênh của AN:

> **Tín hiệu MU2026.** “Đơn vị Ronaldo: phát hiện hư hại. Mời kết nối mạng phòng thủ dự phòng. Lá chắn sẵn sàng.”
>
> **AN.** “Nếu nối mạng, khi thân nó gục, mạng sẽ chiếm Ronaldo trước khi đội kỹ sư kịp khóa. Tôi không thể ngăn được nữa.”

Hai ô chọn dùng chung kiểu bảng lựa chọn ở cổng thành và bảng chọn mạch Màn 2, mỗi ô ghi đúng hệ quả ở bảng mục 2:
- **Giữ điều khiển độc lập** — “Đánh tiếp bằng máu và phòng thủ hiện có. AN chuẩn bị phương án sau trận.”
- **Nối mạng, nhận lá chắn MU2026** — “Chặn 2 đòn kế tiếp làm mất máu, kể cả tia quét. Ronaldo thành trạm chỉ huy dự phòng đến hết trận.”

**Chống chọn nhầm bằng camera.** Lúc bảng hiện, người chơi đang đấm, nên nắm tay phải rất dễ bị nhận nhầm là “chọn”. Vì vậy: không ô nào sáng sẵn; **1 giây đầu không nhận lệnh**; phải chỉ ngón trỏ trái sang ngang để làm sáng một ô, rồi **nắm tay phải mới** (đã mở tay sau khi bảng hiện) để chọn. Bàn phím: 1/2 rồi Enter. **(quyết định 5)**

**Lá chắn MU2026** (nếu nối mạng):
- Hai ô lục giác đỏ cạnh thanh máu Ronaldo, viền đỏ mờ quanh sprite Ronaldo, giao diện tay phải ngả đỏ nhẹ để nhắc đã nối mạng.
- Chặn trọn **đòn kế tiếp lẽ ra làm Ronaldo mất máu**: vung tay trúng, tia quét, nện lõi (kể cả choáng), loạt đạn nhiễu. **Một loạt đạn tính là một đòn**. Đỡ hoàn hảo, cúi đúng, lướt đúng **không tiêu lượt**.
- **Đỡ thường đòn vàng** (còn 5 máu) cũng tiêu một lượt, vì đòn đó “vốn sẽ làm mất máu” theo chữ mục 2 **(quyết định 5)**.
- Nếu đang có **Tấm chắn ion** thì tấm ion chặn trước, lá chắn MU2026 giữ lượt.
- Hết hai lượt thì lá chắn tắt nhưng **kết nối vẫn còn đến hết trận**: kết C vẫn xảy ra, kể cả khi lá chắn chưa chịu đòn nào (mục 2).

### 6.10 Lõi, thẻ, vật phẩm, găng ở Màn 3

Phần mang sang theo mục 5.9: lõi, thẻ đã chọn, túi đồ và ô nhanh giữ từ lúc thắng Màn 2. Găng giữ vĩnh viễn. **Máu đầu Màn 3 là 100** (120 với Khung gia cố), đúng mục 7.

- **Lõi ở Màn 3:** địch hàng rào khoảng 20, đại lộ 15–25, hàng rào 3 sao thêm 5. Boss không rơi lõi. Lõi dùng ở hai trạm tiếp tế và để đổi bộ thẻ. Lõi còn lại cuối chiến dịch hiện trên màn kết quả, không đổi được gì khác.
- **Chọn thẻ:** một lần, sau trận hàng rào. Rút từ 16 thẻ Màn 1 và 4 thẻ Màn 2, **trừ** hai thẻ không có tác dụng ở Màn 3 (Tụ bù máy phát, Lưới chặn), cộng **2 thẻ mới** chỉ có ở Màn 3 **(quyết định 7)**:

| # | Thẻ mới | Độ hiếm | Hiệu ứng |
|---|---|---|---|
| 21 | Lõi chậm | Thường | Mỗi lần lõi boss mở kéo dài thêm 0,5 giây |
| 22 | Nhịp đôi | Hiếm | Cú mở chuỗi vào giáp phản ứng gây 4 sát thương thay vì 0 |

- **Thẻ cũ gặp boss:** Búa phá khiên +10 cho đấm nạp lực vào boss; Combo dài kéo cửa sổ chuỗi 1,6 → 2,0 giây; Phản kích sấm cho cú thưởng 30 nếu nó xuyên giáp; Sóng rộng, Sóng điện không có tác dụng lên boss; Phản đạn cường hóa và Cảm biến đạn dùng với đạn nhiễu như mục 6.8. Thẻ nào không còn tác dụng ở Màn 3 thì ghi mờ trong kho đồ.
- **Vật phẩm:** Bình sửa chữa, Lựu đạn EMP, Pin quá tải, Tấm chắn ion dùng như Màn 1. **Cầu chì dự phòng** không dùng được ở Màn 3: hiện mờ trong túi, trạm tiếp tế Màn 3 mua lại 8 lõi mỗi cái **(tự đặt)**. Không thêm vật phẩm mới.
- **Găng:** không có găng mới ở Màn 3, giữ `gloves.js` khoá, như Màn 2 **(quyết định 7)**.
- **Lưu:** sau trận hàng rào, “Chơi tiếp” vào đúng chỗ trước barie quảng trường. Phần mang sang vẫn ở `progress.data.completed.campaign`.

### 6.11 Thua, thử lại, sao, độ khó

- **Thua ở trận hàng rào:** “Thử lại trận” đánh lại đúng trận đó, máu lúc vào trận, tối thiểu 50. Lõi, thẻ, vật phẩm về như lúc vào trận.
- **Thua ở trận boss** **(quyết định 6)**: có **hai mốc**.
  - Thua ở **pha 1**: “Thử lại từ KẺ PHÁ THÀNH” đánh lại từ đầu boss (320 máu), máu Ronaldo lúc boss xuất hiện, tối thiểu 50.
  - Thua ở **pha 2 hoặc 3**: đánh lại **từ đầu pha 2** (boss 160 máu, giáp đổi màu), máu Ronaldo lúc boss vừa chạm 160, tối thiểu 50. **Bảng chọn lá chắn hiện lại ngay**, vì mục 2 ghi thử lại thì xóa lựa chọn của lần thử màn hiện tại. Người chơi được chọn lại.
  - Vật phẩm đã dùng sau mốc được hoàn lại, như trận trùm Màn 1.
- Mỗi lần thử lại đặt lại ba kỹ năng, xóa chuỗi, xóa lá chắn và kết nối, thiết bị gây nhiễu về 3 đèn.
- **Sao** **(tự đặt)**: trận hàng rào chấm như chốt Màn 1. Trận boss: ★ thắng; ★★ Ronaldo mất không quá 40 máu trong cả trận; ★★★ thêm điều kiện đỡ hoàn hảo ít nhất 8 lần. Lá chắn MU2026 chặn đòn không tính là mất máu. Giữ điểm cao nhất.
- **Độ khó** áp như Màn 1 (mục 4): Dễ máu boss ×0,75, sát thương ×0,7, báo trước ×1,25; Khó ×1,25, ×1,4, ×0,8 và có đòn nhử. Cửa sổ lõi mở không đổi theo độ khó.

### 6.12 Ba cảnh kết và màn kết quả

**Chọn kết cục** (đúng mục 2, không đổi): khi boss hết máu và Ronaldo còn máu, dừng giao tranh, rồi
1. Đã nối mạng ở bảng lá chắn → **C · Lệnh chuyển giao**.
2. Giữ độc lập, Màn 1 đón kỹ sư **và** Màn 2 cấp điện bảng → **A · Thành phố trở về**.
3. Giữ độc lập, các trường hợp còn lại → **B · Thành phố bỏ lại**.

**Cảnh nối từ trận sang kết** (khoảng 5 giây, cùng cảnh quảng trường): nhánh độc lập thì đội kỹ sư (nếu có) chạy về phía bảng điều khiển; nhánh nối mạng thì Ronaldo tiến một bước rồi dừng, khung camera người chơi hiện chữ đỏ “LỆNH ĐIỀU KHIỂN BỊ TỪ CHỐI”, màn hình hiện “Trạm chỉ huy dự phòng đã tiếp quản”. Phần này dùng bản đồ và sprite đang có.

**Cảnh kết** dựng bằng **tranh Flow 16:9 lia chậm, phụ đề lời AN và dòng kết** **(quyết định 8)**, mỗi cảnh 35–50 giây, nắm tay phải hoặc phím bất kỳ để sang tranh kế, giữ Esc để bỏ cả cảnh. Nội dung mỗi tranh lấy đúng lời ở mục 2:

| Kết | Tranh | Khác biệt nhỏ theo đường đi |
|---|---|---|
| **A** (4 tranh) | Kỹ sư cắm chìa khóa vào bảng, lệnh khẩn cấp biến mất · Vòm khiên sáng trên thành phố · Kỹ sư già ra hiệu ở cổng, Ronaldo mở hết hai cánh, đoàn người đi vào · Ronaldo nâng thanh dầm | Chỉ có một đường đi |
| **B** (5 tranh) | Ronaldo đứng giữ chốt ở cửa hầm, đoàn người đi qua · Ronaldo nối bộ điều khiển vào cáp, xung cô lập lõi · Lưới điện tắt dần · Trạm tạm dưới bạt, danh sách thêm một dòng, AN ghi “Đoàn người đã ra đủ.” · Manchester tối dần ở xa | Một dòng AN theo đường sơ tán: **chốt điện dự phòng** (kỹ sư + tuyến), **chốt mở tay** (hầm + bảng; AN thêm “Bảng có điện nhưng không ai có chìa khóa”), **cả hai, rút nhanh hơn** (hầm + tuyến) |
| **C** (4 tranh) | Ronaldo đứng bất động, chữ đỏ tiếp quản · Khu trú ẩn, loa đáp “Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.” · **Bảng danh sách trạm tạm** với số người ra được (chữ và số vẽ bằng code đè lên tranh) · Ngoài cổng, Ronaldo quay mặt vào thành phố | Số người ở trạm tạm theo bốn đường (bảng dưới). Chỉ khi **kỹ sư + bảng có điện**: AN nói “Họ kịp sao lưu bản ghi chuyển quyền. Bằng chứng vẫn còn.” Mọi đường C kết thúc bằng tín hiệu AN tắt |

**Số người ở trạm tạm trong kết C** **(quyết định 9)**. Mục 2 chỉ ghi “từ trống tới đông nhất”; số dưới đây Duy chốt 22/12:

| Màn 1 | Màn 2 | Bảng danh sách | Lời AN |
|---|---|---|---|
| Đón kỹ sư | Cấp điện bảng | **0** · “Trạm tạm trống” | “Chưa ai ra được.” |
| Mở hầm | Cấp điện bảng | **640** · đoàn đầu qua hầm | “Chỉ đoàn đầu tiên ra kịp.” |
| Đón kỹ sư | Cấp điện tuyến | **1.900** · một phần dân theo đèn tuyến | “Đèn tuyến đưa được một phần ra trước khi khóa.” |
| Mở hầm | Cấp điện tuyến | **4.300** · đông nhất | “Chốt tay và đèn tuyến đưa thêm người ra trước khi thành phố bị khóa.” |

**Màn kết quả** (sau cảnh kết), khung `frame` như bảng tổng kết Màn 1:
- Tên kết cục lớn trên `plaque` (A · Thành phố trở về / B · Thành phố bỏ lại / C · Lệnh chuyển giao) và dòng kết của mục 2.
- **Ba quyết định** thành ba ô có hình: cổng (đón kỹ sư / mở hầm), trạm (cấp điện bảng / tuyến), quảng trường (giữ độc lập / nối mạng). Ô nào dẫn tới kết cục này thì viền sáng.
- Bảng ba hậu quả của kết cục (Manchester United · Người dân · Ronaldo), đúng bảng cuối mục 2.
- Chỉ số chiến dịch (mục 7): tổng số lần đỡ hoàn hảo, thời gian chiến đấu, sao cả ba màn, dân đã cứu (4 + 2 + 2), lõi còn lại.
- **Kết cục đã mở**: ba ô A/B/C, ô chưa gặp là bóng đen ghi “???”.
- Nút: **Chơi lại Màn 3** (khôi phục đúng trạng thái lúc vào Màn 3, giữ hai quyết định trước, để thử nhánh còn lại; đúng luật mục 2) · **Chiến dịch mới** (bấm hai lần, ba lựa chọn trống) · **Về màn hình chờ**.

Thành phố bỏ lại hay bị chiếm vẫn tính là **hoàn thành chiến dịch**, kèm tên kết cục (mục 2).

### 6.13 Giao diện

Dùng **đúng bộ giao diện nhập vai của Màn 1** (`frame`, `bar`, `ring`, `slot`, `plaque`, `btn`).
- Thanh máu Ronaldo, bộ đếm lõi, bộ đếm “địch đã hạ / 6”, thanh 3 ô kỹ năng và ô nhanh như Màn 1.
- **Thanh máu boss lớn** có vạch 160 và 64, biểu tượng lõi có vòng đếm, hai chấm chuỗi. Pha 2 viền thanh đổi đỏ cam, pha 3 nháy đỏ.
- **Ba đèn tụ của thiết bị gây nhiễu** ở góc trên phải trong pha 2 (sáng / tắt), đếm ngược 8 giây khi quá tải.
- **Lá chắn MU2026**: hai ô lục giác đỏ cạnh thanh máu Ronaldo (chỉ khi nối mạng).
- **Bảng nhiệm vụ**: Đại lộ → Hàng rào → KẺ PHÁ THÀNH → Quyết định ở pha hai → Kết cục. Dòng phụ “Cứu dân 0/2”. Khung “Hiện trạng” (mục 6.2) mở được bằng cách bấm vào bảng nhiệm vụ.
- **Bản đồ nhỏ** tròn: Ronaldo, lính tuần, dân kẹt, rương, trạm, hàng rào, thiết bị gây nhiễu (biểu tượng nhấp nháy), bảng điều khiển và cửa hầm có màu theo trạng thái điện. Càng gần thiết bị càng nhiễu sọc nhẹ.
- Gợi ý trong trận chỉ hiện “Đỡ!”, “Cúi né!”, “Lướt!”, “Phản kích!”, “Đánh liền tay!”, “Lõi đóng” như mục 7.
- Bảng chọn lá chắn và màn kết quả: mục 6.9 và 6.12. Đồng hồ đòn không chạy khi bảng truyện, mở màn hay bảng chọn đang mở (bài học từ R7 ở mục 5.11).

### 6.14 Đồ họa cần vẽ (Flow, nền hồng tím, tách nền như Màn 1)

Cùng phong cách 2.5D vẽ tay đầu những năm 2000, nhìn chéo, đêm mất điện. Bảng màu chủ đạo của Màn 3: **đá lát xám lạnh + đỏ màn hình MU2026 + lam tím thiết bị gây nhiễu**; ánh lửa cam chỉ ở đại lộ. Kết A thêm vàng ấm của vòm khiên. Sprite dùng cùng khung Màn 1: lưới 3 cột, ô 224 px, 6 tư thế; boss ô 448 px.

| Nhóm | Hình |
|---|---|
| Vân nền (ghép bằng `ground-painter.js`) | Đá lát quảng trường hoa văn tròn, đá lát vỉa hè, nhựa đường đại lộ, ray xe điện, vết cháy và nứt dùng lại tờ vết Màn 1 |
| Đồ vật (atlas mới `m3-props`) | Tòa thị chính có tháp đồng hồ và màn hình lớn MU2026 (2 trạng thái: đỏ / tắt), **thiết bị gây nhiễu** (3 đèn sáng, quá tải tóe lửa, đổ sập), **bảng điều khiển độc lập** (sáng / mất nguồn), **cửa hầm sơ tán + dải đèn tuyến** (sáng / tối), bồn phun nước cạn, cột loa, xe điện đổ, hàng rào bê tông có barie (đóng / mở), ụ súng, mặt tiền cửa hàng 2 kiểu |
| Boss | **KẺ PHÁ THÀNH** ô 448 px, lưới 3×3: đứng, đi, báo vàng (tay sáng), báo lam (mắt sáng lam), báo đỏ (hai tay giơ cao), ra đòn, **lõi mở** (bốn cánh giáp ngực tách ra), trúng đòn, quỵ gục. Màu giáp pha 2 và thân đỏ pha 3 tô lại bằng code từ cùng khung |
| Người | Đội kỹ sư đứng chờ (2 tư thế) và chạy tới bảng; hai người hướng dẫn cầm bộ đàm; dân kẹt dùng lại `m1-pho` (`do-nat`, `dan-*`) |
| Biểu tượng | 2 thẻ mới dùng chung huy hiệu qua `PERK_ART`; biểu tượng lõi đóng/mở; ô lá chắn MU2026; đèn tụ |
| Hiệu ứng | Tia quét lam ngang (vẽ bằng code, thêm một tờ `fx-tia-quet`), vạch cảnh báo (code), vân lục giác giáp phản ứng (`fx-giap-luc-giac`), đạn nhiễu tím và đạn phản lam (code), lõi nổ sáng, lá chắn đỏ quanh Ronaldo (code) |
| Cảnh kết | 13 tranh 16:9: A×4, B×5, C×4 (mục 6.12). Màn kết quả dùng lại tranh cuối của mỗi cảnh làm nền |
| Màn tải | Dùng tranh `manchester-central-square.webp` đã có làm màn tải và bảng giới thiệu Màn 3, như quyết định 11 của Màn 2 |

### 6.15 Phần mã: file mới, không đụng file khoá

| File mới | Việc |
|---|---|
| `stage3-battle.js` | Lớp con của `Combat` (`game-core.js`), hoặc của `Stage2Battle` để dùng lại phần đạn và phản đạn: KẺ PHÁ THÀNH ba pha, lõi đóng/mở, giáp phản ứng, thiết bị gây nhiễu và đèn tụ, lá chắn MU2026, hai hỗ trợ Màn 2. Không sửa `game-core.js` |
| `stage3-run.js` | Đại lộ → hàng rào → boss, hai mốc thử lại boss, bảng chọn lá chắn, sao, lưu “Chơi tiếp” |
| `stage3-layout.js` | Bản đồ 56×40, va chạm, barie, chỗ đứng trận boss, vị trí bảng/cửa hầm/kỹ sư |
| `stage3-street.js` | Việc ở đại lộ (thùng, xe, rương, 2 lính tuần, 2 dân, 2 trạm). Nếu đợt code 4 của Màn 2 đã viết `stage2-yard.js` theo dạng nhận dữ liệu, thì Màn 3 chỉ cần file dữ liệu và dùng lại module đó |
| `stage3-perks.js` | 2 thẻ mới, danh sách thẻ loại khỏi lần rút Màn 3, mua lại Cầu chì |
| `campaign-ending.js` | Hàm chọn kết cục từ ba lựa chọn (dùng lại `ending()` của `campaign-story.js` mang từ R7 ở Màn 2 nếu đã có), bảng số người trạm tạm, các dòng AN theo đường đi, “kết cục đã mở” lưu trong `completed.endings` |
| `ending-scene.js` | Chiếu tranh lia chậm + phụ đề, màn kết quả, ba nút |

- **Phụ thuộc:** Màn 3 cần `campaign-carry.js` (đợt code 3 của Màn 2) để có lõi, thẻ, túi đồ, và cần lựa chọn Màn 2 được lưu (đợt code 6 của Màn 2). Đợt code 1–3 của Màn 3 vẫn làm được trên sân thử trước khi Màn 2 xong, bằng cách giả lập ba lựa chọn.
- **File dùng chung phải sửa:** `app.js`, `sprite-scene.js`, `index.html`, `style.css`, `title-screen.js` (mở thẻ Màn 3 ở Chọn màn, nút Chiến dịch mới). Theo `AGENTS.md`, mỗi lần sửa phải chơi thử lại Màn 1.
- **File khoá:** không cần đụng. Thành tích Màn 3 và kết cục đã mở lưu trong `completed` (hàm `normalize` của `progress.js` chép nguyên khối này) và hiện ở menu Thành tích bằng `app.js`, nên không phải mở khoá `progress.js` **(quyết định 10)**. Thành tích đề xuất: “Hạ KẺ PHÁ THÀNH”, “Thành phố trở về”, “Thành phố bỏ lại”, “Lệnh chuyển giao”, “Đủ ba kết cục”, “Không bỏ ai lại · Màn 3”.

### 6.16 Các đợt code (sau khi Duy duyệt thiết kế)

Mỗi đợt có test mới ở file mới (`demo/tests/stage3-*.test.js`), `npm run check` phải QUA, Duy duyệt xong mới sang đợt sau.

| Đợt code | Nội dung | Chơi thử được gì |
|---|---|---|
| 1 · Boss lõi | `stage3-battle.js`: KẺ PHÁ THÀNH ba pha, bốn màu đòn, lõi đóng/mở, giáp phản ứng, thiết bị gây nhiễu, đèn tụ, quá tải. Sân thử `__demo.stage3` với hình tạm (sprite TƯỚNG GÁC CỔNG tô lại màu, to 2,4 lần) | Đánh boss từ 320 tới 0 (bảng chọn tạm tự chọn “độc lập”) |
| 2 · Quyết định và hỗ trợ | Bảng chọn lá chắn có chống chọn nhầm, lá chắn MU2026 hai lượt, hai hỗ trợ Màn 2 (lõi 4 giây, tia sớm 0,3 giây), đoạn mở màn, hai mốc thử lại, sao | Cả trận boss với 8 tổ hợp lựa chọn giả lập |
| 3 · Kết cục | `campaign-ending.js`, `ending-scene.js`: chọn kết cục, cảnh nối, cảnh kết bằng tranh tạm, màn kết quả, kết cục đã mở, Chơi lại Màn 3, Chiến dịch mới | Thắng boss ra đúng một trong ba kết theo 8 chuỗi |
| 4 · Đại lộ và hàng rào | `stage3-layout.js`, `stage3-street.js`, trận hàng rào, 2 trạm, 2 dân, lính tuần, báo động, chọn thẻ, `stage3-perks.js` | Đi từ đầu đại lộ tới quảng trường |
| 5 · Đồ họa | Vẽ bằng Flow toàn bộ mục 6.14, thay hình tạm. Thiếu file thì về hình tạm như Màn 1 | Hình hoàn chỉnh, 13 tranh kết |
| 6 · Nối chiến dịch | Màn 2 → Màn 3, lưu và “Chơi tiếp”, thẻ Màn 3 ở Chọn màn, bảng nhiệm vụ, Hiện trạng, thành tích; chơi thử lại Màn 1–2 | Chơi liền ba màn tới cảnh kết |

### 6.17 Quyết định đã chốt (Duy duyệt cả 10 điểm ngày 22/12/2026)

1. **Có đoạn đi trước boss:** đại lộ ngắn (~40 giây, việc phụ như sân ngoài Màn 2, 2 dân bị kẹt) và **một trận hàng rào 5 địch thường**; **trận boss vẫn chỉ có boss**, không gọi lính phụ.
2. **KẺ PHÁ THÀNH 320 máu, ba pha**, đổi pha ở **160** (bảng chọn lá chắn) và **64**. Câu “còn 80 trở xuống” ở mục 2 đã sửa thành “còn một nửa (160) trở xuống” cho khớp.
3. **Đòn boss theo bốn màu:** vung tay là **vàng** (đỡ, lướt; cúi không còn né), tia quét là **lam**; thêm **đỏ “nện lõi”** từ pha 2 và **chuỗi liên hoàn** ở pha 3.
4. **Thiết bị gây nhiễu bắn đạn nhiễu ở pha 2** (không bắn lúc lõi mở); phản viên đầu tắt một đèn tụ, tắt đủ 3 đèn thì **8 giây giáp mất phản ứng**. Không bắt buộc.
5. **Bảng chọn lá chắn** không có ô sáng sẵn, 1 giây đầu không nhận lệnh, phải nắm tay mới để chọn. **Đỡ thường đòn vàng có tiêu một lượt chắn; một loạt đạn tính một lượt.**
6. **Thử lại boss hai mốc:** thua pha 1 thì đánh lại từ đầu boss; thua pha 2–3 thì đánh lại từ đầu pha 2 (boss 160 máu) và **bảng chọn lá chắn hiện lại**.
7. **Thẻ:** loại Tụ bù máy phát và Lưới chặn khỏi lần rút Màn 3, thêm 2 thẻ **Lõi chậm** và **Nhịp đôi**. **Không có găng mới**; `gloves.js` giữ nguyên khoá.
8. **Cảnh kết bằng tranh Flow 16:9 lia chậm + phụ đề**, 13 tranh (A×4, B×5, C×4).
9. **Số người ở trạm tạm trong kết C:** 0 (kỹ sư + bảng) / 640 (hầm + bảng) / 1.900 (kỹ sư + tuyến) / 4.300 (hầm + tuyến).
10. **Thành tích Màn 3 không mở khoá `progress.js`:** lưu trong `completed` và hiện ở menu Thành tích bằng `app.js`.

Các số ghi **(tự đặt)** trong mục này (sát thương đòn đỏ 22, EMP tắt thiết bị 5 giây, quá tải 8 giây, sao boss, mua lại Cầu chì 8 lõi, bản đồ 56×40) là số ban đầu; chơi thử ở đợt code 1–2 sẽ chỉnh tiếp.

### 6.18 Kiểm tra cho Màn 3

- Lõi đóng: mọi cú đấm, kể cả nạp lực, gây 0; nạp lực không tốn lượt hồi; cú đấm lúc lõi đóng không mở chuỗi.
- Lõi mở: cú lẻ 0 sát thương và mở chuỗi; cú thứ hai khác tay trong 1,6 giây xuyên giáp rồi chuỗi bắt đầu lại; đấm nạp lực luôn xuyên; cú thưởng rơi vào cú bị chặn thì còn nguyên tới hết hạn.
- Boss không khựng; sóng lên boss báo “Giáp chặn sóng xung kích” và không tốn lượt hồi; sóng không tới thiết bị và không tốn lượt hồi.
- Đòn vàng không bị cúi né; tia quét không bị đỡ hay lướt; đòn đỏ chỉ lướt né được; loạt đạn nhiễu lướt né được cả loạt.
- Lõi mở 3 giây sau mỗi đòn lẻ; boss và thiết bị không đánh khi lõi mở; báo trước luôn trong khoảng của pha và không dưới 0,8 giây ở mức Thường.
- Đổi pha đúng ở 160 và 64; một cú không vượt qua mốc; bảng chọn chỉ hiện một lần mỗi lần thử, và không hiện nếu Ronaldo hết máu cùng bước.
- Bảng chọn: 1 giây đầu không nhận lệnh; nắm tay đang giữ từ lúc trước không chọn được.
- Lá chắn chặn đúng 2 đòn làm mất máu (kể cả tia quét, đòn đỏ và choáng, một loạt đạn tính một); đỡ hoàn hảo, cúi đúng, lướt đúng không tiêu lượt; Tấm chắn ion chặn trước lá chắn.
- Bảng có điện: chỉ lần lõi mở đầu tiên của pha 2 dài 4 giây, các lần sau 3 giây. Tuyến có điện: vạch cảnh báo tia quét sớm 0,3 giây, lúc tia bắn không đổi; không áp cho đòn khác.
- Phản viên đầu loạt đạn nhiễu tắt đúng một đèn; tắt đủ 3 đèn thì 8 giây mọi cú lúc lõi mở đều xuyên giáp; pha 3 thiết bị tắt hẳn.
- Pha 3: sau chuỗi lõi mở 3 giây và cú xuyên giáp ×1,5; khóa nhịp không hủy chuỗi của boss.
- **Đủ tám chuỗi quyết định** ra đúng kết cục và đúng chi tiết ở bảng kiểm 6.19.
- Thử lại: thua pha 1 về đầu boss; thua pha 2–3 về đầu pha 2 với boss 160 máu, máu Ronaldo ≥ 50, lá chắn và kết nối bị xóa, bảng chọn hiện lại; vật phẩm đã dùng được hoàn lại.
- Lõi, thẻ, túi đồ từ Màn 2 có mặt đầu Màn 3; Tụ bù máy phát và Lưới chặn không ra trong lần rút Màn 3; Cầu chì không dùng được.
- Chơi lại Màn 3 giữ hai quyết định trước và xóa lựa chọn lá chắn; Chiến dịch mới xóa cả ba quyết định và phần mang sang.
- Đồng hồ đòn đứng yên khi mở màn, bảng chọn hoặc bảng truyện đang mở. Mất dấu tay lúc đạn nhiễu đang bay thì tạm dừng ngay, không gây thiệt hại.

### 6.19 Bảng kiểm tám chuỗi quyết định (đối chiếu mục 2)

| # | Màn 1 | Màn 2 | Màn 3 | Kết | Ở Màn 3 thấy gì trước kết | Chi tiết trong cảnh kết | Khớp mục 2 |
|---|---|---|---|---|---|---|---|
| 1 | Đón kỹ sư | Cấp điện bảng | Độc lập | **A** | Bảng sáng, kỹ sư chờ; lõi đầu pha 2 dài 4 giây | Kỹ sư dùng chìa khóa, khiên sáng, cổng mở cho người đi vào | ✓ “Thành phố phục hồi, Ronaldo sống” |
| 2 | Đón kỹ sư | Cấp điện bảng | Nối mạng | **C** | Như 1, thêm lá chắn 2 lượt | Trạm tạm **0** người, “Trạm tạm trống”; AN báo kỹ sư sao lưu được bản ghi chuyển quyền | ✓ |
| 3 | Đón kỹ sư | Cấp điện tuyến | Độc lập | **B** | Bảng tối “mất nguồn”, dải đèn tuyến sáng, kỹ sư chờ; tia quét báo sớm 0,3 giây | Rút dân qua **chốt điện dự phòng**, Ronaldo phát xung cô lập lõi và hy sinh | ✓ “Rút dân bằng chốt điện” |
| 4 | Đón kỹ sư | Cấp điện tuyến | Nối mạng | **C** | Như 3, thêm lá chắn | Trạm tạm **1.900** người (một phần dân); không có dòng sao lưu vì bảng không có điện | ✓ |
| 5 | Mở hầm | Cấp điện bảng | Độc lập | **B** | Bảng sáng nhưng không có kỹ sư (hai người hướng dẫn đứng chờ); lõi đầu pha 2 dài 4 giây | Rút dân qua **chốt mở tay**; AN: “Bảng có điện nhưng không ai có chìa khóa” | ✓ “Rút dân qua chốt mở tay” |
| 6 | Mở hầm | Cấp điện bảng | Nối mạng | **C** | Như 5, thêm lá chắn | Trạm tạm **640** người (đoàn đầu); không có dòng sao lưu vì thiếu kỹ sư | ✓ |
| 7 | Mở hầm | Cấp điện tuyến | Độc lập | **B** | Bảng tối, dải đèn sáng, người hướng dẫn chờ; tia quét báo sớm | Rút dân **nhanh hơn** qua cả chốt tay và chốt điện | ✓ “Rút dân nhanh hơn” |
| 8 | Mở hầm | Cấp điện tuyến | Nối mạng | **C** | Như 7, thêm lá chắn | Trạm tạm **4.300** người, đông nhất | ✓ |

Kiểm thêm theo luật mục 2:
- Mọi đường **B** (3, 5, 7) đều có ít nhất một đường sơ tán (chốt tay ở Màn 1 hoặc chốt điện ở Màn 2). Không có tổ hợp nào ra B mà thiếu cả hai, vì “đón kỹ sư + cấp điện bảng + độc lập” luôn ra A.
- **C** được ưu tiên trước A và B; kết nối có hiệu lực kể cả khi lá chắn chưa chặn đòn nào.
- Chỉ dòng 2 có câu “bằng chứng vẫn còn”, đúng điều kiện “đội kỹ sư đang đứng ở bảng điều khiển có điện”.
- Kết C luôn hiện bảng danh sách trạm tạm, kể cả khi số người là 0, để hai quyết định đầu vẫn thấy được.
- Ronaldo hết máu ở bất kỳ lúc nào là thua và thử lại; không có kết cục nào mở từ trạng thái thua.

## 7. Tài nguyên, tiến trình và giao diện

Máu người chơi 100 ở đầu mỗi màn. Không hồi tự động trong màn. Riêng màn 1, máu mang qua các trận chốt; phá một chốt hồi 20 máu, tối đa bằng máu tối đa (100, hoặc 120 với thẻ Khung gia cố). Lõi năng lượng, thẻ nâng cấp và vật phẩm có hiệu lực trong một lần chơi chiến dịch: kiếm ở Màn 1, mang sang Màn 2 rồi Màn 3 (mục 5.9, Duy duyệt 16/12); chơi lại Màn 1 từ đầu hoặc bắt đầu chiến dịch mới thì mất hết, “Chơi tiếp” thì giữ nguyên. Găng đã mở khóa giữ vĩnh viễn. Khi qua màn đặt lại 100 máu và xóa đòn đang chờ, đạn, thưởng phản kích, trạng thái giáp; chỉ màn 2 có độ bền máy phát, đặt 100 khi bắt đầu màn; thử lại một đợt thì lấy độ bền lúc vào đợt, tối thiểu 40 (mục 5.10).

Chọn “Thử lại màn” sau thất bại để chơi lại đúng màn hiện tại; không bắt chơi lại cả chiến dịch. Ở màn 1, thua tại một chốt thì nút là “Thử lại chốt”: đánh lại đúng trận đó với máu lúc vào trận, tối thiểu 50; chốt đã phá giữ nguyên. Thua ở trận trùm thì đánh lại từ đoạn boss, không đánh lại hai binh giữ cổng. Ở màn 2, thua ở một đợt thì nút là “Thử lại đợt”: đánh lại đúng đợt đó với máu lúc vào đợt, tối thiểu 50, và độ bền máy phát lúc vào đợt, tối thiểu 40; thua ở xe pháo thì đánh lại từ đoạn xe pháo. Ở màn 3 (bản 2.2, Duy duyệt 22/12), thua ở trận hàng rào thì “Thử lại trận” với máu lúc vào trận, tối thiểu 50; thua ở trận boss thì có hai mốc: thua ở pha 1 đánh lại từ đầu boss, thua ở pha 2 hoặc 3 đánh lại từ đầu pha 2 và bảng chọn lá chắn MU2026 hiện lại (mục 6.11). Lõi, thẻ và vật phẩm trở về đúng như lúc vào trận hoặc vào đợt. Qua màn bằng nút “Màn tiếp theo”, không tự chuyển khi camera chưa sẵn sàng. Trong một phiên chơi giữ tiến độ màn đã mở; không bắt buộc lưu tiến độ sau khi đóng ứng dụng.

Một điểm hạ địch chỉ được ghi một lần. Khi hết máu robot/máy phát cùng lúc đạt mục tiêu cuối, xử lý sát thương của bước mô phỏng rồi xét thua trước thắng. Địch chết hoặc màn kết thúc ngừng mọi đòn đang chờ. Các thanh tiến độ khởi động là theo số địch, không chạy thêm theo thời gian.

Giao diện chung: máu robot, máu mục tiêu, tên màn và tiến độ. Màn 2 thêm độ bền máy phát; màn 3 thêm thanh máu boss lớn có biểu tượng lõi và hai chấm chuỗi (mục 6.13). Gợi ý chỉ hiện “Đỡ!”, “Cúi né!”, “Phản kích!”, “Đánh liền tay!”. Bảng điều khiển bên cạnh chia hai cột tay trái/tay phải và hiện thời gian hồi còn lại của lướt, đấm nạp lực và sóng xung kích. Khi qua màn hoặc thử lại, đặt lại cả ba kỹ năng về sẵn sàng và xóa chuỗi combo. Có khung camera và 21 khớp bàn tay để người chơi thấy cử chỉ đang nhận. Trong màn chơi có bảng nhiệm vụ (chốt 1 → chốt 2 → chốt 3 → cổng thành, mỗi dòng ghi số địch đã hạ / tổng; rồi chọn giữ cổng cho ai → tiến vào thành phố; việc đang làm được tô sáng) và bản đồ nhỏ góc phải hiện Ronaldo, cổng, lính tuần, binh gác các chốt (đỏ), chốt đã phá (xanh) và khung tầm nhìn. Bộ đếm “địch đã hạ” của màn 1 tính trên 16 (13 địch thường, 2 lính phụ, 1 boss). Phần giao diện thêm từ bản 2.0 ở mục 4.9.

Thành tích cuối hiển thị trạng thái hoàn thành chiến dịch, kết cục, ba quyết định, tổng số lần đỡ hoàn hảo và thời gian chiến đấu. Khi thử lại, hoàn nguyên lựa chọn và hỗ trợ của màn hiện tại, đồng thời giữ quyết định của các màn đã qua. Các chỉ số chiến đấu có hiệu lực trong trận. Kết cục dựa trên ba quyết định đã ghi.

## 8. Mất dấu, chuẩn bị và độ trễ

Bật camera → đưa ít nhất một bàn tay vào khung → Sẵn sàng → Vào trận. Giơ một ngón trỏ để về trạng thái chờ trước đòn đầu tiên. Không cần hiệu chỉnh chiều cao hay toàn thân.

Khi không thấy tay hợp lệ, xóa trạng thái cử chỉ và bỏ đỡ/né ngay. Sau 0,8 giây mất dấu, tạm dừng toàn bộ mô phỏng. Đưa tay vào khung, chọn Tiếp tục rồi giơ một ngón trỏ; không phát đòn từ nắm tay đang giữ khi tay hiện lại. Rời cửa sổ hoặc chuyển trang cũng tạm dừng. Tắt camera giải phóng thiết bị.

Mốc 70 ms, 0,3 giây giữa hai cú đấm, 0,8 giây và các ngưỡng góc ngón tay là giá trị ban đầu. Đã kiểm tự động và luồng camera bằng ảnh mẫu; độ nhạy, góc tay và độ trễ với người chơi thật chưa được xác minh. Cần chơi thử trước khi chốt.

## 9. Khối lượng thực hiện và tài nguyên dùng lại

- Một hệ thống nhận diện cử chỉ bàn tay và điều khiển robot dùng xuyên suốt.
- Một bộ hành động đấm/đỡ/cúi né; phản kích và phản đạn dựa trên thời điểm đỡ sẵn có.
- Ba kỹ năng có thời gian hồi (lướt, đấm nạp lực, sóng xung kích) và combo đổi tay, đều chạy trên cùng bộ nhận diện bàn tay chia vai hai tay; đã có trong demo màn 1.
- Hai vai trò địch thường: xung kích và pháo thủ; có thể dùng chung mô hình đổi màu/đạo cụ. Từ bản 2.0, màn 1 có năm loại địch thường và một trùm cổng thành; phần đồ họa thêm liệt kê ở mục 4.10.
- Từ bản 2.0: lõi năng lượng, 16 thẻ nâng cấp, 5 găng, 5 vật phẩm, màn hình kho đồ và các việc ngoài phố của màn 1 (mục 4.5–4.7).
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

Kiểm thêm cho bản 2.0 (màn 1): đòn vàng không bị cúi né, đòn lam không bị đỡ hay lướt, đòn đỏ chỉ lướt né được; báo trước luôn trong khoảng của từng địch và không dưới 0,8 giây ở mức Thường; khiên chặn đấm thường, đấm nạp lực làm vỡ khiên; sóng vừa đẩy tên gần vừa hút lính súng, ngoài 10 không tốn lượt hồi; đạn không chạm trong 0,6 giây quanh đòn cận chiến; không bao giờ có hai địch cận chiến cùng lúc; khóa nhịp hủy cả chuỗi liên hoàn; lính nặng và boss không khựng vì combo; giáp boss chỉ vỡ bởi cú thứ hai của combo hoặc đấm nạp lực; boss sang giai đoạn đúng ở 140 và 70; thử lại boss bắt đầu từ đoạn boss; bộ thẻ khác nhau giữa hai hạt giống, không lặp thẻ không chồng; lõi, thẻ, vật phẩm khôi phục đúng khi thử lại chốt; giữ ngón trỏ phải dưới 1 giây không dùng đồ và lần giơ đầu sau khi vào trận không tính; bị lính tuần phát hiện thì chốt kế có thêm đúng một lính súng.

Tiêu chí hoàn thành gồm chơi liên tiếp ba màn, thử lại độc lập, điều khiển robot bằng camera và nhận đúng hậu quả ở mỗi màn. Đối chiếu đủ tám chuỗi quyết định với bảng ở mục 2. Kiểm thêm lần sửa máy phát sau địch thứ ba, dấu báo sớm ở từng pháo thủ, cảnh báo tia quét sớm 0,3 giây, hai lượt chắn, thời gian mở lõi đầu pha hai, bảng danh sách trạm tạm ở bốn biến thể kết C và việc khôi phục trạng thái khi thử lại. Hết máu là thất bại trong trận. Cả ba cảnh kết được mở từ trạng thái thắng trận boss. Các nhánh này hiện ở giai đoạn thiết kế. Kiểm thêm cho bản 2.2 (màn 3): danh sách ở mục 6.18 và bảng kiểm tám chuỗi ở mục 6.19.
