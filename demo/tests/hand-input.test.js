import test from 'node:test';
import assert from 'node:assert/strict';
import {HandInput,classifyHand,pointDirection,directionLabel,CHARGE_HOLD,gripOf} from '../public/hand-input.js';
import {fixture} from './fixtures/hand.js';

// fixture(g,'left') sits in the player's left half of the mirrored preview, fixture(g,'right') in the right half.
const frame=(g,side='right')=>({landmarks:[fixture(g,side)]});
const both=(left,right)=>({landmarks:[typeof left==='string'?fixture(left,'left'):left,typeof right==='string'?fixture(right,'right'):right]});
function stable(h,data,t){h.update(data,t);return h.update(data,t+.14);}
function ready(){const h=new HandInput();assert.ok(h.calibrate(frame('point')));return h;}
function pointAt(rawDx,rawDy,side='left'){
  const lm=fixture('point',side);
  const base=lm[5];
  lm[6]={x:base.x+rawDx*.35,y:base.y+rawDy*.35,z:0};
  lm[7]={x:base.x+rawDx*.68,y:base.y+rawDy*.68,z:0};
  lm[8]={x:base.x+rawDx,y:base.y+rawDy,z:0};
  lm[0]={x:base.x-rawDx*.55,y:base.y-rawDy*.55,z:0};
  for(let f=1;f<4;f++){
    const b=5+f*4;
    lm[b]={x:base.x,y:base.y+f*.03,z:0};
    lm[b+1]={x:base.x+rawDx*.15,y:base.y+f*.03+.02,z:0};
    lm[b+2]={x:lm[0].x+.02,y:lm[0].y+f*.02,z:0};
    lm[b+3]={x:lm[0].x,y:lm[0].y+f*.02,z:0};
  }
  return lm;
}

test('recognizes open, fist, V, point and three regardless of rotation or size',()=>{
  for(const g of ['open','fist','victory','point','three']){
    const lm=fixture(g);assert.equal(classifyHand(lm),g);
    const rotated=lm.map(p=>({x:.5-(p.y-.6)*.65*3/4,y:.5+(p.x-.7)*.65*4/3,z:0}));
    assert.equal(classifyHand(rotated),g);
  }
  // A relaxed, half-bent pinky keeps an open palm as guard instead of firing the shockwave.
  const relaxed=fixture('open');
  relaxed[19]={x:relaxed[18].x+.02,y:relaxed[18].y-.03,z:0};
  relaxed[20]={x:relaxed[18].x+.05,y:relaxed[18].y-.04,z:0};
  assert.equal(classifyHand(relaxed),'open');
});

test('one hand suffices; body landmarks and malformed or far-clipped hands are rejected',()=>{
  const h=ready();assert.equal(h.valid(frame('open')),true);
  for(const landmarks of [[],[fixture().slice(0,20)],[Array(33).fill({x:.5,y:.5,z:0})],[[...fixture().slice(0,20),{x:NaN,y:0,z:0}]],[[...fixture().slice(0,20),{x:1.1,y:0,z:0}]]])assert.equal(h.valid({landmarks}),false);
});

test('right fist punches once per clench and rearms on open or point; a left fist never punches',()=>{
  const h=ready();
  assert.equal(stable(h,frame('fist'),0).punch,false,'a fist held from the start is not armed');
  assert.equal(h.update(frame('fist'),1).punch,false);
  assert.equal(stable(h,frame('point'),2).neutral,true);
  assert.equal(h.update(frame('fist'),2.3).punch,true);
  assert.equal(h.update(frame('fist'),3).punch,false,'holding the fist does not repeat');
  stable(h,frame('open'),3.1);assert.equal(h.update(frame('fist'),3.4).punch,true);
  stable(h,frame('point','left'),4);assert.equal(stable(h,frame('fist','left'),4.3).punch,false);
});

test('fist fires on its first frame but a one-frame flicker cannot fire twice',()=>{
  const h=ready();stable(h,frame('point'),0);
  assert.equal(h.update(frame('fist'),.3).punch,true);
  // A one-frame misread back to fist cannot punch again: point must hold ~70 ms to re-arm.
  h.update(frame('point'),.35);
  assert.equal(h.update(frame('fist'),.38).punch,false);
  stable(h,frame('point'),.9);
  assert.equal(h.update(frame('fist'),1.2).punch,true);
});

test('holding the right fist charges, and opening it after the hold fires one power punch',()=>{
  const h=ready();stable(h,frame('point'),0);
  assert.equal(h.update(frame('fist'),.3).punch,true);
  const half=h.update(frame('fist'),.3+CHARGE_HOLD/2);
  assert.ok(half.charge>.4&&half.charge<.6);
  const full=h.update(frame('fist'),.3+CHARGE_HOLD+.05);
  assert.equal(full.charge,1);assert.match(full.label,/NẠP ĐẦY/);
  const released=h.update(frame('open'),2);
  assert.equal(released.power,true);assert.equal(released.guard,true);assert.equal(released.punch,false);
  assert.equal(h.update(frame('open'),2.1).power,false,'one power punch per release');
  // A short hold only gives the normal punch.
  assert.equal(h.update(frame('fist'),3).punch,true);
  assert.equal(h.update(frame('open'),3.5).power,false);
});

test('right three fingers fire the shockwave once per gesture',()=>{
  const h=ready();stable(h,frame('point'),0);
  assert.equal(stable(h,frame('three'),.3).pulse,true);
  assert.equal(h.update(frame('three'),1).pulse,false);
  stable(h,frame('point'),1.2);
  assert.equal(stable(h,frame('three'),1.5).pulse,true);
  // The left hand cannot fire it.
  stable(h,frame('point','left'),2);assert.equal(stable(h,frame('three','left'),2.3).pulse,false);
});

test('left index pointed sideways dashes once in the mirrored direction; pointing up rearms it',()=>{
  const h=ready();
  const up=pointAt(0,-.18),screenRight=pointAt(-.18,0),screenLeft=pointAt(.18,0);
  stable(h,{landmarks:[up]},0);
  assert.equal(stable(h,{landmarks:[screenRight]},.3).dash,'right');
  assert.equal(h.update({landmarks:[screenRight]},.8).dash,null,'held direction does not repeat');
  assert.equal(h.update({landmarks:[up]},1).dash,null);
  assert.equal(h.update({landmarks:[screenLeft]},1.1).dash,'left');
  // The right index finger never dashes.
  const h2=ready();stable(h2,{landmarks:[pointAt(0,-.18,'right')]},0);
  assert.equal(stable(h2,{landmarks:[pointAt(-.18,0,'right')]},.3).dash,null);
});

test('guard from either open hand, crouch only from the left V; a left guard does not block right punches',()=>{
  const h=ready();
  assert.equal(h.update(frame('open','left'),0).guard,true,'left open guards instantly');
  assert.equal(h.update(frame('open','right'),.05).guard,true,'right open guards too');
  const s=h.update(both('victory','open'),.1);assert.equal(s.crouch,true);assert.equal(s.guard,false);
  // A resting hand low in the frame no longer crouches.
  const low=fixture('open','left').map(p=>({...p,y:p.y+.08}));
  assert.equal(h.update({landmarks:[low]},.2).crouch,false);
  stable(h,both('open','point'),1);
  const attack=h.update(both('open','fist'),1.3);assert.equal(attack.guard,true);assert.equal(attack.punch,true);
  stable(h,both('victory','point'),2);
  assert.equal(h.update(both('victory','fist'),2.3).punch,false,'crouching blocks punches');
});

test('two hands near the centre are told apart by order, and a lone hand keeps its recent role',()=>{
  const h=ready();
  const shift=(lm,dx)=>lm.map(p=>({...p,x:p.x+dx}));
  // Both wrists in the raw right half (screen left) like the real sample: x .47 and .39.
  const leftHand=shift(fixture('open','left'),-.23),rightHand=shift(fixture('point','left'),-.31);
  const s=stable(h,{landmarks:[rightHand,leftHand]},0);
  assert.deepEqual(s.sides,['right','left']);
  assert.equal(s.hands.left,'open');assert.equal(s.hands.right,'point');
  // Right hand alone, still on the screen-left side: it stays the right hand and can punch.
  stable(h,{landmarks:[rightHand]},.1);
  const fist=shift(fixture('fist','left'),-.31);
  const punch=h.update({landmarks:[fist]},.3);
  assert.equal(punch.sides[0],'right');assert.equal(punch.punch,true);
});

test('a half-open relaxed right hand re-arms the next punch',()=>{
  const h=ready();
  // Middle finger up, index bent: matches no gesture, like a loose half-open hand.
  const relaxed=fixture('victory','right');relaxed[7]={...relaxed[7],y:relaxed[5].y+.02};relaxed[8]={...relaxed[8],y:relaxed[5].y+.08};
  stable(h,frame('fist'),0);
  assert.equal(stable(h,{landmarks:[relaxed]},.5).hands.right,'unknown');
  assert.equal(h.update(frame('fist'),.8).punch,true,'fist fires on its first frame');
});

test('tracking loss clears armed punches and a held charge',()=>{
  const h=ready();stable(h,frame('point'),0);h.update({landmarks:[]},.3);
  assert.equal(stable(h,frame('fist'),.5).punch,false);
  stable(h,frame('point'),1);stable(h,frame('fist'),1.3);
  h.update({landmarks:[]},2.6);
  assert.equal(h.update(frame('open'),2.7).power,false);
});

test('held open does not reopen perfect guard; changed gesture releases defense immediately',()=>{
  const h=ready();assert.equal(stable(h,frame('open'),0).guard,true);
  assert.equal(h.update(frame('open'),1).guard,true);
  assert.equal(h.update(frame('point'),1.1).guard,false);
  h.clearGestures();assert.equal(stable(h,frame('fist'),2).punch,false);
});

test('only the left index finger steers, in the mirrored 360-degree direction',()=>{
  const h=ready();
  const rightLm=pointAt(-.18,0);
  assert.equal(classifyHand(rightLm),'point');
  const dirRight=pointDirection(rightLm);
  assert.ok(dirRight&&dirRight.x>.95&&Math.abs(dirRight.y)<.1);
  assert.match(directionLabel(dirRight),/PHẢI/);
  const dirLeft=pointDirection(pointAt(.18,0));
  assert.ok(dirLeft&&dirLeft.x<-.95);
  assert.match(directionLabel(dirLeft),/TRÁI/);

  const state=h.update({landmarks:[pointAt(-.14,.14)]},.2);
  assert.ok(state.move&&state.move.x>.6&&state.move.y>.6);
  assert.match(state.moveLabel,/XUỐNG PHẢI/);
  assert.equal(stable(h,frame('open','left'),.5).move,null);
  assert.equal(stable(h,{landmarks:[pointAt(-.14,.14,'right')]},1).move,null);
});

test('natural pointing with loosely curled pinky and slight frame-edge margin still counts as valid point',()=>{
  const lm=fixture('point').map(p=>({...p,x:p.x-.61}));
  assert.equal(classifyHand(lm),'point');
  const loose=fixture('point');
  loose[19]={x:loose[18].x+.02,y:loose[18].y-.03,z:0};
  loose[20]={x:loose[18].x+.05,y:loose[18].y-.04,z:0};
  assert.equal(classifyHand(loose),'point');
});

// Tay phải giữa xòe (t=0) và nắm (t=1): dáng gần giống tay thật khi đấm nhanh không mở hết.
const between=t=>{const o=fixture('open','right'),f=fixture('fist','right');return o.map((p,i)=>({x:p.x+(f[i].x-p.x)*t,y:p.y+(f[i].y-p.y)*t,z:0}));};

test('grip reads 0 for an open hand and 1 for a fist, in between for a half-closed hand',()=>{
  assert.equal(gripOf(fixture('open','right')),0);
  assert.equal(gripOf(fixture('fist','right')),1);
  const half=gripOf(between(.5));assert.ok(half>.3&&half<.8,String(half));
  assert.equal(gripOf(fixture('point','right')),0,'one straight finger counts as open');
});

test('quick punches only need the hand to half-open between clenches',()=>{
  const h=ready();stable(h,frame('open'),0);
  let punches=0,t=.2;
  // 6 cú, mỗi cú 0,32 s: mở hờ (vẫn bị nhận là NẮM) → nắm hẳn → giữ, camera 25 khung/giây.
  for(let n=0;n<6;n++)for(const c of [.4,.4,.45,.8,1,1,1,1]){if(h.update({landmarks:[between(c)]},t).punch)punches++;t+=.04;}
  assert.equal(punches,6);
});

test('a resting half-closed hand that flickers to fist never punches by itself',()=>{
  const h=ready();stable(h,frame('open'),0);
  let punches=0;
  for(let k=0;k<120;k++)if(h.update({landmarks:[between(k%3?.38:.42)]},.2+k*.04).punch)punches++;
  assert.equal(punches,0);
});

test('one noisy frame cannot re-arm a held fist',()=>{
  const h=ready();stable(h,frame('open'),0);
  assert.equal(h.update(frame('fist'),.2).punch,true);
  h.update({landmarks:[between(.2)]},.24);
  assert.equal(h.update(frame('fist'),.28).punch,false);
  h.update({landmarks:[between(.2)]},.6);h.update({landmarks:[between(.2)]},.64);
  assert.equal(h.update(frame('fist'),.68).punch,true,'two open frames re-arm');
});
