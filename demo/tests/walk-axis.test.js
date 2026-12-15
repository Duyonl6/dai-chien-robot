import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap,project} from '../public/city-map.js';
import {DirectionKeys,moveStraight,movementKey} from '../public/direction-keys.js';

for(const [key,h,v] of [['W',0,-1],['S',0,1],['A',-1,0]]){
  test(key+' đi đúng trục màn hình từ điểm xuất phát, không trượt sang trục khác',()=>{
    const city=new CityMap();
    const start=project(city.player.x,city.player.y);
    for(let i=0;i<125;i++){
      moveStraight(city,1/60,h,v,1);
      const p=project(city.player.x,city.player.y);
      assert(Math.abs(h?p.y-start.y:p.x-start.x)<1e-6);
      assert((p.x-start.x)*h+(p.y-start.y)*v>0);
    }
  });
}

test('Nhả S hoặc W không kích hoạt lại A nếu bị mất nhả A',()=>{
  for(const k of ['s','w']){
    const keys=new Set(), d=new DirectionKeys(keys);
    d.press('a',false,0);
    d.press(k,false,40);
    d.press(k,true,270);
    d.release(k);
    d.expire(271);
    assert(!keys.size);
    d.press(k,false,300);
    assert.deepEqual([...keys],[k]);
  }
});

test('Nhấn riêng W hoặc S sau tín hiệu A cũ loại bỏ ngay hướng trái',()=>{
  for(const k of ['s','w']){
    const keys=new Set(), d=new DirectionKeys(keys);
    d.press('a',false,0);
    d.press(k,false,150);
    assert.deepEqual([...keys],[k]);
  }
});

test('Mã KeyA kèm ký tự hướng khác không được hiểu là đi trái',()=>{
  for(const [key,expected] of [['ư','w'],['W','w'],['s','s'],['S','s'],['đ','d'],['á','unidentified'],['a',null]]){
    assert.equal(movementKey({code:'KeyA',key}),expected);
  }
});
