# Đại chiến Robot · Hướng dẫn cho AI làm tiếp (Codex, Anti/Gemini, Claude…)

`CLAUDE.md` và `GEMINI.md` chỉ trỏ về file này. Đọc hết trước khi làm. Trả lời và viết bằng **tiếng Việt**.

## Bắt đầu mỗi phiên

```bash
cd demo
npm run next     # in đúng MỘT bước tiếp theo của phiếu đang làm
npm run check    # máy chặn: phải ra "KẾT LUẬN: QUA"
```

- Việc được giao nằm ở `giao-viec/phieu/`, phiếu đang làm ghi trong `giao-viec/DANG-LAM.txt`. Chỉ làm phiếu đó, làm **lần lượt từng bước**, xong bước nào tích `- [x]` bước đó rồi chạy lại `npm run next`.
- Bước có `⟨check⟩`: chỉ tích khi `npm run check` vừa QUA trên mã hiện tại.
- Bước có `⟨duyet⟩`: **dừng lại**, gửi Duy, chờ Duy trả lời. Không tự tích.
- Hết phiếu: báo Duy bằng khối "KẾT QUẢ npm run check" dán nguyên văn + `git status --short` + những gì chưa kiểm được. Không có khối đó thì chưa được nói "xong".
- Không có phiếu nào đang làm → hỏi Duy. Không tự đặt việc, không tự mở phiếu khác, không tự sửa `DANG-LAM.txt`.

## Luật không được phá

1. **Không làm thẳng trên `main`.** Mỗi AI một nhánh và một thư mục riêng:
   `git worktree add ../DaiChienRobot-<tên-AI> -b <tên-AI>/<phiếu>` rồi làm trong thư mục đó. Không stash, reset, rebase hay đổi nhánh của thư mục người khác.
2. **Không commit, không push khi Duy chưa cho phép trong chat.** Móc `.githooks/pre-commit` chạy `npm run check` trước mỗi commit; không dùng `--no-verify`.
3. **Màn 1 đã xong và bị khoá** ở nhãn `man1-v2.0`. Các file luật trong `locked` của `giao-viec/moc.json` không được sửa. Màn mới viết ở file mới (vd `demo/public/stage2-*.js`, `demo/tests/stage2-*.test.js`). Buộc phải sửa file khoá thì hỏi Duy trước; Duy đồng ý thì mới ghi tên file vào `giao-viec/duyet.txt` và thêm test mới.
4. **Không sửa, xoá hay tắt test có sẵn** để cho qua. Viết test mới ở file mới. Số test không được giảm.
5. **Không xoá hay đè hình** trong `demo/public/assets/`. Hình mới thêm file mới.
6. Không sửa `giao-viec/moc.json`, không xoá hay dời nhãn `man1-v2.0`.
7. Thiết kế (màn mới, luật mới) phải được Duy duyệt **trước** khi code. Chỗ tự diễn giải kịch bản thì ghi rõ và hỏi.
8. Không dừng tiến trình mình không bật. Máy chủ cũ ở cổng 8865 là của Duy.

## Bản đồ dự án

| Đường dẫn | Là gì |
|---|---|
| `KICH_BAN_GAME_DAI_CHIEN_ROBOT.md` | Kịch bản v2.0, chuẩn của cả game (mục 4 = Màn 1, 5 = Màn 2, 6 = Màn 3). Bản cũ: `*_BAN_CU_v*.md` |
| `demo/README.md` | Cách chạy, luật Màn 1 đã làm, đồ họa, giới hạn |
| `demo/public/game-core.js` | Luật trận: địch, 4 màu đòn, trùm, kỹ năng, vật phẩm trong trận (khoá) |
| `demo/public/stage1-run.js` | Một lần chơi Màn 1: các chốt, lõi, thẻ, thử lại (khoá) |
| `demo/public/street.js` | Đi phố: thùng, xe, dân, rương, lính tuần, trạm, túi đồ (khoá) |
| `demo/public/gloves.js`, `perks.js` | 5 găng, 16 thẻ (khoá) |
| `demo/public/progress.js` | Lưu tiến độ localStorage `dcr_save_v1` (khoá) |
| `demo/public/hand-input.js`, `hand-tracker.js`, `hand-worker.js` | Nhận diện cử chỉ bàn tay (khoá) |
| `demo/public/city-map.js`, `stage1-layout.js` | Bản đồ Màn 1, va chạm, chốt (khoá) |
| `demo/public/sprite-scene.js` | Vẽ cảnh, nhân vật, hiệu ứng, bản đồ nhỏ (dùng chung) |
| `demo/public/app.js`, `index.html`, `style.css` | Ghép mọi thứ, giao diện, phím (dùng chung) |
| `demo/tests/*.test.js` | 115 test (`npm test`) |
| `tai-lieu/do-hoa-man1/cong-cu/` | Công cụ ảnh: `xu_ly_asset.py` (tách nền hồng tím), `dong_atlas.py`, `ghep_dich.py`, `ghep_boss.py` |

Sửa file dùng chung thì phải chơi thử lại Màn 1 trên trình duyệt, vì test không bắt được lỗi hình.

## Chạy thử

- Máy chủ: `cd demo && python server.py --port 8866` (cần Python có OpenCV/MediaPipe; trên máy Duy là `~/Documents/MediaPipe/.venv/bin/python`). Mở http://127.0.0.1:8866, nhấn phím bất kỳ → Bắt đầu/Chơi tiếp → Thử bằng bàn phím.
- Hàm thử trong console: `__demo.placePlayer(x,y)`, `__demo.combat()`, `__demo.street()`, `__demo.winEncounter()`, `__demo.inventory()`, `__demo.unlockGlove(id)`. Chốt 1 ở (26.6, 37), chốt 2 (57.6, 37), chốt 3 (76.4, 37), cổng (99.4, 37).
- Camera thật chưa ai thử: đừng ghi là "đã kiểm camera" nếu chỉ chơi bằng bàn phím.

## Đồ họa

- Phong cách nhập vai 2.5D vẽ tay đầu 2000s, đêm Manchester mất điện. Lấy chất chung của thể loại, **không chép** game có thật nào.
- Hình mới vẽ bằng Google Flow (Nano Banana), nền hồng tím `#ff00ff` (hiệu ứng thì nền đen), 0 credit. Ảnh tham chiếu phải nằm trong `~/Movies/Flow MCP`. Tách nền: `tai-lieu/do-hoa-man1/cong-cu/xu_ly_asset.py tach`.
- Flow báo hoạt động bất thường hay bắt đăng nhập: dừng và báo Duy, không tìm cách lách.
