import test from 'node:test';
import assert from 'node:assert/strict';
import {PoseInput,angle} from '../public/pose-input.js';

function fixture(){
  const lm=Array.from({length:33},()=>({x:.5,y:.5,z:0,visibility:.99}));
  const w=Array.from({length:33},()=>({x:0,y:0,z:0,visibility:.99}));
  lm[0].y=.12;
  for(let s=0;s<2;s++){
    const sign=s===0?1:-1;
    lm[11+s]={...lm[11+s],x:.5+sign*.12,y:.3};lm[23+s].y=.58;
    lm[15+s].y=.55;lm[27+s].y=.95;
    w[11+s]={x:sign*.3,y:-.5,z:0};w[13+s]={x:sign*.4,y:-.25,z:.1};
    w[15+s]={x:sign*.4,y:0,z:.2};w[23+s]={x:sign*.2,y:0,z:0};
    w[25+s]={x:sign*.2,y:.4,z:0};w[27+s]={x:sign*.2,y:.8,z:0};
  }
  return {lm,w};
}
test('full body must be visible before calibration; missing leg never creates an action',()=>{
  const {lm,w}=fixture(),p=new PoseInput();assert.ok(p.calibrate(lm,w));
  lm[27].visibility=.1;assert.equal(p.valid(lm),false);assert.deepEqual(p.update(lm,w,1).punches,[]);
  assert.equal(p.calibrate(lm,w),false);
});
test('a bent-to-extended arm produces one punch, never repeats while held',()=>{
  const {lm,w}=fixture(),p=new PoseInput();p.calibrate(lm,w);
  lm[15].y=.4;
  w[13]={x:.4,y:-.35,z:.1};w[15]={x:.3,y:-.5,z:.2};
  assert.ok(angle(w[11],w[13],w[15])<108);
  p.update(lm,w,1);
  w[15]={x:.5,y:-.2,z:.2};assert.ok(angle(w[11],w[13],w[15])>148);
  assert.deepEqual(p.update(lm,w,1.2).punches,['left']);
  assert.deepEqual(p.update(lm,w,1.8).punches,[]);
});
test('tracking loss clears a loaded punch and cannot fire it on reappearance',()=>{
  const {lm,w}=fixture(),p=new PoseInput();p.calibrate(lm,w);
  lm[15].y=.4;w[13]={x:.4,y:-.35,z:.1};w[15]={x:.3,y:-.5,z:.2};p.update(lm,w,1);
  const hidden=structuredClone(lm);hidden[15].visibility=0;p.update(hidden,w,1.1);
  w[15]={x:.5,y:-.2,z:.2};assert.deepEqual(p.update(lm,w,1.2).punches,[]);
});
test('folded hands form guard, while crouch needs hip lowering and bent knees',()=>{
  const {lm,w}=fixture(),p=new PoseInput();p.calibrate(lm,w);
  for(let s=0;s<2;s++){
    const sign=s===0?1:-1;
    lm[15+s].y=.35;lm[15+s].x=.5+sign*.06;
    w[13+s]={x:sign*.4,y:-.25,z:.1};w[15+s]={x:sign*.1,y:-.45,z:.2};
  }
  let result=p.update(lm,w,1);assert.equal(result.guard,true);assert.equal(result.crouch,false);
  for(let s=0;s<2;s++){
    const sign=s===0?1:-1;lm[23+s].y=.7;
    w[25+s]={x:sign*.2,y:.2,z:.35};w[27+s]={x:sign*.2,y:.4,z:0};
  }
  result=p.update(lm,w,2);assert.equal(result.crouch,true);assert.equal(result.guard,false);
  assert.deepEqual(result.punches,[]);
});
