// Mở rộng dcr_save_v1 tại lớp tích hợp. Lõi, đồ và ID các cụm đã dọn
// luôn nằm trong cùng một lần ghi localStorage, không cần kho lưu thứ hai.
import {Progress, SAVE_KEY, normalize} from './progress.js';

export class RoadProgress extends Progress {
  load() {
    let raw;
    try { raw=JSON.parse(this.storage?.getItem(SAVE_KEY) ?? 'null'); } catch {}
    const data=normalize(raw);
    this.guardDrift=raw?.settings?.guardDrift!==false;
    this.roadState=data.stage1 ? raw.stage1?.road : null;
    data.settings.guardDrift=this.guardDrift;
    if(data.stage1)data.stage1.road=this.roadState;
    return data;
  }
  save() {
    // Progress chuẩn hóa lại dữ liệu mỗi khi thay đổi cài đặt.
    this.data.settings.guardDrift=this.guardDrift;
    if(this.data.stage1)this.data.stage1.road=this.roadState;
    else this.roadState=null;
    return super.save();
  }
  setSetting(key,value) {
    if(key==='guardDrift')this.guardDrift=!!value;
    return super.setSetting(key,value);
  }
  saveStage1(run,road) {
    this.roadState=road.checkpoint(run.current?.id);
    super.saveStage1(run);
  }
}

// Không trừ đồ vĩnh viễn trước khi thắng. Đoạn trùm có mốc thử lại riêng.
export class RetryBag {
  capture(run) {
    this.slots=run.street.bag.map(slot=>({...slot}));
    this.quick=run.quick;
  }
  restore(run) {
    if(!this.slots)return;
    const bag=run.street.bag;
    bag.splice(0,bag.length,...this.slots.map(slot=>({...slot})));
    run.quick=this.quick;
  }
}
