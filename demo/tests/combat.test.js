import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat} from '../public/game-core.js';

function advance(game,seconds){for(let t=0;t<seconds-1e-7;t+=.02)game.tick(Math.min(.02,seconds-t));}
function inRange(total=4){const g=new Combat(total);g.start();advance(g,2.2);return g;}

test('a swing out of range cannot hurt a distant enemy',()=>{
  const g=new Combat();g.start();assert.equal(g.punch('left'),false);assert.equal(g.enemyHp,40);
});
test('perfect guard grants one double punch; holding guard never refreshes its timing',()=>{
  const g=inRange();advance(g,.8);g.input(true,false);advance(g,.45);
  assert.equal(g.hp,100);assert.equal(g.perfects,1);assert.ok(g.bonusUntil>g.time);
  g.input(false,false);assert.ok(g.punch('left'));assert.equal(g.enemyHp,20);
  advance(g,.5);assert.ok(g.punch('right'));assert.equal(g.enemyHp,10);
  // Still holding a normal guard into the next attack cannot become a new perfect.
  g.input(true,false);advance(g,3.4);assert.equal(g.hp,95);assert.equal(g.perfects,1);
});
test('v2.0: crouching prevents punches but no longer dodges a yellow slash; a normal guard reduces damage',()=>{
  const g=inRange();g.input(false,true);assert.equal(g.punch('left'),false);
  advance(g,1.3);assert.equal(g.hp,90);assert.match(g.message,/cúi không né/);
  g.input(true,false);advance(g,3.2);assert.equal(g.hp,85);
});
test('pause freezes approach, combat clock, guard window and bonus duration',()=>{
  const g=inRange();advance(g,.8);g.input(true,false);advance(g,.45);
  const before={hp:g.hp,time:g.time,enemyClock:g.enemyClock,bonusUntil:g.bonusUntil};
  g.pause();advance(g,30);assert.deepEqual({hp:g.hp,time:g.time,enemyClock:g.enemyClock,bonusUntil:g.bonusUntil},before);
  g.resume();assert.equal(g.guard,false);assert.ok(g.time<g.bonusUntil);
});
test('dead enemy cannot hit or be counted twice; final kill wins; reset clears resources',()=>{
  const g=inRange(1);for(let i=0;i<4;i++){g.punch(i%2?'right':'left');advance(g,.5);}
  assert.equal(g.phase,'won');assert.equal(g.kills,1);assert.equal(g.enemyHp,0);
  const hp=g.hp;advance(g,30);g.punch('left');assert.equal(g.kills,1);assert.equal(g.hp,hp);
  g.reset();assert.equal(g.hp,100);assert.equal(g.kills,0);assert.equal(g.phase,'ready');assert.equal(g.bonusUntil,-1);
});
test('unprotected robot loses the round; attacks and spawn stop on loss',()=>{
  const g=inRange();advance(g,34);assert.equal(g.phase,'lost');assert.equal(g.hp,0);
  const time=g.time;advance(g,10);assert.equal(g.time,time);assert.equal(g.punch('left'),false);
});
test('only two alternating hits within the window stagger the current enemy',()=>{
  const g=inRange();
  for(const [hand,delay] of [['left',.5],['left',1.7],['right',.5]]){
    assert.ok(g.punch(hand));
    assert.equal(g.time<g.staggerUntil,false);
    advance(g,delay);
  }
  // Start a new enemy so the combo remains observable after the second hit.
  assert.ok(g.punch('right'));
  advance(g,3.4);
  assert.ok(g.punch('right'));
  assert.equal(g.time<g.staggerUntil,false);
  advance(g,.5);
  assert.ok(g.punch('left'));
  const enemyClock=g.enemyClock;
  assert.ok(g.time<g.staggerUntil);
  advance(g,.3);
  assert.equal(g.enemyClock,enemyClock);
  advance(g,.3);
  assert.ok(g.enemyClock>enemyClock);
});
test('dash evades a windup hit, then honors its cooldown',()=>{
  const g=inRange();
  advance(g,.96);
  assert.ok(g.dash('left'));
  assert.equal(g.dash('right'),false);
  assert.equal(g.punch('right'),false);
  advance(g,.35);
  assert.equal(g.hp,100);
  assert.match(g.message,/LƯỚT NÉ/);
  g.pause();
  assert.equal(g.dash('left'),false);
  advance(g,5);
  g.resume();
  assert.equal(g.dash('right'),false);
  advance(g,1.5);
  assert.ok(g.dash('right'));
});
test('pulse interrupts a windup and pushes without damage or consuming a charge on a miss',()=>{
  const g=new Combat();
  g.start();
  assert.equal(g.pulse(),false);
  assert.equal(g.pulseReadyAt,0);
  advance(g,3);
  assert.equal(g.enemyState,'windup');
  assert.ok(g.pulse());
  assert.equal(g.distance,4.5);
  assert.equal(g.enemyState,'approach');
  assert.equal(g.enemyHp,40);
  assert.equal(g.pulse(),false);
  advance(g,.5);
  assert.equal(g.hp,100);
  g.reset();
  assert.equal(g.pulseReadyAt,0);
  assert.equal(g.dashReadyAt,0);
});
test('stage 1 choice pauses after second enemy, records engineers or civilians, resumes for enemies 3-4, and resets on retry',()=>{
  const g=new Combat(4,{choiceAfterKill:2});
  g.start();
  // Kill enemy 1 and enemy 2.
  for(let enemy=0;enemy<2;enemy++){
    advance(g,2.3);
    for(let i=0;i<4;i++){assert.ok(g.punch(i%2?'right':'left'));advance(g,.5);}
    if(enemy===0)advance(g,1.2);
  }
  assert.equal(g.kills,2);
  advance(g,1.2);
  assert.equal(g.phase,'choice');
  const frozenTime=g.time;
  advance(g,10);
  assert.equal(g.time,frozenTime,'combat clock must freeze during story choice');
  assert.equal(g.punch('left'),false);
  assert.equal(g.choose('invalid'),false);
  assert.equal(g.choose('engineers'),true);
  assert.equal(g.choice,'engineers');
  assert.equal(g.phase,'playing');
  assert.equal(g.enemyHp,40);
  assert.equal(g.enemyState,'approach');
  // Kill enemy 3 and enemy 4 to win Stage 1.
  for(let enemy=2;enemy<4;enemy++){
    advance(g,2.3);
    for(let i=0;i<4;i++){assert.ok(g.punch(i%2?'right':'left'));advance(g,.5);}
    if(enemy===2)advance(g,1.2);
  }
  assert.equal(g.phase,'won');
  assert.equal(g.kills,4);
  assert.equal(g.choice,'engineers');
  // Retrying Stage 1 clears the choice cleanly.
  g.reset();
  assert.equal(g.choice,null);
  assert.equal(g.phase,'ready');
});
test('power punch deals 20, keeps the counter bonus, and only spends its cooldown when it lands',()=>{
  const g=new Combat();g.start();
  assert.equal(g.punch('left',{power:true}),false);
  assert.equal(g.powerReadyAt,0,'out of range keeps the charge');
  assert.match(g.message,/NGOÀI TẦM/);
  advance(g,2.2);advance(g,.8);g.input(true,false);advance(g,.45);g.input(false,false);
  assert.ok(g.time<g.bonusUntil);
  assert.ok(g.punch('right',{power:true}));
  assert.equal(g.enemyHp,20);assert.ok(g.time<g.bonusUntil,'power punch does not consume the counter');
  advance(g,.5);
  assert.equal(g.punch('left',{power:true}),false);
  assert.match(g.message,/ĐANG HỒI/);
  assert.ok(g.punch('left'));assert.equal(g.enemyHp,0,'the stored counter still doubles the next normal punch');
  g.reset();assert.equal(g.powerReadyAt,0);
});
test('camera punches alternate the robot fists so two quick hits make a combo',()=>{
  const g=inRange();
  assert.equal(g.nextHand(),'right');assert.ok(g.punch(g.nextHand()));
  assert.equal(g.nextHand(),'left');advance(g,.5);assert.ok(g.punch(g.nextHand()));
  assert.ok(g.time<g.staggerUntil);
});
test('a punch thrown too soon is buffered and lands as soon as the gap allows',()=>{
  const g=inRange();
  assert.ok(g.punch('right'));
  advance(g,.1);
  assert.equal(g.punch('left'),false);assert.equal(g.enemyHp,30);
  advance(g,.25);
  assert.equal(g.enemyHp,20,'buffered punch landed');assert.equal(g.lastHand,'left');
  advance(g,.1);assert.equal(g.punch('right'),false);
  g.pause();g.resume();advance(g,1);
  assert.equal(g.enemyHp,20,'pausing drops the buffered punch');
});
test('raising the guard drops a buffered punch so a perfect guard still counts',()=>{
  const g=inRange();
  assert.ok(g.punch('right'));
  advance(g,.1);
  assert.equal(g.punch('left'),false);assert.ok(g.queuedPunch,'second punch is waiting');
  g.input(true,false);
  const raisedAt=g.guardAt;
  assert.equal(g.queuedPunch,null);
  advance(g,.3);
  assert.equal(g.guardAt,raisedAt,'the guard timing survives');assert.equal(g.enemyHp,30,'no late punch');
  // Đấm trong lúc đang đỡ vẫn mất mốc đỡ hoàn hảo như trước.
  g.punch('left');assert.equal(g.guardAt,-100);
});
