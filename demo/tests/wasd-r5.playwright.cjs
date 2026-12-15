// Chrome riêng. Đo tọa độ trên hai trục màn hình của bản đồ chéo.
// Dùng DCR_BUILD=2046-r4 để đo lại cùng kịch bản trên bản trước khi sửa.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const build=process.env.DCR_BUILD||'2046-r5';
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{
    const p=await b.newPage({viewport:{width:1280,height:797}});
    const errors=[], failures=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k),wait=t=>p.waitForTimeout(t);
    const read=()=>p.evaluate(()=>{
      const s=__demo.snapshot(),w=__demo.walk(),{x,y}=s.world;
      return {t:Math.round(performance.now()),u:x-y,v:x+y,dir:w.directions.join(''),path:w.path};
    });
    const reset=async()=>{
      assert(await p.evaluate(()=>__demo.placePlayer(6.2,37)));
      await wait(60);
      const st=await read(); assert.equal(st.dir,'');assert.equal(st.path,0);
    };
    const still=async(name,ms=170)=>{
      await wait(55);const a=await read();await wait(ms);const z=await read();
      assert.deepEqual([z.u,z.v,z.dir,z.path],[a.u,a.v,'',0],name);
    };
    const check=(name,ok,info)=>{
      console.log(ok?'PASS':'FAIL',name,JSON.stringify(info));
      if(!ok)failures.push(name);
    };
    await p.addInitScript(()=>addEventListener('keyup',e=>{
      if(window.dropNext===e.code){window.dropNext=null;e.stopImmediatePropagation()}
    },true));
    await p.goto('http://127.0.0.1:8867/?v='+build);
    await p.waitForSelector('.can-start');
    const version=await p.locator('.title-ver').innerText();
    console.log('Build',version);assert(version.endsWith(build.split('-')[1].toUpperCase()));
    await p.keyboard.press('Enter');await p.click('[data-menu=new]');await p.click('#keyboardStart');
    await p.waitForFunction(()=>__demo.snapshot().exploring);
    assert(await p.evaluate(()=>__demo.walk().guardDrift));
    await wait(380);
    // Đo hai lần sau khi nhả D, trước khi gửi thêm bất kỳ tín hiệu W nào.
    for(const delay of [80,210,240,320,320,320,420]){
      await reset();await down('w');await wait(45);await down('d');
      const a=await read();await wait(delay);const mid=await read();await up('d');
      await wait(50);const x=await read();await wait(132);const y=await read();
      const dx=y.u-x.u,dy=y.v-x.v;
      check('W+D '+delay+'ms',x.dir==='w'&&y.dir==='w'&&Math.abs(dx)<1e-6&&dy<0,
        {held:mid.t-a.t,mid:mid.dir,after:[x.dir,y.dir],dt:y.t-x.t,dx:+dx.toFixed(5),dy:+dy.toFixed(5)});
      await up('w');await still('nhả W');
    }
    // Đã có tín hiệu lặp W trước khi nhấn D.
    await reset();await down('w');await wait(100);await down('w');await wait(40);
    await down('d');await wait(320);await up('d');await wait(42);
    const l=await read();await wait(130);const r=await read();
    check('W lặp trước D',r.dir==='w'&&r.v<l.v&&Math.abs(r.u-l.u)<1e-6,[l,r]);
    await up('w');await still('W lặp');
    // Cả hai thứ tự nhả, mất tiêu điểm và mất đúng một sự kiện nhả A.
    for(const abort of ['release','Escape','blur']){
      await reset();await down('w');await wait(40);await down('d');await wait(320);
      if(abort==='release')await up('w');
      if(abort==='Escape')await p.keyboard.press('Escape');
      if(abort==='blur')await p.evaluate(()=>dispatchEvent(new Event('blur')));
      await up('d');
      if(abort!=='release'){await down('w');await up('w')}
      await still(abort);console.log('PASS',abort);
    }
    for(const k of ['s','w']){
      await reset();await p.evaluate(()=>window.dropNext='KeyA');
      await down('a');await wait(23);await up('a');await wait(17);await down(k);
      await wait(260);const start=await read();
      for(let i=0;i<15;i++){await down(k);await wait(56)}
      const end=await read();
      check('mất nhả A + '+k,start.dir===k&&end.dir===k&&Math.abs(end.u-start.u)<1e-6,{start,end});
      await up(k);await still('mất nhả A',620);
    }
    await reset();await p.evaluate(()=>window.dropNext='KeyA');await down('a');await wait(30);await up('a');
    await down('s');await wait(265);await down('w');await up('s');await wait(65);
    const a=await read();await wait(140);const end=await read();
    check('ASW',a.dir==='w'&&end.dir==='w'&&Math.abs(a.u-end.u)<1e-6&&end.v<a.v,{a,end});
    await up('w');await still('ASW',550);
    await reset();await down('w');await wait(40);await down('d');await wait(305);
    await p.keyboard.press('i');await up('d');await up('w');await p.keyboard.press('Escape');
    assert(!(await p.evaluate(()=>__demo.inventory().open)));await still('kho');
    console.log('PASS kho và Esc');
    assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);console.log('PASS toàn bộ');
  } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
