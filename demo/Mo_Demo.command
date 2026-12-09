#!/bin/zsh
cd -- "${0:A:h}" || exit 1
DEMO_PYTHON="/Users/taducduy/Documents/MediaPipe/.venv/bin/python"
if [[ ! -x "$DEMO_PYTHON" ]]; then
  print 'Không tìm thấy môi trường MediaPipe. Xem README.md.'
  read -r '?Nhấn Enter để đóng...'
  exit 1
fi
if "$DEMO_PYTHON" -c 'import json,urllib.request; assert json.load(urllib.request.urlopen("http://127.0.0.1:8865/api/health",timeout=1))["app"]=="lac-hong-demo-v1"' 2>/dev/null; then
  open -a 'Google Chrome' 'http://127.0.0.1:8865'
  exit 0
fi
( sleep 2; open -a 'Google Chrome' 'http://127.0.0.1:8865' ) &
"$DEMO_PYTHON" server.py
result=$?
if (( result != 0 )); then
  read -r '?Chương trình gặp lỗi. Nhấn Enter để đóng...'
fi
exit "$result"
