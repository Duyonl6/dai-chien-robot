import test from 'node:test';
import assert from 'node:assert/strict';
import {DirectionKeys} from '../public/direction-keys.js';

function setup(){
  const keys=new Set(['f']);
  const dir=new DirectionKeys(keys,{guardDrift:true});
  const expect=(time,...want)=>{
    dir.expire(time);
    assert.deepEqual([...dir.keyboard.keys()].sort(),[...want].sort(),'hướng ở '+time);
    assert.deepEqual([...keys].sort(),['f',...want].sort(),'phím ở '+time);
  };
  return {dir,expect};
}

test('R5 nhả hướng phụ hai phía ngưỡng 220ms, kể cả khi W đã lặp trước đó',()=>{
  for(const main of 'wasd'){
    for(const other of ('ws'.includes(main)?'ad':'ws')){
      for(const repeated of [false,true]){
        for(const hold of [80,174,175,176,210,220,240,320,420]){
          const {dir,expect}=setup();
          dir.press(main,false,0);
          if(repeated)dir.press(main,true,300);
          const start=repeated?300:0;
          dir.press(other,false,start+45);
          for(let t=50;t<hold+45;t+=10)dir.expire(start+t);
          const up=start+45+hold;
          dir.release(other,up);
          for(const after of [0,16,70,145,202])expect(up+after,main);
          dir.release(main,up+205);expect(up+220);
        }
      }
    }
  }
});

test('R5 không phục hồi phím đã nhả hoặc đã bị hủy trong lúc chuyển hướng',()=>{
  for(const abort of ['up','clear','opposite','extra']){
    const {dir,expect}=setup();
    dir.press('w',false,0);dir.press('d',false,45);expect(270,'d');
    if(abort==='up')dir.release('w',280);
    if(abort==='clear')dir.clear();
    if(abort==='opposite'){dir.press('s',false,280);dir.release('s',300)}
    if(abort==='extra'){dir.press('a',false,280);dir.release('a',300)}
    dir.release('d',365);expect(380);expect(550);
    if(abort==='clear'||abort==='up'){dir.press('w',true,565);expect(566)}
  }
});

test('R5 không để phím mất nhả ăn theo nhịp S/W hoặc tự hồi sau khi nhả hết',()=>{
  for(const k of 'sw'){
    for(const end of [310,550,1290]){
      const {dir,expect}=setup();
      dir.press('a',false,0);dir.press(k,false,42);expect(260,k);
      for(let t=265;t<end;t+=40){dir.press(k,true,t);expect(t+1,k)}
      dir.release(k,end);expect(end);expect(end+200);expect(end+800);
    }
  }
});
test('R5 không kéo dài vô hạn khi mất cả hai keyup hoặc nhả muộn',()=>{
  for(const silent of [false,true]){
    const {dir,expect}=setup();
    dir.press('w',false,0);dir.press('d',false,45);expect(275,'d');
    if(!silent)dir.release('d',365);
    expect(800);dir.release('d',805);expect(820);
  }
});
test('R5 nhấn A rồi S rồi W không khôi phục A, kể cả trước khung vẽ kế',()=>{
  for(const gap of [20,70,185,290]){
    const {dir,expect}=setup();
    dir.press('a',false,0);dir.press('s',false,42);
    dir.press('w',false,42+gap);dir.release('s',45+gap);
    expect(50+gap,'w');dir.release('w',100+gap);expect(101+gap);expect(900);
  }
});
test('R5 sau khi vừa lấy lại hướng chính, nhả thật hoặc hết hạn phải dừng',()=>{
  for(const release of [false,true]){
    const {dir,expect}=setup();
    dir.press('w',false,0);dir.press('d',false,45);expect(270,'d');
    dir.release('d',365);expect(380,'w');
    if(release){dir.release('w',410);expect(411)}
    expect(741);expect(1100);
  }
});
test('R5 giữ chéo lâu khi hai phím đều lặp, nhả từng phím theo cả hai thứ tự',()=>{
  for(const [up,held] of [['d','w'],['w','d']]){
    const {dir,expect}=setup();
    dir.press('w',false,0);dir.press('d',false,50);
    for(let t=100;t<=2000;t+=50){
      dir.press('w',true,t);dir.press('d',true,t+15);expect(t+23,'w','d');
    }
    dir.release(up,2040);expect(2041,held);expect(2130,held);
    dir.press(held,true,2140);expect(2210,held);dir.release(held,2211);expect(2230);
  }
});
test('R5 im tín hiệu quá 220 ms trước khi đổi hướng vẫn nhận được W lặp sau khi nhả D',()=>{
  const {dir,expect}=setup();
  dir.press('w',false,0);expect(280,'w');
  dir.press('d',false,300);expect(310,'d');
  dir.release('d',390);dir.press('w',true,435);expect(470,'w');
  dir.release('w',490);dir.press('w',true,515);expect(520);
});
test('R5 nhịp lặp của hướng đang đi vẫn có hiệu lực sau khi đổi trái sang phải',()=>{
  const {dir,expect}=setup();
  dir.press('w',false,0);dir.press('a',false,40);dir.press('w',true,125);
  dir.press('d',false,145);dir.release('a',150);expect(165,'w','d');
  dir.release('d',195);expect(215,'w');dir.release('w',240);expect(260);
});
test('R5 nhận W lặp khi W từng bị tạm ẩn, không xóa W cùng phím D',()=>{
  const {dir,expect}=setup();
  dir.press('w',false,0);dir.press('d',false,45);expect(270,'d');
  dir.press('d',true,290);dir.press('w',true,310);expect(320,'w','d');
  dir.press('d',true,350);dir.release('d',470);expect(550,'w');
  dir.release('w',610);expect(630);
});
test('R5 nhịp lặp lạc sau dừng, sau đổi hướng ngược hoặc trước lần nhấn đầu bị bỏ qua',()=>{
  for(const action of ['none','reset','opposite']){
    const {dir,expect}=setup();
    if(action!=='none'){
      dir.press('a',false,0);dir.press('s',false,50);expect(280,'s');
      if(action==='reset')dir.clear();
      else{dir.press('d',false,295);dir.release('s',310)}
    }
    dir.press('a',true,320);
    if(action==='opposite')expect(330,'d');else expect(330);
  }
});
