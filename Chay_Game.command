#!/bin/zsh
# Nhấp đúp để chơi Đại chiến Robot trên macOS.
# Giữ cửa sổ Terminal mở trong lúc chơi; Ctrl+C hoặc đóng cửa sổ để dừng.
cd -- "${0:A:h}/demo" || exit 1
PY="$(command -v python3)"
if [[ -z "$PY" ]]; then
  print 'Cần cài Python 3: https://www.python.org/downloads/'
  read -r '?Nhấn Enter để đóng...'
  exit 1
fi
"$PY" server.py --open
