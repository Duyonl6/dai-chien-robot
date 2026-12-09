// Run in a test browser with the Google hand sample as fake camera. Connect and click Sẵn sàng before running.
async (page) => {
function fixture(gesture='point',side='left'){
  const lm=Array.from({length:21},()=>({x:side==='left'?.7:.3,y:.75,z:0}));
  lm[1]={...lm[0],x:lm[0].x-.08,y:.68};lm[2]={...lm[1],x:lm[0].x-.12,y:.6};
  lm[3]={...lm[2],y:.55};lm[4]={...lm[3],y:.5};
  const extended={open:[0,1,2,3],point:[0],victory:[0,1],fist:[]}[gesture];
  for(let f=0;f<4;f++){
    const base=5+f*4,x=lm[0].x+(f-1.5)*.04,y=.58+(f===0||f===3?.02:0);
    lm[base]={x,y,z:0};lm[base+1]={x,y:y-.06,z:0};
    lm[base+2]={x,y:extended.includes(f)?y-.12:y+.02,z:0};
    lm[base+3]={x,y:extended.includes(f)?y-.18:y+.08,z:0};
  }
  return lm;
}

  const gestures=Object.fromEntries(['open','fist','point','victory'].map(g=>[g,{landmarks:[fixture(g)]}]));
  const snap=()=>page.evaluate(()=>window.__demo.snapshot());
  const actual=await snap();
  if(!actual.cameraValid||!actual.calibrated)throw new Error('Actual sample camera not ready');
  await page.screenshot({path:'output/playwright/05-hands-camera.png'});
  let data=gestures.point;
  await page.route('**/api/hands',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)}));
  await page.getByRole('button',{name:'Đi tới khu phố',exact:true}).click();
  await page.getByRole('button',{name:'Đến cổng',exact:true}).click();
  await page.waitForFunction(()=>window.__demo.snapshot().phase==='playing');
  await page.waitForFunction(()=>!window.__demo.snapshot().needsNeutral);
  await page.waitForFunction(()=>window.__demo.snapshot().enemyState==='windup');
  data=gestures.fist;
  await page.waitForFunction(()=>window.__demo.snapshot().enemyHp===30);
  const hit=await snap();await page.waitForTimeout(700);
  if((await snap()).enemyHp!==30)throw new Error('Held fist repeated');
  data=gestures.victory;
  await page.waitForFunction(()=>window.__demo.snapshot().crouch);
  const crouched=await snap();
  await page.waitForTimeout(450);
  const pose=await snap();
  if(pose.playerPose!=='crouch')throw new Error('Crouch animation missing');
  data=gestures.open;
  await page.waitForFunction(()=>window.__demo.snapshot().guard&&!window.__demo.snapshot().crouch);
  data={landmarks:[]};
  await page.waitForFunction(()=>window.__demo.snapshot().phase==='paused');
  const paused=await snap();await page.waitForTimeout(700);const frozen=await snap();
  if(paused.time!==frozen.time||paused.hp!==frozen.hp)throw new Error('Tracking loss did not freeze game');
  data=gestures.fist;
  await page.waitForFunction(()=>window.__demo.snapshot().cameraValid);
  await page.keyboard.press('Escape');await page.waitForTimeout(400);
  if(!(await snap()).needsNeutral)throw new Error('Resume accepted held fist');
  data=gestures.point;await page.waitForFunction(()=>!window.__demo.snapshot().needsNeutral);
  await page.unroute('**/api/hands');
  await page.waitForFunction(()=>document.getElementById('cameraBadge').textContent.includes('2 BÀN TAY'));
  await page.getByRole('button',{name:'Tắt camera',exact:true}).click();
  const released=await page.evaluate(()=>document.getElementById('video').srcObject===null&&window.__demo.snapshot().mode==='none');
  if(!released)throw new Error('Camera not released');
  return ({realSampleCamera:true,sampleHands:2,pointsPerHand:21,syntheticGestureIntegration:{punch:true,heldFistNoRepeat:true,guard:true,crouch:true,robotCrouchAnimation:true,trackingPause:true,resumeRequiresNeutral:true,cameraRelease:true},realWebcam:false});
}
