import test from 'node:test';
import assert from 'node:assert/strict';
import {DirectionKeys,moveStraight} from '../public/direction-keys.js';
import {Combat} from '../public/game-core.js';
import {Stage1Road, MAX_ACTIVE_ENEMIES} from '../public/stage1-road.js';
import {Stage1Run} from '../public/stage1-run.js';
import {RoadProgress,RetryBag} from '../public/road-progress.js';
import {SAVE_KEY, Progress} from '../public/progress.js';
import {CityMap,project} from '../public/city-map.js';

function controls(){
  const keys=new Set();
  return {keys,dir:new DirectionKeys(keys,{guardDrift:true})};
}
test('R4 nhả phím phụ vẫn đi tiếp qua nhiều khung hình trước khi W lặp',()=>{
  const {dir,keys}=controls();
  dir.press('w',false,0);dir.press('d',false,45);dir.release('d',130);
  for(const t of [140,204,354,440]){
    dir.expire(t);
    assert.deepEqual([...keys],['w']);
  }
  dir.press('w',true,450);dir.expire(555);assert(keys.has('w'));
  dir.release('w',560);dir.press('w',true,565);
  assert.equal(keys.size,0);
});
test('R4 mất nhả A, chỉ lặp S hoặc W không làm trôi về góc',()=>{
  for(const k of ['w','s']){
    const {dir,keys}=controls();
    dir.press('a',false,0);dir.press(k,false,42);
    for(let t=260;t<2100;t+=75){
      dir.press(k,true,t);dir.expire(t+10);assert.deepEqual([...keys],[k]);
    }
    dir.release(k,2110);dir.expire(2126);assert(!keys.size);
  }
});
test('R4 hai phím có nhịp lặp độc lập giữ được đường chéo',()=>{
  const {dir,keys}=controls();
  dir.press('s',false,0);dir.press('d',false,115);
  for(let t=130;t<1900;t+=60){
    dir.press('s',true,t);dir.press('d',true,t+20);dir.expire(t+40);
    assert.deepEqual([...keys],['s','d']);
  }
  dir.clear();dir.press('s',true,1960);assert(!keys.size);
});
test('R4 nhấn riêng một hướng không trượt xa dọc tường',()=>{
  const city=new CityMap({headless:true});
  city.player={x:17,y:37};
  city.blocked=x=>x!==17;
  const first=project(17,37);
  for(let i=0;i<180;i++)moveStraight(city,1/60,-1,0,1);
  assert(Math.abs(project(city.player.x,city.player.y).y-first.y)<24);
});
const storage=()=>{
  const map=new Map();
  return {getItem:key=>map.get(key),setItem:(k,v)=>map.set(k,v)};
};
test('R4 giữ chính xác tiến độ dọc đường sau thay đổi cài đặt, Q và nạp lại',()=>{
  const store=storage(), p=new RoadProgress(store), r=new Stage1Run(), road=new Stage1Road();
  road.reset(r.cardSeed);road.squads[0].cleared=true;
  road.stageStats['chot-1']={hpLost:50,perfects:2};
  r.cores=3;r.hp=50;r.useOutside(r.quick);
  p.saveStage1(r,road);
  p.setSetting('guardDrift',false);p.setSetting('music',.2);
  const p2=new RoadProgress(store),r2=new Stage1Run(),road2=new Stage1Road();
  p2.restoreStage1(r2);road2.reset(r2.cardSeed,r2.cleared,p2.data.stage1.road);
  assert.equal(p2.settings.guardDrift,false);
  assert.equal(r2.quickCount(),0);assert.equal(r2.hp,80);assert.equal(r2.cores,3);
  assert.equal(road2.squads[0].cleared,true);assert.equal(road2.stageKills('chot-1'),1);
  assert.deepEqual(road2.remainingWave(r2,r2.current),['khien','lien-hoan']);
  assert.deepEqual(road2.stageStats['chot-1'],{hpLost:50,perfects:2});
  p2.clearStage1();assert.equal(JSON.parse(store.getItem(SAVE_KEY)).stage1,null);
});
test('R4 đọc bản lưu trước R4 và bỏ dữ liệu nhóm của ván khác',()=>{
  const store=storage(),old=new Progress(store),r=new Stage1Run();
  r.hp=76;r.cores=20;old.saveStage1(r);
  const p=new RoadProgress(store),r2=new Stage1Run(),road=new Stage1Road();
  p.restoreStage1(r2);
  assert.equal(p.settings.guardDrift,true);assert.equal(r2.cores,20);assert.equal(r2.hp,76);
  road.reset(r2.cardSeed,[],{encounter:'chot-1',seed:r2.cardSeed+1,cleared:['chot-1-duong-1']});
  assert.equal(road.stageKills('chot-1'),0);
});
test('R4 đánh lại trả đúng đồ lúc vào trận, không nhân bản khi thua liên tiếp',()=>{
  const r=new Stage1Run(),retry=new RetryBag(),g=new Combat(1);
  r.enter(g);retry.capture(r);
  for(let i=0;i<3;i++){
    g.hp=50;assert(r.useQuick(g));assert.equal(r.quickCount(),0);
    retry.restore(r);r.retry(g);assert.equal(r.quickCount(),1);
  }
  g.hp=50;r.useQuick(g);retry.capture(r);retry.restore(r);assert.equal(r.quickCount(),0);
});
test('R4 cấu hình Màn 1 chỉ ghép một cận chiến và một đánh xa, không lặp lại cụm đã tham gia',()=>{
  const r=new Stage1Run(),road=new Stage1Road({mixedPairsOnly:true}),g=new Combat(1);
  road.reset(r.cardSeed);road.enterSquad(r,g,road.squads[0]);
  assert.equal(MAX_ACTIVE_ENEMIES,2);
  assert.equal(road.joinSquad(g,road.squads[1]).length,0);
  const next={...road.squads[1],group:['sung']};
  assert.equal(road.joinSquad(g,next).length,1);
  assert.equal(road.joinSquad(g,next).length,0);
  assert.equal(g.alive().length,2);
  assert.equal(road.joinSquad(g,{...next,id:'abc'}).length,0);
});
test('R4 giữ D đi qua mép xe hỏng trên đường tới chốt dù thời gian khung hình thay đổi',()=>{
  for(const fps of [18,30,45,60,90]){
    const city=new CityMap({headless:true});
    city.player={x:15,y:37};
    for(let i=0;i<Math.ceil(fps*.58);i++)moveStraight(city,1/fps,1,0,1);
    assert(city.player.x>16 && city.player.y<35,'fps '+fps+JSON.stringify(city.player));
  }
});
