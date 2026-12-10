// Hand recognition inside the browser with MediaPipe Tasks Vision (WebAssembly, GPU when available).
// Frames never leave the page. Results use the same shape as the local server's /api/hands answer,
// so the rest of the game does not care which engine produced them.
const VENDOR = '/vendor/mediapipe';
const MODEL = '/models/hand_landmarker.task';

export class BrowserHandTracker {
  constructor() {
    this.landmarker = null;
    this.delegate = null;
    this.lastTimestamp = -1;
  }

  async init() {
    if (this.landmarker) return this;
    const {FilesetResolver, HandLandmarker} = await import(`${VENDOR}/vision_bundle.mjs`);
    const fileset = await FilesetResolver.forVisionTasks(`${VENDOR}/wasm`);
    const options = delegate => ({
      baseOptions: {modelAssetPath: MODEL, delegate},
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    });
    try {
      this.landmarker = await HandLandmarker.createFromOptions(fileset, options('GPU'));
      this.delegate = 'GPU';
    } catch (error) {
      console.warn('Hand tracker: GPU unavailable, using CPU.', error);
      this.landmarker = await HandLandmarker.createFromOptions(fileset, options('CPU'));
      this.delegate = 'CPU';
    }
    // The first GPU detection compiles shaders and can block for seconds; pay it while loading.
    const warm = document.createElement('canvas');
    warm.width = 64; warm.height = 48;
    this.landmarker.detectForVideo(warm, this.nextTimestamp());
    return this;
  }

  nextTimestamp(now = performance.now()) {
    this.lastTimestamp = Math.max(this.lastTimestamp + 1, Math.round(now));
    return this.lastTimestamp;
  }

  // Returns null when the video has no new frame yet.
  detect(video, now = performance.now()) {
    if (!this.landmarker || video.readyState < 2) return null;
    const timestamp = this.nextTimestamp(now);
    const started = performance.now();
    const result = this.landmarker.detectForVideo(video, timestamp);
    return {
      landmarks: (result.landmarks || []).map(hand => hand.map(p => ({x: p.x, y: p.y, z: p.z, visibility: 1}))),
      handedness: (result.handedness || []).map(hand => hand.map(c => ({label: c.categoryName, score: c.score}))),
      inference_ms: Math.round((performance.now() - started) * 10) / 10
    };
  }

  close() {
    this.landmarker?.close();
    this.landmarker = null;
  }
}

// Nhận diện trong luồng phụ: trang chỉ chụp khung camera thành ImageBitmap (vài ms) rồi gửi sang worker,
// nên vẽ game không bị chặn ~20–30 ms mỗi lần MediaPipe chạy. Mỗi lúc chỉ một khung đang xử lý;
// khung camera mới tới khi worker còn bận thì bỏ qua, để kết quả luôn là khung mới nhất.
export class WorkerHandTracker {
  constructor() {
    this.worker = null;
    this.delegate = null;
    this.busy = false;
    this.nextId = 0;
    this.onResult = null;
    this.onError = null;
  }

  init(timeoutMs = 60000) {
    if (this.worker) return Promise.resolve(this);
    // Worker từ blob: thừa hưởng CSP của trang (connect-src 'self' chặn số liệu gửi ra ngoài).
    const origin = location.origin;
    const source = `importScripts(${JSON.stringify(`${origin}/hand-worker.js`)});`;
    const url = URL.createObjectURL(new Blob([source], {type: 'text/javascript'}));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { worker.terminate(); reject(new Error('Hand worker timeout')); }, timeoutMs);
      worker.onerror = event => { clearTimeout(timer); worker.terminate(); reject(new Error(event.message || 'Hand worker failed')); };
      worker.onmessage = ({data}) => {
        if (data.type === 'ready') {
          clearTimeout(timer);
          this.worker = worker;
          this.delegate = data.delegate;
          worker.onerror = event => { this.busy = false; this.onError?.(new Error(event.message || 'Hand worker failed')); };
          worker.onmessage = ({data: message}) => this.receive(message);
          resolve(this);
        } else if (data.type === 'error') {
          clearTimeout(timer); worker.terminate(); reject(new Error(data.message));
        }
      };
      worker.postMessage({type: 'init', origin});
    });
  }

  receive(message) {
    if (message.type === 'result') {
      this.busy = false;
      message.latency_ms = Math.round(performance.now() - message.capturedAt);
      this.onResult?.(message);
    } else if (message.type === 'frameError') {
      this.busy = false;
      this.onError?.(new Error(message.message));
    }
  }

  // Gửi khung hiện tại nếu worker rảnh. Trả về false khi bỏ qua khung.
  submit(video) {
    if (!this.worker || this.busy || video.readyState < 2) return false;
    this.busy = true;
    const capturedAt = performance.now(), id = ++this.nextId;
    createImageBitmap(video).then(bitmap => {
      if (!this.worker) { bitmap.close(); this.busy = false; return; }
      this.worker.postMessage({type: 'frame', bitmap, id, capturedAt}, [bitmap]);
    }, error => { this.busy = false; this.onError?.(error); });
    return true;
  }

  close() {
    this.worker?.postMessage({type: 'close'});
    this.worker = null;
    this.busy = false;
  }
}
