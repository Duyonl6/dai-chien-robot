// Lời nhắc theo cách điều khiển (22/12/2026). Lõi trận (game-core.js, bị khoá) viết lời nhắc bằng cử chỉ tay,
// còn stage1-road.js viết bằng phím. Người chơi bàn phím mà đọc "xòe tay đỡ" thì không biết bấm gì, và ngược lại.
// File này chỉ đổi chữ lúc hiện lên màn hình; game.message và luật trận giữ nguyên.
const TO_KEYBOARD = [
  ['XÒE TAY ĐỠ', 'GIỮ SPACE ĐỂ ĐỠ'],
  ['xòe tay đỡ', 'giữ Space để đỡ'],
  ['BỎ CHỮ V ĐỂ ĐẤM', 'THẢ C ĐỂ ĐẤM'],
  ['GIƠ CHỮ V', 'GIỮ C ĐỂ CÚI'],
  ['giơ chữ V để cúi', 'giữ C để cúi'],
  ['CHỈ NGANG ĐỂ LƯỚT', 'BẤM ← HOẶC → ĐỂ LƯỚT'],
  ['chỉ ngang để lướt', 'bấm ← hoặc → để lướt'],
  ['GIƠ BA NGÓN', 'BẤM F'],
  ['giơ ba ngón', 'bấm F'],
  ['Giơ ba ngón', 'Bấm F'],
  ['KHIÊN CHẶN — ĐẤM NẠP LỰC!', 'KHIÊN CHẶN — GIỮ L RỒI THẢ!']
];
const TO_CAMERA = [
  ['Di chuyển WASD giữ nhịp và đấm J/K', 'Giữ nhịp và nắm tay phải để đấm'],
  ['Di chuyển WASD', 'Di chuyển'],
  [' (WASD)', ''],
  ['Giữ đấm nạp lực (L) hoặc dùng sóng điện phá khiên', 'Giữ nắm tay phải 1 giây rồi xòe để phá khiên'],
  ['lướt (←/→) né laser hoặc kéo bằng sóng (F)', 'chỉ ngang để lướt né laser, hoặc giơ ba ngón để kéo nó lại'],
  ['Vệt lam cúi (C/↓), nháy đỏ lướt (←/→)', 'Vệt lam giơ chữ V, nháy đỏ chỉ ngang để lướt']
];

export function sayFor(mode, text) {
  let out = String(text ?? '');
  for (const [from, to] of mode === 'camera' ? TO_CAMERA : TO_KEYBOARD) out = out.replaceAll(from, to);
  return out;
}
