// Nhận diện bàn tay trong luồng phụ (Web Worker) để luồng vẽ game không phải chờ MediaPipe.
// Worker kiểu cổ điển (MediaPipe nạp wasm bằng importScripts), được tạo từ blob: nên thừa hưởng CSP của trang
// (connect-src 'self' vẫn chặn bộ gửi số liệu sử dụng của MediaPipe). Ảnh camera chỉ nằm trong RAM.
let landmarker = null, delegate = null, lastTimestamp = -1;

const nextTimestamp = now => (lastTimestamp = Math.max(lastTimestamp + 1, Math.round(now)));

async function init(origin) {
  const {FilesetResolver, HandLandmarker} = await import(`${origin}/vendor/mediapipe/vision_bundle.mjs`);
  const fileset = await FilesetResolver.forVisionTasks(`${origin}/vendor/mediapipe/wasm`);
  const options = mode => ({
    baseOptions: {modelAssetPath: `${origin}/models/hand_landmarker.task`, delegate: mode},
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5
  });
  try {
    landmarker = await HandLandmarker.createFromOptions(fileset, {...options('GPU'), canvas: new OffscreenCanvas(1, 1)});
    delegate = 'GPU';
  } catch (error) {
    console.warn('Hand worker: GPU unavailable, using CPU.', error);
    landmarker = await HandLandmarker.createFromOptions(fileset, options('CPU'));
    delegate = 'CPU';
  }
  // Lần nhận diện đầu tiên trên GPU phải dịch shader, mất vài giây: trả lúc nạp chứ không phải giữa trận.
  const warm = new OffscreenCanvas(64, 48);
  warm.getContext('2d').fillRect(0, 0, 64, 48);
  landmarker.detectForVideo(warm, nextTimestamp(performance.now()));
}

self.onmessage = async ({data}) => {
  if (data.type === 'init') {
    try { await init(data.origin); self.postMessage({type: 'ready', delegate}); }
    catch (error) { self.postMessage({type: 'error', message: String(error?.message || error)}); }
    return;
  }
  if (data.type === 'frame') {
    const {bitmap, id, capturedAt} = data;
    try {
      const started = performance.now();
      const result = landmarker.detectForVideo(bitmap, nextTimestamp(capturedAt));
      self.postMessage({
        type: 'result', id, capturedAt,
        landmarks: (result.landmarks || []).map(hand => hand.map(p => ({x: p.x, y: p.y, z: p.z, visibility: 1}))),
        handedness: (result.handedness || []).map(hand => hand.map(c => ({label: c.categoryName, score: c.score}))),
        inference_ms: Math.round((performance.now() - started) * 10) / 10
      });
    } catch (error) {
      self.postMessage({type: 'frameError', id, message: String(error?.message || error)});
    } finally {
      bitmap.close();
    }
  }
  if (data.type === 'close') { landmarker?.close(); landmarker = null; self.close(); }
};
