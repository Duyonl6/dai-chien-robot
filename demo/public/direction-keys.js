import {BOUNDS} from './stage1-layout.js';
// Mỗi hướng có hạn riêng. Nhấn/nhả S hoặc W không được gia hạn A đã mất keyup.
const axes = [['a','arrowleft'],['d','arrowright'],['w','arrowup'],['s','arrowdown']];
const axis = new Map(axes.flatMap((group,i)=>group.map(k=>[k,i])));
export const isDirection = key => axis.has(key);
const INITIAL_MS=740, REPEAT_MS=220, CHORD_MS=90, RESUME_MS=400;

export class DirectionKeys {
  constructor(keys,{guardDrift=false}={}) {
    this.guardDrift=guardDrift;
    this.keys=keys;
    this.keyboard=new Map(); // Chỉ những hướng thực sự điều khiển bước đi.
    this.down=new Set(); // Chỉ cho phép lặp sau một lần nhấn thật, kể cả khi hướng đang tạm ẩn.
    this.chord=null;
  }
  // Bỏ hướng khỏi bước đi. Một tín hiệu thật từ chính phím đó vẫn có
  // thể đến sau đó. Chỉ discard() mới chặn cả nhịp lặp cho đến lần nhấn mới.
  mute(key) {
    this.keyboard.delete(key);
    this.keys.delete(key);
  }
  discard(key) {
    if(this.chord && (key===this.chord.first || key===this.chord.second))this.chord=null;
    this.mute(key);
    this.down.delete(key);
  }
  press(key,repeat,now) {
    if(!isDirection(key)||(repeat&&!this.down.has(key)))return;
    if(!repeat){
      this.down.add(key);
      if(this.chord){
        // Khi bấm A → S → W, bỏ A nếu nó chưa hề lặp từ lúc thêm S.
        // Vẫn cho phép đổi trái/phải khi đang chạy thẳng có nhịp riêng.
        const {first,second,confirmed}=this.chord;
        this.chord=null;
        if(key!==first && key!==second && !confirmed)this.mute(first);
      }
      for(const other of this.down){
        if(axis.get(other)===(axis.get(key)^1))this.discard(other);
      }
      for(const [other,state] of this.keyboard){
        if(other===key)continue;
        if(now-state.last>(this.guardDrift?REPEAT_MS:CHORD_MS)){
          this.mute(other);
        }else if(this.guardDrift && axis.get(key)!==axis.get(other)){
          this.chord={first:other,second:key,last:state.last,confirmed:false};
        }
      }
    }else if(this.chord?.first===key){
      this.chord.last=now;
      this.chord.confirmed=true;
    }
    this.keyboard.set(key,{last:now,deadline:now+(repeat?REPEAT_MS:INITIAL_MS),repeat});
    this.keys.add(key);
  }
  release(key,now) {
    const pair=this.chord;
    const released=this.keyboard.get(key);
    this.discard(key);
    if(!released)return;
    if(!this.guardDrift){
      for(const state of this.keyboard.values()){
        if(released.repeat && released.last-state.last>=REPEAT_MS)state.deadline=0;
      }
      return;
    }
    // Chỉ nhả đúng phím phụ mới nối lại phím chính, không tự nối lại
    // do hết giờ, mất tiêu điểm, đổi hướng hay đã có keyup của phím chính.
    if(pair?.second!==key || !Number.isFinite(now) || now>=released.deadline)return;
    const {first,last}=pair;
    if(last>released.last)return;
    // Giới hạn từ tín hiệu riêng của hướng cũ. Không hồi hướng đã im
    // trong lúc chỉ phím mới lặp, dù khung hình kế chưa kịp chạy expire().
    const deadline=Math.min(last+INITIAL_MS,now+RESUME_MS);
    if(now>=deadline || (released.repeat && released.last-last>=REPEAT_MS)){
      this.mute(first);
      return;
    }
    this.keyboard.set(first,{last,deadline,repeat:false});
    this.keys.add(first);
  }
  clear() {
    this.chord=null;
    this.down.clear();
    for(const key of this.keyboard.keys())this.keys.delete(key);
    this.keyboard.clear();
  }
  expire(now) {
    if(this.chord && now-this.chord.last>=INITIAL_MS)this.chord=null;
    if(!this.keyboard.size)return false;
    let newest=-Infinity,latestDeadline=-Infinity;
    for(const state of this.keyboard.values()){
      newest=Math.max(newest,state.last);
      latestDeadline=Math.max(latestDeadline,state.deadline);
    }
    let changed=false;
    for(const [key,state] of this.keyboard){
      const superseded=this.guardDrift && state.last<newest && now-state.last>=REPEAT_MS;
      if(superseded || now>=(this.guardDrift?state.deadline:latestDeadline)){
        if(this.chord?.second===key)this.chord=null;
        this.mute(key);
        changed=true;
      }
    }
    return changed;
  }
}

const wallSlide=new WeakMap();
// Trên lưới chéo, một phím thẳng cần cả hai trục thế giới chuyển động.
// Nếu va chạm chỉ cho đi trên một trục, bỏ bước trượt lệch hướng đó.
// Dùng nguyên phép thử va chạm của bản đồ. Không can thiệp đường tự đi và camera.
export function moveStraight(city,dt,h,v,speed) {
  if(!dt||!!h===!!v){wallSlide.delete(city);return city.move(dt,h,v,speed);}
  const {x,y}=city.player;
  const {facing,facingLeft,walkClock}=city;
  city.move(dt,h,v,speed);
  if(!city.walking)return;
  if(city.player.x!==x && city.player.y!==y){wallSlide.delete(city);return;}
  // Cho lách một đoạn ngắn qua mép đồ vật. Không trượt xa về trái
  // dưới dọc tường, kể cả khi từng bước trên lưới chỉ bị chặn một trục.
  const edge=Math.min(x-BOUNDS.minX,BOUNDS.maxX-x,y-BOUNDS.minY,BOUNDS.maxY-y)<1;
  if(h&&!edge){
    const previous=wallSlide.get(city);
    const distance=(previous?.h===h?previous.distance:0)+Math.abs(city.player.x-x)+Math.abs(city.player.y-y);
    // Mép xe hỏng sát đường có thể dài hơn 0,8 ô. Chỉ tiếp tục lách
    // nếu nhìn thấy lối thoát ngay phía trước, không xuyên qua vật cản.
    const slideX=city.player.x!==x;
    const cornerAhead=distance<=2 && [.3,.65,1,1.35].some(n=>
      !city.blocked(x+h*(slideX?n:.25),y-h*(slideX ? .25 : n)));
    if(distance<=.8||cornerAhead){wallSlide.set(city,{h,distance});return;}
  }
  city.player.x=x;
  city.player.y=y;
  city.walkClock=walkClock;
  city.facing=facing;
  city.facingLeft=facingLeft;
  city.walking=false;
}

// Một số sự kiện nhập văn bản có code KeyA nhưng ký tự gửi đến lại là W/S.
// Không biến ký tự thay thế hoặc chữ có dấu không rõ hướng thành lệnh đi trái.
export function movementKey(e){
  const text=(e.key??'').toLowerCase();
  if(e.code==='KeyA'){
    if(text==='ư'||text==='w'||e.keyCode===87)return 'w';
    if(text==='s'||e.keyCode===83)return 's';
    if(text==='đ'||text==='d'||e.keyCode===68)return 'd';
    if(text && text!=='a' && text!=='process')return 'unidentified';
  }
  return null;
}
