// Two-hand controls tuned for real 10-15 FPS webcams. Each hand is identified by which half of
// the mirrored preview it sits in, so the player's left hand is always the "left" slot.
// - Left hand (move + defend):
//   * point -> walk 360° in the street; in combat, pointing sideways dashes once that way
//   * open -> stop walking / guard (punching with the right hand still works); V -> crouch dodge
// - Right hand (attack + skills):
//   * fist -> one punch (the robot alternates fists itself; open or point to rearm)
//   * hold fist CHARGE_HOLD seconds, then open -> power punch
//   * three fingers (pinky folded) -> shockwave pulse, once per gesture
//   * open -> guard as well
export const HAND_CONNECTIONS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
export const CHARGE_HOLD = 1;
// Dùng đồ ở ô nhanh: giữ ngón trỏ phải 1 giây (mục 4.7). Lần giơ đầu sau khi vào trận chỉ là thế chờ.
export const ITEM_HOLD = 1;
export const DASH_AXIS = 0.8;
// Only guards against a misread double clench; the combat rules buffer real quick punches.
const PUNCH_GAP = 0.2;
// Đấm theo độ nắm liên tục (0 xòe … 1 nắm chặt) có trễ hai chiều: nắm thêm GRIP_SWING so với lúc mở nhất là đấm,
// mở ra GRIP_SWING so với lúc nắm chặt nhất (giữ REARM_FRAMES khung) là nạp cú sau. Đấm nhanh chỉ cần mở hờ.
export const GRIP_SWING = 0.3;
const GRIP_CLOSED = 0.5, GRIP_OPENED = 0.65, REARM_FRAMES = 2;
const GRIP_RATIO_OPEN = 1.85, GRIP_RATIO_FIST = 0.85;

const distance=(a,b)=>Math.hypot((a.x-b.x)*4/3,a.y-b.y,(a.z-b.z)*.35);
function jointAngle(a,b,c){
  const u=[(a.x-b.x)*4/3,a.y-b.y,(a.z-b.z)*.35],v=[(c.x-b.x)*4/3,c.y-b.y,(c.z-b.z)*.35];
  const n=Math.hypot(...u)*Math.hypot(...v);
  return n<1e-8?0:Math.acos(Math.max(-1,Math.min(1,u.reduce((sum,x,i)=>sum+x*v[i],0)/n)))*180/Math.PI;
}

export function validHand(lm){
  return Array.isArray(lm)&&lm.length===21&&lm.every(p=>p&&['x','y','z'].every(k=>Number.isFinite(p[k]))&&p.x>=-.06&&p.x<=1.06&&p.y>=-.06&&p.y<=1.06)
    &&distance(lm[0],lm[9])>.025;
}

// Raw-image x >= .5 is the left half of the mirrored preview, i.e. the player's left hand.
// Only a fallback: with two hands visible the one further left on screen is the left hand,
// wherever the pair sits, because players naturally keep both hands near the centre.
export const handSide=lm=>lm[0].x>=.5?'left':'right';
const HAND_MEMORY=.6;

export function classifyHand(lm){
  if(!validHand(lm))return 'unknown';
  const fingers=[5,9,13,17].map(base=>{
    const pipAngle=jointAngle(lm[base],lm[base+1],lm[base+3]);
    const dipAngle=jointAngle(lm[base+1],lm[base+2],lm[base+3]);
    const ratio=distance(lm[base+3],lm[0])/Math.max(.001,distance(lm[base+1],lm[0]));
    const mcpRatio=distance(lm[base+3],lm[base])/Math.max(.001,distance(lm[base+1],lm[base]));
    const extended=pipAngle>145&&ratio>1.08&&mcpRatio>1.65;
    const tightCurl=pipAngle<138||dipAngle<138||ratio<1.06||mcpRatio<1.70;
    return {extended,curled:!extended,tightCurl};
  });
  const extendedCount=fingers.filter(f=>f.extended).length;
  // Three fingers only when the pinky is folded deep into the palm (tip nearer the wrist than its
  // middle joint); a relaxed, half-bent pinky still reads as an open guard.
  const pinkyFolded=distance(lm[20],lm[0])<distance(lm[18],lm[0])*.95;
  if(fingers[0].extended&&fingers[1].extended&&fingers[2].extended&&!fingers[3].extended&&pinkyFolded)return 'three';
  if(extendedCount>=3&&fingers[0].extended&&fingers[1].extended)return 'open';
  // A real fist seen knuckles-on is noisy: no straight finger and at least three clearly bent is enough.
  if(!extendedCount&&fingers.filter(f=>f.tightCurl).length>=3)return 'fist';
  if(fingers[0].extended&&fingers[1].extended&&fingers[2].curled&&fingers[3].curled)return 'victory';
  if(fingers[0].extended&&fingers.slice(1).every(f=>f.curled))return 'point';
  return 'unknown';
}

// Độ nắm của bàn tay: lấy ngón mở nhất trong ba ngón trỏ, giữa, áp út (ngón út hay lỏng nên bỏ).
// Mỗi ngón đo (đầu ngón→cổ tay) ÷ (gốc ngón→cổ tay): ~1,9 khi duỗi, ~0,7 khi nắm; không đổi theo cỡ hay góc xoay tay.
export function gripOf(lm){
  if(!validHand(lm))return null;
  let grip=1;
  for(const base of [5,9,13]){
    const ratio=distance(lm[base+3],lm[0])/Math.max(.001,distance(lm[base],lm[0]));
    grip=Math.min(grip,Math.max(0,Math.min(1,(GRIP_RATIO_OPEN-ratio)/(GRIP_RATIO_OPEN-GRIP_RATIO_FIST))));
  }
  return grip;
}

// Extract 2D screen-space direction vector (mirrored preview) from the extended index finger.
export function pointDirection(lm){
  if(!validHand(lm))return null;
  const dx=-((lm[8].x-lm[5].x)*.65+(lm[8].x-lm[6].x)*.35)*(4/3);
  const dy=(lm[8].y-lm[5].y)*.65+(lm[8].y-lm[6].y)*.35;
  const mag=Math.hypot(dx,dy);
  if(mag<.045)return null;
  return {x:dx/mag,y:dy/mag,magnitude:mag};
}

// Hướng chữ V (đi phố: lẻn theo hướng giữa hai ngón trỏ và giữa), cùng hệ toạ độ với pointDirection.
export function veeDirection(lm){
  if(!validHand(lm))return null;
  const dx=-((lm[8].x-lm[5].x)+(lm[12].x-lm[9].x))*.5*(4/3);
  const dy=((lm[8].y-lm[5].y)+(lm[12].y-lm[9].y))*.5;
  const mag=Math.hypot(dx,dy);
  if(mag<.045)return null;
  return {x:dx/mag,y:dy/mag,magnitude:mag};
}

export function directionLabel(dir){
  if(!dir)return 'MỘT NGÓN · CHỜ';
  const deg=Math.atan2(dir.y,dir.x)*180/Math.PI;
  if(deg>=-22.5&&deg<22.5)return 'CHỈ PHẢI →';
  if(deg>=22.5&&deg<67.5)return 'CHỈ XUỐNG PHẢI ↘';
  if(deg>=67.5&&deg<112.5)return 'CHỈ XUỐNG ↓';
  if(deg>=112.5&&deg<157.5)return 'CHỈ XUỐNG TRÁI ↙';
  if(deg>=157.5||deg<-157.5)return 'CHỈ TRÁI ←';
  if(deg>=-157.5&&deg<-112.5)return 'CHỈ LÊN TRÁI ↖';
  if(deg>=-112.5&&deg<-67.5)return 'CHỈ LÊN ↑';
  return 'CHỈ LÊN PHẢI ↗';
}

const LEFT_LABELS={
  open:'XÒE · ĐỠ',victory:'CHỮ V · CÚI NÉ',point:'MỘT NGÓN · SẴN SÀNG',
  side:'CHỈ NGANG · LƯỚT',fist:'NẮM · CHỜ',three:'BA NGÓN · CHỜ',unknown:'CHƯA RÕ'
};
const RIGHT_LABELS={
  fist:'NẮM · ĐẤM',charged:'NẠP ĐẦY · XÒE ĐỂ TUNG',open:'XÒE · ĐỠ',three:'BA NGÓN · SÓNG XUNG KÍCH',
  point:'MỘT NGÓN · SẴN SÀNG',victory:'CHỮ V · CHỜ',unknown:'CHƯA RÕ'
};
const sideOf=dir=>dir&&Math.abs(dir.x)>=DASH_AXIS?(dir.x>0?'right':'left'):null;

export class HandInput {
  constructor(){this.gripSwing=GRIP_SWING;this.swapHands=false;this.chargeHold=CHARGE_HOLD;this.reset();}
  reset(){
    this.baseline=null;
    this.lastSeen={left:null,right:null};
    this.clearGestures();
  }
  clearGestures(){
    this.slots={left:{},right:{}};
    this.punchArmed=false;
    this.lastPunchAt=-10;
    this.fistSince=null;
    this.dashArmed=false;
    this.gripLow=null;this.gripHigh=null;this.openFrames=0;
    this.itemArmed=false;this.itemSince=null;this.itemFired=false;
  }
  // Returns a side for every landmark set: 'left', 'right' or null (an extra hand that is ignored).
  assignSides(landmarks,time=null){
    const list=(landmarks||[]).map((lm,index)=>({lm,index})).filter(h=>validHand(h.lm));
    const sides=(landmarks||[]).map(()=>null);
    if(list.length>=2){
      // Keep the two biggest (closest) hands, then order them across the screen.
      const pair=list.sort((a,b)=>distance(b.lm[0],b.lm[9])-distance(a.lm[0],a.lm[9])).slice(0,2)
        .sort((a,b)=>b.lm[0].x-a.lm[0].x);
      // Người thuận tay trái: đổi vai, tay bên phải màn hình đi/thủ, tay còn lại đánh.
      sides[pair[0].index]=this.swapHands?'right':'left';sides[pair[1].index]=this.swapHands?'left':'right';
    }else if(list.length===1){
      const {lm,index}=list[0],p=lm[0];
      const recent=['left','right'].filter(side=>time!==null&&this.lastSeen?.[side]&&time-this.lastSeen[side].time<=HAND_MEMORY);
      const gap=side=>Math.hypot(p.x-this.lastSeen[side].x,p.y-this.lastSeen[side].y);
      let side=handSide(lm);
      if(this.swapHands)side=side==='left'?'right':'left';
      if(recent.length===2)side=gap('left')<=gap('right')?'left':'right';
      else if(recent.length===1&&gap(recent[0])<.3)side=recent[0];
      sides[index]=side;
    }
    if(time!==null&&this.lastSeen)for(const [i,side] of sides.entries())
      if(side)this.lastSeen[side]={x:landmarks[i][0].x,y:landmarks[i][0].y,time};
    return sides;
  }
  valid(data){return Array.isArray(data?.landmarks)&&data.landmarks.some(validHand);}
  calibrate(data){if(!this.valid(data))return false;this.baseline=true;this.clearGestures();return true;}

  update(data,time){
    const empty={valid:false,guard:false,crouch:false,neutral:false,punch:false,power:false,charge:0,
      dash:null,pulse:false,move:null,sneak:null,punchAny:false,item:false,itemCharge:0,moveLabel:null,hands:{left:null,right:null},sides:[],
      label:'CHƯA THẤY BÀN TAY',rawLabel:'CHƯA THẤY BÀN TAY'};
    if(!this.baseline||!this.valid(data)){this.clearGestures();return empty;}

    const visible={},sides=this.assignSides(data.landmarks,time);
    for(const [i,side] of sides.entries())if(side)visible[side]={lm:data.landmarks[i],gesture:classifyHand(data.landmarks[i])};

    // Debounce each hand. Guard, crouch and fist act on the first frame (a fist only fires when
    // armed, so a one-frame misread cannot punch twice); point, three and unclear shapes need ~70 ms.
    for(const side of ['left','right']){
      const hand=visible[side];
      if(!hand){this.slots[side]={};continue;}
      const slot=this.slots[side];
      slot.changed=false;
      if(slot.candidate!==hand.gesture){
        slot.candidate=hand.gesture;slot.since=time;
        // Leaving a guard or crouch drops the defence at once instead of waiting for the next gesture.
        if(slot.stable==='open'||slot.stable==='victory'){slot.previous=slot.stable;slot.stable='unknown';slot.changed=true;}
      }
      const holdTime=['open','victory','fist'].includes(hand.gesture)?0:.07;
      if(time-slot.since>=holdTime&&slot.stable!==hand.gesture){
        slot.previous=slot.stable;slot.stable=hand.gesture;slot.changed=true;
      }
    }
    if(!visible.right){this.punchArmed=false;this.fistSince=null;this.gripLow=this.gripHigh=null;this.openFrames=0;}
    if(!visible.left)this.dashArmed=false;

    // Left hand: walk, dash, guard, crouch.
    const L=visible.left,left=L?this.slots.left.stable||'unknown':null;
    const crouch=left==='victory';
    // Walking follows the raw finger for responsiveness; a dash needs the debounced point.
    const leftDir=L&&L.gesture==='point'?pointDirection(L.lm):null;
    const dashSide=left==='point'?sideOf(leftDir):null;
    let dash=null;
    if(L){
      if(dashSide){if(this.dashArmed){dash=dashSide;this.dashArmed=false;}}
      else this.dashArmed=true;
    }

    // Right hand: punch, power punch, pulse, guard.
    const R=visible.right,right=R?this.slots.right.stable||'unknown':null,rs=this.slots.right;
    const grip=R?gripOf(R.lm):null;
    let punch=false,power=false,pulse=false,charge=0;
    // Thả nắm (bộ nhận dáng rời NẮM, hoặc độ nắm mở ra đủ): giữ trên CHARGE_HOLD giây thì là đấm nạp lực.
    const release=()=>{
      if(this.fistSince===null)return;
      power=power||time-this.fistSince>=this.chargeHold;
      this.fistSince=null;
    };
    const arm=()=>{
      if(!this.punchArmed){this.punchArmed=true;this.gripLow=grip;this.gripHigh=null;this.openFrames=0;}
    };
    if(R){
      if(rs.changed&&rs.previous==='fist')release();
      if(this.punchArmed){
        this.gripLow=Math.min(this.gripLow??grip,grip);
        // Dáng NẮM chỉ tính khi độ nắm cũng cao: tay khép hờ bị nhận nhầm là NẮM (nhấp nháy) không tự đấm.
        const clenched=grip>=GRIP_CLOSED&&((right==='fist'&&rs.changed)||grip-this.gripLow>=this.gripSwing);
        if(clenched&&time-this.lastPunchAt>=PUNCH_GAP){
          punch=true;this.lastPunchAt=time;
          this.punchArmed=false;this.gripHigh=grip;this.gripLow=null;this.openFrames=0;
          this.fistSince=time;
        }
      }else{
        this.gripHigh=Math.max(this.gripHigh??grip,grip);
        // Mở hờ cũng nạp lại: chỉ cần mở ra đủ GRIP_SWING và giữ REARM_FRAMES khung (một khung nhiễu không tính).
        this.openFrames=this.gripHigh-grip>=this.gripSwing&&grip<=GRIP_OPENED?this.openFrames+1:0;
        if(this.openFrames>=REARM_FRAMES){release();arm();}
        else if(right==='fist'&&rs.changed&&this.fistSince===null)this.fistSince=time;
      }
      // Dáng nào không phải nắm (kể cả tay thả lỏng chưa rõ dáng) cũng nạp lại cú sau.
      if(right&&right!=='fist'){if(grip<=GRIP_OPENED)arm();if(right==='three'&&rs.changed)pulse=true;}
      if(this.fistSince!==null&&!this.punchArmed)charge=Math.min(1,(time-this.fistSince)/this.chargeHold);
    }

    let item=false,itemCharge=0;
    if(R&&right==='point'){
      if(this.itemArmed&&!this.itemFired){
        if(this.itemSince===null)this.itemSince=time;
        itemCharge=Math.min(1,(time-this.itemSince)/ITEM_HOLD);
        if(itemCharge>=1){item=true;this.itemFired=true;}
      }
    }else{
      this.itemSince=null;this.itemFired=false;
      if(R&&right&&right!=='unknown')this.itemArmed=true;
    }

    const guard=!crouch&&(left==='open'||right==='open');
    const neutral=!guard&&!crouch&&(right==='point'||(left==='point'&&!dashSide));
    const move=leftDir;
    const sneak=L&&L.gesture==='victory'?veeDirection(L.lm):null;

    const leftLabel=g=>!L?'CHƯA THẤY':g==='point'&&dashSide?LEFT_LABELS.side:LEFT_LABELS[g]||LEFT_LABELS.unknown;
    const rightLabel=g=>!R?'CHƯA THẤY':g==='fist'&&charge>=1?RIGHT_LABELS.charged
      :g==='point'&&itemCharge>0?`MỘT NGÓN · DÙNG ĐỒ ${Math.round(itemCharge*100)}%`:RIGHT_LABELS[g]||RIGHT_LABELS.unknown;
    return {
      valid:true,
      crouch,
      guard,
      neutral,
      // Guarding with the left hand does not stop the right hand punching; crouching does.
      punch:punch&&right!=='open'&&!crouch,
      power:power&&!crouch,
      charge,
      dash,
      pulse:pulse&&!crouch,
      move,
      sneak,
      // Ngoài phố: nắm tay phải là đấm, kể cả khi tay trái đang giơ chữ V để lẻn.
      punchAny:punch&&right!=='open',
      item,
      itemCharge,
      moveLabel:move?directionLabel(move):null,
      hands:{left,right},
      sides,
      label:`TRÁI: ${leftLabel(left)} · PHẢI: ${rightLabel(right)}`,
      rawLabel:`TRÁI: ${leftLabel(L?.gesture)} · PHẢI: ${rightLabel(R?.gesture)}`
    };
  }
}
