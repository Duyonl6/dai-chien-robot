// Simplified, responsive hand controls tuned for real 10-15 FPS webcams:
// - Exploring: point 1 index finger -> walk 360° in the mirrored pointing direction; open/fist -> stop.
// - Combat:
//   * 1 index finger (point) -> ready / neutral
//   * Fist -> single punch (left/right by screen half, alternating near center; open or point to rearm)
//   * Open palm -> instant guard (no 120ms lag)
//   * Victory (V) OR lowered hand (wrist near bottom) -> instant crouch dodge
export const HAND_CONNECTIONS = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
export const LOWER_CROUCH_Y = 0.78;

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
  // 4 fingers open (or 3+ with relaxed pinky) -> open palm guard (no hard 3-finger gesture).
  if(extendedCount>=3&&fingers[0].extended&&fingers[1].extended)return 'open';
  if(fingers.every(f=>f.tightCurl&&!f.extended))return 'fist';
  if(fingers[0].extended&&fingers[1].extended&&fingers[2].curled&&fingers[3].curled)return 'victory';
  if(fingers[0].extended&&fingers.slice(1).every(f=>f.curled))return 'point';
  return 'unknown';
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

const LABELS={
  open:'XÒE TAY · ĐỠ',
  fist:'NẮM TAY · ĐẤM',
  victory:'CHỮ V · CÚI NÉ',
  point:'MỘT NGÓN · SẴN SÀNG',
  lower:'HẠ TAY THẤP · CÚI NÉ',
  unknown:'CHƯA RÕ CỬ CHỈ'
};

export class HandInput {
  constructor(){this.reset();}
  reset(){
    this.baseline=null;
    this.lastPunch={left:-10,right:-10};
    this.nextCenterHand='left';
    this.clearGestures();
  }
  clearGestures(){
    this.slots={left:{},right:{}};
    this.globalArmed=false;
    this.fistHeld=false;
  }
  valid(data){return Array.isArray(data?.landmarks)&&data.landmarks.some(validHand);}
  calibrate(data){if(!this.valid(data))return false;this.baseline=true;this.clearGestures();return true;}

  update(data,time){
    const empty={valid:false,guard:false,crouch:false,neutral:false,punches:[],dash:null,pulse:false,move:null,moveLabel:null,label:'CHƯA THẤY BÀN TAY',rawLabel:'CHƯA THẤY BÀN TAY'};
    if(!this.baseline||!this.valid(data)){this.clearGestures();return empty;}

    const hands=data.landmarks.filter(validHand).map(lm=>({
      lm,
      gesture:classifyHand(lm),
      lowered:lm[0].y>=LOWER_CROUCH_Y&&lm[9].y>=LOWER_CROUCH_Y-.20
    }));

    const visible={};
    for(const hand of hands){
      const {lm}=hand;
      const side=lm[0].x>=.5?'left':'right';
      const previous=visible[side]?.lm;
      if(!previous||distance(lm[0],lm[9])>distance(previous[0],previous[9]))visible[side]=hand;
    }

    const punches=[],active=[],raw=[];
    const singleHand=hands.length===1;

    for(const side of ['left','right']){
      if(!visible[side]){this.slots[side]={};continue;}
      const slot=this.slots[side],{gesture,lm,lowered}=visible[side];
      raw.push(lowered&&gesture!=='point'?'lower':gesture);

      // Instant defense response (0ms delay for open/victory); 120ms anti-flicker for fist punches; 80ms for point neutral.
      if(slot.candidate!==gesture){slot.candidate=gesture;slot.since=time;slot.stable='unknown';}
      const holdTime=(gesture==='open'||gesture==='victory')?0:(gesture==='point'?.08:.12);
      if(time-slot.since>=holdTime){
        const changed=slot.stable!==gesture;
        slot.stable=gesture;
        if(gesture==='fist'){
          const canPunch=slot.armed||(singleHand&&this.globalArmed&&!this.fistHeld);
          if(changed&&canPunch){
            // If hand sits near the middle with 1 hand, alternate left/right so combos feel natural;
            // clearly left or right picks that exact hand (ready for Stage 3 armor rule).
            let punchSide=side;
            if(singleHand&&lm[0].x>.43&&lm[0].x<.57){
              punchSide=this.nextCenterHand;
              this.nextCenterHand=this.nextCenterHand==='left'?'right':'left';
            }
            if(time-this.lastPunch[punchSide]>=.45){
              punches.push(punchSide);
              this.lastPunch[punchSide]=time;
            }
          }
          slot.armed=false;
          if(singleHand){this.globalArmed=false;this.fistHeld=true;}
        }else if(['point','open','victory'].includes(gesture)){
          slot.armed=true;
          if(singleHand){this.globalArmed=true;this.fistHeld=false;}
        }
      }
      active.push(slot.stable||'unknown');
    }

    // Crouch: victory (V) gesture OR lowering hand into bottom crouch zone (unless actively pointing).
    const loweredCrouch=hands.some(h=>h.lowered&&h.gesture!=='point');
    const crouch=active.includes('victory')||loweredCrouch;
    const guard=!crouch&&active.includes('open');
    const neutral=active.includes('point')&&!guard&&!crouch;

    const pointHand=hands.find(hand=>hand.gesture==='point');
    const move=(!guard&&!active.includes('victory')&&pointHand)?pointDirection(pointHand.lm):null;

    const label=loweredCrouch&&!active.includes('victory')
      ?LABELS.lower
      :active.map(g=>LABELS[g]||LABELS.unknown).join(' + ');
    const rawLabel=raw.map(g=>LABELS[g]||LABELS.unknown).join(' + ');

    return {
      valid:true,
      crouch,
      guard,
      neutral,
      dash:null,
      pulse:false,
      move,
      moveLabel:move?directionLabel(move):null,
      punches:guard||crouch?[]:punches,
      label,
      rawLabel
    };
  }
}
