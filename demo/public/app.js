import {Combat} from './game-core.js';
import {Stage1Run} from './stage1-run.js';
import {HandInput,HAND_CONNECTIONS,CHARGE_HOLD} from './hand-input.js';
import {SpriteScene} from './sprite-scene.js';
import {BrowserHandTracker,WorkerHandTracker} from './hand-tracker.js';

const $=id=>document.getElementById(id);
// Màn 1 v1.9: bốn trận nối nhau (3 chốt + cổng), mỗi trận đánh từng tên một bằng Combat.
const game=new Combat(2), run=new Stage1Run(), handInput=new HandInput();
let scene;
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
}).catch(showArtError);
let mode='none',stream=null,cameraGeneration=0,latest=null,cameraValid=false,calibrated=false;
let lastValid=0,needsNeutral=false,lastResponse=0,poseFps=0,screen='home';
let soundOn=true,audio=null,lastPhase=game.phase,previousTime=performance.now();
let exploring=false,handMove=null,handMoveAt=0,powerKeyAt=null;
// 'worker' = MediaPipe trong luồng phụ (mặc định, không chặn vẽ game); 'browser' = MediaPipe ngay trên trang
// (dự phòng khi trình duyệt không chạy được worker); 'server' = Python cục bộ ở /api/hands.
let tracker=null,trackerEngine='server',handLatency=0;
const keys=new Set(),video=$('video'), capture=document.createElement('canvas');
capture.width=640;capture.height=480;const captureCtx=capture.getContext('2d');
const skeleton=$('skeleton'),ctx=skeleton.getContext('2d');skeleton.width=640;skeleton.height=480;
const CONNECTIONS=HAND_CONNECTIONS;

function cooldownText(readyAt){
  const remaining=readyAt-game.time;
  return remaining>0?`${Math.ceil(remaining)} giây`:'Sẵn sàng';
}

function audioUnlock(){if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume();}
function beep(type){
  if(!soundOn||!audio)return;
  const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);
  const now=audio.currentTime,frequency={hit:180,perfect:740,block:320,hurt:95,kill:480,dodge:500,combo:610,dash:420,pulse:145,power:880}[type];
  if(!frequency)return;o.type=type==='hurt'?'triangle':'sine';o.frequency.setValueAtTime(frequency,now);
  o.frequency.exponentialRampToValueAtTime(frequency*.6,now+.12);
  g.gain.setValueAtTime(.045,now);g.gain.exponentialRampToValueAtTime(.001,now+.16);o.start();o.stop(now+.17);
}
function showOverlay(kind,title,text,action,callback,detail){
  screen=kind;$('overlay').classList.remove('hidden');$('startChoices').classList.add('hidden');
  $('choiceButtons').classList.toggle('hidden',kind!=='choice');
  $('overlayTitle').textContent=title;$('overlayText').textContent=text;
  $('overlayEyebrow').textContent=kind==='won'?'TÍN HIỆU KHẨN TỪ AN':kind==='lost'?'PHÒNG TUYẾN BỊ PHÁ VỠ':kind==='choice'?'QUYẾT ĐỊNH MÀN 1 · PIN DỰ PHÒNG CỔNG THÀNH':'ĐỒNG BỘ RONALDO';
  $('overlayFoot').textContent=detail ?? (mode==='camera'
    ?'Ảnh chỉ được xử lý trên máy, không ghi lại hoặc gửi tới dịch vụ bên ngoài.'
    :'J / K đấm · giữ L rồi thả: đấm nạp lực · Space đỡ · S cúi · ← / → lướt · F xung kích · Esc tạm dừng');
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
  game.reset();
  run.reset();
  scene.reset();
  scene.city.reset();
  clearKeys();
  setExploring(true);
  game.message='AN: “Giữ cổng mở. Bên ngoài vẫn còn người.” Ba chốt MU2026 chặn đường tới cổng thành — phá từng chốt một.';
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
  const enc=run.clear(game);
  if(!enc)return;
  scene.city.clearEncounter(enc.id);
  if(run.finished)return;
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
  $('modeLabel').textContent='BÀN PHÍM';beginApproach();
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
    $('trackingText').textContent='Đang nạp bộ nhận diện bàn tay trong trình duyệt…';
    try{
      if(!tracker){
        try{tracker=await new WorkerHandTracker().init();}
        catch(error){console.warn('Hand worker failed, running in page:',error);tracker=await new BrowserHandTracker().init();}
      }
      trackerEngine=tracker instanceof WorkerHandTracker?'worker':'browser';
    }
    catch(error){
      console.warn('Hand tracker in browser failed, using server:',error);
      tracker=null;trackerEngine='server';
      const health=await fetch('/api/health').then(r=>r.json());
      if(!health.model_ready)throw new Error('Thiếu mô hình nhận diện bàn tay. Xem hướng dẫn trong thư mục demo.');
    }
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
        if(exploring&&screen==='game'){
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
    }else{handMove=null;handInput.clearGestures();game.input(false,false);$('trackingText').textContent='Đưa trọn bàn tay vào khung (thấy cổ tay và đầu ngón), đủ sáng.';}

    if(!drawn)drawSkeleton(data.landmarks);
}
function calibrate(){
  if(!cameraValid||!latest||!handInput.calibrate(latest))return;
  if(game.phase==='playing')game.pause('Đã kết nối lại bàn tay.');
  calibrated=true;needsNeutral=true;
  $('trackingText').textContent='Đã kết nối bàn tay. Tay xanh là tay trái, tay cam là tay phải.';
  $('modeLabel').textContent='CAMERA · CỬ CHỈ BÀN TAY';
  const paused=game.phase==='paused';
  showOverlay('calibrated','BÀN TAY ĐÃ SẴN SÀNG',
    paused?'Mở tay phải sau khi tiếp tục để vào lại trận.':`Tay trái (bên trái màn hình): chỉ ngón trỏ để đi, chỉ ngang để lướt, xòe để đỡ, chữ V để cúi né. Tay phải: nắm để đấm (tay trái đang đỡ vẫn đấm được), giữ nắm ${CHARGE_HOLD} giây rồi xòe để đấm nạp lực, ba ngón để tung sóng xung kích, xòe để đỡ.`,
    paused?'Tiếp tục':'Đi tới khu phố',paused?resume:beginApproach);
}
function keyDown(key,repeat=false){
  key=key.toLowerCase();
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
  }
  keys.delete(key);updateKeyboard();
}
window.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT')return;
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
$('soundBtn').onclick=()=>{soundOn=!soundOn;$('soundBtn').textContent=`Âm thanh: ${soundOn?'bật':'tắt'}`;$('soundBtn').setAttribute('aria-pressed',String(soundOn));};

function frame(now){
  const dt=Math.min(.06,(now-previousTime)/1000);previousTime=now;
  if(exploring&&screen==='game'&&!document.hidden){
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
  for(const event of game.drainEvents()){scene.event(event);beep(event.power?'power':event.type);}
  scene.render(game,dt);
  $('hpText').textContent=String(game.hp);$('hpBar').style.width=`${game.hp}%`;
  $('enemyText').textContent=String(game.enemyHp);$('enemyBar').style.width=`${game.enemyHp/40*100}%`;
  $('kills').textContent=`${String(run.kills(game)).padStart(2,'0')} / ${run.total}`;
  $('enemyState').textContent=game.time<game.staggerUntil?'ĐANG CHOÁNG':
    {approach:'ĐANG TIẾN TỚI',windup:'CHUẨN BỊ TẤN CÔNG',recover:'CƠ HỘI PHẢN CÔNG',dead:'ĐÃ BỊ HẠ'}[game.enemyState];
  $('dashStatus').textContent=cooldownText(game.dashReadyAt);
  $('pulseStatus').textContent=cooldownText(game.pulseReadyAt);
  $('powerStatus').textContent=cooldownText(game.powerReadyAt);
  $('feedback').textContent=game.message;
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
      const stats=`Hạ ${run.kills(game)}/${run.total} địch · ${game.perfects} đỡ hoàn hảo ở trận này · còn ${game.hp} máu.${choiceNote?' '+choiceNote:''}`;
      const retryHp=Math.max(50,run.entryHp);
      showOverlay(game.phase,won?'Đã phá vòng vây!':'Ronaldo đã bị hạ',
        won?'AN: “Đã phá vòng vây! Trạm năng lượng đang bị tấn công. Ronaldo, tiến vào thành phố!”'
          :`Quân MU2026 vẫn giữ ${run.current.label}. Chọn Thử lại chốt để đánh lại đúng trận này với ${retryHp} máu; các chốt đã phá vẫn giữ nguyên.`,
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
  // Kiểm thử/chụp ảnh: thắng ngay trận đang đánh (như hạ hết địch còn lại)
  winEncounter:()=>{
    if(!run.fighting||game.phase!=='playing')return false;
    game.kills=game.total-1;game.enemyHp=10;game.distance=2.5;game.enemyState='recover';game.lastPunch=-1;
    if(game.choiceAfterKill&&!game.choice){game.choice='engineers';scene.city.setChoice('engineers');}
    return game.punch(game.nextHand());
  },
  toggleLayers
};
requestAnimationFrame(frame);
