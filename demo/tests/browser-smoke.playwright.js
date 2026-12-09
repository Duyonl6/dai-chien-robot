// Run with playwright-cli run-code --filename tests/browser-smoke.playwright.js
// Start this after choosing keyboard mode. It also restarts a completed round.
async (page) => {
  let initial=await page.evaluate(()=>window.__demo.snapshot());
  if(initial.exploring)await page.getByRole('button',{name:'Đến cổng',exact:true}).click();
  if(['won','lost'].includes(initial.phase))await page.keyboard.press('r');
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
  for(let i=0;i<80;i++){
    const s=await page.evaluate(()=>window.__demo.snapshot());
    if(s.phase==='choice'){await page.keyboard.press('1');await page.waitForTimeout(250);continue;}
    if(s.phase!=='playing')break;
    if(s.enemyState!=='dead'&&s.enemyState!=='approach')await page.keyboard.press(i%2?'j':'k');
    await page.waitForTimeout(520);
  }
  const won=await page.evaluate(()=>window.__demo.snapshot());
  if(won.phase!=='won'||won.kills!==4)throw new Error('Full round failed '+JSON.stringify(won));
  await page.screenshot({path:'output/playwright/03-victory.png'});
  console.log(JSON.stringify({perfectGuard:true,doublePunch:true,pauseFreezesClock:true,won:{hp:won.hp,kills:won.kills,time:won.time,frames:won.renderedFrames}}));
  await page.keyboard.press('r');
  const reset=await page.evaluate(()=>window.__demo.snapshot());
  if(reset.hp!==100||reset.kills!==0||reset.phase!=='playing')throw new Error('Replay failed');
  await page.keyboard.press('Escape');
  console.log('Replay reset passed');
}
