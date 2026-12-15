import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heroFrame,foeFrame,trainingFrame} from '../public/characters.js';
import {prepare} from '../public/sprite-player.js';
import {GLOVES} from '../public/gloves.js';
const base=new URL('../public/assets/robot-2046/',import.meta.url);
const index=JSON.parse(readFileSync(new URL('characters.json',base),'utf8'));
const bank=Object.fromEntries(index.map(c=>[c.id,prepare(c,new URL(c.id+'/',base))]));
const hero=bank.ronaldo;
test('Bảng nhân vật đủ 202 ô, 68 chuỗi và đúng cỡ WebP',()=>{
  let count=0,clips=0;
  assert.equal(index.length,5);
  for(const c of index){
    const a=bank[c.id];
    for(const sheet of c.sheets){
      const webp=readFileSync(new URL(a.url(sheet.file)));
      assert.equal(webp.toString('ascii',8,12),'WEBP');
      const kind=webp.toString('ascii',12,16);
      const v=webp.readUInt32LE(21);
      const w=kind==='VP8L'?(v&16383)+1:webp.readUIntLE(24,3)+1;
      const h=kind==='VP8L'?((v>>>14)&16383)+1:webp.readUIntLE(27,3)+1;
      assert.deepEqual([w,h],[sheet.cols*sheet.tile,sheet.rows*sheet.tile]);
      assert.equal(sheet.keys.length,sheet.rows*sheet.cols);
      count+=sheet.keys.length;
    }
    for(const clip of c.clips){
      let t=0;
      for(const f of clip.frames){
        const found=a.sample(clip.key,t);
        assert.equal(found.sheet,f.sheet);assert.equal(found.pose,f.pose);
        t+=f.ms;
      }
      assert.equal(t,clip.duration);clips++;
    }
  }
  assert.deepEqual([count,clips],[202,68]);
});
test('Găng theo kho đồ, giữ nguyên cả khi né và ngã',()=>{
  for(const g of GLOVES)for(const pose of ['idle','walk','attack','guard','crouch','down']){
    const frame=heroFrame(hero,g.id,pose);
    assert.equal(frame.sheet,g.id==='tieu-chuan'?'base':'gang-'+g.id);
    assert.equal(frame.pose,pose);
  }
});
test('Ronaldo dùng chuỗi đi, lẻn, lướt, đấm nạp lực, sóng và cứu hộ',()=>{
  const pick=o=>heroFrame(hero,'tieu-chuan','idle',o).pose;
  assert.equal(pick({moving:true,walk:.18}),'walk-b');
  assert.equal(pick({moving:true,sneak:true}),'sneak-a');
  assert.equal(pick({dash:.5}),'dash');
  assert.equal(pick({power:true,attack:.03}),'uppercut');
  assert.equal(pick({pulse:.25}),'pulse');
  assert.equal(pick({rescue:.58}),'rescue');
  assert.equal(trainingFrame(hero,'dash',.4,'walk').pose,'dash');
});
test('Binh xung kích dùng đúng hình, giữ các loại địch khác',()=>{
  const foe=type=>foeFrame(bank,{e:{def:{},type},wind:true},{time:2});
  assert.equal(foe('xung-kich').pose,'windup');
  assert.equal(foe('chuan').sheet,'tact');
  for(const type of ['tuan','khien','sung','lien-hoan','nang'])assert.equal(foe(type),null);
});
test('Tướng Gác Cổng đổi giáp, quỵ, gọi viện binh và quá nhiệt',()=>{
  const view=e=>foeFrame(bank,{e:{def:{boss:true},...e}},{time:5}).pose;
  for(let plates=4;plates;plates--)assert.equal(view({plates}),'armor'+plates);
  assert.equal(view({state:'kneel'}),'kneel');
  assert.equal(view({mode:'bridge'}),'order');
  assert.equal(view({bossPhase:2,plates:0}),'exposed');
  assert.equal(view({bossPhase:3}),'rage');
  assert.equal(view({bossPhase:3,overheatUntil:6}),'overheat');
});
test('Di chuyển tự do trong trận vẫn giữ tư thế cúi, đỡ và đấm với mọi găng',()=>{
  for(const g of GLOVES)for(const pose of ['crouch','guard','attack']){
    const frame=heroFrame(hero,g.id,pose,{moving:true,walk:.18,attack:pose==='attack'?.15:1});
    assert.equal(frame.pose,pose);
  }
});
