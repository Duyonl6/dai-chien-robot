import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {retargetPose} from '../public/robot-scene.js';
const data=JSON.parse(fs.readFileSync(new URL('./pose_sample_landmarks.json',import.meta.url)));

test('real pose sample drives both arms and legs with fixed robot proportions and planted floor',()=>{
  const p=retargetPose(data.world[0]);
  for(const[a,b,len]of [[11,13,.68],[13,15,.64],[12,14,.68],[14,16,.64],
    [23,25,.74],[25,27,.71],[24,26,.74],[26,28,.71]]){
    assert.ok(Math.abs(p[a].distanceTo(p[b])-len)<1e-6);
  }
  assert.ok(Math.abs(Math.min(p[27].y,p[28].y)-.17)<1e-6);
  assert.ok(p[15].distanceTo(p[16])>1);
  assert.ok(p[27].distanceTo(p[28])>.7);
});
test('changing the person scale does not stretch the robot bones',()=>{
  const scaled=data.world[0].map(p=>({...p,x:p.x*1.6,y:p.y*1.6,z:p.z*1.6}));
  const a=retargetPose(data.world[0]),b=retargetPose(scaled);
  for(const i of [11,12,13,14,15,16,23,24,25,26,27,28])assert.ok(a[i].distanceTo(b[i])<1e-6);
});
