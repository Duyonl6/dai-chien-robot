import test from 'node:test';
import assert from 'node:assert/strict';
import {DirectionKeys} from '../public/direction-keys.js';

test('Nhả WASD dừng ngay và không ảnh hưởng phím kỹ năng',()=>{
  const keys=new Set(['f']);
  const d=new DirectionKeys(keys);
  for(const key of ['w','a','s','d']){
    d.press(key,false,0);
    assert(keys.has(key));
    d.release(key,55);
    assert.deepEqual([...keys],['f']);
  }
});

test('Lỡ mất keyup khi chạm phím hoặc khi đang giữ lâu',()=>{
  const keys=new Set(), d=new DirectionKeys(keys);
  d.press('a',false,0);
  assert(!d.expire(700));
  assert(d.expire(740));
  assert(!keys.size);
  d.press('a',false,1000);
  for(let t=1400;t<=3400;t+=80){
    assert(!d.expire(t));
    d.press('a',true,t);
    assert(keys.has('a'));
  }
  assert(!d.expire(3619));
  assert(d.expire(3620));
  assert(!keys.size);
});

test('Đi chéo khi hệ điều hành chỉ lặp phím thứ hai',()=>{
  const keys=new Set(), d=new DirectionKeys(keys);
  d.press('w',false,0);
  d.press('a',false,50);
  for(let t=400;t<1800;t+=100){
    d.press('a',true,t);
    assert(!d.expire(t+90));
    assert.deepEqual([...keys],['w','a']);
  }
  d.release('a',1800);
  assert.deepEqual([...keys],['w']);
  d.release('w',1840);
  assert(!keys.size);
});

test('Đổi hướng ngay cả khi hướng cũ chưa báo nhả và còn sự kiện lặp',()=>{
  const keys=new Set(), d=new DirectionKeys(keys);
  d.press('a',false,0);
  d.press('arrowleft',false,20);
  d.press('d',false,80);
  d.press('a',true,85);
  d.release('arrowleft',90);
  assert.deepEqual([...keys],['d']);
  d.release('d',100);
  assert(!keys.size);
});

test('Dừng chủ động chặn lặp phím cũ đến lần nhấn mới',()=>{
  const keys=new Set([' ']), d=new DirectionKeys(keys);
  d.press('w',false,0);
  d.clear();
  d.press('w',true,300);
  assert.deepEqual([...keys],[' ']);
  d.press('w',false,500);
  assert(keys.has('w'));
});
