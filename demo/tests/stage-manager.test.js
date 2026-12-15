// Kiểm tra khung quản lý đa màn (nạp lười, giải phóng VRAM màn cũ, giữ tài nguyên dùng chung, truyền lựa chọn liên màn).
import test from 'node:test';
import assert from 'node:assert/strict';
import {StageManager, StageAssetCache, releaseCanvas} from '../public/stage-manager.js';

test('releaseCanvas đặt kích thước về 0×0 an toàn kể cả khi truyền null', () => {
  const fake = {width: 4400, height: 2800};
  assert.equal(releaseCanvas(fake), true);
  assert.equal(fake.width, 0);
  assert.equal(fake.height, 0);
  assert.equal(releaseCanvas(null), false);
});

test('StageAssetCache giữ tài nguyên dùng chung và chỉ giải phóng tài nguyên riêng theo màn', () => {
  const cache = new StageAssetCache();
  let sharedLoads = 0;
  const ronaldo = cache.getShared('ronaldo', () => ({id: 'ronaldo', n: ++sharedLoads}));
  assert.strictEqual(cache.getShared('ronaldo', () => ({id: 'other', n: ++sharedLoads})), ronaldo);
  assert.equal(sharedLoads, 1);

  const ground1 = {width: 4400, height: 2800, getContext: () => ({})};
  let customDisposed = false;
  cache.setStageAsset('stage1', 'ground', ground1);
  cache.setStageAsset('stage1', 'boss', {id: 'boss1'}, () => { customDisposed = true; });
  cache.setStageAsset('stage2', 'ground', {width: 2000, height: 1200, getContext: () => ({})});

  assert.equal(cache.disposeStage('stage1'), 2);
  assert.equal(ground1.width, 0, 'canvas mặt đất màn 1 được giải phóng về 0');
  assert.equal(customDisposed, true);
  assert.equal(cache.getStageAsset('stage1', 'ground'), null);
  assert.ok(cache.getStageAsset('stage2', 'ground'), 'tài nguyên màn 2 không bị ảnh hưởng');
  assert.equal(cache.stats().shared, 1, 'tài nguyên dùng chung vẫn giữ nguyên');
});

test('StageManager nạp lười theo yêu cầu, tự dispose màn cũ và truyền carryOver sang màn kế', async () => {
  const sm = new StageManager();
  let loads1 = 0, loads2 = 0, disposed1 = 0, receivedCarry = null;

  sm.register('stage1', {
    title: 'Màn 1', unlocked: true,
    loader: async ({assets}) => {
      loads1++;
      assets.setStageAsset('stage1', 'map', {width: 1000, height: 600, getContext: () => ({})});
      return {id: 1, dispose: () => { disposed1++; }};
    }
  }).register('stage2', {
    title: 'Màn 2', unlocked: true,
    loader: async () => {
      loads2++;
      return {id: 2, enter: carry => { receivedCarry = carry; }};
    }
  }).register('stage3', {
    title: 'Màn 3', unlocked: false,
    loader: async () => ({id: 3})
  });

  // Chưa kích hoạt thì chưa nạp bất kỳ màn nào
  assert.equal(loads1, 0);
  assert.equal(loads2, 0);

  await sm.activate('stage1');
  assert.equal(loads1, 1);
  assert.equal(loads2, 0, 'không nạp trước Màn 2 khi đang ở Màn 1');
  assert.equal(sm.activeId, 'stage1');

  // Chuyển sang Màn 2: tự dispose Màn 1 + tài nguyên Màn 1, truyền lựa chọn Màn 1 sang Màn 2
  await sm.activate('stage2', {stage1Choice: 'engineers'});
  assert.equal(disposed1, 1);
  assert.equal(sm.assets.getStageAsset('stage1', 'map'), null);
  assert.equal(loads2, 1);
  assert.equal(receivedCarry.stage1Choice, 'engineers');
  assert.equal(sm.activeId, 'stage2');

  // Màn khoá không thể mở
  await assert.rejects(() => sm.activate('stage3'), /chưa mở khóa/);
});
