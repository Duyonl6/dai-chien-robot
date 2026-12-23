"""Local-only prototype server. Camera frames are processed in memory, never saved."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import argparse
import json
from pathlib import Path
import threading
import time

ROOT = Path(__file__).resolve().parent
MODEL = ROOT / 'models/hand_landmarker.task'
APP_ID = 'lac-hong-demo-v1'


class HandEngine:
    def __init__(self):
        self.lock = threading.Lock()
        self.detector = None
        self.last_time = 0

    def detect(self, data):
        import cv2
        import mediapipe as mp
        import numpy as np
        from mediapipe.tasks import python
        from mediapipe.tasks.python import vision
        with self.lock:
            if self.detector is None:
                if not MODEL.is_file() or MODEL.stat().st_size != 7819105:
                    raise RuntimeError('Thiếu mô hình bàn tay. Xem README để tải lại.')
                self.detector = vision.HandLandmarker.create_from_options(
                    vision.HandLandmarkerOptions(
                        base_options=python.BaseOptions(model_asset_path=str(MODEL)),
                        running_mode=vision.RunningMode.VIDEO, num_hands=2,
                        min_hand_detection_confidence=0.5,
                        min_tracking_confidence=0.5))
            frame = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR)
            if frame is None:
                raise ValueError('Ảnh không hợp lệ.')
            if frame.shape[0] > 1200 or frame.shape[1] > 1600:
                raise ValueError('Ảnh quá lớn.')
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            timestamp = max(self.last_time + 1, time.monotonic_ns() // 1_000_000)
            self.last_time = timestamp
            started = time.perf_counter()
            result = self.detector.detect_for_video(
                mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), timestamp)
            def points(poses):
                return [[{'x': p.x, 'y': p.y, 'z': p.z,
                          'visibility': 1.0} for p in pose]
                        for pose in poses]
            return {'landmarks': points(result.hand_landmarks),
                    'world': points(result.hand_world_landmarks),
                    'handedness': [[{'label': c.category_name, 'score': c.score} for c in hand] for hand in result.handedness],
                    'inference_ms': round((time.perf_counter() - started) * 1000, 1)}


ENGINE = HandEngine()


class GameServer(ThreadingHTTPServer):
    # Mặc định Python chỉ xếp hàng 5 kết nối; trang gọi hàng chục file một lúc nên có file bị từ chối
    # (ERR_CONNECTION_RESET), thiếu một file mã là game kẹt ở bước nạp.
    request_queue_size = 128


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def json_response(self, status, value):
        body = json.dumps(value, ensure_ascii=False, allow_nan=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == '/api/health':
            self.json_response(200, {'app': APP_ID, 'input': 'hands', 'model_ready': MODEL.exists() and MODEL.stat().st_size == 7819105})
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != '/api/hands':
            self.json_response(404, {'error': 'Không có endpoint này.'})
            return
        origin = self.headers.get('Origin')
        allowed = {f'http://127.0.0.1:{self.server.server_port}', f'http://localhost:{self.server.server_port}'}
        if origin and origin not in allowed:
            self.json_response(403, {'error': 'Chỉ cho phép trang demo cục bộ.'})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            self.json_response(400, {'error': 'Content-Length không hợp lệ.'})
            return
        if not 0 < length <= 600_000:
            self.json_response(413, {'error': 'Ảnh phải nhỏ hơn 600 KB.'})
            return
        try:
            self.json_response(200, ENGINE.detect(self.rfile.read(length)))
        except ValueError as exc:
            self.json_response(400, {'error': str(exc)})
        except Exception as exc:
            print(f'Hand error: {type(exc).__name__}: {exc}', flush=True)
            self.json_response(503, {'error': 'Chưa nhận diện được bàn tay. Kiểm tra Terminal hoặc thử lại.'})

    def log_message(self, fmt, *args):
        if self.path != '/api/hands':
            super().log_message(fmt, *args)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8865)
    args = parser.parse_args()
    server = GameServer(('127.0.0.1', args.port), partial(Handler, directory=str(ROOT / 'public')))
    print(f'LẠC HỒNG DEMO: http://127.0.0.1:{args.port}', flush=True)
    print('Ảnh camera chỉ xử lý trong RAM trên máy. Ctrl+C để dừng.', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
