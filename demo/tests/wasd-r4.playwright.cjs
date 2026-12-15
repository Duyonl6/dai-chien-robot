// Kiểm tra tại điểm xuất phát trong Chrome riêng. Không thao tác trong tab người chơi.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
  const p=await b.newPage({viewport:{width:1280,height:797}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k),wait=ms=>p.waitForTimeout(ms);
  const info=()=>p.evaluate(()=>({pos:__demo.snapshot().world,...__demo.walk(),label:document.getElementById('walkLabel').textContent}));
  const screen=(a,b)=>[b.pos.x-b.pos.y-a.pos.x+a.pos.y,b.pos.x+b.pos.y-a.pos.x-a.pos.y];
  const reset=async()=>{assert(await p.evaluate(()=>__demo.placePlayer(6.2,37)));await wait(50);};
  const stopped=async ms=>{await wait(55);const a=await info();await wait(ms);const end=await info();assert.deepEqual(end.pos,a.pos);assert.deepEqual(end.directions,[]);assert.equal(end.path,0);};
  const emit=(type,params)=>p.evaluate(([type,params])=>window.dispatchEvent(new KeyboardEvent(type,{...params,bubbles:true,cancelable:true})),[type,params]);
  await p.addInitScript(()=>{addEventListener('keyup',e=>{if(window.drop===e.code){window.drop='';e.stopImmediatePropagation()}},true)});
  await p.goto('http://127.0.0.1:8867/?v=2046-r4');await p.waitForSelector('.can-start');await p.keyboard.press('Enter');
  await p.click('[data-menu=new]');await p.click('#keyboardStart');await p.waitForFunction(()=>__demo.snapshot().exploring);await wait(480);
  assert((await info()).guardDrift);
  for(const k of ['w','s','a','d']){
   let max=0;
   for(let i=0;i<6;i++){
    await reset();const a=await info();
    if(i===5)await down('Shift');
    await down(k);await wait(90);
    if(i%2){await down(k);await wait(65)}
    const cur=await info();const [dx,dy]=screen(a,cur);
    assert.deepEqual(cur.directions,[k]);assert(({w:-dy,s:dy,a:-dx,d:dx})[k]>0);
    max=Math.max(max,Math.abs('ws'.includes(k)?dx:dy));
    await up(k);if(i===5)await up('Shift');await stopped(90);
   }
   assert(max<1e-6);console.log('PASS',k,'6 holds, repeats, Shift and release; max off-axis',max.toFixed(6));
  }
  for(const k of ['s','w']){
   await reset();await p.evaluate(()=>window.drop='KeyA');await down('a');await wait(23);await up('a');await wait(17);await down(k);
   await wait(260);const a=await info();assert.deepEqual(a.directions,[k]);
   for(let i=0;i<14;i++){await down(k);await wait(55)}
   const end=await info();assert.deepEqual(end.directions,[k]);assert(Math.abs(screen(a,end)[0])<1e-6);
   await up(k);await stopped(400);
   console.log('PASS missing A up then',k,screen(a,end),'drift after release 0');
   await reset();await emit('keydown',{code:'KeyA',key:k==='w'?'ư':'s'});await wait(85);
   await emit('keydown',{code:'KeyA',key:'Process',repeat:true});await wait(65);assert.deepEqual((await info()).directions,[k]);
   await emit('keyup',{code:'KeyA',key:'Process'});await stopped(105);
   await emit('keydown',{code:'Unidentified',key:k,keyCode:65});await wait(80);
   assert.deepEqual((await info()).directions,[k]);await emit('keyup',{code:'Unidentified',key:k,keyCode:65});await stopped(95);
  }
  console.log('PASS IME conflicts, repeats and keyup');
  await reset();await p.click('#routeBtn');await wait(115);assert((await info()).path>0);
  await down('a');await wait(95);await up('a');await stopped(230);
  await emit('keydown',{code:'KeyA',key:'a',repeat:true});await stopped(180);
  await down('s');await wait(120);await p.evaluate(()=>dispatchEvent(new Event('blur')));await down('s');await stopped(180);await up('s');
  console.log('PASS route interrupted, late repeat, blur');assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
