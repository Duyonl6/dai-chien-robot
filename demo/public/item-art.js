// Phiếu 12 (24/12/2026): hai món vẽ lại bằng Flow sau đợt Trạm kiểu B. Lõi tinh khiết trước dùng biểu tượng đợt 6 có nền hộp,
// Cầu chì trước vẽ bằng mã (ghep_ket.py). Hình cũ giữ nguyên; bang-b.js iconSrc giữ nguyên cho 4 món SHOP.
import {iconSrc} from './bang-b.js';

export const REDRAWN_MORE = Object.freeze({'loi-tinh-khiet': 'do-loi-tinh-khiet', 'cau-chi': 'do-cau-chi-2'});

// Biểu tượng trong túi đồ, kho đồ, thông báo (b = đang dùng bảng kiểu B).
export const itemIcon = (name, b) => b && REDRAWN_MORE[name] ? `./assets/tram/${REDRAWN_MORE[name]}.webp` : iconSrc(name, b);

// Món đặt trên ván ở Trạm tiếp tế (luôn kiểu B).
export const stationIcon = id => `./assets/tram/${REDRAWN_MORE[id] ?? 'do-' + id}.webp`;
