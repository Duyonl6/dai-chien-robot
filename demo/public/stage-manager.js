// Khung quản lý đa màn chơi (Màn 1, Màn 2, Màn 3):
// - Nạp lười (lazy load) từng màn khi người chơi chọn để mở trang nhanh.
// - Tự động giải phóng VRAM/Canvas màn cũ (dispose) trước khi sang màn mới.
// - Tách tài nguyên dùng chung (Ronaldo, UI, găng, vật phẩm) khỏi tài nguyên riêng từng màn.
// - Truyền dữ liệu lựa chọn liên màn (carryOver: vd lựa chọn cầu hàng/đường hầm Màn 1 → hỗ trợ Màn 2).

export function releaseCanvas(canvas) {
  if (!canvas || typeof canvas !== 'object') return false;
  try {
    canvas.width = 0;
    canvas.height = 0;
    return true;
  } catch {
    return false;
  }
}

export class StageAssetCache {
  constructor() {
    this.shared = new Map();       // dùng chung mọi màn: Ronaldo, UI, biểu tượng găng/vật phẩm/thẻ
    this.byStage = new Map();      // stageId -> Map(key -> {asset, dispose})
  }

  getShared(key, loader) {
    if (!this.shared.has(key)) this.shared.set(key, loader());
    return this.shared.get(key);
  }

  setStageAsset(stageId, key, asset, dispose = null) {
    let bucket = this.byStage.get(stageId);
    if (!bucket) { bucket = new Map(); this.byStage.set(stageId, bucket); }
    bucket.set(key, {asset, dispose});
    return asset;
  }

  getStageAsset(stageId, key) {
    return this.byStage.get(stageId)?.get(key)?.asset ?? null;
  }

  // Giải phóng toàn bộ tài nguyên riêng của một màn (giữ nguyên tài nguyên shared).
  disposeStage(stageId) {
    const bucket = this.byStage.get(stageId);
    if (!bucket) return 0;
    let count = 0;
    for (const entry of bucket.values()) {
      try {
        if (entry.dispose) entry.dispose(entry.asset);
        else if (entry.asset && typeof entry.asset.width === 'number' && typeof entry.asset.getContext === 'function') {
          releaseCanvas(entry.asset);
        }
      } catch {}
      count++;
    }
    bucket.clear();
    this.byStage.delete(stageId);
    return count;
  }

  stats() {
    const stages = {};
    for (const [id, b] of this.byStage.entries()) stages[id] = b.size;
    return {shared: this.shared.size, stages};
  }
}

export class StageManager {
  constructor({assets = new StageAssetCache()} = {}) {
    this.assets = assets;
    this.registry = new Map();   // id -> {id, title, unlocked, loader}
    this.loaded = new Map();     // id -> module instance
    this.activeId = null;
    this.active = null;
    this.carryOver = {};         // dữ liệu truyền từ màn trước sang màn sau (vd choice1)
  }

  register(id, {title = id, unlocked = false, loader}) {
    if (!id || typeof loader !== 'function') throw new Error(`Stage "${id}" cần hàm loader.`);
    this.registry.set(id, {id, title, unlocked, loader});
    return this;
  }

  list() {
    return [...this.registry.values()].map(s => ({
      id: s.id,
      title: s.title,
      unlocked: s.unlocked,
      loaded: this.loaded.has(s.id),
      active: this.activeId === s.id
    }));
  }

  // Kích hoạt một màn: giải phóng màn trước (nếu khác), nạp lười màn mới và truyền carryOver.
  async activate(id, carryOver = {}) {
    const meta = this.registry.get(id);
    if (!meta) throw new Error(`Không tìm thấy màn "${id}".`);
    if (!meta.unlocked) throw new Error(`Màn "${id}" chưa mở khóa.`);

    if (this.active && this.activeId !== id) {
      await this.disposeActive();
    }

    let instance = this.loaded.get(id);
    if (!instance) {
      instance = await meta.loader({assets: this.assets, carryOver: {...this.carryOver, ...carryOver}});
      this.loaded.set(id, instance);
    }

    this.carryOver = {...this.carryOver, ...carryOver};
    this.activeId = id;
    this.active = instance;
    if (typeof instance.enter === 'function') await instance.enter(this.carryOver);
    return instance;
  }

  async disposeActive() {
    if (!this.active || !this.activeId) return;
    const oldId = this.activeId;
    const old = this.active;
    this.active = null;
    this.activeId = null;
    try {
      if (typeof old.dispose === 'function') await old.dispose();
    } finally {
      this.assets.disposeStage(oldId);
      this.loaded.delete(oldId);
    }
  }
}
