// node tests/8867-r4.playwright.cjs với Playwright. Hồ sơ riêng, không dùng dữ liệu người chơi.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:8867/?v=2046-r4';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const p=await browser.newPage({viewport:{width:1280,height:797}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(9500);
 const click=s=>p.click(s), key=k=>p.keyboard.press(k), wait=t=>p.waitForTimeout(t);
 const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k),until=f=>p.waitForFunction(f);
 const shot=name=>process.env.DCR_SHOTS?p.screenshot({path:process.env.DCR_SHOTS+'/'+name+'.png'}):null;
 const menu=async()=>{await p.goto(url);await p.waitForSelector('.can-start');await key('Enter');await p.waitForSelector('[data-menu=new]');};
 const start=async(id='new')=>{await click('[data-menu='+id+']');await click('#keyboardStart');await until(()=>__demo.snapshot().exploring);await wait(280)};
 const state=()=>p.evaluate(()=>{
   const s=__demo.snapshot();
   return {world:s.world,walk:__demo.walk(),kills:s.run.kills,hp:s.hp,cores:__demo.station().cores,
     items:__demo.inventory().quickCount,screen:__demo.training().screen,
     inv:!document.getElementById('invPanel').classList.contains('hidden'),cards:!document.getElementById('cardPick').classList.contains('hidden'),
     save:__demo.progress().stage1,first:__demo.road().squads[0]?.cleared};
 });
 try{
  let failures=0;
  await p.route('**/robot-2046/ronaldo/atlas/gang-tesla.webp*',r=>{failures++;return r.abort()});
  await menu();console.log('Build',await p.locator('.title-ver').innerText());
  await start();
  assert.equal(failures,0);
  await p.evaluate(()=>__demo.unlockGlove('tesla'));await key('i');await click('#invGloves [data-i="8"]');await key('e');await wait(200);
  await key('Escape');await wait(200);
  const art=await p.evaluate(()=>__demo.artwork());
  assert(failures>0 && art.ready && art.training);assert.equal(art.hero,'base');
  console.log('PASS Tesla failed in isolation',failures,art);
  await p.unrouteAll();await menu();await start('continue');
  await until(()=>__demo.artwork().hero==='gang-tesla');
  assert((await state()).walk.guardDrift);
  const pos=async()=> (await state()).world;
  const dx=(a,b)=>(b.x-b.y)-(a.x-a.y);
  await down('w');await wait(42);await down('d');await wait(80);await up('d');await wait(55);
  let a=await pos();await wait(165);let b=await pos();
  assert(b.y<a.y && Math.abs(dx(a,b))<.00001);
  assert.deepEqual((await state()).walk.directions,['w']);await up('w');
  console.log('PASS W+D, D released, W still moves',a,b);
  await p.evaluate(()=>{const road=__demo.road();road.roamers=[];const s=road.squads[0];__demo.placePlayer(s.x,s.y)});
  await until(()=>!!__demo.road().activeSquad);
  await down('s');await wait(90);assert.equal(await p.evaluate(()=>__demo.snapshot().crouch),false);await up('s');
  await down('c');await wait(90);assert.equal(await p.evaluate(()=>__demo.snapshot().crouch),true);await up('c');
  await p.evaluate(()=>__demo.combat().hurt(50,false));await key('q');assert.equal((await state()).items,0);
  await p.evaluate(()=>__demo.combat().hurt(250,false));await until(()=>__demo.snapshot().phase==='lost');
  await key('r');await wait(120);assert.equal((await state()).items,1);
  console.log('PASS S moves, C crouches, retry restores the item');
  await p.evaluate(()=>{const g=__demo.combat();g.hurt(50,false);for(const e of g.alive())g.damageEnemy(e,e.hp)});
  await until(()=>__demo.snapshot().exploring);await key('q');await wait(130);
  const earned=await state();assert(earned.first&&earned.cores>0);assert.equal(earned.items,0);
  await menu();await start('continue');const loaded=await state();
  assert(loaded.first);
  for(const prop of ['kills','cores','items','hp'])assert.equal(loaded[prop],earned[prop]);
  console.log('PASS reload, no duplicate reward',loaded.kills,loaded.cores,loaded.items,loaded.hp,loaded.save.road);
  await p.evaluate(()=>{const r=__demo.road();r.roamers=[];__demo.placePlayer(26.6,37)});
  await until(()=>__demo.snapshot().run.fighting);
  await p.evaluate(()=>{const g=__demo.combat();for(let i=0;i<5&&g.phase==='playing';i++){
    for(const e of g.alive())g.damageEnemy(e,e.hp);
    for(let j=0;j<60;j++)g.tick(.02);
  }});
  await until(()=>__demo.snapshot().exploring);
  await key('i');await wait(810);let s=await state();
  assert(s.cards&&!s.inv);assert.equal(s.screen,'cards');await shot('cards');
  await menu();await start('continue');await key('i');await wait(480);s=await state();assert(s.cards&&!s.inv);
  await key('1');await key('i');s=await state();assert(!s.cards&&s.inv);await click('#invClose');
  await key('i');await key('Escape');s=await state();assert(!s.cards&&!s.inv);assert.equal(s.screen,'game');
  console.log('PASS card and inventory exclusive, including after reload');
  const save=s.save;assert(save.cleared.includes('chot-1')&&save.perks.length>0);
  await click('#menuBtn');await click('[data-menu=stages]');await wait(550);
  assert((await p.locator('.stage-cards').innerText()).includes('16 địch'));
  await click('[data-stage=new]');await wait(230);assert.deepEqual((await state()).save,save);await shot('confirm');
  await p.getByRole('button',{name:'Hủy',exact:true}).click();await key('Escape');await wait(120);
  await menu();await click('[data-menu=training]');await click('#keyboardStart');await wait(400);
  for(const k of ['w','Space','s']){await down(k);await wait(830);await up(k);await wait(125)}
  assert.equal(await p.evaluate(()=>__demo.training().step),'crouch');
  assert((await p.locator('#trainHint').innerText()).includes('Giữ C'));await shot('training');
  await down('c');await wait(870);await up('c');assert.equal(await p.evaluate(()=>__demo.training().step),'punch');
  await key('Escape');assert.deepEqual((await state()).save,save);
  console.log('PASS cancel, reload, training C, stored progress intact');
  await click('[data-menu=stages]');await click('[data-stage=new]');
  await p.getByRole('button',{name:'Xác nhận xóa ván'}).click();await until(()=>__demo.snapshot().exploring);
  assert.equal((await state()).save,null);await menu();assert.equal(await p.locator('[data-menu=continue]').count(),0);
  assert.deepEqual(errors,[]);console.log('PASS explicit reset & no JS errors');
 }catch(e){console.error(e,errors);await shot('failure');process.exitCode=1}
 finally{await browser.close()}
})();
