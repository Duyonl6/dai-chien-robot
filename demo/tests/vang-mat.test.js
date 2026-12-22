// Phiếu 08 · Không thua khi vắng mặt (lỗi A1, A2 trong báo cáo soi Màn 1 ngày 22/12/2026).
// A1: mở ☰ lúc giới thiệu trùm thì trận chạy ngầm sau menu. A2: ngoài phố không tạm dừng được,
// địch lang thang kéo Ronaldo đang đứng yên vào trận.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CityMap} from '../public/city-map.js';
import {Street, STATIONS} from '../public/street.js';
import {STAGE1_MARKERS} from '../public/stage1-layout.js';
import {Stage1Road, SAFE_ZONES, SAFE_ZONE_RADIUS, inSafeZone, ROAMER_TRIGGER_RANGE} from '../public/stage1-road.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const APP = readFileSync(join(HERE, '../public/app.js'), 'utf8');

function world() {
  const street = new Street();
  const city = new CityMap({headless: true});
  city.extraBlock = (x, y) => street.blocks(x, y);
  return {street, city, opts: {blocked: (x, y) => city.blocked(x, y), streetBlocks: (x, y) => street.blocks(x, y)}};
}
const START = {x: 6.2, y: 37.0};
// Khu đang mở khi Ronaldo đứng ở từng điểm an toàn: trạm sau chốt N thuộc khu của chốt N+1.
const ZONE_OF = {'xuat-phat': 'chot-1', 'tram-1': 'chot-2', 'tram-2': 'chot-3', 'tram-3': 'cong'};

function fn(name) {
  const at = APP.indexOf(`function ${name}(`);
  assert.ok(at >= 0, `app.js có hàm ${name}`);
  const open = APP.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < APP.length; i++) {
    if (APP[i] === '{') depth++;
    else if (APP[i] === '}' && --depth === 0) return APP.slice(at, i + 1);
  }
  throw new Error(`không đọc hết hàm ${name}`);
}

test('vùng an toàn: chỗ xuất phát và đủ 3 trạm, bán kính 8 ô', () => {
  assert.equal(SAFE_ZONE_RADIUS, 8);
  assert.deepEqual(SAFE_ZONES.map(z => z.id), ['xuat-phat', ...STATIONS.map(s => s.id)]);
  const start = SAFE_ZONES[0];
  assert.deepEqual({x: start.x, y: start.y}, {x: STAGE1_MARKERS.playerStart.x, y: STAGE1_MARKERS.playerStart.y},
    'tâm vùng xuất phát trùng điểm xuất phát của bản đồ');
  for (const st of STATIONS) {
    assert.equal(inSafeZone(st), true, `${st.id} nằm trong vùng`);
    assert.equal(inSafeZone({x: st.x + SAFE_ZONE_RADIUS - 0.1, y: st.y}), true);
    assert.equal(inSafeZone({x: st.x + SAFE_ZONE_RADIUS + 0.1, y: st.y}), false);
  }
  assert.equal(inSafeZone(null), false);
});

test('địch lang thang không sinh ra trong vùng an toàn (200 hạt giống) và vẫn đủ 12 cụm', () => {
  const {opts} = world();
  for (let seed = 1; seed <= 200; seed++) {
    const road = new Stage1Road(opts);
    road.reset(seed);
    assert.equal(road.roamers.length, 12, `seed ${seed}: đủ 3 cụm × 4 khu`);
    for (const r of road.roamers) assert.equal(inSafeZone(r), false, `seed ${seed}: ${r.id} ở (${r.x}, ${r.y}) không nằm trong vùng an toàn`);
  }
});

test('địch lang thang sinh thêm theo giờ cũng không bao giờ rơi vào vùng an toàn', () => {
  const {opts} = world();
  const road = new Stage1Road(opts);
  road.reset(7);
  let spawned = 0;
  for (const [zoneId, enc] of Object.entries(ZONE_OF)) {
    const z = SAFE_ZONES.find(s => s.id === zoneId);
    for (let i = 0; i < 120; i++) {
      for (const r of road.roamers) if (r.encounter === enc) r.cleared = true;
      // Ronaldo đứng cách tâm vùng 10 ô theo nhiều hướng: vòng sinh địch (9,5–22 ô) chồng lên vùng an toàn.
      const a = i * 0.7;
      const sq = road.trySpawnRoamer(enc, {x: z.x + 10 * Math.cos(a), y: z.y + 10 * Math.sin(a)});
      if (!sq) continue;
      spawned++;
      assert.equal(inSafeZone(sq), false, `${sq.id} sinh ở (${sq.x}, ${sq.y}) trong vùng ${zoneId}`);
    }
  }
  assert.ok(spawned > 200, `vẫn sinh thêm được địch ngoài vùng (sinh ${spawned} lần)`);
});

test('đứng yên 3 phút ở chỗ xuất phát và mỗi trạm: địch lang thang không kéo vào trận, không bước vào vùng (60 hạt giống)', () => {
  const {opts} = world();
  for (let seed = 1; seed <= 60; seed++) {
    for (const z of SAFE_ZONES) {
      const road = new Stage1Road(opts);
      road.reset(seed);
      const enc = ZONE_OF[z.id];
      const player = {x: z.x, y: z.y};
      for (let t = 0; t < 180; t += 0.1) {
        road.tick(0.1, player, enc);
        const hit = road.triggerAt(player, enc);
        assert.ok(!hit || hit.kind !== 'roamer', `seed ${seed}, ${z.id}, giây ${t.toFixed(1)}: bị ${hit?.id} kéo vào trận`);
        for (const r of road.roamers) {
          if (r.cleared) continue;
          assert.equal(inSafeZone(r), false, `seed ${seed}, ${z.id}: ${r.id} bước vào vùng an toàn ở (${r.x.toFixed(2)}, ${r.y.toFixed(2)})`);
        }
      }
    }
  }
});

test('ra khỏi vùng an toàn thì địch lang thang vẫn lao vào đánh như cũ', () => {
  const road = new Stage1Road();
  road.reset(3);
  const sq = road.roamers.find(r => r.encounter === 'chot-1');
  // Ronaldo đứng ngoài mọi vùng, địch cách 3 ô: vào trận.
  const out = {x: 20, y: 50};
  assert.equal(inSafeZone(out), false);
  sq.x = out.x + 3; sq.y = out.y;
  assert.equal(road.triggerAt(out, 'chot-1')?.id, sq.id);
  // Cùng khoảng cách nhưng Ronaldo đứng trong vùng xuất phát: không vào trận.
  const inside = {x: START.x + 4, y: START.y};
  sq.x = inside.x + 3; sq.y = inside.y;
  assert.ok(3 < ROAMER_TRIGGER_RANGE);
  assert.equal(road.triggerAt(inside, 'chot-1'), null);
});

test('cụm lang thang lỡ đứng sẵn trong vùng vẫn đi ra được, không bị kẹt', () => {
  const road = new Stage1Road();
  road.reset(5);
  const sq = road.roamers.find(r => r.encounter === 'chot-1');
  sq.homeX = 14.5; sq.homeY = 37;          // nhà ngoài vùng (cách tâm 8,3 ô)
  sq.x = 9.5; sq.y = 37;                    // đang đứng trong vùng (cách tâm 3,3 ô)
  sq.vx = 1; sq.vy = 0; sq.pause = 0;
  const x0 = sq.x;
  road.tick(0.5, null, null);
  assert.ok(sq.x > x0 + 0.3, 'bước được ra phía ngoài');
});

test('app.js · A1: mở màn hình chờ (☰) thì trận không chạy ngầm và có nút quay lại lúc giới thiệu trùm', () => {
  assert.match(APP, /if\(!title\.visible\)game\.tick\(dt\);/, 'frame() chỉ chạy trận khi màn hình chờ đang tắt');
  assert.doesNotMatch(APP, /^\s*game\.tick\(dt\);/m, 'không còn chỗ chạy trận vô điều kiện');
  const ret = fn('canReturn');
  assert.match(ret, /\['paused','intro','choice'\]\.includes\(game\.phase\)/, 'canReturn có nhãn khi đang giới thiệu trùm hoặc đang chọn');
});

test('app.js · A2: Esc, nút Tạm dừng và rời cửa sổ đều dừng được ngoài phố', () => {
  const ps = fn('pauseStreet');
  assert.match(ps, /showOverlay\('paused'/, 'tạm dừng phố dùng màn tạm dừng (screen=paused nên phố đứng yên)');
  assert.match(ps, /stopWalking\(\)/);
  const rs = fn('resumeStreet');
  assert.match(rs, /hideOverlay\(\)/);
  const lf = fn('loseFocus');
  assert.match(lf, /away=true/);
  assert.match(lf, /else if\(exploring\)pauseStreet\(reason\)/, 'rời cửa sổ lúc đi phố thì tạm dừng phố');
  assert.match(APP, /if\(scene\.city\.path\.length\)stopWalking\(\);else pauseStreet\(\);/, 'Esc ngoài phố: đang tự đi thì dừng đi, đứng yên thì tạm dừng');
  assert.match(APP, /else if\(exploring&&screen==='paused'\)resumeStreet\(\);/, 'Esc lần nữa thì đi tiếp');
  assert.match(APP, /else if\(exploring&&screen==='game'\)pauseStreet\(\);/, 'nút Tạm dừng dùng được ngoài phố');
  assert.match(APP, /if\(away&&game\.phase==='playing'\)pause\(awayReason\);/, 'trận bắt đầu lúc vắng mặt thì tự tạm dừng');
  assert.match(APP, /if\(away&&exploring&&screen==='game'\)pauseStreet\(awayReason\);/);
  assert.match(APP, /window\.addEventListener\('focus',\(\)=>\{away=false;\}\);/, 'quay lại cửa sổ thì xoá cờ vắng mặt');
});
