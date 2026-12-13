import {Combat} from './game-core.js';
import {Stage1Run} from './stage1-run.js';
import {HandInput,HAND_CONNECTIONS,CHARGE_HOLD} from './hand-input.js';
import {SpriteScene} from './sprite-scene.js';
import {BrowserHandTracker,WorkerHandTracker} from './hand-tracker.js';
import {Progress,DIFFICULTIES} from './progress.js';
import {TitleScreen} from './title-screen.js';
import {Ambience} from './ambience.js';
import {TrainingCourse,TrainingView,signalsFromHands} from './training.js';

const $=id=>document.getElementById(id);
// Màn 1 v1.9: bốn trận nối nhau (3 chốt + cổng), mỗi trận đánh từng tên một bằng Combat.
const game=new Combat(2), run=new Stage1Run(), handInput=new HandInput();
const progress=new Progress(), ambience=new Ambience();
let scene,title;
// purpose: sau khi chọn cách điều khiển thì vào màn ('play') hay vào bãi tập ('training').
let purpose='play',wantResume=false,lastHitPower=false;
function showArtError(error) {
  $('overlayTitle').textContent='Chưa tải được đồ họa';
  $('overlayText').textContent='Tải lại trang để nạp bản đồ và nhân vật.';
  console.error(error);
}
try {
  scene=new SpriteScene($('scene'));
  scene.run=run;
} catch(error) {
  showArtError(error);
  throw error;
}
scene.ready.then(()=>{
  $('cameraStart').disabled=false;
  $('keyboardStart').disabled=false;
  title.setStatus('art','ready');
  // Nạp sẵn bộ nhận diện bàn tay trong lúc người chơi ở màn hình chờ, để bật camera là chơi được ngay.
  ensureTracker().then(()=>title.setStatus('hands',trackerEngine==='server'?'server':'ready'),()=>title.setStatus('hands','error'));
}).catch(error=>{title.setStatus('art','error');showArtError(error);});
let mode='none',stream=null,cameraGeneration=0,latest=null,cameraValid=false,calibrated=false;
let lastValid=0,needsNeutral=false,lastResponse=0,poseFps=0,screen='home';
let soundOn=true,audio=null,lastPhase=game.phase,previousTime=performance.now();
let exploring=false,handMove=null,handMoveAt=0,powerKeyAt=null;
// 'worker' = MediaPipe trong luồng phụ (mặc định, không chặn vẽ game); 'browser' = MediaPipe ngay trên trang
// (dự phòng khi trình duyệt không chạy được worker); 'server' = Python cục bộ ở /api/hands.
let tracker=null,trackerEngine='server',handLatency=0,feedbackSince=0;
const keys=new Set(),video=$('video'), capture=document.createElement('canvas');
capture.width=640;capture.height=480;const captureCtx=capture.getContext('2d');
const skeleton=$('skeleton'),ctx=skeleton.getContext('2d');skeleton.width=640;skeleton.height=480;
const CONNECTIONS=HAND_CONNECTIONS;

function cooldownText(readyAt){
  const remaining=readyAt-game.time;
  return remaining>0?`${Math.ceil(remaining)} giây`:'Sẵn sàng';
}

// Ô kỹ năng: lớp tối quét theo phần thời gian hồi còn lại, số giây ở giữa, sáng lên khi sẵn sàng.
function skillSlot(id,readyAt,total){
  const el=$(id),left=Math.max(0,readyAt-game.time);
  el.style.setProperty('--cd',(left/total).toFixed(3));
  el.querySelector('b').textContent=left>0?Math.ceil(left):'';
  el.classList.toggle('ready',left<=0);
}
function audioUnlock(){if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume();ambience.start(audio);}
// Áp cài đặt đã lưu: độ khó, độ nhạy cú đấm, đổi tay, hiện camera, âm lượng.
function applySettings(){
  const s=progress.settings;
  game.setTuning(DIFFICULTIES[s.difficulty]);
  handInput.gripSwing=s.punchSensitivity;
  handInput.swapHands=s.leftHanded;
  document.body.classList.toggle('hide-camera',!s.showCamera);
  ambience.setLevel(soundOn?s.music:0);
  const left=document.querySelector('.control-group.left-hand h3'),right=document.querySelector('.control-group.right-hand h3');
  if(left&&right){left.textContent=s.leftHanded?'TAY PHẢI':'TAY TRÁI';right.textContent=s.leftHanded?'TAY TRÁI':'TAY PHẢI';}
}
let trackerPromise=null;
function ensureTracker(){
  if(!trackerPromise)trackerPromise=(async()=>{
    try{
      try{tracker=await new WorkerHandTracker().init();}
      catch(error){console.warn('Hand worker failed, running in page:',error);tracker=await new BrowserHandTracker().init();}
      trackerEngine=tracker instanceof WorkerHandTracker?'worker':'browser';
    }catch(error){
      console.warn('Hand tracker in browser failed, using server:',error);
      tracker=null;trackerEngine='server';
      const health=await fetch('/api/health').then(r=>r.json());
      if(!health.model_ready)throw new Error('Thiếu mô hình nhận diện bàn tay. Xem hướng dẫn trong thư mục demo.');
    }
  })();
  return trackerPromise.catch(error=>{trackerPromise=null;throw error;});
}
let toastTimer=null;
function showToast(a){
  const t=$('toast');
  t.innerHTML=`<span class="ach-icon" aria-hidden="true">${a.icon}</span><div><em>MỞ THÀNH TÍCH</em><b>${a.title}</b><small>${a.text}</small></div>`;
  t.classList.remove('hidden');t.style.animation='none';void t.offsetWidth;t.style.animation='';
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),3800);
  beep('perfect');
}
function beep(type){
  if(!soundOn||!audio)return;
  const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);
  const now=audio.currentTime,frequency={hit:180,perfect:740,block:320,hurt:95,kill:480,dodge:500,combo:610,dash:420,pulse:145,power:880}[type];
  if(!frequency)return;o.type=type==='hurt'?'triangle':'sine';o.frequency.setValueAtTime(frequency,now);
  o.frequency.exponentialRampToValueAtTime(frequency*.6,now+.12);
  const volume=.056*progress.settings.sfx;if(volume<=0)return;
  g.gain.setValueAtTime(volume,now);g.gain.exponentialRampToValueAtTime(.001,now+.16);o.start();o.stop(now+.17);
}
function showOverlay(kind,title,text,action,callback,detail){
  screen=kind;$('overlay').classList.remove('hidden');$('startChoices').classList.add('hidden');
  $('choiceButtons').classList.toggle('hidden',kind!=='choice');
  $('overlayTitle').textContent=title;$('overlayText').textContent=text;
  $('overlayEyebrow').textContent=kind==='won'?'TÍN HIỆU KHẨN TỪ AN':kind==='lost'?'PHÒNG TUYẾN BỊ PHÁ VỠ':kind==='choice'?'QUYẾT ĐỊNH MÀN 1 · PIN DỰ PHÒNG CỔNG THÀNH':'ĐỒNG BỘ RONALDO';
  $('overlayFoot').textContent=detail ?? (mode==='camera'?'Ảnh chỉ xử lý trên máy.':'');
  const button=$('overlayAction');button.classList.toggle('hidden',!action);button.textContent=action||'';
  button.disabled=false;button.onclick=callback||null;
}
function hideOverlay(){screen='game';$('overlay').classList.add('hidden');$('choiceButtons').classList.add('hidden');}
function updateChoiceBadge(){
  const badge=$('choiceBadge');
  if(!game.choice){badge.classList.add('hidden');badge.textContent='';return;}
  badge.classList.remove('hidden');
  badge.textContent=game.choice==='engineers'?'MÀN 1: ĐÃ ĐÓN ĐỘI KỸ SƯ':'MÀN 1: ĐÃ MỞ ĐƯỜNG HẦM';
}
function commitChoice(option){
  if(game.phase!=='choice')return false;
  if(!game.choose(option))return false;
  try{sessionStorage.setItem('dcr_stage1_choice',option);}catch{}
  progress.unlock(option==='engineers'?'ky-su':'so-tan');
  scene.city.setChoice(option);
  updateChoiceBadge();
  clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  hideOverlay();
  $('pauseBtn').disabled=false;
  lastPhase='playing';
  return true;
}
function updateKeyboard(){
  if(mode!=='keyboard')return;
  game.input(keys.has(' '),keys.has('s')||keys.has('arrowdown'));
  for(const b of document.querySelectorAll('[data-key]'))b.classList.toggle('active',keys.has(b.dataset.key));
}
function clearKeys(){keys.clear();powerKeyAt=null;updateKeyboard();}
function setExploring(active){
  exploring=active;
  $('exploreActions').classList.toggle('hidden',!active);
  $('scene').closest('.viewport').classList.toggle('exploring',active);
}

function toggleLayers(){
  scene.city.showLayers=!scene.city.showLayers;
  $('layersBtn').setAttribute('aria-pressed',String(scene.city.showLayers));
}

function beginApproach(){
  if(mode==='camera'&&(!cameraValid||!calibrated))return;
  const resume=wantResume&&progress.hasContinue;wantResume=false;
  closeTraining();
  applySettings();
  game.reset();
  run.reset();
  scene.reset();
  scene.city.reset();
  clearKeys();
  setExploring(true);
  game.message='AN: “Phá từng chốt một.”';
  if(resume){
    // Chơi tiếp: mở lại barie các chốt đã phá, đặt Ronaldo ở chốt phá gần nhất, giữ máu đã lưu.
    const cleared=progress.restoreStage1(run);
    for(const id of cleared)scene.city.clearEncounter(id);
    if(cleared.length){
      scene.city.snapToEncounter(cleared.at(-1));
      const p=scene.city.player;scene.city.camera={x:(p.x-p.y)*48,y:(p.x+p.y)*24};
    }
    game.hp=run.hp;
    game.message=`AN: Chơi tiếp từ ${run.current.short}. Ronaldo còn ${run.hp} máu.`;
  }else{
    progress.clearStage1();
    progress.count('plays');
  }
  hideOverlay();
  $('pauseBtn').disabled=true;
  lastPhase=game.phase;
}

// Vào trận ở chốt kế tiếp (retry: đánh lại đúng trận vừa thua, máu lúc vào trận, tối thiểu 50)
function beginGame(retry=false){
  if(mode==='camera'&&(!cameraValid||!calibrated))return;
  const enc=run.current;
  if(!enc)return;
  setExploring(false);
  scene.city.freeRoam=false;
  scene.city.snapToEncounter(enc.id);
  if(retry===true)run.retry(game);else run.enter(game);
  scene.reset();updateChoiceBadge();clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  hideOverlay();$('pauseBtn').disabled=false;lastPhase='playing';
}
// Phá xong một chốt: barie mở, hồi máu, đi tiếp tự do tới chốt sau
function finishEncounter(){
  const current=run.current;
  const hpLost=current?Math.max(0,run.entryHp-game.hp):0,perfects=game.perfects;
  const enc=run.clear(game);
  if(!enc)return;
  scene.city.clearEncounter(enc.id);
  const stars=progress.encounterCleared({id:enc.id,hpLost,perfects,enemies:enc.enemies},run.encounters.map(e=>e.id));
  if(run.finished){progress.stageCompleted(game.choice);return;}
  progress.saveStage1(run);
  game.message+=` · ${'★'.repeat(stars)}${'☆'.repeat(3-stars)}`;
  setExploring(true);
  scene.city.freeRoam=true;
  clearKeys();handInput.clearGestures();
  $('pauseBtn').disabled=true;
}
function resume(){
  if(mode==='camera'&&!cameraValid)return;
  clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';game.resume();hideOverlay();
}
function pause(reason='Tạm nghỉ một chút'){
  if(game.phase!=='playing')return;
  game.pause(reason);clearKeys();handInput.clearGestures();
  showOverlay('paused','ĐÃ TẠM DỪNG',reason,'Tiếp tục',resume);
}
function stopCamera(reset=true){
  cameraGeneration++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
  cameraValid=false;latest=null;calibrated=false;handMove=null;handInput.reset();ctx.clearRect(0,0,640,480);
  $('cameraPlaceholder').classList.remove('hidden');$('stopCameraBtn').classList.add('hidden');$('calibrateBtn').disabled=true;
  $('connectCameraBtn').classList.remove('hidden');
  if(reset){game.reset();setExploring(false);scene.city.reset();mode='none';document.body.dataset.mode=mode;
    showOverlay('home','KẾT NỐI LẠI KHI BẠN SẴN SÀNG','Chọn camera để chơi bằng cử chỉ bàn tay hoặc thử bằng bàn phím.');
    $('startChoices').classList.remove('hidden');$('cameraBadge').textContent='CAMERA ĐANG TẮT';
    $('trackingText').textContent='Camera đã dừng.';$('pauseBtn').disabled=true;}
}
function keyboardMode(){
  audioUnlock();stopCamera(false);mode='keyboard';document.body.dataset.mode=mode;game.perfectWindow=.6;
  $('cameraPlaceholderText').innerHTML='CHẾ ĐỘ BÀN PHÍM<br>Camera không được sử dụng';
  $('cameraBadge').textContent='ĐIỀU KHIỂN BẰNG PHÍM';
  $('trackingText').textContent='J / K đấm · giữ L rồi thả: đấm nạp lực · Space đỡ · S cúi · ← / → lướt · F xung kích';
  $('modeLabel').textContent='BÀN PHÍM';afterReady();
}
async function cameraMode(){
  audioUnlock();stopCamera(false);mode='camera';document.body.dataset.mode=mode;game.perfectWindow=.78;clearKeys();
  game.reset();setExploring(false);scene.city.reset();$('pauseBtn').disabled=true;const generation=++cameraGeneration;
  $('connectCameraBtn').classList.add('hidden');
  showOverlay('camera','KẾT NỐI CAMERA','Cho phép trình duyệt dùng camera. Đưa một hoặc hai bàn tay vào khung hình.');
  $('cameraBadge').textContent='ĐANG KẾT NỐI';$('trackingText').textContent='Đang chờ quyền camera…';
  try{
    const acquiring=navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:30},facingMode:'user'},audio:false});
    // Prefer recognition in the page; fall back to the local server if WebAssembly/GPU setup fails.
    // Thường đã nạp sẵn từ màn hình chờ (ensureTracker), lúc này chỉ chờ nếu chưa xong.
    $('trackingText').textContent='Đang nạp bộ nhận diện bàn tay trong trình duyệt…';
    await ensureTracker();
    const acquired=await acquiring;
    if(generation!==cameraGeneration){acquired.getTracks().forEach(t=>t.stop());return;}
    stream=acquired;video.srcObject=stream;await video.play();
    if(generation!==cameraGeneration)return;
    $('cameraPlaceholder').classList.add('hidden');$('stopCameraBtn').classList.remove('hidden');
    showOverlay('camera','ĐƯA BÀN TAY VÀO KHUNG','Đưa một hoặc hai bàn tay vào camera. Khi khung camera nhận được tay, bấm “Sẵn sàng” ngay bên dưới.','Sẵn sàng',calibrate);
    $('overlayAction').disabled=true;
    $('trackingText').textContent='Đang khởi động nhận diện. Lần đầu có thể cần vài giây.';
    lastValid=performance.now();captureLoop(generation);
  }catch(error){
    if(generation!==cameraGeneration)return;
    if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;
    const message=error.name==='NotAllowedError'?'Camera chưa được cho phép. Cho phép camera cho trang này trong trình duyệt và kiểm tra quyền Camera của trình duyệt trong Cài đặt hệ thống.':error.name==='NotFoundError'?'Không tìm thấy camera. Bạn vẫn có thể thử bản demo bằng bàn phím.':error.message;
    $('trackingText').textContent=message;$('cameraBadge').textContent='CHƯA MỞ ĐƯỢC CAMERA';
    $('connectCameraBtn').classList.remove('hidden');
    showOverlay('camera-error','CHƯA KẾT NỐI ĐƯỢC',message,'Thử lại camera',cameraMode);
    $('startChoices').classList.remove('hidden');$('cameraStart').classList.add('hidden');
  }
}
function drawSkeleton(hands,moveDir=null,charge=0,sides=null){
  ctx.clearRect(0,0,640,480);
  sides=sides||handInput.assignSides(hands);
  for(const [index,lm] of (hands||[]).entries()){
    if(lm.length!==21||!sides[index])continue;
    // Colour by assigned role: mint = left hand (move/defend), orange = right hand (attack).
    const isLeft=sides[index]==='left';
    ctx.lineWidth=2.5;ctx.strokeStyle=isLeft?'#7bf4cc':'#ffb36b';ctx.fillStyle=isLeft?'#e5fff5':'#fff0e0';
    for(const [a,b]of CONNECTIONS){
      ctx.beginPath();ctx.moveTo(lm[a].x*640,lm[a].y*480);ctx.lineTo(lm[b].x*640,lm[b].y*480);ctx.stroke();}
    for(const p of lm){ctx.beginPath();ctx.arc(p.x*640,p.y*480,3,0,Math.PI*2);ctx.fill();}
    if(!isLeft&&charge>0){
      const cx=lm[9].x*640,cy=lm[9].y*480;
      ctx.save();ctx.lineWidth=6;ctx.lineCap='round';
      ctx.strokeStyle='rgba(255,255,255,0.2)';ctx.beginPath();ctx.arc(cx,cy,42,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle=charge>=1?'#fff18c':'#ffb36b';
      ctx.beginPath();ctx.arc(cx,cy,42,-Math.PI/2,-Math.PI/2+Math.PI*2*charge);ctx.stroke();ctx.restore();
    }
    // Draw live pointing direction arrow on the fingertip when steering by index finger.
    if(moveDir&&exploring&&isLeft){
      const tx=lm[8].x*640,ty=lm[8].y*480;
      const ex=tx-moveDir.x*70,ey=ty+moveDir.y*70;
      ctx.save();
      ctx.strokeStyle='#ffe28a';ctx.fillStyle='#ffe28a';ctx.lineWidth=4;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(ex,ey);ctx.stroke();
      const ang=Math.atan2(ey-ty,ex-tx);
      ctx.beginPath();
      ctx.moveTo(ex,ey);
      ctx.lineTo(ex-Math.cos(ang-.5)*16,ey-Math.sin(ang-.5)*16);
      ctx.lineTo(ex-Math.cos(ang+.5)*16,ey-Math.sin(ang+.5)*16);
      ctx.closePath();ctx.fill();
      ctx.restore();
    }
  }
}
// Up to two frames are in flight so JPEG encoding and the network overlap with recognition on the
// server; stale answers that arrive after a newer frame are dropped.
let framesInFlight=0,sentFrame=0,appliedFrame=0,lastSend=0;
const MAX_IN_FLIGHT=2,MIN_SEND_GAP=40;
function pumpFrames(generation){
  if(generation!==cameraGeneration||!stream)return;
  const now=performance.now();
  if(framesInFlight<MAX_IN_FLIGHT&&now-lastSend>=MIN_SEND_GAP&&video.readyState>=2){
    lastSend=now;framesInFlight++;
    // Each answer immediately asks for the next frame, so throttled timers cannot starve the loop.
    sendFrame(generation,++sentFrame).finally(()=>{framesInFlight--;pumpFrames(generation);});
  }
}
function captureLoop(generation){
  if(generation!==cameraGeneration||!stream)return;
  if(trackerEngine==='worker'&&tracker){workerLoop(generation);return;}
  if(trackerEngine==='browser'&&tracker){browserLoop(generation);return;}
  pumpFrames(generation);
  setTimeout(()=>captureLoop(generation),10);
}
function handsInterrupted(error){
  cameraValid=false;handMove=null;handInput.clearGestures();game.input(false,false);
  $('trackingText').textContent='Nhận diện tạm gián đoạn. Đang thử lại…';
  console.warn('Hands:',error);
}
// Mỗi khung camera mới gửi sang worker nếu worker rảnh; kết quả về bất đồng bộ nên vòng vẽ game không phải chờ.
function workerLoop(generation){
  let lastVideoTime=-1;
  tracker.onResult=data=>{
    if(generation!==cameraGeneration||!stream)return;
    handLatency=handLatency?handLatency*.8+data.latency_ms*.2:data.latency_ms;
    handleHands(data);
  };
  tracker.onError=error=>{if(generation===cameraGeneration)handsInterrupted(error);};
  const step=()=>{
    if(generation!==cameraGeneration||!stream)return;
    if(video.currentTime!==lastVideoTime&&tracker.submit(video))lastVideoTime=video.currentTime;
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(step);
    else requestAnimationFrame(step);
  };
  step();
}
// One recognition per new camera frame, synchronously in the page (no network, no JPEG).
function browserLoop(generation){
  if(generation!==cameraGeneration||!stream)return;
  let lastVideoTime=-1;
  const step=()=>{
    if(generation!==cameraGeneration||!stream)return;
    if(video.currentTime!==lastVideoTime){
      lastVideoTime=video.currentTime;
      try{const data=tracker.detect(video);if(data)handleHands(data);}
      catch(error){
        cameraValid=false;handMove=null;handInput.clearGestures();game.input(false,false);
        $('trackingText').textContent='Nhận diện tạm gián đoạn. Đang thử lại…';
        console.warn('Hands:',error);
      }
    }
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(step);
    else requestAnimationFrame(step);
  };
  step();
}
async function sendFrame(generation,frameId){
  try{
    captureCtx.drawImage(video,0,0,640,480);
    const blob=await new Promise(resolve=>capture.toBlob(resolve,'image/jpeg',.65));
    const response=await fetch('/api/hands',{method:'POST',headers:{'Content-Type':'image/jpeg'},body:blob,signal:AbortSignal.timeout(20000)});
    const data=await response.json();if(!response.ok)throw new Error(data.error||'Nhận diện chưa sẵn sàng.');
    if(generation!==cameraGeneration||frameId<appliedFrame)return;
    appliedFrame=frameId;
    handleHands(data);
  }catch(error){
    if(generation!==cameraGeneration||frameId<appliedFrame)return;
    cameraValid=false;handMove=null;handInput.clearGestures();game.input(false,false);
    $('trackingText').textContent='Nhận diện tạm gián đoạn. Đang thử lại…';
    console.warn('Hands:',error.message);
  }
}
function handleHands(data){
    const now=performance.now();
    if(lastResponse)poseFps=poseFps*.7+(1000/(now-lastResponse))*.3;lastResponse=now;
    let drawn=false;
    cameraValid=handInput.valid(data);
    $('calibrateBtn').disabled=!cameraValid;
    $('cameraBadge').textContent=cameraValid?`${data.landmarks.length} BÀN TAY · ${Math.max(1,Math.round(poseFps))} KHUNG/GIÂY · ${trackerEngine==='worker'?`LUỒNG PHỤ · TRỄ ${Math.round(handLatency)} MS`:trackerEngine==='browser'?'TRÌNH DUYỆT':'SERVER'}`:'ĐƯA BÀN TAY VÀO KHUNG';
    if(cameraValid){
      latest=data;lastValid=now;
      if(calibrated){
        const state=handInput.update(data,now/1000);drawn=true;
        if(screen==='training'){
          drawSkeleton(data.landmarks,null,state.charge,state.sides);
          const sig=signalsFromHands(state);
          trainHold={move:sig.move,guard:sig.guard,crouch:sig.crouch};
          for(const k of ['punch','power','pulse','dash'])if(sig[k])trainEvents[k]=true;
          $('trackingText').textContent=state.charge>0&&state.charge<1?`${state.label} · NẠP LỰC ${Math.round(state.charge*100)}%`:state.label;
        }else if(exploring&&screen==='game'&&!title.visible){
          if(state.move){
            handMove=handMove
              ?{x:handMove.x*.35+state.move.x*.65,y:handMove.y*.35+state.move.y*.65}
              :{x:state.move.x,y:state.move.y};
            handMoveAt=now;
          }else handMove=null;
          drawSkeleton(data.landmarks,handMove,0,state.sides);
          $('trackingText').textContent=state.moveLabel?`TAY TRÁI ${state.moveLabel} (xòe tay trái để dừng)`
            :state.hands.left?'TAY TRÁI · DỪNG. Chỉ ngón trỏ trái theo hướng muốn đi.'
            :'Đưa tay trái vào nửa trái khung và chỉ ngón trỏ để đi.';
        }else if(game.phase==='playing'){
          handMove=null;
          drawSkeleton(data.landmarks,null,needsNeutral?0:state.charge,state.sides);
          // Any frame without a clenched right fist is enough to start; arming prevents a held fist from punching.
          if(needsNeutral){if(state.hands.right!=='fist')needsNeutral=false;game.input(false,false);}
          else{
            // Power punch first: releasing the fist into an open palm also raises the guard this frame.
            if(state.power)game.punch(game.nextHand(),{power:true});
            game.input(state.guard,state.crouch);
            if(state.dash)game.dash(state.dash);
            if(state.pulse)game.pulse();
            if(state.punch)game.punch(game.nextHand());
          }
          $('trackingText').textContent=needsNeutral
            ?`Mở tay phải để vào trận (${state.rawLabel||'chưa rõ cử chỉ'})`
            :state.charge>0&&state.charge<1?`${state.label} · NẠP LỰC ${Math.round(state.charge*100)}%`
            :state.label;
        }else{
          handMove=null;
          drawSkeleton(data.landmarks,null,0,state.sides);
          handInput.clearGestures();
          $('trackingText').textContent=screen==='calibrated'
            ?`Đã nhận tay (${state.rawLabel||state.label}). Bấm “Đi tới khu phố” để bắt đầu.`
            :state.rawLabel||state.label;
        }
      }else $('trackingText').textContent='Đã thấy bàn tay! Bấm nút “Sẵn sàng” để tiếp tục.';
    }else{handMove=null;trainHold=null;handInput.clearGestures();game.input(false,false);$('trackingText').textContent='Đưa trọn bàn tay vào khung (thấy cổ tay và đầu ngón), đủ sáng.';}

    if(!drawn)drawSkeleton(data.landmarks);
}
function calibrate(){
  if(!cameraValid||!latest||!handInput.calibrate(latest))return;
  if(game.phase==='playing')game.pause('Đã kết nối lại bàn tay.');
  calibrated=true;needsNeutral=true;
  $('trackingText').textContent='Đã kết nối bàn tay. Tay xanh là tay trái, tay cam là tay phải.';
  $('modeLabel').textContent='CAMERA · CỬ CHỈ BÀN TAY';
  const paused=game.phase==='paused';
  const [moveHand,hitHand]=progress.settings.leftHanded?['Tay phải','Tay trái']:['Tay trái','Tay phải'];
  showOverlay('calibrated','BÀN TAY ĐÃ SẴN SÀNG',
    paused?'Mở tay đánh sau khi tiếp tục để vào lại trận.':`${moveHand}: chỉ ngón trỏ để đi, xòe để đỡ. ${hitHand}: nắm để đấm. Các chiêu khác xem bảng bên phải.`,
    paused?'Tiếp tục':purpose==='training'?'Vào bãi tập':'Đi tới khu phố',paused?resume:afterReady);
}
function keyDown(key,repeat=false){
  key=key.toLowerCase();
  if(title.visible)return;
  if(screen==='training'){
    if(key==='escape'&&!repeat){backToTitle();return;}
    if(mode!=='keyboard'||repeat)return;
    keys.add(key);
    if(key==='j'||key==='k')trainEvents.punch=true;
    if(key==='f')trainEvents.pulse=true;
    if(key==='arrowleft'||key==='arrowright')trainEvents.dash=true;
    if(key==='l')powerKeyAt=performance.now();
    return;
  }
  if(game.phase==='choice'&&!repeat){
    if(key==='1'){commitChoice('engineers');return;}
    if(key==='2'){commitChoice('civilians');return;}
    return;
  }
  if(key==='escape'&&!repeat){if(game.phase==='playing')pause();else if(game.phase==='paused')resume();return;}
  // R ở màn kết quả: thua → đánh lại đúng chốt; thắng cả màn → chơi lại từ đầu. Đang đi giữa hai chốt thì bỏ qua.
  if(key==='r'&&!repeat&&!exploring&&game.phase==='lost'){beginGame(true);return;}
  if(key==='r'&&!repeat&&game.phase==='won'&&run.finished){beginApproach();return;}
  if(exploring){
    if(key==='m'&&!repeat){toggleLayers();return;}
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)) keys.add(key);
    return;
  }
  if(mode!=='keyboard'||game.phase!=='playing'||repeat)return;
  keys.add(key);updateKeyboard();
  if(key==='j')game.punch('left');
  if(key==='k')game.punch('right');
  if(key==='arrowleft')game.dash('left');
  if(key==='arrowright')game.dash('right');
  if(key==='f')game.pulse();
  if(key==='l')powerKeyAt=performance.now();
}
function keyUp(key){
  key=key.toLowerCase();
  if(key==='l'&&powerKeyAt!==null){
    const held=(performance.now()-powerKeyAt)/1000;powerKeyAt=null;
    if(mode==='keyboard'&&game.phase==='playing'&&held>=CHARGE_HOLD)game.punch(game.nextHand(),{power:true});
    if(mode==='keyboard'&&screen==='training'&&held>=CHARGE_HOLD)trainEvents.power=true;
  }
  keys.delete(key);updateKeyboard();
}
window.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT')return;
  if(!title.visible&&screen==='training'&&[' ','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault();
  if((exploring&&e.key.startsWith('Arrow'))||(mode==='keyboard'&&game.phase==='playing'&&[' ','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)))e.preventDefault();
  keyDown(e.key,e.repeat);
});
window.addEventListener('keyup',e=>keyUp(e.key));
window.addEventListener('blur',()=>{clearKeys();if(game.phase==='playing')pause('Trò chơi tạm dừng khi bạn rời cửa sổ.');});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.phase==='playing')pause('Trò chơi tạm dừng khi bạn chuyển trang.');});
for(const b of document.querySelectorAll('[data-key]')){
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keyDown(b.dataset.key);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>keyUp(b.dataset.key));
}
$('cameraStart').onclick=()=>{$('cameraStart').classList.remove('hidden');cameraMode();};
$('keyboardStart').onclick=keyboardMode;$('calibrateBtn').onclick=calibrate;
$('connectCameraBtn').onclick=()=>{$('cameraStart').classList.remove('hidden');cameraMode();};
$('stopCameraBtn').onclick=()=>{stopCamera();$('cameraStart').classList.remove('hidden');};
$('chooseEngineers').onclick=()=>commitChoice('engineers');
$('chooseCivilians').onclick=()=>commitChoice('civilians');
$('layersBtn').onclick=toggleLayers;
$('routeBtn').onclick=()=>{
  if(exploring&&scene.city.routeToObjective()) game.message=`AN: Ronaldo đang tiến tới ${run.current.short}.`;
};
$('scene').addEventListener('pointerup',event=>{
  if(!exploring||screen!=='game')return;
  const bounds=$('scene').getBoundingClientRect();
  scene.city.clickAt(event.clientX-bounds.left,event.clientY-bounds.top,bounds.width,bounds.height,scene.unit);
});
$('pauseBtn').onclick=()=>{if(game.phase==='playing')pause();else if(game.phase==='paused')resume();};
$('soundBtn').onclick=()=>{soundOn=!soundOn;applySettings();$('soundBtn').textContent=soundOn?'🔊':'🔇';$('soundBtn').setAttribute('aria-label',`Âm thanh: ${soundOn?'bật':'tắt'}`);$('soundBtn').setAttribute('aria-pressed',String(soundOn));};

function frame(now){
  const dt=Math.min(.06,(now-previousTime)/1000);previousTime=now;
  if(screen==='training')trainingFrame(dt);
  if(exploring&&screen==='game'&&!document.hidden&&!title.visible){
    const axis=(positive,negative)=>Number(positive.some(key=>keys.has(key)))-Number(negative.some(key=>keys.has(key)));
    let mx=axis(['d','arrowright'],['a','arrowleft']);
    let my=axis(['s','arrowdown'],['w','arrowup']);
    if(!mx&&!my&&mode==='camera'&&handMove&&now-handMoveAt<380){
      mx=handMove.x;
      my=handMove.y;
    }
    scene.city.move(dt,mx,my);
    const occ=scene.city.nearestOcclusion();
    if(occ&&occ.distance<2.5){
      const verb=occ.relation==='behind'?'đứng sau — vật thể che Ronaldo':'đứng trước — Ronaldo che vật thể';
      game.message=`Chiều sâu 2D: ${occ.label} (${verb})`;
    }
    if(scene.city.atEncounter()){
      if(mode!=='camera'||(cameraValid&&calibrated))beginGame();
      else game.message='AN: Đưa tay vào khung camera để bắt đầu đánh.';
    }
  }
  if(mode==='camera'&&game.phase==='playing'&&now-lastValid>800)pause('Camera mất dấu bàn tay. Đưa tay vào khung rồi chọn Tiếp tục.');
  game.tick(dt);
  for(const event of game.drainEvents()){
    scene.event(event);beep(event.power?'power':event.type);
    if(event.type==='hit')lastHitPower=!!event.power;
    if(event.type==='perfect')progress.count('perfects');
    if(event.type==='combo')progress.count('combos');
    if(event.type==='kill'){progress.count('kills');if(lastHitPower)progress.unlock('nap-luc');}
  }
  scene.render(game,dt);
  $('hpText').textContent=String(game.hp);$('hpBar').style.width=`${game.hp}%`;
  $('enemyText').textContent=String(game.enemyHp);$('enemyBar').style.width=`${game.enemyHp/game.tuning.enemyHp*100}%`;
  $('kills').textContent=`${String(run.kills(game)).padStart(2,'0')} / ${run.total}`;
  $('enemyState').textContent=game.time<game.staggerUntil?'ĐANG CHOÁNG':
    {approach:'ĐANG TIẾN TỚI',windup:'CHUẨN BỊ TẤN CÔNG',recover:'CƠ HỘI PHẢN CÔNG',dead:'ĐÃ BỊ HẠ'}[game.enemyState];
  $('dashStatus').textContent=cooldownText(game.dashReadyAt);
  $('pulseStatus').textContent=cooldownText(game.pulseReadyAt);
  $('powerStatus').textContent=cooldownText(game.powerReadyAt);
  skillSlot('skillDash',game.dashReadyAt,1.8);skillSlot('skillPower',game.powerReadyAt,4);skillSlot('skillPulse',game.pulseReadyAt,5);
  // Lời nhắn tự mờ sau 4 giây không đổi, để chữ không nằm mãi trên màn.
  if($('feedback').textContent!==game.message){$('feedback').textContent=game.message;feedbackSince=performance.now();}
  $('feedback').classList.toggle('quiet',performance.now()-feedbackSince>4000);
  $('feedback').classList.toggle('perfect',game.time<game.bonusUntil);
  $('feedback').classList.toggle('hurt',game.message.includes('Trúng đòn'));
  $('clock').textContent=`${String(Math.floor(game.time/60)).padStart(2,'0')}:${String(Math.floor(game.time%60)).padStart(2,'0')}`;
  $('trackingDot').classList.toggle('good',mode==='camera'&&cameraValid&&now-lastValid<800);
  if(['camera','paused','calibrated'].includes(screen))$('overlayAction').disabled=mode==='camera'&&!cameraValid;
  if(game.phase!==lastPhase){
    if(game.phase==='choice'){
      $('pauseBtn').disabled=true;
      clearKeys();handInput.clearGestures();
      showOverlay(
        'choice',
        'Giữ cổng cho ai trước?',
        'AN: “Năm đó cổng chỉ giữ được người, còn thành phố thì mất. Lần này ta phải chọn giữ cho ai trước.” Pin dự phòng cổng chỉ đủ cho một thao tác trước khi binh thứ 3 áp sát.',
        null,
        null,
        'Nhấn nút hoặc phím 1 / 2 để xác nhận lựa chọn Màn 1.'
      );
    }else if(game.phase==='won'&&!run.isFinal){
      finishEncounter();
    }else if(game.phase==='won'||game.phase==='lost'){
      if(game.phase==='won')finishEncounter();
      $('pauseBtn').disabled=true;
      const won=game.phase==='won';
      const choiceNote=game.choice==='engineers'
        ?'Đã đón đội kỹ sư (Màn 2: sửa máy phát +20 sau địch 3).'
        :game.choice==='civilians'
          ?'Đã mở đường hầm sơ tán (Màn 2: báo sớm pháo thủ 0,4s).'
          :'';
      const starLine=won?' Sao: '+run.encounters.map(e=>'★'.repeat(progress.starsOf(e.id))+'☆'.repeat(3-progress.starsOf(e.id))).join(' · ')+'.':'';
      const stats=`Hạ ${run.kills(game)}/${run.total} địch · còn ${game.hp} máu.${starLine}${choiceNote?' '+choiceNote:''}`;
      const retryHp=Math.max(50,run.entryHp);
      showOverlay(game.phase,won?'Đã phá vòng vây!':'Ronaldo đã bị hạ',
        won?'AN: “Đã phá vòng vây! Trạm năng lượng đang bị tấn công. Ronaldo, tiến vào thành phố!”'
          :`Đánh lại ${run.current.short} với ${retryHp} máu. Các chốt đã phá vẫn giữ.`,
        won?'Chơi lại Màn 1':'Thử lại chốt',won?beginApproach:()=>beginGame(true),stats);
    }
    lastPhase=game.phase;
  }
  requestAnimationFrame(frame);
}
window.__demo={
  snapshot:()=>({phase:game.phase,hp:game.hp,enemyHp:game.enemyHp,kills:game.kills,
    enemyState:game.enemyState,enemyClock:game.enemyClock,time:game.time,guard:game.guard,crouch:game.crouch,
    distance:game.distance,staggered:game.time<game.staggerUntil,
    dash:game.time<game.dashUntil?game.dashDirection:null,robotOffset:scene.playerOffset,
    powerReadyAt:game.powerReadyAt,lastHand:game.lastHand,
    bonus:game.time<game.bonusUntil,perfects:game.perfects,mode,cameraValid,calibrated,needsNeutral,input:'hands',
    renderedFrames:scene.frames,trackerEngine,handLatency:Math.round(handLatency),playerPose:scene.playerPose,enemyPose:scene.enemyPose,renderer:'2d',
    exploring,showLayers:scene.city.showLayers,nearestOcclusion:scene.city.nearestOcclusion(),
    choice:game.choice,stageChoice:scene.city.stageChoice,handMove:handMove?{...handMove}:null,
    run:{encounter:run.current?.id??null,fighting:run.fighting,cleared:[...run.cleared],kills:run.kills(game),total:run.total,carriedHp:run.hp},
    world:{...scene.city.player},cameraPosition:{...scene.city.camera},
    layers:{
      tiles:scene.city.width*scene.city.height,
      uniqueTileVariants:scene.city.tileCache.size,
      props:scene.city.props.length,
      animatedAlarms:scene.city.layers.animated.filter(p=>p.type==='alarm').length,
      enemySpawns:scene.city.markers.enemySpawns.length
    }}),
  placePlayer:(x,y)=>{
    if(scene.city.blocked(x,y))return false;
    scene.city.player={x,y};
    scene.city.path.length=0;
    scene.city.camera={x:(x-y)*48,y:(x+y)*24};
    return true;
  },
  choose:option=>commitChoice(option),
  progress:()=>JSON.parse(JSON.stringify(progress.data)),
  title:()=>({visible:title.visible,panel:title.panelOpen??null}),
  training:()=>({screen,step:course.step?.id??null,index:course.index,done:course.done}),
  // Kiểm thử/chụp ảnh: thắng ngay trận đang đánh (như hạ hết địch còn lại)
  winEncounter:()=>{
    if(!run.fighting||game.phase!=='playing')return false;
    game.kills=game.total-1;game.enemyHp=10;game.distance=2.5;game.enemyState='recover';game.lastPunch=-1;
    if(game.choiceAfterKill&&!game.choice){game.choice='engineers';scene.city.setChoice('engineers');}
    return game.punch(game.nextHand());
  },
  toggleLayers
};

// ===== Màn hình chờ, bài luyện, điều hướng (v0.6) =====
const course=new TrainingCourse(),trainView=new TrainingView($('training'),course);
let trainHold=null,trainEvents={};
function showStartChoices(heading,text){
  showOverlay('home',heading,text);
  $('startChoices').classList.remove('hidden');$('cameraStart').classList.remove('hidden');
  $('overlayEyebrow').textContent='MANCHESTER UNITED · 2046';
}
// Đã chọn cách điều khiển (camera đã sẵn sàng hoặc bàn phím): vào màn hoặc vào bãi tập.
function afterReady(){if(purpose==='training')openTraining();else beginApproach();}
function controlsReady(){return mode==='keyboard'||(mode==='camera'&&cameraValid&&calibrated);}
function play({resume}){
  purpose='play';wantResume=resume;
  closeTraining();title.hide();ambience.setScene('game');applySettings();
  if(controlsReady()){beginApproach();return;}
  showStartChoices(resume?'Chơi tiếp Màn 1':'Giữ cổng mở',resume?'Chọn cách điều khiển rồi Ronaldo đi tiếp từ chốt đã phá.':'Manchester mất điện. Phá 3 chốt MU2026 rồi mở cổng thành.');
}
function startTraining(){
  purpose='training';
  title.hide();ambience.setScene('game');applySettings();
  if(controlsReady()){openTraining();return;}
  showStartChoices('Luyện cử chỉ tay','Chọn cách điều khiển. Nên luyện bằng camera, bàn phím chỉ để xem các bước.');
}
function openTraining(){
  purpose='play';
  game.reset();setExploring(false);clearKeys();handInput.clearGestures();
  course.reset();trainView.setMode(mode);trainHold=null;trainEvents={};
  hideOverlay();screen='training';
  $('training').classList.remove('hidden');$('trainDone').classList.add('hidden');$('trainSkip').classList.remove('hidden');
  document.body.classList.add('in-training');
  $('pauseBtn').disabled=true;
  game.message=mode==='camera'?'Bãi tập: làm theo từng bước bên phải.':'Bãi tập: bấm phím theo từng bước.';
}
function closeTraining(){
  if(screen==='training')screen='game';
  $('training').classList.add('hidden');
  document.body.classList.remove('in-training');
}
function trainingFrame(dt){
  let hold=trainHold||{move:false,guard:false,crouch:false};
  if(mode==='keyboard')hold={move:['w','a','d','arrowup'].some(k=>keys.has(k))||(keys.has('s')&&course.step?.id==='move'),
    guard:keys.has(' '),crouch:(keys.has('s')||keys.has('arrowdown'))&&course.step?.id!=='move'};
  const sig={...hold,...trainEvents};trainEvents={};
  for(const k of ['punch','power','pulse'])if(sig[k]){trainView.react(k);beep(k==='punch'?'hit':k);}
  for(const k of ['guard','crouch','move'])if(sig[k])trainView.react(k);
  if(sig.dash){trainView.react('dash');beep('dash');}
  const before=course.index,progressBefore=Math.floor(course.progress);
  const finished=course.update(sig,dt);
  if(finished){beep('perfect');trainView.render();}
  else if(course.step?.kind==='count'&&Math.floor(course.progress)!==progressBefore)trainView.render();
  if(course.done&&before!==course.index){
    progress.unlock('hoc-viec');
    $('trainDone').classList.remove('hidden');$('trainSkip').classList.add('hidden');$('trainDone').focus();
  }
  trainView.frame(dt);
}
function backToTitle(){
  if(game.phase==='playing')pause('Đã về màn hình chờ.');
  clearKeys();
  ambience.setScene('title');
  title.show();
}
// Đang có trận dở (đang đi giữa các chốt hoặc trận đang tạm dừng) thì menu có nút quay lại.
function canReturn(){
  if(screen==='training')return 'Bãi tập';
  if(exploring&&run.current)return `Màn 1 · tới ${run.current.short}`;
  if(game.phase==='paused'&&run.current)return `Màn 1 · ${run.current.short}`;
  return null;
}
function returnToGame(){title.hide();ambience.setScene('game');}
title=new TitleScreen(progress,{
  play,training:startTraining,unlockAudio:audioUnlock,canReturn,returnToGame,
  thunder:()=>{if(soundOn)ambience.thunder();},
  click:()=>{if(soundOn)ambience.click(progress.settings.sfx);},
  hover:()=>{if(soundOn)ambience.click(progress.settings.sfx,true);},
  settingsChanged:()=>applySettings()
});
progress.onUnlock=showToast;
$('menuBtn').onclick=backToTitle;
$('trainExit').onclick=backToTitle;
$('trainSkip').onclick=()=>{course.skip();trainView.render();if(course.done){$('trainDone').classList.remove('hidden');$('trainSkip').classList.add('hidden');}};
$('trainDone').onclick=()=>{purpose='play';wantResume=false;closeTraining();beginApproach();};
// Bấm hay gõ phím đầu tiên ở bất kỳ đâu thì bật tiếng mưa (trình duyệt chặn âm thanh tự phát).
for(const type of ['pointerdown','keydown'])addEventListener(type,()=>audioUnlock(),{once:true,capture:true});
applySettings();
title.focusFirst();
requestAnimationFrame(frame);
