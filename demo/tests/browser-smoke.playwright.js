// Run with playwright-cli run-code --filename tests/browser-smoke.playwright.js
// Start this after choosing keyboard mode. Màn 1 v1.9: đi qua 3 chốt + cổng (11 địch), rồi chơi lại.
async (page) => {
  let initial=await page.evaluate(()=>window.__demo.snapshot());
  if(['won','lost'].includes(initial.phase)&&!initial.exploring)await page.keyboard.press('r');
  initial=await page.evaluate(()=>window.__demo.snapshot());
  if(initial.exploring)await page.getByRole('button',{name:'Đến chốt kế',exact:true}).click();
  await page.waitForFunction(()=>{const s=window.__demo.snapshot();return s.phase==='playing'&&s.enemyState==='windup'&&s.enemyClock>.85&&s.enemyClock<1.12;},null,{timeout:15000});
  const before=await page.evaluate(()=>window.__demo.snapshot());
  await page.keyboard.down('Space');
  await page.waitForFunction(()=>window.__demo.snapshot().perfects>=1,null,{timeout:5000});
  await page.keyboard.up('Space');
  const perfect=await page.evaluate(()=>window.__demo.snapshot());
  if(!perfect.bonus||perfect.hp!==before.hp)throw new Error('Perfect guard failed');
  await page.screenshot({path:'output/playwright/02-perfect-guard.png'});
  await page.keyboard.press('j');
  const hit=await page.evaluate(()=>window.__demo.snapshot());
  if(hit.enemyHp!==20)throw new Error('Double punch failed: '+hit.enemyHp);
  await page.keyboard.press('Escape');
  const paused=await page.evaluate(()=>window.__demo.snapshot());
  await page.waitForTimeout(900);
  const frozen=await page.evaluate(()=>window.__demo.snapshot());
  if(paused.phase!=='paused'||frozen.time!==paused.time||frozen.hp!==paused.hp)throw new Error('Pause failed');
  await page.keyboard.press('Escape');
  for(let i=0;i<400;i++){
    const s=await page.evaluate(()=>window.__demo.snapshot());
    if(s.phase==='choice'){await page.keyboard.press('1');await page.waitForTimeout(250);continue;}
    if(s.exploring&&!s.run.fighting&&s.run.encounter){
      // phá xong chốt: barie mở, tự đi tới chốt kế
      await page.getByRole('button',{name:'Đến chốt kế',exact:true}).click();
      await page.waitForFunction(()=>window.__demo.snapshot().phase==='playing',null,{timeout:60000});
      continue;
    }
    if(s.phase!=='playing')break;
    if(s.enemyState!=='dead'&&s.enemyState!=='approach')await page.keyboard.press(i%2?'j':'k');
    await page.waitForTimeout(520);
  }
  const won=await page.evaluate(()=>window.__demo.snapshot());
  if(won.phase!=='won'||won.run.kills!==11||won.run.cleared.length!==4)throw new Error('Full round failed '+JSON.stringify(won));
  await page.screenshot({path:'output/playwright/03-victory.png'});
  console.log(JSON.stringify({perfectGuard:true,doublePunch:true,pauseFreezesClock:true,won:{hp:won.hp,kills:won.run.kills,time:won.time,frames:won.renderedFrames}}));
  await page.keyboard.press('r');
  const reset=await page.evaluate(()=>window.__demo.snapshot());
  if(!reset.exploring||reset.run.kills!==0||reset.run.cleared.length!==0||reset.run.encounter!=='chot-1')throw new Error('Replay failed '+JSON.stringify(reset.run));
  console.log('Replay reset passed');
}
