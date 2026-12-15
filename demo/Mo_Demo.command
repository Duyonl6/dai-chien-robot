#!/bin/zsh
cd -- "${0:A:h}" || exit 1
URL='http://127.0.0.1:8867'
function robot8867_ready() {
  local asset
  for asset in index.html app.js direction-keys.js road-progress.js stage1-road.js characters.js assets/robot-2046/characters.json; do
    curl --fail --silent --max-time 2 "$URL/$asset" | cmp -s - "public/$asset" || return 1
  done
}
function robot8867_open() {
  local game="$URL/?v=2046-r5"
  open -a 'Google Chrome' "$game" || open "$game"
}
if robot8867_ready; then
  robot8867_open
  exit $?
fi
if curl -s --max-time 2 -o /dev/null "$URL/"; then
  print 'Cổng 8867 đang phục vụ một bản khác. Giữ nguyên máy chủ đang chạy.'
  read -r '?Nhấn Enter để đóng...'
  exit 1
fi
DEMO_PYTHON="$HOME/Documents/MediaPipe/.venv/bin/python"
if [[ ! -x "$DEMO_PYTHON" ]]; then
  DEMO_PYTHON="$(command -v python3)"
fi
if [[ ! -x "$DEMO_PYTHON" ]]; then
  print 'Cần Python 3 để chạy máy chủ cục bộ.'
  read -r '?Nhấn Enter để đóng...'
  exit 1
fi
(
  for n in {1..50}; do
    sleep .2
    if robot8867_ready; then
      robot8867_open
      break
    fi
  done
) &
"$DEMO_PYTHON" server.py --port 8867
result=$?
if (( result != 0 )); then
  print 'Không khởi động được máy chủ. Kiểm tra cổng 8867.'
  read -r '?Nhấn Enter để đóng...'
fi
exit "$result"
