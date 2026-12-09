export function angle(a, b, c) {
  const u = [a.x-b.x, a.y-b.y, a.z-b.z], v = [c.x-b.x, c.y-b.y, c.z-b.z];
  const length = Math.hypot(...u) * Math.hypot(...v);
  if (length < 1e-8) return 180;
  return Math.acos(Math.max(-1, Math.min(1, u.reduce((s,n,i)=>s+n*v[i],0)/length))) * 180/Math.PI;
}

export class PoseInput {
  constructor() { this.reset(); }
  reset() { this.baseline = null; this.armed = [false,false]; this.lastPunch = [-10,-10]; }
  calibrate(lm, world) {
    if (!this.valid(lm) || !world?.length) return false;
    this.baseline = {hipY: (lm[23].y+lm[24].y)/2,
      torso: Math.max(0.1, (lm[23].y+lm[24].y-lm[11].y-lm[12].y)/2),
      scale: Math.max(1.5, Math.min(3, 1.52/Math.max(0.5,(world[27].y+world[28].y)/2)))};
    this.armed = [false,false]; return true;
  }
  valid(lm) {
    return lm?.length === 33 && [11,12,13,14,15,16,23,24,25,26,27,28]
      .every(i => Number.isFinite(lm[i].x) && Number.isFinite(lm[i].y) && (lm[i].visibility ?? 0) > 0.4);
  }
  clearGestures() { this.armed = [false,false]; }
  update(lm, world, time) {
    if (!this.valid(lm) || !world?.length || !this.baseline) { this.clearGestures(); return {valid:false, punches:[]}; }
    const elbow = [angle(world[11],world[13],world[15]), angle(world[12],world[14],world[16])];
    const knee = (angle(world[23],world[25],world[27])+angle(world[24],world[26],world[28]))/2;
    const hipY = (lm[23].y+lm[24].y)/2;
    const crouch = hipY-this.baseline.hipY > this.baseline.torso*0.22 && knee < 155;
    const shoulderY = (lm[11].y+lm[12].y)/2;
    const width = Math.max(0.08, Math.abs(lm[11].x-lm[12].x));
    const guard = !crouch && elbow.every(a=>a<122) && [15,16].every(i=>
      lm[i].y < shoulderY+this.baseline.torso*0.42 && lm[i].y > lm[0].y-0.12) &&
      Math.abs(lm[15].x-lm[16].x)<width*1.65;
    const punches = [];
    for (let side=0;side<2;side++) {
      const wrist=lm[15+side];
      if (guard || crouch) { this.armed[side]=false; continue; }
      if (elbow[side]<108) this.armed[side]=true;
      if (this.armed[side] && elbow[side]>148) {
        this.armed[side]=false;
        if (wrist.y>shoulderY-this.baseline.torso*0.55 && wrist.y<hipY && time-this.lastPunch[side]>.5) {
          punches.push(side===0?'left':'right'); this.lastPunch[side]=time;
        }
      }
    }
    return {valid:true, guard, crouch, punches, elbow, knee};
  }
}
