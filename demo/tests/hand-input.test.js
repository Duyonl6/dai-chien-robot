import test from 'node:test';
import assert from 'node:assert/strict';
import {HandInput,classifyHand,pointDirection,directionLabel,LOWER_CROUCH_Y} from '../public/hand-input.js';
import {fixture} from './fixtures/hand.js';

const frame=(g,side)=>({landmarks:[fixture(g,side)]});
function stable(h,g,t,side){h.update(frame(g,side),t);return h.update(frame(g,side),t+.14);}
function ready(){const h=new HandInput();assert.ok(h.calibrate(frame('point')));return h;}

test('recognizes open, fist, V and point regardless of rotation or size',()=>{
  for(const g of ['open','fist','victory','point']){
    const lm=fixture(g);assert.equal(classifyHand(lm),g);
    const rotated=lm.map(p=>({x:.5-(p.y-.6)*.65*3/4,y:.5+(p.x-.7)*.65*4/3,z:0}));
    assert.equal(classifyHand(rotated),g);
  }
  // Relaxed 3-finger open hand maps cleanly to open guard (no hard 3-finger gesture).
  assert.equal(classifyHand(fixture('three')),'open');
});

test('one hand suffices; body landmarks and malformed or far-clipped hands are rejected',()=>{
  const h=ready();assert.equal(h.valid(frame('open')),true);
  for(const landmarks of [[],[fixture().slice(0,20)],[Array(33).fill({x:.5,y:.5,z:0})],[[...fixture().slice(0,20),{x:NaN,y:0,z:0}]],[[...fixture().slice(0,20),{x:1.1,y:0,z:0}]]])assert.equal(h.valid({landmarks}),false);
});

test('first/held fist cannot punch, neutral-to-fist punches once and can rearm',()=>{
  const h=ready();assert.deepEqual(stable(h,'fist',0).punches,[]);
  assert.deepEqual(h.update(frame('fist'),1).punches,[]);
  assert.equal(stable(h,'point',2).neutral,true);
  assert.deepEqual(stable(h,'fist',2.3).punches,['left']);
  assert.deepEqual(h.update(frame('fist'),3).punches,[]);
  stable(h,'point',3.1);assert.deepEqual(stable(h,'fist',3.4).punches,['left']);
});

test('fist flicker under 120 ms cannot fire; screen-right hand punches right',()=>{
  const h=ready();stable(h,'point',0,'right');h.update(frame('fist','right'),.3);
  assert.deepEqual(h.update(frame('fist','right'),.35).punches,[]);
  h.update(frame('point','right'),.4);stable(h,'point',.5,'right');
  assert.deepEqual(stable(h,'fist',.8,'right').punches,['right']);
});

test('tracking loss clears armed punches; drifting smoothly across center with one hand stays armed',()=>{
  const h=ready();stable(h,'point',0);h.update({landmarks:[]},.3);
  assert.deepEqual(stable(h,'fist',.5).punches,[]);
  // Opening/pointing on left then clenching slightly on right still fires cleanly for 1-hand play.
  stable(h,'open',1,'left');
  assert.deepEqual(stable(h,'fist',1.3,'right').punches,['right']);
});

test('guard and crouch activate immediately without 120ms lag; V or lowered hand overrides guard',()=>{
  const h=ready();
  // Single frame open palm triggers guard immediately.
  assert.equal(h.update(frame('open'),0).guard,true);
  // Single frame V overrides guard immediately.
  const both={landmarks:[fixture('open'),fixture('victory','right')]};
  const s=h.update(both,.1);assert.equal(s.crouch,true);assert.equal(s.guard,false);
  // Lowering hand into bottom crouch zone triggers crouch immediately without needing V.
  const lowered=fixture('open').map(p=>({...p,y:p.y+(LOWER_CROUCH_Y-.70)}));
  const lowState=h.update({landmarks:[lowered]},.2);
  assert.equal(lowState.crouch,true);assert.equal(lowState.guard,false);
  // Guard blocks simultaneous fist.
  stable(h,'point',1,'right');const attack={landmarks:[fixture('open'),fixture('fist','right')]};
  h.update(attack,1.3);const blocked=h.update(attack,1.44);assert.equal(blocked.guard,true);assert.deepEqual(blocked.punches,[]);
});

test('held open does not reopen perfect guard; changed gesture releases defense immediately',()=>{
  const h=ready();assert.equal(stable(h,'open',0).guard,true);
  assert.equal(h.update(frame('open'),1).guard,true);
  assert.equal(h.update(frame('point'),1.1).guard,false);
  h.clearGestures();assert.deepEqual(stable(h,'fist',2).punches,[]);
});

test('pointing finger extracts mirrored 360-degree movement direction and stops on open palm',()=>{
  const h=ready();
  function pointAt(rawDx,rawDy){
    const lm=fixture('point');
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

  assert.equal(stable(h,'open',.5).move,null);
});

test('natural pointing with loosely curled pinky and slight frame-edge margin still counts as valid point',()=>{
  const lm=fixture('point').map(p=>({...p,x:p.x-.61}));
  assert.equal(classifyHand(lm),'point');
  const loose=fixture('point');
  loose[19]={x:loose[18].x+.02,y:loose[18].y-.03,z:0};
  loose[20]={x:loose[18].x+.05,y:loose[18].y-.04,z:0};
  assert.equal(classifyHand(loose),'point');
});
