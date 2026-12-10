// Nền liền một tấm cho màn 1: ghép các texture vẽ tay (đất, đá lát, nhựa đường, cỏ khô)
// theo lưới chất liệu, mép chuyển chất liệu răng cưa tự nhiên, rải vết cháy/nứt/gạch vụn.
// Kết quả là một canvas "nhìn từ trên" (WORLD_PX điểm ảnh mỗi ô); khi vẽ, chiếu chéo 2:1 bằng setTransform.

export const WORLD_PX = 40;
const SUB = 4; // ô mặt nạ con mỗi ô bản đồ

// Băm số nguyên -> [0,1)
export function hash2(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

// Nhiễu giá trị mượt (bilinear trên lưới băm)
export function valueNoise(x, y, seed = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, seed), b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed), d = hash2(x0 + 1, y0 + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

export function fbm(x, y, seed = 0) {
  return valueNoise(x, y, seed) * 0.55 + valueNoise(x * 2.1, y * 2.1, seed + 7) * 0.3 + valueNoise(x * 4.3, y * 4.3, seed + 13) * 0.15;
}

// Mặt nạ chất liệu: 1 ở ô thuộc nhóm, mép xâm thực theo nhiễu. Trả Float32Array (w*SUB x h*SUB).
export function materialMask(ground, width, height, test, {seed = 1, rough = 0.32, grow = 0} = {}) {
  const mw = width * SUB, mh = height * SUB;
  const out = new Float32Array(mw * mh);
  const at = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return test(null, x, y) ? 1 : 0;
    return test(ground[y][x], x, y) ? 1 : 0;
  };
  for (let j = 0; j < mh; j++) {
    for (let i = 0; i < mw; i++) {
      // vị trí theo ô, lấy mẫu bilinear giữa tâm các ô
      const tx = (i + 0.5) / SUB - 0.5, ty = (j + 0.5) / SUB - 0.5;
      const x0 = Math.floor(tx), y0 = Math.floor(ty);
      const fx = tx - x0, fy = ty - y0;
      const v = at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) +
        at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy;
      const n = fbm(tx * 0.9, ty * 0.9, seed) - 0.5;
      const t = v + n * rough * 2 + grow;
      out[j * mw + i] = Math.min(1, Math.max(0, (t - 0.42) / 0.16));
    }
  }
  return {data: out, w: mw, h: mh};
}

function maskCanvas(mask) {
  const c = document.createElement('canvas');
  c.width = mask.w; c.height = mask.h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(mask.w, mask.h);
  for (let k = 0; k < mask.data.length; k++) {
    img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = 255;
    img.data[k * 4 + 3] = Math.round(mask.data[k] * 255);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function noiseCanvas(w, h, scale, seed) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = fbm(i * scale, j * scale, seed);
    const k = (j * w + i) * 4;
    img.data[k] = img.data[k + 1] = img.data[k + 2] = 255;
    img.data[k + 3] = Math.round(Math.min(1, Math.max(0, (v - 0.35) / 0.3)) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Vẽ một lớp texture lặp, cắt theo mặt nạ, lên canvas đích.
function paintLayer(target, texture, tilesPerTexture, mask, {alpha = 1, offset = 0} = {}) {
  const W = target.width, H = target.height;
  const layer = document.createElement('canvas');
  layer.width = W; layer.height = H;
  const lctx = layer.getContext('2d');
  const pattern = lctx.createPattern(texture, 'repeat');
  const k = tilesPerTexture * WORLD_PX / texture.width;
  pattern.setTransform(new DOMMatrix([k, 0, 0, k, offset * WORLD_PX, offset * 0.7 * WORLD_PX]));
  lctx.fillStyle = pattern;
  lctx.fillRect(0, 0, W, H);
  if (mask) {
    lctx.globalCompositeOperation = 'destination-in';
    lctx.imageSmoothingEnabled = true;
    lctx.imageSmoothingQuality = 'high';
    lctx.drawImage(mask, 0, 0, W, H);
  }
  const ctx = target.getContext('2d');
  ctx.globalAlpha = alpha;
  ctx.drawImage(layer, 0, 0);
  ctx.globalAlpha = 1;
}

// layout: {ground, width, height}; tex: {dirt:[], cobble:[], asphalt:[], grass:[]}; decals: [{img, kind}]
// materials: hằng MATERIALS của city-map; scatter: danh sách vết rải sẵn [{x,y,kind,size,rot}]
export function buildGroundCanvas({ground, width, height, materials, textures, decals = [], scatter = [], pitch = null}) {
  const W = width * WORLD_PX, H = height * WORLD_PX;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const {ASPHALT, SIDEWALK, DIRT, GRASS, PITCH, MUD} = materials;

  // 1. Đất nện phủ toàn bộ, hai biến thể hòa theo nhiễu lớn
  // đất: tấm chi tiết (sỏi, vệt bánh xe, gạch vụn) làm nền, tấm trơn loang thành mảng để bớt lặp
  if (textures.dirt[1]) {
    paintLayer(canvas, textures.dirt[1], 7, null);
    paintLayer(canvas, textures.dirt[0], 11, noiseCanvas(width, height, 0.16, 3), {alpha: 0.55, offset: 3.3});
  } else {
    paintLayer(canvas, textures.dirt[0], 11, null);
  }

  // 2. Cỏ khô (lan rộng hơn chút ra đất), 3. đá lát, 4. nhựa đường
  // bùn đất trại quân (thiếu ảnh thì dùng đất tối màu)
  if (MUD !== undefined) {
    const isMud = t => t && t.material === MUD;
    const mudMask = maskCanvas(materialMask(ground, width, height, isMud, {seed: 5, rough: 0.34}));
    if (textures.mud?.[0]) paintLayer(canvas, textures.mud[0], 9, mudMask);
    else {
      const tmp = document.createElement('canvas'); tmp.width = width; tmp.height = height;
      const tctx = tmp.getContext('2d'); tctx.fillStyle = 'rgba(40,30,18,0.45)'; tctx.fillRect(0, 0, width, height);
      tctx.globalCompositeOperation = 'destination-in'; tctx.drawImage(mudMask, 0, 0, width, height);
      ctx.drawImage(tmp, 0, 0, W, H);
    }
  }
  const isGrass = t => !t || t.material === GRASS || (PITCH !== undefined && t.material === PITCH && !textures.pitch?.[0]);
  paintLayer(canvas, textures.grass[0], 9, maskCanvas(materialMask(ground, width, height, isGrass, {seed: 11, rough: 0.38})));
  if (PITCH !== undefined && textures.pitch?.[0]) {
    const isPitch = t => t && t.material === PITCH;
    paintLayer(canvas, textures.pitch[0], 8, maskCanvas(materialMask(ground, width, height, isPitch, {seed: 13, rough: 0.22, grow: 0.04})));
  }
  const isCobble = t => t && t.material === SIDEWALK;
  paintLayer(canvas, textures.cobble[0], 6, maskCanvas(materialMask(ground, width, height, isCobble, {seed: 23, rough: 0.30, grow: -0.04})));
  const isRoad = t => t && t.material === ASPHALT;
  const roadMask = maskCanvas(materialMask(ground, width, height, isRoad, {seed: 37, rough: 0.26}));
  paintLayer(canvas, textures.asphalt[0], 10, roadMask);
  if (textures.asphalt[1]) {
    const mix = noiseCanvas(width, height, 0.22, 41);
    const m = mix.getContext('2d');
    m.globalCompositeOperation = 'destination-in';
    m.drawImage(roadMask, 0, 0, width, height);
    paintLayer(canvas, textures.asphalt[1], 12, mix, {offset: 5.1});
  }

  // 5. Vạch sơn cũ, mờ, đứt quãng
  ctx.save();
  ctx.lineCap = 'butt';
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const t = ground[y][x];
    if (!t.marking) continue;
    const r = hash2(x, y, 5);
    if (r < 0.28) continue; // mất sơn
    const cx = (x + 0.5) * WORLD_PX, cy = (y + 0.5) * WORLD_PX;
    ctx.globalAlpha = 0.22 + r * 0.25;
    if (t.marking === 'dashX') {
      ctx.strokeStyle = '#d8c48e'; ctx.lineWidth = WORLD_PX * 0.09;
      ctx.beginPath(); ctx.moveTo(cx - WORLD_PX * 0.35, cy + WORLD_PX * 0.5); ctx.lineTo(cx + WORLD_PX * 0.25, cy + WORLD_PX * 0.5); ctx.stroke();
    } else if (t.marking === 'dashY') {
      ctx.strokeStyle = '#d8c48e'; ctx.lineWidth = WORLD_PX * 0.09;
      ctx.beginPath(); ctx.moveTo(cx + WORLD_PX * 0.5, cy - WORLD_PX * 0.35); ctx.lineTo(cx + WORLD_PX * 0.5, cy + WORLD_PX * 0.25); ctx.stroke();
    } else if (t.marking === 'crosswalkX' || t.marking === 'crosswalkY') {
      ctx.fillStyle = '#d9cfb4';
      for (let s = 0; s < 3; s++) {
        if (hash2(x * 3 + s, y, 9) < 0.25) continue;
        if (t.marking === 'crosswalkX') ctx.fillRect(cx - WORLD_PX * 0.3, cy - WORLD_PX * 0.42 + s * WORLD_PX * 0.32, WORLD_PX * 0.6, WORLD_PX * 0.16);
        else ctx.fillRect(cx - WORLD_PX * 0.42 + s * WORLD_PX * 0.32, cy - WORLD_PX * 0.3, WORLD_PX * 0.16, WORLD_PX * 0.6);
      }
    } else if (t.marking === 'hazard') {
      ctx.fillStyle = '#c98a2e';
      for (let s = -2; s <= 2; s++) {
        ctx.beginPath();
        ctx.moveTo(cx + s * 12 - 6, cy - 20); ctx.lineTo(cx + s * 12 + 2, cy - 20);
        ctx.lineTo(cx + s * 12 + 10, cy + 20); ctx.lineTo(cx + s * 12 + 2, cy + 20);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  // 5b. Vạch vôi sân bóng: mờ, đứt quãng, cháy loang
  if (pitch) {
    const P = v => v * WORLD_PX;
    const line = new Path2D();
    const {x0, y0, x1, y1} = pitch, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hh = (y1 - y0);
    line.rect(P(x0), P(y0), P(x1 - x0), P(y1 - y0));
    line.moveTo(P(mx), P(y0)); line.lineTo(P(mx), P(y1));
    line.moveTo(P(mx + 1.8), P(my)); line.arc(P(mx), P(my), P(1.8), 0, Math.PI * 2);
    for (const [ex, dir] of [[x0, 1], [x1, -1]]) {
      line.rect(dir > 0 ? P(ex) : P(ex - 3.2), P(my - hh * 0.3), P(3.2), P(hh * 0.6));
      line.rect(dir > 0 ? P(ex) : P(ex - 1.2), P(my - hh * 0.14), P(1.2), P(hh * 0.28));
    }
    const chalk = document.createElement('canvas'); chalk.width = W; chalk.height = H;
    const cc = chalk.getContext('2d');
    cc.strokeStyle = '#e6e0c6'; cc.lineWidth = WORLD_PX * 0.12; cc.setLineDash([WORLD_PX * 0.9, WORLD_PX * 0.25, WORLD_PX * 0.4, WORLD_PX * 0.3]);
    cc.stroke(line);
    cc.globalCompositeOperation = 'destination-in';
    cc.drawImage(noiseCanvas(width, height, 0.5, 97), 0, 0, W, H);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.drawImage(chalk, 0, 0); ctx.restore();
  }

  // 6. Vết cháy, nứt, gạch vụn (ảnh nhìn từ trên, xoay ngẫu nhiên)
  for (const d of scatter) {
    const pool = decals.filter(item => item.kind === d.kind);
    if (!pool.length) continue;
    const item = pool[Math.floor(hash2(Math.round(d.x * 10), Math.round(d.y * 10), 17) * pool.length)];
    const size = d.size * WORLD_PX;
    const aspect = item.img.height / item.img.width;
    ctx.save();
    ctx.translate(d.x * WORLD_PX, d.y * WORLD_PX);
    ctx.rotate(d.rot);
    ctx.globalAlpha = d.alpha ?? 0.9;
    ctx.drawImage(item.img, -size / 2, -size * aspect / 2, size, size * aspect);
    ctx.restore();
  }

  // 7. Mảng sáng tối lớn để bớt lặp texture
  const tone = noiseCanvas(width * 2, height * 2, 0.11, 59);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.28;
  ctx.filter = 'brightness(0.55) sepia(0.6)';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tone, 0, 0, W, H);
  ctx.restore();

  // 8. Hạt vân cọ tinh (2 tầng: hạt nhỏ + vệt cọ to hơn), nướng một lần, để nền không bị mảng phẳng
  const grain = document.createElement('canvas');
  grain.width = grain.height = 96;
  const gctx = grain.getContext('2d');
  const img = gctx.createImageData(96, 96);
  for (let i = 0; i < 96 * 96; i++) {
    const v = 128 + (hash2(i % 96, Math.floor(i / 96), 91) - 0.5) * 110;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  gctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = ctx.createPattern(grain, 'repeat');
  ctx.fillRect(0, 0, W, H);
  const stroke = ctx.createPattern(grain, 'repeat');
  stroke.setTransform(new DOMMatrix([3.2, 1.1, -0.6, 2.4, 0, 0]));
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = stroke;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  return canvas;
}

// Kế hoạch rải vết (thuần JS, dùng được trong test): trả mảng {x,y,kind,size,rot}
export function planScatter(ground, width, height, materials, hotspots = []) {
  const out = [];
  for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
    const t = ground[y][x];
    const r = hash2(x, y, 71);
    const rot = hash2(x, y, 73) * Math.PI * 2;
    const jx = x + 0.2 + hash2(x, y, 75) * 0.6, jy = y + 0.2 + hash2(x, y, 77) * 0.6;
    if (t.material === materials.ASPHALT && r < 0.11) out.push({x: jx, y: jy, kind: 'crack', size: 1.6 + r * 10, rot});
    else if (t.material === materials.DIRT && r < 0.1) out.push({x: jx, y: jy, kind: r < 0.03 ? 'crack' : 'debris', size: 0.9 + r * 8, rot});
    else if (t.material === materials.SIDEWALK && r < 0.07) out.push({x: jx, y: jy, kind: 'debris', size: 0.9 + r * 9, rot});
    else if (t.material === materials.GRASS && r < 0.05) out.push({x: jx, y: jy, kind: 'debris', size: 0.8 + r * 10, rot, alpha: 0.75});
    else if (t.material === materials.PITCH && r < 0.06) out.push({x: jx, y: jy, kind: r < 0.03 ? 'scorch' : 'debris', size: 1.2 + r * 14, rot, alpha: 0.8});
    else if (t.material === materials.MUD && r < 0.12) out.push({x: jx, y: jy, kind: r < 0.07 ? 'track' : 'mud', size: r < 0.07 ? 2.6 : 1.4 + r * 8, rot: r < 0.07 ? (hash2(x, y, 81) < 0.5 ? 0 : Math.PI / 2) : rot, alpha: 0.85});
    else if (r > 0.993) out.push({x: jx, y: jy, kind: 'crater', size: 1.8, rot});
  }
  for (const h of hotspots) out.push({x: h.x, y: h.y, kind: 'scorch', size: h.size ?? 2.6, rot: hash2(Math.round(h.x), Math.round(h.y), 79) * 6.28, alpha: 0.85});
  return out;
}
