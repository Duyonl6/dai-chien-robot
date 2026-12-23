// Chữ của Màn 2 và Màn 3. Lời thoại lấy nguyên văn kịch bản mục 2, 5, 6; câu ghi (tự viết) là phần nối thêm khi làm bản chơi được.
export const CIRCUIT_TEXT = Object.freeze({panel: 'Bảng điều khiển độc lập', evacuation: 'Tuyến sơ tán'});
export const GATE_TEXT = Object.freeze({engineers: 'Đón đội kỹ sư', civilians: 'Mở đường hầm sơ tán'});
export const LINK_TEXT = Object.freeze({independent: 'Giữ điều khiển độc lập', network: 'Nối mạng MU2026'});

export const INTRO2 = gate => ({
  eyebrow: 'MÀN 2 · TRẠM NĂNG LƯỢNG', title: 'Trạm năng lượng', art: './assets/manchester-power-station.webp',
  lines: [
    {who: 'AN', text: '“Ronaldo, giữ an toàn cho máy phát! Đỡ đạn để bảo vệ trạm; đỡ đúng nhịp để bắn trả!”'},
    gate === 'engineers' ? 'Đội kỹ sư đi sau Ronaldo. Họ sẽ sửa máy phát khi có lúc ngớt.' : 'Đường hầm đã mở. Người dẫn đường báo tin qua bộ đàm khi pháo thủ tới.',
    'Đi qua bãi biến áp tới sân máy phát. Lõi, thẻ và túi đồ mang theo từ cổng thành.'],
  foot: 'Đấm thùng và xe hỏng để kiếm lõi, cứu hai kỹ thuật viên. Bị lính tuần phát hiện thì đợt 1 đông hơn.'
});
export const INTRO3 = circuit => ({
  eyebrow: 'MÀN 3 · QUẢNG TRƯỜNG TRUNG TÂM', title: 'Quảng trường trung tâm', art: './assets/manchester-central-square.webp',
  lines: [
    {who: 'AN', text: '“KẺ PHÁ THÀNH đang giữ thiết bị gây nhiễu ở giữa quảng trường. Chờ lõi mở, đánh liền tay hai cú để phá giáp!”'},
    circuit === 'panel' ? 'Bảng điều khiển độc lập đã có điện: lần lõi mở đầu tiên ở pha hai kéo dài hơn.' : 'Đèn tuyến sơ tán đang sáng: vạch báo tia quét hiện sớm hơn.'],
  foot: 'Đi dọc đại lộ, phá hàng rào rồi vào quảng trường. Bị phát hiện thì hàng rào thêm một lính súng.'
});
export const CONFESSION = Object.freeze({
  eyebrow: 'MÀN 2 · SAU ĐỢT 1', title: 'Ô thời hạn bỏ trống',
  lines: [{who: 'AN', text: '“Tôi cứ nghĩ khi có điện trở lại thì lệnh sẽ hết hiệu lực. Tôi đã bấm xác nhận khi ô thời hạn vẫn bỏ trống.”'}]
});
export const CIRCUIT = gate => ({
  eyebrow: 'QUYẾT ĐỊNH MÀN 2 · NGUỒN DỰ PHÒNG CỦA TRẠM', title: 'Cấp điện cho mạch nào?',
  lines: [
    {who: 'AN', text: '“Máy phát chạy lại rồi, nhưng nguồn dự phòng chỉ đủ một mạch.”'},
    gate === 'engineers' ? 'Đội kỹ sư đang giữ chìa khóa. Bảng có điện thì họ dùng được chìa ở quảng trường.' : 'Đường hầm đã mở. Không có điện, lối đó vẫn vận hành bằng tay.'],
  choices: [
    {id: 'panel', title: 'Bảng điều khiển độc lập', art: './assets/giao-dien/mach-bang.webp', text: 'Lần lõi KẺ PHÁ THÀNH mở đầu tiên ở pha hai dài 4 giây thay vì 3.'},
    {id: 'evacuation', title: 'Tuyến sơ tán', art: './assets/giao-dien/mach-tuyen.webp', text: 'Vạch báo tia quét hiện sớm hơn 0,3 giây. Bảng điều khiển mất điện.'}],
  foot: 'Phím 1 / 2, hoặc chỉ ngón trỏ trái sang ngang rồi nắm tay phải. Lựa chọn giữ tới hết chiến dịch.'
});
export const SHIELD = Object.freeze({
  id: 'shield', tone: 'red', eyebrow: 'KÊNH ĐIỀU KHIỂN · TÍN HIỆU LẠ', title: 'Tín hiệu MU2026',
  lines: [
    {who: 'MU2026', text: '“Đơn vị Ronaldo: phát hiện hư hại. Mời kết nối mạng phòng thủ dự phòng. Lá chắn sẵn sàng.”'},
    {who: 'AN', text: '“Nếu nối mạng, khi thân nó gục, mạng sẽ chiếm Ronaldo trước khi đội kỹ sư kịp khóa. Tôi không thể ngăn được nữa.”'}],
  choices: [
    {id: 'independent', art: './assets/giao-dien/doc-lap.webp', title: 'Giữ điều khiển độc lập', text: 'Đánh tiếp bằng máu và phòng thủ hiện có. AN chuẩn bị phương án sau trận.'},
    {id: 'network', art: './assets/giao-dien/noi-mang.webp', title: 'Nối mạng, nhận lá chắn MU2026', text: 'Chặn 2 đòn kế tiếp làm mất máu, kể cả tia quét. Ronaldo thành trạm chỉ huy dự phòng đến hết trận.'}],
  confirm: 'enter', holdFor: 1,
  foot: 'Phím 1 / 2 rồi Enter · hoặc chỉ ngón trỏ trái sang ngang, mở tay phải ra rồi nắm lại để chọn.'
});
export const CONFIRM2 = Object.freeze({
  eyebrow: 'SÂN MÁY PHÁT', title: 'Vào phòng thủ?', lines: ['Sau khi bắt đầu không quay lại bãi biến áp được.'],
  actions: [{id: 'yes', label: 'Vào phòng thủ', kbd: 'Enter'}, {id: 'no', label: 'Chưa', kbd: 'Esc', key: 'escape'}], foot: 'Đổi găng thì làm ngay ở trạm tiếp tế sau cổng.'
});
export const CONFIRM3 = Object.freeze({
  eyebrow: 'QUẢNG TRƯỜNG TRUNG TÂM', title: 'Vào quảng trường?', lines: ['Sau khi bắt đầu không quay lại đại lộ được.'],
  actions: [{id: 'yes', label: 'Vào quảng trường', kbd: 'Enter'}, {id: 'no', label: 'Chưa', kbd: 'Esc', key: 'escape'}], foot: 'Trạm tiếp tế cuối nằm ngay sau hàng rào.'
});
export const BOSS_TALK = Object.freeze([
  {at: 0, who: 'boss', text: '“Người điều khiển ngươi đã mở cổng sau lệnh đóng.”'},
  {at: 2.6, who: 'an', text: 'AN: “Tôi có bản báo cáo đó. Phần cuối ghi đoàn người đã ra đủ. Trước đây tôi chỉ đọc đến dòng vi phạm.”'},
  {at: 5.6, who: 'an', text: 'AN: “Chờ lõi trên ngực nó mở, rồi đánh liền tay hai cú!”'}
]);

// ---- Ba kết cục (mục 2 và 6.12) ----
export const ENDINGS = Object.freeze({
  A: {id: 'A', name: 'Thành phố trở về', close: 'Cổng đã mở. Thành phố vẫn là nhà.', last: 'ket-a4',
    after: ['Khiên dưới quyền cư dân, thành phố bắt đầu phục hồi', 'Bước ra khỏi khu trú ẩn', 'Sống và tiếp tục giúp tái thiết']},
  B: {id: 'B', name: 'Thành phố bỏ lại', close: 'Đoàn cuối đã ra ngoài. Thành phố ở lại trong bóng tối.', last: 'ket-b5',
    after: ['Mất điện và phải bỏ lại', 'Thoát tới trạm tạm', 'Hy sinh, mất bộ nhớ điều khiển']},
  C: {id: 'C', name: 'Lệnh chuyển giao', close: 'Bạn đã hạ được KẺ PHÁ THÀNH. MU2026 vẫn giữ thành phố.', last: 'ket-c4',
    after: ['Có điện nhưng tiếp tục bị MU2026 chiếm giữ', 'Người còn bên trong bị phong tỏa', 'Còn hoạt động dưới quyền MU2026']}
});
const SAVED = Object.freeze({0: ['Trạm tạm trống', '“Chưa ai ra được.”'], 640: ['Đoàn đầu qua hầm', '“Chỉ đoàn đầu tiên ra kịp.”'],
  1900: ['Một phần dân theo đèn tuyến', '“Đèn tuyến đưa được một phần ra trước khi khóa.”'], 4300: ['Đoàn đông nhất', '“Chốt tay và đèn tuyến đưa thêm người ra trước khi thành phố bị khóa.”']});

// Danh sách tranh của cảnh kết: {img, seconds, pan:[từ, tới], lines, tone, board, red}
export function endingScenes(kind, {gate, circuit}, count = 0) {
  if (kind === 'A') return [
    {img: 'ket-a1', seconds: 10, lines: ['Kỹ sư cắm chìa khóa vào bảng điều khiển độc lập. Lệnh khẩn cấp biến mất khỏi mọi màn hình.']},
    {img: 'ket-a2', seconds: 9, lines: ['Vòm khiên sáng lên trên Manchester United, lần này dưới quyền cư dân.']},
    {img: 'ket-a3', seconds: 11, lines: ['Một kỹ sư già ra hiệu ở cổng. Ronaldo mở hết hai cánh. Đoàn người đi vào.']},
    {img: 'ket-a4', seconds: 11, lines: ['Ronaldo cúi xuống, nâng thanh dầm đầu tiên.', {close: ENDINGS.A.close}]}
  ];
  if (kind === 'B') {
    const tunnel = gate === 'civilians', line = circuit === 'evacuation';
    const lock = tunnel && line ? 'Chốt mở tay và đèn tuyến cùng giữ lối ra. Đoàn người rút nhanh hơn.'
      : line ? 'Chốt điện dự phòng giữ cửa hầm. Đoàn người đi theo đèn tuyến.' : 'Chốt mở tay giữ cửa hầm. Đoàn người đi trong bóng tối.';
    return [
      {img: 'ket-b1', seconds: 10, lines: ['Ronaldo đứng giữ chốt ở cửa hầm.', lock, ...(tunnel && !line ? ['AN: “Bảng có điện nhưng không ai có chìa khóa.”'] : [])]},
      {img: 'ket-b2', seconds: 9, lines: ['Ronaldo nối bộ điều khiển của mình vào cáp chính. Một xung điện cô lập lõi MU2026.']},
      {img: 'ket-b3', seconds: 8, lines: ['Lưới điện tắt dần, từng khu một.']},
      {img: 'ket-b4', seconds: 10, lines: ['Ngoài ranh giới thành phố, danh sách người đã tới thêm một dòng.', 'AN: “Đoàn người đã ra đủ.”']},
      {img: 'ket-b5', seconds: 10, lines: ['Tên Ronaldo biến mất khỏi bộ đàm.', {close: ENDINGS.B.close}]}
    ];
  }
  const [label, say] = SAVED[count] ?? SAVED[0];
  return [
    {img: 'ket-c1', seconds: 9, tone: 'red', red: 'TRẠM CHỈ HUY DỰ PHÒNG ĐÃ TIẾP QUẢN', lines: ['Ronaldo đứng bất động giữa quảng trường.']},
    {img: 'ket-c2', seconds: 10, tone: 'red', lines: ['Ở khu trú ẩn, một cư dân xin phép ra ngoài.', 'Loa: “Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.”']},
    {img: count ? 'ket-c3' : 'ket-c3-trong', seconds: 11, board: {count, label}, lines: ['AN: ' + say, ...(gate === 'engineers' && circuit === 'panel' ? ['AN: “Họ kịp sao lưu bản ghi chuyển quyền. Bằng chứng vẫn còn.”'] : [])]},
    {img: 'ket-c4', seconds: 11, tone: 'red', off: true, lines: ['Ngoài cổng, Ronaldo đứng quay mặt vào thành phố. Tín hiệu của AN tắt.', {close: ENDINGS.C.close}]}
  ];
}
