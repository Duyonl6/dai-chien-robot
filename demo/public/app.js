import {DirectionKeys,isDirection,moveStraight,movementKey} from './direction-keys.js?v=2046-r5';
import {radio} from './character-ui.js';
import {gloveSheet} from './characters.js';
import {Combat, ATTACK_COLORS, ITEM_COOLDOWN} from './game-core.js';
import {Stage1Run,THREE_STAR_CORES} from './stage1-run.js';
import {Stage1Road} from './stage1-road.js';
import {Stage1Arena} from './stage1-arena.js';
import {StageManager} from './stage-manager.js';
import {perkMods} from './perks.js';
import {GLOVES, GLOVE_BY_ID, gloveMods} from './gloves.js';
import {Street,CIVILIANS,SHOP,SNEAK_SPEED,addToBag,takeFromBag,bagCount,BAG_SLOTS} from './street.js';
import {HandInput,HAND_CONNECTIONS,CHARGE_HOLD} from './hand-input.js';
import {SpriteScene} from './sprite-scene.js';
import {BrowserHandTracker,WorkerHandTracker} from './hand-tracker.js';
import {RoadProgress,RetryBag} from './road-progress.js';
import {DIFFICULTIES} from './progress.js';
import {stage1Tuning,RetryHelp} from './stage1-tuning.js';
import {sayFor} from './loi-nhac.js';
import {TitleScreen} from './title-screen.js';
import {Ambience} from './ambience.js';
import {SoundBank,MUSIC_FOR} from './sound-bank.js';
import {TrainingCourse,TrainingView,signalsFromHands} from './training.js';
import {Stage2Battle} from './stage2-battle.js';
import {Stage2Run,Stage2Field,STAGE2_WAVES} from './stage2-run.js';
import {routeFromNearby} from './route-unstick.js';
import {keepOutOfShadow} from './wall-shadow.js';
import {StationB} from './station-b.js';
import {CampaignPlay,foeState} from './campaign-play.js';
import {CampaignStore,campaignFromStage1} from './campaign-carry.js';
import {CAMPAIGN_ITEMS as ITEMS,cardInfo} from './stage2-perks.js';
import {panelsBWanted,applyPanelsB,coresHtml} from './bang-b.js';
import {itemIcon} from './item-art.js';

const $=id=>document.getElementById(id);
// Bảng kiểu B (Duy duyệt 22/12): Trạm tiếp tế, Kho đồ, Chọn thẻ là cảnh trong thế giới game. ?bang=cu để xem lại bảng cũ.
// applyPanelsB thay khung HTML hai bảng (giữ nguyên id) nên phải chạy trước mọi dòng gắn onclick bên dưới.
const panelsB=panelsBWanted();
if(panelsB)applyPanelsB(document);
const stationB=panelsB?new StationB($('stationPanel')):null;
// Người chơi thấy số bản; dòng kỹ thuật (cổng, bộ hình) chỉ hiện khi mở kèm ?v=… để kiểm đúng bản.
document.querySelector('.title-ver').textContent=new URLSearchParams(location.search).has('v')?`v0.8 · ${location.port||location.host} · Asset 2046 · R5`:'Bản thử 0.8';
// Màn 1 v1.9: bốn trận nối nhau (3 chốt + cổng), mỗi trận đánh từng tên một bằng Combat.
// game: trận đang đánh. Sân thử Màn 2 (__demo.stage2) thay bằng Stage2Battle; không gọi thì Màn 1 y như cũ.
let game=new Combat(2);
// run, street, road, game: của Màn 1; vào chiến dịch Màn 2–3 thì campaign-play.js thay bằng của màn đó (host.enter / host.leave).
let run=new Stage1Run();
const handInput=new HandInput();
const progress=new RoadProgress(),retryBag=new RetryBag(), retryHelp=new RetryHelp(), ambience=new Ambience(), bank=new SoundBank(), stages=new StageManager();
const store=new CampaignStore(progress);
let cp=null,stage1Home=null;
let scene,title,street,road,arena;
let stationLatch=null,stationIndex=0,stationOpts=[],handSneak=null,handSneakAt=0;
let invIndex=0,invFrom='game',itemHold=0,runGloves=[];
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
  // Phố (mục 4.6): đồ vật chặn đường, đèn pin không chiếu xuyên nhà.
  street=new Street(run.street,{los:(x0,y0,x1,y1)=>scene.city.sightBlocked(x0,y0,x1,y1)});
  scene.street=street;
  scene.city.extraBlock=(x,y)=>street.blocks(x,y);
  // Rải dần các cụm địch Màn 1 dọc đường tới chốt theo hạt giống ngẫu nhiên; tướng đứng ở cuối cổng.
  road=new Stage1Road({mixedPairsOnly:true,blocked:(x,y)=>scene.city.blocked(x,y),streetBlocks:(x,y)=>street.blocks(x,y)});
  scene.road=road;
  // Di chuyển tự do 2D khi đánh địch (đồng bộ tọa độ thật của từng địch với Combat).
  arena=new Stage1Arena();
  scene.arena=arena;
  stages.register('stage1',{
    title:'Màn 1 · Cổng thành phố',unlocked:true,
    loader:async ()=>({run,street,road,arena,scene,dispose:()=>scene.dispose()})
  }).register('stage2',{
    title:'Màn 2 · Trạm năng lượng',unlocked:true,
    loader:async ()=>({scene})
  }).register('stage3',{
    title:'Màn 3 · Quảng trường trung tâm',unlocked:true,
    loader:async ()=>({scene})
  });
  stages.activate('stage1').catch(()=>{});
} catch(error) {
  showArtError(error);
  throw error;
}
scene.ready.then(()=>{
  trainView.actor=scene.actors?.ronaldo;
  $('cameraStart').disabled=false;
  $('keyboardStart').disabled=false;
  title.setStatus('art','ready');
  // Nạp lười MediaPipe: chỉ tải bộ nhận diện bàn tay khi người chơi thực sự bật camera (giữ nhẹ cho máy chơi bàn phím).
  title.setStatus('hands','standby');
}).catch(error=>{title.setStatus('art','error');showArtError(error);});
let mode='none',stream=null,cameraGeneration=0,latest=null,cameraValid=false,calibrated=false;
let lastValid=0,needsNeutral=false,lastResponse=0,poseFps=0,screen='home';
let soundOn=true,audio=null,lastPhase=game.phase,previousTime=performance.now();
let exploring=false,handMove=null,handMoveAt=0,powerKeyAt=null;
// 'worker' = MediaPipe trong luồng phụ (mặc định, không chặn vẽ game); 'browser' = MediaPipe ngay trên trang
// (dự phòng khi trình duyệt không chạy được worker); 'server' = Python cục bộ ở /api/hands.
let tracker=null,trackerEngine='server',handLatency=0,feedbackSince=0;
const keys=new Set(),video=$('video'), capture=document.createElement('canvas');
const directions=new DirectionKeys(keys,{guardDrift:true});
const padPointers=new Map();
// Ghi mã đã nhận lúc nhấn để nhả đúng hướng nếu bộ gõ đổi ký tự.
const heldCodes=new Map();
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
function audioUnlock(){if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume();ambience.start(audio);bank.start(audio);}
// Nhạc nền theo trạng thái (phiếu 12): màn hình chờ, cảnh kết, hay màn đang chơi. Gọi mỗi khung; cùng bài thì không làm gì.
let lastStep=-1;
function audioFrame(){
  if(!audio)return;
  const onTitle=title?.visible,ending=cp?.ending?.open;
  bank.setScene(onTitle?'title':'game');
  bank.music(onTitle?MUSIC_FOR.title:ending?MUSIC_FOR.ending:MUSIC_FOR[cp?.active?cp.stage:1]);
  // tiếng bước chân robot lúc đi ngoài phố, khoảng 3 bước mỗi giây
  if(!onTitle&&scene?.city?.walking){const k=Math.floor(scene.city.walkClock*3);if(k!==lastStep){lastStep=k;if(soundOn)bank.play('footstep',progress.settings.sfx);}}
}
// Áp cài đặt đã lưu: độ khó, độ nhạy cú đấm, đổi tay, hiện camera, âm lượng.
function applySettings(){
  const s=progress.settings;
  directions.guardDrift=s.guardDrift!==false;
  // Sân thử Màn 2 giữ bảng cũ trong progress.js.
  if(cp?.active){cp.run.difficulty=s.difficulty;game.setTuning(DIFFICULTIES[s.difficulty]);}
  else game.setTuning(s2?DIFFICULTIES[s2.difficulty]:stage1Tuning(s.difficulty));
  handInput.gripSwing=s.punchSensitivity;
  handInput.swapHands=s.leftHanded;
  document.body.classList.toggle('hide-camera',!s.showCamera);
  ambience.setLevel(soundOn?s.music:0);bank.setMusicLevel(soundOn?s.music:0);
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
function showToast(a,head='MỞ THÀNH TÍCH'){
  const t=$('toast');
  t.innerHTML=`<span class="ach-icon" aria-hidden="true">${a.icon}</span><div><em>${head}</em><b>${a.title}</b><small>${a.text}</small></div>`;
  t.classList.remove('hidden');t.style.animation='none';void t.offsetWidth;t.style.animation='';
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),3800);
  beep('perfect');
}
function beep(type){
  if(!soundOn||!audio)return;
  if(bank.play(type,progress.settings.sfx))return;   // file thật đã nạp; chưa có thì phát tiếng bíp cũ
  const o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);
  const now=audio.currentTime,frequency={hit:180,perfect:740,block:320,hurt:95,kill:480,dodge:500,combo:610,dash:420,pulse:145,power:880,shieldBlock:1250,shieldBreak:240,lock:820,deflect:960,armorBlock:1400,plateBreak:210,armorBroken:120,bossPhase:90,bossLand:70,overheat:660,finisher:1000,
    coreOpen:560,coreClose:260,coreBlock:200,pierce:820,jamAim:380,jamDeflect:1080,lampOff:1180,overload:640,linkBlock:300,linked:160,commanderIntro:75}[type];
  if(!frequency)return;o.type=type==='hurt'?'triangle':'sine';o.frequency.setValueAtTime(frequency,now);
  o.frequency.exponentialRampToValueAtTime(frequency*.6,now+.12);
  const volume=.056*progress.settings.sfx;if(volume<=0)return;
  g.gain.setValueAtTime(volume,now);g.gain.exponentialRampToValueAtTime(.001,now+.16);o.start();o.stop(now+.17);
}
// Lần đầu gặp mỗi màu đòn: chữ to giữa màn (game đang chậm 30% trong 1,2 giây).
let bigHintTimer=null;
function showBigHint(color,text){
  const el=$('bigHint'),info=ATTACK_COLORS[color];if(!el||!info)return;
  el.textContent=sayFor(mode,text??info.hint);el.style.setProperty('--hint',info.css);
  el.classList.remove('hidden');el.style.animation='none';void el.offsetWidth;el.style.animation='';
  clearTimeout(bigHintTimer);bigHintTimer=setTimeout(()=>el.classList.add('hidden'),1900);
}
// Trùm cổng thành: thẻ tên mở màn (lời loa gõ từng chữ) và thanh máu lớn ba nấc.
const BOSS_LINE='“Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.”';
let bossTyping=null,finisherUntil=0,shownCores=-1,bossBarPlaced=false;
const hudCache={};
function setText(id,val){const s=String(val);if(hudCache[id]!==s){hudCache[id]=s;$(id).textContent=s;}}
function setWidth(id,pct){const s=`${pct.toFixed(1)}%`;if(hudCache['w:'+id]!==s){hudCache['w:'+id]=s;$(id).style.width=s;}}
function showBossCard(name='TƯỚNG GÁC CỔNG',small='CHỈ HUY MU2026',say=BOSS_LINE,who='boss'){
  const el=$('bossCard'),line=$('bossLine');el.classList.remove('hidden');line.textContent='';el.classList.toggle('an-line',who==='an');
  el.querySelector('b').textContent=name;el.querySelector('small').textContent=small;
  let i=0;clearInterval(bossTyping);
  bossTyping=setInterval(()=>{line.textContent=say.slice(0,++i);if(i>=say.length)clearInterval(bossTyping);},say.length>60?22:who==='an'||say!==BOSS_LINE?34:55);
}
function hideBossCard(){clearInterval(bossTyping);$('bossCard').classList.add('hidden');}
function updateBossBar(){
  const b=game.boss,bar=$('bossBar');
  if(game.phase!=='intro'&&!$('bossCard').classList.contains('hidden'))hideBossCard();
  document.body.classList.toggle('boss-intro',game.phase==='intro');
  const show=!!b&&!b.def.core&&b.state!=='dead'&&game.phase!=='intro'&&!exploring;
  bar.classList.toggle('hidden',!show);
  if(!show){bossBarPlaced=false;return;}
  // Chỉ đo layout khi thanh máu trùm mới hiện (tránh ép trình duyệt reflow 60 lần/giây).
  if(!bossBarPlaced){
    bossBarPlaced=true;
    const sc=$('scene').getBoundingClientRect(),bb=bar.getBoundingClientRect();
    let bottom=document.querySelector('.hud')?.getBoundingClientRect().bottom??sc.top;
    const q=document.querySelector('.quest')?.getBoundingClientRect();
    if(q&&q.height&&q.right>bb.left&&q.left<bb.right)bottom=Math.max(bottom,q.bottom);
    bar.style.top=`${Math.round(bottom-sc.top+8)}px`;
  }
  setWidth('bossFill',b.hp/b.maxHp*100);
  const overheat=game.time<b.overheatUntil;
  $('bossPhase').textContent=b.bossPhase===1?`GIAI ĐOẠN 1 · GIÁP CHỈ HUY ${b.plates}/4`
    :b.bossPhase===2?(b.mode==='bridge'?'GIAI ĐOẠN 2 · TRÊN CẦU HÀNG · LƯỚT NÉ TÊN LỬA':'GIAI ĐOẠN 2 · ĐÃ NHẢY XUỐNG')
    :overheat?'GIAI ĐOẠN 3 · QUÁ NHIỆT — ĐẤM ×1,5':'GIAI ĐOẠN 3 · NỔI GIẬN';
  bar.classList.toggle('enraged',b.bossPhase===3);
  const plates=$('bossPlates').children;
  for(let i=0;i<plates.length;i++)plates[i].classList.toggle('gone',i>=b.plates);
  $('bossPlates').classList.toggle('hidden',b.bossPhase!==1);
}
// ---- Đi phố (kịch bản v2.0 mục 4.6) ----
function streetFrame(dt,sneaking){
  const pl=scene.city.player;
  for(const ev of street.update(dt,pl,{sneaking})){const t=streetEvent(ev);if(t)game.message=t;}
  if(!exploring)return;
  const st=street.stationAt(pl);
  if(st&&stationLatch!==st.id&&screen==='game'){stationLatch=st.id;openStation(st);}
  if(!st)stationLatch=null;
}
function streetPunch(){
  if(!exploring||screen!=='game'||title.visible)return;
  scene.roamSwing=0;
  const r=street.punch(scene.city.player,scene.city.facing);
  if(!r.hit){beep('dash');return;}
  beep(r.hit==='takedown'?'finisher':r.hit==='patrol'?'bossPhase':r.hit==='crate'||r.hit==='chest'?'kill':'hit');
  const parts=[];
  for(const ev of r.events){const t=streetEvent(ev);if(t)parts.push(t);}
  if(parts.length&&exploring)game.message=parts.join(' · ');
  if(exploring)saveRun();
}
// Một sự kiện ngoài phố: cộng lõi, máu, đồ; mở găng, thành tích. Trả một mẩu lời nhắn (nếu có).
function streetEvent(ev){
  switch(ev.type){
    case 'cores':run.addCores(ev.n);scene.event({type:'streetCores',x:ev.x,y:ev.y,n:ev.n});return `+${ev.n} lõi`;
    case 'heal':run.hp=Math.min(run.maxHp,run.hp+ev.n);game.hp=run.hp;return `bình sửa chữa nhỏ +${ev.n} máu`;
    case 'crate':return 'Thùng vỡ';
    case 'carHit':return ev.hits<3?`Xe hỏng lún xuống (${ev.hits}/3)`:null;
    case 'carWreck':return ev.shortcut?`Xe bốc cháy rồi tắt — đã mở ${ev.shortcut}!`:'Xe bốc cháy rồi tắt';
    case 'rescueHit':{
      if(ev.hits>=3)return null;
      return ev.id==='dan-d'?`Nhấc xe cháy (${ev.hits}/3) — nhanh lên, lửa sắp bùng lại!`
        :ev.id==='dan-c'?`Cọc trói nứt (${ev.hits}/3)`:`Đống đổ nát lung lay (${ev.hits}/3)`;
    }
    case 'rescue':scene.event(ev);progress.count('rescues');return `Đã cứu một người (${street.rescuedCount}/${cp?.active?cp.data.civilians.length:CIVILIANS.length})!`;
    case 'reveal':return `Người dân chỉ chỗ rương ẩn ${ev.chest.label} (đã đánh dấu trên bản đồ)`;
    case 'allRescued':{
      if(cp?.active)return cp.rescuedAll();
      progress.unlock('khong-bo-ai');
      const g=progress.unlockGlove('tesla');
      return 'AN: “Bên ngoài vẫn còn người — và ta vừa đưa họ về.”'+(g?` Mở khóa ${g.name}!`:'');
    }
    case 'chest':return 'Mở rương ẩn';
    case 'item':return `nhặt được ${ITEMS[ev.id].name}`;
    case 'bagFull':return `túi đầy, ${ITEMS[ev.id].name} đổi thành 5 lõi`;
    case 'glove':{const g=progress.unlockGlove(ev.id);return g?`Mở khóa ${g.name}!`:null;}
    case 'takedown':progress.count('takedowns');return 'HẠ GỌN lính tuần';
    case 'flare':return 'Lửa bùng lại! Đấm đủ 3 cú trong 4 giây.';
    case 'detected':startPatrolFight(ev.patrol);return null;
  }
  return null;
}
// Bị lính tuần phát hiện: còi báo động, chốt kế tiếp thêm một lính súng, đánh ngay tại chỗ.
function startPatrolFight(patrol){
  if(!exploring)return;
  if(mode==='camera'&&(!cameraValid||!calibrated)){street.calmPatrol(patrol.id);return;}
  street.addAlarm(cp?.active?cp.alarmId:scene.city.activeEncounter());
  closeStation();
  setExploring(false);
  scene.city.freeRoam=false;scene.city.path.length=0;
  retryBag.capture(run);
  run.enterPatrol(game,patrol);
  arena.begin(scene.city.player,game,patrol,cityBlocked);
  scene.reset();clearCombatKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  hideOverlay();$('pauseBtn').disabled=false;lastPhase='playing';
  beep('bossPhase');
  saveRun();
}
// Hai trục thế giới của bản đồ chéo. Chỉ gợi ý khi có một lối chéo thoáng.
function cornerExit(city){
  const {x,y}=city.player, step=.29;
  const dx=Number(city.blocked(x-step,y))-Number(city.blocked(x+step,y));
  if(!dx)return '';
  const dy=Number(city.blocked(x,y-step))-Number(city.blocked(x,y+step));
  if(!dy||city.blocked(x+dx*step,y+dy*step))return '';
  return dx===dy ? (dx>0?'S':'W') : (dx>0?'D':'A');
}
function updateStreetHint(){
  const el=$('streetHint');
  if(!el)return;
  const show=exploring&&screen==='game'&&!title.visible&&street;
  let text='',exit='';
  if(show){
    const pl=scene.city.player,cam=mode==='camera';
    const hit=cam?'nắm tay phải':'J';
    const t=street.target(pl,scene.city.facing);
    if(t?.kind==='takedown')text=`HẠ GỌN · ${hit}`;
    else if(t?.kind==='crate')text=`Đấm vỡ thùng · ${hit}`;
    else if(t?.kind==='car')text=`Đấm xe hỏng ${street.carHits(t.obj)}/3 · ${hit}`;
    else if(t?.kind==='civilian')text=`Đấm cứu người ${street.rescueHits(t.obj)}/3 · ${hit}`;
    else if(t?.kind==='chest')text=`Đấm mở rương · ${hit}`;
    else if(t?.kind==='patrol')text=`Đấm từ phía trước sẽ bị phát hiện · ${hit}`;
    if(!cam&&!text&&!scene.city.walking)exit=cornerExit(scene.city);
    if(exit)text=`Vướng góc · Giữ ${exit} để đi ra`;
    else if(scene.sneaking)text=`ĐANG LẺN${text?' · '+text:''}`;
  }
  el.textContent=text;
  el.classList.toggle('hidden',!text);
  el.classList.toggle('corner-exit',!!exit);
  el.classList.toggle('takedown',text.includes('HẠ GỌN'));
}
// ---- Trạm tiếp tế AN: mua vật phẩm bằng lõi ----
// Lưu đúng chỗ: Màn 1 vào stage1, Màn 2–3 vào phần chiến dịch.
function saveRun(){if(cp?.active)cp.save();else progress.saveStage1(run,road);}
function openStation(st){
  if(screen!=='game'||run.hand||title.visible)return;
  screen='station';stationIndex=0;
  clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  renderStation();
  $('stationPanel').classList.remove('hidden');
  beep('perfect');
}
function closeStation(){
  if(screen!=='station')return;
  $('stationPanel').classList.add('hidden');screen='game';clearKeys();handInput.clearGestures();
}
function renderStation(){
  stationOpts=[...(cp?.active?cp.shop():SHOP.map(id=>({kind:'buy',id}))),...(bagCount(run.street.bag,'sua-chua')?[{kind:'use',id:'sua-chua'}]:[]),{kind:'inv'},{kind:'leave'}];
  stationIndex=Math.min(stationIndex,stationOpts.length-1);
  const full=run.street.bag.length>=BAG_SLOTS;
  if(stationB){
    stationB.render({opts:stationOpts,index:stationIndex,items:ITEMS,cores:run.cores,hp:run.hp,maxHp:run.maxHp,bag:run.street.bag,bagSlots:BAG_SLOTS,mode,
      canBuy:id=>!full||run.street.bag.some(s=>s.id===id&&s.n<3)},
      {pick:i=>{stationIndex=i;stationActivate();},hover:i=>{stationIndex=i;markStation();}});
    return;
  }
  $('spList').innerHTML=stationOpts.map((o,i)=>{
    if(o.kind==='leave')return `<button type="button" class="sp-opt leave" data-i="${i}"><kbd>${i+1}</kbd><b>Rời trạm</b><span>Đi tiếp</span></button>`;
    if(o.kind==='inv')return `<button type="button" class="sp-opt leave" data-i="${i}"><kbd>${i+1}</kbd><b>Kho đồ</b><span>Đổi găng, chọn đồ cho ô nhanh</span></button>`;
    const it=ITEMS[o.id];
    if(o.kind==='sell')return `<button type="button" class="sp-opt use" data-i="${i}"><kbd>${i+1}</kbd><i>${art(o.id)}</i><b>Bán lại ${it.name}</b><span>Không dùng được ở màn này</span><em>+◈ ${o.price}</em></button>`;
    if(o.kind==='use')return `<button type="button" class="sp-opt use" data-i="${i}"><kbd>${i+1}</kbd><i>${art(o.id)}</i><b>Dùng ${it.name}</b><span>+30 máu (${run.hp}/${run.maxHp})</span></button>`;
    const can=run.cores>=it.price&&(!full||run.street.bag.some(s=>s.id===o.id&&s.n<3));
    return `<button type="button" class="sp-opt ${can?'':'off'}" data-i="${i}"><kbd>${i+1}</kbd><i>${art(o.id)}</i><b>${it.name}</b><span>${it.text}</span><em>◈ ${it.price}</em></button>`;
  }).join('');
  [...$('spList').children].forEach((b,i)=>{b.onclick=()=>{stationIndex=i;stationActivate();};b.onmouseenter=()=>{stationIndex=i;markStation();};});
  markStation();
  const slots=[...run.street.bag];while(slots.length<BAG_SLOTS)slots.push(null);
  $('spBag').innerHTML=`<small>TÚI ĐỒ · ◈ ${run.cores} lõi</small><div>${slots.map(s=>s?`<span title="${ITEMS[s.id].name}">${art(s.id)}<b>${s.n}</b></span>`:'<span class="empty"></span>').join('')}</div>`;
  $('spHint').textContent=mode==='camera'
    ?'Chỉ ngón trỏ trái sang ngang để đổi mục · nắm tay phải để chọn. Trong trận: giữ ngón trỏ phải 1 giây để dùng đồ ở ô nhanh.'
    :'Phím số hoặc ↑/↓ rồi Enter · Esc rời trạm. Trong trận: Q dùng đồ ở ô nhanh.';
}
function markStation(){if(stationB)return stationB.mark(stationIndex);[...$('spList').children].forEach((b,i)=>b.classList.toggle('sel',i===stationIndex));}
function stationMove(d){const n=stationOpts.length;if(!n)return;stationIndex=(stationIndex+d+n)%n;markStation();beep('dash');}
function stationActivate(){
  const o=stationOpts[stationIndex];if(!o)return;
  if(o.kind==='leave'){closeStation();return;}
  if(o.kind==='inv'){$('stationPanel').classList.add('hidden');screen='game';openInventory('station');return;}
  const nope=msg=>{const b=stationB?stationB.el(stationIndex):$('spList').children[stationIndex];b?.classList.remove('nope');void b?.offsetWidth;b?.classList.add('nope');beep('hurt');if(msg)game.message=msg;};
  if(o.kind==='sell'){
    takeFromBag(run.street.bag,o.id);run.cores+=o.price;
    if(run.quick===o.id)run.quick=null;
    game.message=`Đã bán lại ${ITEMS[o.id].name} (+${o.price} lõi).`;
  }else if(o.kind==='use'){
    if(run.hp>=run.maxHp)return nope('Máu đang đầy.');
    takeFromBag(run.street.bag,o.id);run.hp=Math.min(run.maxHp,run.hp+30);game.hp=run.hp;
    game.message=`Đã dùng ${ITEMS[o.id].name}: ${run.hp}/${run.maxHp} máu.`;
  }else{
    const it=ITEMS[o.id];
    if(run.cores<it.price)return nope(`Thiếu lõi: cần ${it.price}.`);
    if(!addToBag(run.street.bag,o.id))return nope('Túi đầy (6 ô, mỗi loại tối đa 3).');
    run.cores-=it.price;
    game.message=`Đã mua ${it.name} (−${it.price} lõi).`;
  }
  beep('combo');saveRun();renderStation();
}

// ---- Biểu tượng vẽ bằng Flow (đợt 6): assets/icons/<tên>.webp ----
// 16 thẻ dùng chung 8 huy hiệu; thẻ hiếm có quầng vàng (CSS .pcard.rare).
const PERK_ART={'nam-dam-thep':'the-dam','bua-pha-khien':'the-dam','luot-gio':'the-luot','luot-phan-don':'the-luot',
  'do-thep':'the-do','khien-gai':'the-do','khung-gia-co':'the-do','phan-kich-sam':'the-set','cuong-no':'the-set',
  'song-rong':'the-song','song-dien':'the-song','loi-nap-nhanh':'the-sao','nam-cham-loi':'the-sao',
  'nhip-tim':'the-tim','combo-dai':'the-vong','tai-che-giap':'the-vong'};
const art=(name,cls='')=>`<img class="art ${cls}" src="${itemIcon(name,panelsB)}" alt="" draggable="false">`;
const perkArt=(id,cls='')=>{const a=PERK_ART[id]??cardInfo(id)?.art;return a?art(a,cls):cardInfo(id)?.icon??'';};

// ---- Ô nhanh và kho đồ (kịch bản v2.0 mục 4.7) ----
const fmt=n=>String(+(+n).toFixed(2)).replace('.',',');
function useQuickItem(){
  if(game.phase!=='playing')return;
  const id=run.useQuick(game);
  if(!id){beep('hurt');return;}
  beep(id==='emp'?'pulse':id==='pin-qua-tai'?'power':'combo');
  // Cất túi sau khi thắng, thử lại sẽ khôi phục túi khi vào trận.
}
// Ngoài trận: Q hoặc giữ ngón trỏ phải khi đi phố dùng đồ ở ô nhanh (chỉ đồ dùng được ngoài trận).
function quickOutside(){
  if(!exploring||screen!=='game')return;
  const id=run.quick;
  if(!id||!bagCount(run.street.bag,id)){game.message='Ô nhanh trống. Mở kho đồ (I) để chọn đồ.';beep('hurt');return;}
  const msg=run.useOutside(id);
  if(!msg){
    game.message=id==='sua-chua'?'Máu đang đầy.':id==='loi-tinh-khiet'?'Đã dùng Lõi tinh khiết rồi, chờ lần chọn thẻ tới.':`${ITEMS[id].name} chỉ dùng được trong trận.`;
    beep('hurt');return;
  }
  game.hp=run.hp;game.message=msg;beep('combo');saveRun();
}
function updateQuickSlot(){
  const el=$('skillItem');if(!el)return;
  const id=run.quick,n=run.quickCount();
  const ico=el.querySelector('.sk-ico');
  if(ico.dataset.id!==(id??'')){ico.dataset.id=id??'';ico.innerHTML=id?art(id):'·';}
  el.querySelector('.sk-n').textContent=id&&n?n:'';
  const left=Math.max(0,game.itemReadyAt-game.time);
  const fighting=!exploring&&game.phase==='playing';
  el.style.setProperty('--cd',fighting?(left/ITEM_COOLDOWN).toFixed(3):'0');
  el.style.setProperty('--hold',(mode==='camera'?itemHold:0).toFixed(3));
  el.querySelector('b').textContent=fighting&&left>0?Math.ceil(left):'';
  el.classList.toggle('ready',!!(id&&n)&&(!fighting||left<=0));
  el.classList.toggle('empty',!(id&&n));
  el.title=id?`${ITEMS[id].name} ×${n}`:'Ô nhanh trống';
}
// Ô trong kho: 0–5 là túi, 6–10 là găng.
function invCell(i){
  if(i<6){const s=run.street.bag[i];return s?{kind:'item',id:s.id,n:s.n}:{kind:'empty'};}
  const g=GLOVES[i-6];return {kind:'glove',id:g.id,locked:!progress.hasGlove(g.id),worn:progress.glove===g.id};
}
function openInventory(from='game'){
  if(!(exploring||cp?.resting)||screen!=='game'||run.hand||title.visible)return;
  invFrom=from;screen='inventory';
  const worn=GLOVES.findIndex(g=>g.id===progress.glove);
  invIndex=run.street.bag.length?0:6+Math.max(0,worn);
  clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  renderInventory();
  $('invPanel').classList.remove('hidden');
  beep('dash');
}
function closeInventory(){
  if(screen!=='inventory')return;
  $('invPanel').classList.add('hidden');screen='game';clearKeys();handInput.clearGestures();
  if(invFrom==='station'){const st=street.stationAt(scene.city.player);if(st)openStation(st);}
  else if(cp?.active)cp.resumed();
}
function invMove(d){invIndex=(invIndex+d+11)%11;renderInventory();beep('dash');}
function invJump(){invIndex=invIndex<6?6+Math.max(0,GLOVES.findIndex(g=>g.id===progress.glove)):0;renderInventory();beep('dash');}
function invActions(c){
  const usable=c.kind==='item'&&(c.id==='sua-chua'?run.hp<run.maxHp:c.id==='loi-tinh-khiet'?!run.pureNext:false);
  return {
    equip:c.kind==='glove'&&!c.locked&&!c.worn&&!cp?.glovesLocked,
    use:usable,
    quick:c.kind==='item'&&c.id!=='loi-tinh-khiet'&&run.quick!==c.id&&!cp?.dimItem(c.id)
  };
}
function invActivate(kind){
  const c=invCell(invIndex),a=invActions(c);
  if(kind==='primary')kind=a.equip?'equip':a.use?'use':a.quick?'quick':null;
  if(!kind||!a[kind]){
    beep('hurt');
    const el=$('invDetail');el.classList.remove('nope');void el.offsetWidth;el.classList.add('nope');
    return;
  }
  if(kind==='equip'){
    progress.equipGlove(c.id);equipGlove(c.id);
    game.message=`Đã đeo ${GLOVE_BY_ID[c.id].name}.`;
  }else if(kind==='use'){
    game.message=run.useOutside(c.id)??game.message;game.hp=run.hp;
    if(invIndex>=run.street.bag.length&&invIndex<6)invIndex=Math.max(0,run.street.bag.length-1);
  }else if(kind==='quick'){
    run.setQuick(c.id);game.message=`Ô nhanh: ${ITEMS[c.id].name}.`;
  }
  beep('combo');saveRun();renderInventory();
}
function equipGlove(id){
  game.setGlove(id);
  const actor=scene.actors?.ronaldo,key=gloveSheet(id);
  if(!actor||actor.image(key))return;
  actor.load(key).then(()=>{
    if(screen==='inventory'&&progress.glove===id)renderInventory();
  }).catch(()=>console.warn('Giữ hình Ronaldo cơ bản vì chưa tải được',key));
}
function renderInventory(){
  const m=game.mods,base=gloveMods(perkMods([]),m.glove),g=GLOVE_BY_ID[m.glove];
  const up=(better,text)=>`<td class="${better?'up':''}">${text}</td>`;
  const perfect=game.perfectWindow+m.perfectBonus;
  $('invStats').innerHTML=[
    ['Máu',up(run.maxHp>100,`${run.hp}/${run.maxHp}`)],
    ['Đấm thường',up(m.punchBonus>0,`${m.punch+m.punchBonus}`)],
    ['Khoảng cách cú',up(false,`${fmt(m.punchGap)} giây`)],
    ['Đấm nạp lực',up(m.chargeHold<base.chargeHold||m.powerHeavyBonus>0,`${m.powerDamage} · giữ ${fmt(m.chargeHold)} giây`)],
    ['Phản kích',up(m.counterDamage>base.counterDamage,`${m.counterDamage}`)],
    ['Đỡ hoàn hảo',up(m.perfectBonus>0,`${fmt(perfect)} giây`)],
    ['Cửa sổ combo',up(m.comboWindow>base.comboWindow,`${fmt(m.comboWindow)} giây`)],
    ['Hồi lướt · nạp · sóng',up(m.dashCooldown<base.dashCooldown||m.powerCooldown<base.powerCooldown||m.pulseCooldown<base.pulseCooldown,
      `${fmt(m.dashCooldown)} · ${fmt(m.powerCooldown)} · ${fmt(m.pulseCooldown)} giây`)]
  ].map(([k,v])=>`<tr><th>${k}</th>${v}</tr>`).join('');
  const quickN=run.quickCount();
  $('invGloveSlot').innerHTML=`<i>${art('gang-'+m.glove)}</i><small>GĂNG</small>`;
  $('invQuickSlot').innerHTML=run.quick?`<i>${art(run.quick)}</i><b>${quickN}</b><small>Ô NHANH</small>`:`<i class="dim">·</i><small>Ô NHANH</small>`;
  $('invSprite').style.setProperty('--glove',g.color);
  const img=scene.actors?.ronaldo?.image(gloveSheet(m.glove))??scene.actors?.ronaldo?.image('base');
  if(img)$('invSprite').style.backgroundImage='url("'+img.src+'")';
  const bag=[];for(let i=0;i<6;i++){const c=invCell(i);
    bag.push(c.kind==='item'
      ?`<button type="button" class="inv-cell${i===invIndex?' sel':''}${run.quick===c.id?' quick':''}${cp?.dimItem(c.id)?' dim':''}" data-i="${i}" title="${ITEMS[c.id].name}"><i>${art(c.id)}</i><b>${c.n}</b></button>`
      :`<button type="button" class="inv-cell empty${i===invIndex?' sel':''}" data-i="${i}"></button>`);}
  $('invBag').innerHTML=bag.join('');
  $('invGloves').innerHTML=GLOVES.map((gl,k)=>{const c=invCell(6+k);
    return `<button type="button" class="inv-glove${c.locked?' locked':''}${c.worn?' worn':''}${6+k===invIndex?' sel':''}" data-i="${6+k}">
      <i>${art('gang-'+gl.id,c.locked?'locked':'')}</i><b>${gl.name}</b><span>${c.locked?`Mở khóa: ${gl.how}`:`${gl.punch} đấm · ${fmt(gl.gap)} giây · nạp ${gl.power}`}</span></button>`;}).join('');
  for(const el of document.querySelectorAll('#invBag [data-i],#invGloves [data-i]')){
    el.onclick=()=>{invIndex=Number(el.dataset.i);renderInventory();};
    el.ondblclick=()=>{invIndex=Number(el.dataset.i);invActivate('primary');};
  }
  const c=invCell(invIndex),a=invActions(c);
  let detail='';
  if(c.kind==='item'){
    const it=ITEMS[c.id];
    const where=cp?.dimItem(c.id)?'Không dùng được ở màn này':c.id==='sua-chua'?'Trong và ngoài trận':c.id==='loi-tinh-khiet'?'Ngoài trận':'Trong trận';
    detail=`<b>${art(c.id,'sm')} ${it.name} ×${c.n}</b><p>${it.text}.</p><small>Dùng: ${where}${run.quick===c.id?' · đang ở ô nhanh':''}${c.id==='loi-tinh-khiet'&&run.pureNext?' · đã kích hoạt':''}</small>`;
  }else if(c.kind==='glove'){
    const gl=GLOVE_BY_ID[c.id];
    detail=c.locked?`<b>${art('gang-'+gl.id,'sm locked')} ${gl.name}</b><p>Chưa mở khóa.</p><small>Cách mở: ${gl.how}</small>`
      :`<b style="color:${gl.color}">${art('gang-'+gl.id,'sm')} ${gl.name}${c.worn?' · đang đeo':''}</b><p>${gl.text}</p><small>Đấm ${gl.punch} · cách ${fmt(gl.gap)} giây · nạp lực ${gl.power}, giữ ${fmt(gl.hold)} giây</small>`;
  }else detail='<b>Ô trống</b><p>Mua đồ ở trạm tiếp tế hoặc mở rương ẩn.</p>';
  $('invDetail').innerHTML=detail;
  $('invEquip').disabled=!a.equip;$('invUse').disabled=!a.use;$('invQuick').disabled=!a.quick;
  $('invPerks').innerHTML=run.perks.length?run.perks.map(id=>`<span title="${cardInfo(id).text}${cp?.dimCard(id)?' (không có tác dụng ở màn này)':''}"${cp?.dimCard(id)?' class="dim"':''}>${perkArt(id,'sm')} ${cardInfo(id).name}</span>`).join(''):'<em>Chưa có thẻ nâng cấp</em>';
  $('invCores').innerHTML=coresHtml(run.cores,panelsB);
  $('invHint').textContent=mode==='camera'
    ?'Chỉ ngón trỏ trái sang ngang để đổi ô · nắm tay phải để trang bị / dùng / đặt vào ô nhanh.'
    :'←/→ đổi ô · ↑/↓ sang túi hoặc găng · Enter chọn · E trang bị · U dùng · Q đặt vào ô nhanh · Esc đóng.';
}

// ---- Thẻ nâng cấp sau mỗi chốt (kịch bản v2.0 mục 4.5) ----
let cardIndex=0,choiceIndex=0;
function cardHtml(id,i){
  const c=cardInfo(id);
  return `<button type="button" class="pcard ${c.rare?'rare':''}" data-i="${i}"><kbd>${i+1}</kbd><i class="pc-icon">${perkArt(c.id)}</i><div class="pc-body"><b>${c.name}</b><span>${c.text}</span><em>${c.rare?'HIẾM':'THƯỜNG'}${c.stack>1?' · CHỒNG 2':''}</em></div></button>`;
}
function renderCards(){
  const hand=run.hand??[];
  cardIndex=Math.min(cardIndex,Math.max(0,hand.length-1));
  $('cpCards').innerHTML=hand.map(cardHtml).join('');
  [...$('cpCards').children].forEach((b,i)=>{b.onclick=()=>pickCard(i);b.onmouseenter=()=>{cardIndex=i;markCard();};});
  markCard();
  $('cpCores').innerHTML=coresHtml(run.cores,panelsB);
  const cost=run.rerollCost;
  $('cpReroll').innerHTML=`Đổi bộ thẻ · ${cost} lõi <kbd>R</kbd>`;
  $('cpReroll').disabled=run.cores<cost;
  $('cpTaken').innerHTML=run.perks.length?run.perks.map(id=>`<span>${perkArt(id,'sm')} ${cardInfo(id).name}</span>`).join(''):'';
  $('cpHint').textContent=mode==='camera'
    ?'Chỉ ngón trỏ trái sang ngang để đổi thẻ đang sáng · nắm tay phải để chọn'
    :`Phím ${hand.map((_,i)=>i+1).join('/')} hoặc ←/→ rồi Enter · bấm chuột vào thẻ`;
}
function markCard(){[...$('cpCards').children].forEach((b,i)=>b.classList.toggle('sel',i===cardIndex));}
function moveCard(d){const n=run.hand?.length??0;if(!n)return;cardIndex=(cardIndex+d+n)%n;markCard();beep('dash');}
function openCards(){
  if(!run.hand||screen!=='game'||!(exploring||cp?.resting)||title.visible)return;
  stopWalking();
  screen='cards';cardIndex=0;renderCards();
  $('cardPick').classList.remove('hidden');
  clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
}
function closeCards(){$('cardPick').classList.add('hidden');if(screen==='cards')screen='game';clearKeys();handInput.clearGestures();}
function pickCard(i){
  const id=run.hand?.[i];if(!id)return;
  const card=run.pick(id);if(!card)return;
  game.setPerks(run.perks);game.hp=run.hp;
  saveRun();
  closeCards();beep('perfect');
  game.message=`AN: Đã lắp “${card.name}” — ${card.text}.`;
  if(cp?.active)cp.resumed();
}
function rerollCards(){
  if(run.reroll()){renderCards();saveRun();beep('combo');return;}
  const b=$('cpReroll');b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope');beep('hurt');
}
$('cpReroll').onclick=rerollCards;
function markChoice(){[...document.querySelectorAll('#choiceButtons button')].forEach((b,i)=>b.classList.toggle('sel',i===choiceIndex));}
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
  if(game.bossEntry)retryBag.capture(run);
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
  game.input(keys.has(' '),keys.has('c')||keys.has('arrowdown'));
  for(const b of document.querySelectorAll('[data-key]')){
    const k=b.dataset.key;
    const on=k==='w'?(keys.has('w')||keys.has('a')||keys.has('s')||keys.has('d')):keys.has(k);
    b.classList.toggle('active',on);
  }
}
function clearKeys(){heldCodes.clear();padPointers.clear();directions.clear();keys.clear();powerKeyAt=null;updateKeyboard();}
// Giữ nguyên phím di chuyển WASD mà tay người chơi đang nhấn khi chuyển giữa đi phố ↔ vào trận để không bị khựng.
function clearCombatKeys(){
  for(const k of ['arrowleft','arrowright','arrowup','arrowdown'])directions.release(k);
  for(const k of [...keys])if(!['w','a','s','d'].includes(k))keys.delete(k);
  powerKeyAt=null;updateKeyboard();
}
function setExploring(active){
  exploring=active;
  $('exploreActions').classList.toggle('hidden',!active);
  $('scene').closest('.viewport').classList.toggle('exploring',active);
}

function toggleLayers(){
  scene.city.showLayers=!scene.city.showLayers;
  $('layersBtn').setAttribute('aria-pressed',String(scene.city.showLayers));
}

function dismissPanels(){
  for(const id of ['invPanel','cardPick','stationPanel'])$(id).classList.add('hidden');
}
function beginApproach(){
  if(mode==='camera'&&(!cameraValid||!calibrated))return;
  const resume=wantResume&&progress.hasContinue;wantResume=false;
  dismissPanels();
  closeTraining();
  applySettings();
  run.reset();
  runGloves=[];
  street.load(run.street);stationLatch=null;
  equipGlove(progress.glove);
  game.setPerks([]);
  game.reset();retryHelp.reset();
  scene.reset();
  scene.city.reset();
  updateChoiceBadge();
  clearKeys();
  setExploring(true);
  game.message='AN: “Phá từng chốt một.”';
  if(resume){
    // Chơi tiếp: mở lại barie các chốt đã phá, đặt Ronaldo ở chốt phá gần nhất, giữ máu đã lưu.
    const cleared=progress.restoreStage1(run);
    street.load(run.street);
    for(const id of cleared)scene.city.clearEncounter(id);
    if(cleared.length){
      scene.city.snapToEncounter(cleared.at(-1));
      const p=scene.city.player;scene.city.camera={x:(p.x-p.y)*48,y:(p.x+p.y)*24};
    }
    game.setPerks(run.perks);
    game.hp=run.hp;
    game.message=`AN: Chơi tiếp từ ${run.current.short}. Ronaldo còn ${run.hp} máu, ${run.cores} lõi.`;
  }else{
    // Chơi mới Màn 1: bỏ phần mang sang và ba quyết định của lần trước (kịch bản 5.9).
    store.clear();store.resetStage1Stats();
    progress.clearStage1();
    progress.count('plays');
    game.seenColors.clear();
  }
  road.reset(run.cardSeed,run.cleared,resume?progress.data.stage1.road:null);
  arena.end();
  hideOverlay();
  if(run.hand)openCards();
  $('pauseBtn').disabled=true;
  lastPhase=game.phase;
}

// Đụng độ một cụm địch đang đứng dọc đường tới chốt: đánh ngay tại chỗ trên phố.
function startRoadFight(squad){
  if(!exploring)return;
  if(mode==='camera'&&(!cameraValid||!calibrated)){game.message='AN: Đưa tay vào khung camera để bắt đầu đánh.';return;}
  closeStation();
  setExploring(false);
  scene.city.freeRoam=false;scene.city.path.length=0;
  retryBag.capture(run);
  road.enterSquad(run,game,squad);
  arena.begin(scene.city.player,game,squad,cityBlocked);
  scene.reset();clearCombatKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  hideOverlay();$('pauseBtn').disabled=false;lastPhase='playing';
}

// Chỗ đang đánh, để biết người chơi có thua lặp lại đúng chỗ đó không (tiếp sức, stage1-tuning.js).
function fightPlace(){
  if(road.activeSquad)return 'duong:'+road.activeSquad.id;
  if(run.patrolFight)return 'tuan:'+run.patrolFight.id;
  return 'chot:'+run.current?.id+(game.bossEntry?':trum':'');
}
function applyRetryHelp(){game.hp=retryHelp.hp(fightPlace(),game.hp,game.maxHp);}

// Vào trận ở chốt kế tiếp (retry: đánh lại đúng trận vừa thua, máu lúc vào trận, tối thiểu 50)
function beginGame(retry=false){
  if(mode==='camera'&&(!cameraValid||!calibrated))return;
  if(retry===true)retryBag.restore(run);
  else retryBag.capture(run);
  if(retry===true&&road.activeSquad){
    setExploring(false);scene.city.freeRoam=false;
    road.retrySquad(run,game);applyRetryHelp();
    arena.begin(scene.city.player,game,road.activeSquad,cityBlocked);
    scene.reset();clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
    hideOverlay();$('pauseBtn').disabled=false;lastPhase='playing';
    return;
  }
  if(retry===true&&run.patrolFight){
    setExploring(false);scene.city.freeRoam=false;
    run.retry(game);applyRetryHelp();
    arena.begin(scene.city.player,game,street.patrols.find(p=>p.id===run.patrolFight.id),cityBlocked);
    scene.reset();clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
    hideOverlay();$('pauseBtn').disabled=false;lastPhase='playing';
    return;
  }
  const enc=run.current;
  if(!enc)return;
  setExploring(false);
  scene.city.freeRoam=false;
  // Đánh ngay tại chỗ đang đứng (Duy 16/12): không kéo Ronaldo về điểm đứng sẵn của chốt, chỉ dừng lối tự đi.
  scene.city.path.length=0;scene.city.walking=false;
  road.enterCheckpoint(run,game,{retry:retry===true});
  arena.begin(scene.city.player,game,null,cityBlocked);
  scene.reset();updateChoiceBadge();
  // Đánh lại từ trùm: scene.reset() đóng cầu hàng/cửa hầm, mở lại đúng lựa chọn đã giữ.
  if(game.choice)scene.city.setChoice(game.choice);
  if(retry===true)applyRetryHelp();
  if(retry||game.phase!=='playing')clearKeys();
  else clearCombatKeys();
  handInput.clearGestures();needsNeutral=mode==='camera';
  hideOverlay();$('pauseBtn').disabled=game.phase==='choice';lastPhase=game.phase==='choice'?'ready':'playing';
}
// Phá xong một chốt: barie mở, hồi máu, đi tiếp tự do tới chốt sau
function finishEncounter(){
  store.addStage1Stats(game);
  // Thắng một cụm địch rải dọc đường: cộng lõi, giữ máu, đi phố tiếp.
  if(road.activeSquad){
    const sq=road.clearSquad(run,game);
    if(!sq)return;
    progress.saveStage1(run,road);
    arena.end();
    game.hp=run.hp;
    setExploring(true);scene.city.freeRoam=true;
    clearCombatKeys();handInput.clearGestures();$('pauseBtn').disabled=true;
    return;
  }
  // Thắng trận nhỏ với lính tuần: cất lõi, không hồi máu, đi phố tiếp.
  if(run.patrolFight){
    const r=run.clear(game);
    if(!r)return;
    arena.end();
    street.setPatrol(r.id,'beaten');
    game.hp=run.hp;
    progress.saveStage1(run,road);
    setExploring(true);scene.city.freeRoam=true;
    clearCombatKeys();handInput.clearGestures();$('pauseBtn').disabled=true;
    return;
  }
  const current=run.current;
  const hpLost=current?Math.max(0,run.entryHp-game.hp):0,perfects=game.perfects;
  const enc=run.clear(game);
  if(!enc)return;
  arena.end();
  const st=road.completeCheckpoint(enc.id,hpLost,perfects);
  scene.city.clearEncounter(enc.id);
  const stars=progress.encounterCleared({id:enc.id,hpLost:st.hpLost,perfects:st.perfects,enemies:enc.enemies},run.encounters.map(e=>e.id));
  if(stars===3)run.addCores(THREE_STAR_CORES);
  if(run.finished){progress.unlockGlove('gac-cong');progress.stageCompleted(game.choice);
    store.set(campaignFromStage1(run,game.choice,store.stage1Stats));return;}
  progress.saveStage1(run,road);
  game.message+=` · ${'★'.repeat(stars)}${'☆'.repeat(3-stars)}${stars===3?` · +${THREE_STAR_CORES} lõi`:''}`;
  game.hp=run.hp;

  setExploring(true);
  scene.city.freeRoam=true;
  if(run.hand)openCards();
  clearCombatKeys();handInput.clearGestures();
  $('pauseBtn').disabled=true;
}
function resume(){
  if(mode==='camera'&&!cameraValid)return;
  away=false;
  clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';game.resume();hideOverlay();
}
function pause(reason='Tạm nghỉ một chút'){
  if(game.phase!=='playing')return;
  game.pause(reason);clearKeys();handInput.clearGestures();
  showOverlay('paused','ĐÃ TẠM DỪNG',reason,'Tiếp tục',resume);
  $('pauseBtn').disabled=false;
}
// Phiếu 08: đi phố cũng tạm dừng được (Esc, rời cửa sổ; ☰ thì vốn đã dừng phố). Màn tạm dừng đặt screen='paused'
// nên frame() không chạy phố: Ronaldo đứng yên, địch lang thang và lính tuần đứng yên, không ai kéo Ronaldo vào trận.
function pauseStreet(reason='Tạm nghỉ một chút'){
  if(!exploring||screen!=='game'||s2)return;
  stopWalking();clearKeys();handInput.clearGestures();
  showOverlay('paused','ĐÃ TẠM DỪNG',reason,'Tiếp tục',resumeStreet);
}
function resumeStreet(){
  if(!exploring||screen!=='paused')return;
  if(mode==='camera'&&!cameraValid)return;
  away=false;
  clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';hideOverlay();
}
function stopCamera(reset=true){
  // Đang ở Màn 2–3: cất chiến dịch, chọn lại cách điều khiển xong thì vào lại từ bản lưu.
  if(reset&&cp?.active){cp.stop();wantCampaign={};}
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
  $('trackingText').textContent='WASD đi tự do · J / K đấm · giữ L nạp lực · Space đỡ · C cúi · ← / → lướt · F xung kích';
  $('modeLabel').textContent='BÀN PHÍM';afterReady();
}
async function cameraMode(){
  if(cp?.active){cp.stop();wantCampaign={};}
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
function drawSkeleton(hands,moveDir=null,charge=0,sides=null,itemCharge=0){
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
      ctx.strokeStyle=charge>=1?'#fff18c':GLOVE_BY_ID[game.mods.glove]?.color??'#ffb36b';
      ctx.beginPath();ctx.arc(cx,cy,42,-Math.PI/2,-Math.PI/2+Math.PI*2*charge);ctx.stroke();ctx.restore();
    }
    // Giữ ngón trỏ phải: vòng xanh lá quanh đầu ngón đầy thì dùng đồ ở ô nhanh.
    if(!isLeft&&itemCharge>0){
      const cx=lm[8].x*640,cy=lm[8].y*480;
      ctx.save();ctx.lineWidth=5;ctx.lineCap='round';
      ctx.strokeStyle='rgba(255,255,255,0.2)';ctx.beginPath();ctx.arc(cx,cy,26,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='#6dffa8';ctx.beginPath();ctx.arc(cx,cy,26,-Math.PI/2,-Math.PI/2+Math.PI*2*itemCharge);ctx.stroke();ctx.restore();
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
        }else if(cp?.modal&&!title.visible){
          // Bảng truyện, bảng chọn và cảnh kết của Màn 2–3.
          handMove=null;
          drawSkeleton(data.landmarks,null,0,state.sides);
          if(needsNeutral){if(state.hands.right!=='fist')needsNeutral=false;}
          else if(cp.hand(state))needsNeutral=true;
          $('trackingText').textContent=needsNeutral?'Mở tay phải ra trước khi chọn':'Chỉ ngón trỏ trái sang ngang để đổi · nắm tay phải để chọn';
        }else if(exploring&&screen==='game'&&!title.visible){
          if(state.sneak){
            handSneak=handSneak?{x:handSneak.x*.35+state.sneak.x*.65,y:handSneak.y*.35+state.sneak.y*.65}:{x:state.sneak.x,y:state.sneak.y};
            handSneakAt=now;
          }else handSneak=null;
          if(needsNeutral){if(state.hands.right!=='fist')needsNeutral=false;}
          else if(state.punchAny)streetPunch();
          if(state.move){
            handMove=handMove
              ?{x:handMove.x*.35+state.move.x*.65,y:handMove.y*.35+state.move.y*.65}
              :{x:state.move.x,y:state.move.y};
            handMoveAt=now;
          }else handMove=null;
          itemHold=state.itemCharge;
          if(state.item&&!needsNeutral)quickOutside();
          drawSkeleton(data.landmarks,handMove,0,state.sides,itemHold);
          $('trackingText').textContent=state.sneak?'TAY TRÁI CHỮ V · ĐANG LẺN (55% tốc độ)':state.moveLabel?`TAY TRÁI ${state.moveLabel} (xòe tay trái để dừng)`
            :state.hands.left?'TAY TRÁI · DỪNG. Chỉ ngón trỏ trái theo hướng muốn đi.'
            :'Đưa tay trái vào nửa trái khung và chỉ ngón trỏ để đi.';
        }else if(game.phase==='intro'){
          handMove=null;
          drawSkeleton(data.landmarks,null,0,state.sides);
          // Nắm tay phải để bỏ qua đoạn mở màn; phải mở tay ra trước khi đấm được.
          if(state.hands.right==='fist'){game.skipIntro();needsNeutral=true;handInput.clearGestures();}
          $('trackingText').textContent='Nắm tay phải để bỏ qua đoạn mở màn';
        }else if(game.phase==='playing'){
          if(state.move){
            handMove=handMove
              ?{x:handMove.x*.35+state.move.x*.65,y:handMove.y*.35+state.move.y*.65}
              :{x:state.move.x,y:state.move.y};
            handMoveAt=now;
          }else handMove=null;
          itemHold=needsNeutral?0:state.itemCharge;
          drawSkeleton(data.landmarks,handMove,needsNeutral?0:state.charge,state.sides,itemHold);
          // Any frame without a clenched right fist is enough to start; arming prevents a held fist from punching.
          if(needsNeutral){if(state.hands.right!=='fist')needsNeutral=false;game.input(false,false);}
          else{
            // Power punch first: releasing the fist into an open palm also raises the guard this frame.
            if(state.power)game.punch(game.nextHand(),{power:true});
            game.input(state.guard,state.crouch);
            if(state.dash)game.dash(state.dash);
            if(state.pulse)game.pulse();
            if(state.punch)game.punch(game.nextHand());
            if(state.item)useQuickItem();
          }
          $('trackingText').textContent=needsNeutral
            ?`Mở tay phải để vào trận (${state.rawLabel||'chưa rõ cử chỉ'})`
            :state.charge>0&&state.charge<1?`${state.label} · NẠP LỰC ${Math.round(state.charge*100)}%`
            :state.label;
        }else if(screen==='cards'||screen==='choice'||screen==='station'||screen==='inventory'){
          // Màn chọn: chỉ ngón trỏ trái sang ngang = đổi lựa chọn đang sáng, nắm tay phải = chọn.
          handMove=null;
          drawSkeleton(data.landmarks,null,0,state.sides);
          if(needsNeutral){if(state.hands.right!=='fist')needsNeutral=false;}
          else{
            if(state.dash){
              if(screen==='inventory')invMove(state.dash==='left'?-1:1);
              else if(screen==='station')stationMove(state.dash==='left'?-1:1);
              else if(screen==='cards')moveCard(state.dash==='left'?-1:1);
              else{choiceIndex=(choiceIndex+1)%2;markChoice();beep('dash');}
            }
            if(state.punch){
              if(screen==='inventory')invActivate('primary');
              else if(screen==='station')stationActivate();
              else if(screen==='cards')pickCard(cardIndex);
              else commitChoice(choiceIndex===0?'engineers':'civilians');
              needsNeutral=true;
            }
          }
          $('trackingText').textContent=needsNeutral?'Mở tay phải ra trước khi chọn'
            :'Chỉ ngón trỏ trái sang ngang để đổi · nắm tay phải để chọn';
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
// Ánh xạ theo mã phím vật lý (e.code) để bấm W/A/S/D/J/K/L/F/C/Q luôn nhạy 100% kể cả khi bật bộ gõ tiếng Việt (Telex/VNI) hay Caps Lock.
const CODE_TO_KEY={
  KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyJ:'j',KeyK:'k',KeyL:'l',KeyF:'f',KeyC:'c',KeyQ:'q',
  KeyI:'i',KeyM:'m',KeyR:'r',KeyE:'e',KeyU:'u',Space:' ',Escape:'escape',Enter:'enter',
  ArrowUp:'arrowup',ArrowDown:'arrowdown',ArrowLeft:'arrowleft',ArrowRight:'arrowright',
  ShiftLeft:'shift',ShiftRight:'shift',
  Digit1:'1',Digit2:'2',Digit3:'3',Digit4:'4',Digit5:'5',Digit6:'6',Digit7:'7',Digit8:'8',Digit9:'9'
};
function normalizeKey(e){
  const movement=movementKey(e);
  if(movement)return movement;
  if(CODE_TO_KEY[e.code])return CODE_TO_KEY[e.code];
  if(!e.code||e.code==='Unidentified'){
    const letter=(e.key??'').toLowerCase();
    if(isDirection(letter))return letter;
    if(letter==='ư')return 'w';
    if(letter==='đ')return 'd';
    if(e.keyCode>=65&&e.keyCode<=90)return String.fromCharCode(e.keyCode).toLowerCase();
  }
  return (e.key??'').toLowerCase();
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
  if(cp?.key(key,repeat))return;
  if(screen==='cards'){
    if(repeat)return;
    if(['1','2','3','4'].includes(key)){pickCard(Number(key)-1);return;}
    if(key==='arrowleft'||key==='a')moveCard(-1);
    else if(key==='arrowright'||key==='d')moveCard(1);
    else if(key==='enter'||key===' ')pickCard(cardIndex);
    else if(key==='r')rerollCards();
    return;
  }
  if(screen==='inventory'){
    if(repeat)return;
    if(/^[1-6]$/.test(key)){invIndex=Number(key)-1;renderInventory();return;}
    if(key==='arrowleft'||key==='a')invMove(-1);
    else if(key==='arrowright'||key==='d')invMove(1);
    else if(key==='arrowup'||key==='w'||key==='arrowdown'||key==='s')invJump();
    else if(key==='enter'||key===' ')invActivate('primary');
    else if(key==='e')invActivate('equip');
    else if(key==='u')invActivate('use');
    else if(key==='q')invActivate('quick');
    else if(key==='escape'||key==='i')closeInventory();
    return;
  }
  if(screen==='station'){
    if(repeat)return;
    if(/^[1-9]$/.test(key)){stationIndex=Number(key)-1;stationActivate();return;}
    if(key==='arrowup'||key==='arrowleft'||key==='w'||key==='a')stationMove(-1);
    else if(key==='arrowdown'||key==='arrowright'||key==='s'||key==='d')stationMove(1);
    else if(key==='enter'||key===' ')stationActivate();
    else if(key==='escape')closeStation();
    return;
  }
  if(s2&&stage2Key(key,repeat))return;
  if(game.phase==='choice'&&!repeat){
    if(key==='1'){commitChoice('engineers');return;}
    if(key==='2'){commitChoice('civilians');return;}
    return;
  }
  if(game.phase==='intro'&&!repeat&&!exploring){game.skipIntro();clearKeys();return;}
  if(key==='escape'&&!repeat){
    if(game.phase==='playing')pause();
    else if(game.phase==='paused')resume();
    else if(exploring&&screen==='paused')resumeStreet();
    return;
  }
  // R ở màn kết quả: thua → đánh lại đúng chốt; thắng cả màn → chơi lại từ đầu. Đang đi giữa hai chốt thì bỏ qua.
  if(!cp?.active&&key==='r'&&!repeat&&!exploring&&game.phase==='lost'){beginGame(true);return;}
  if(!cp?.active&&key==='r'&&!repeat&&game.phase==='won'&&run.finished){beginApproach();return;}
  if(!cp?.active&&key==='enter'&&!repeat&&screen==='won'&&run.finished){startCampaign();return;}
  if(exploring){
    if(key==='m'&&!repeat){toggleLayers();return;}
    if((key==='j'||key==='k')&&!repeat&&screen==='game'){streetPunch();return;}
    if(key==='i'&&!repeat&&screen==='game'){openInventory();return;}
    if(key==='q'&&!repeat&&screen==='game'){quickOutside();return;}
    if(key==='shift')keys.add(key);
    return;
  }
  if(mode!=='keyboard'||game.phase!=='playing'||repeat)return;
  keys.add(key);updateKeyboard();
  if(key==='j'||key==='k'){
    arena.lungeTowardFocus(scene.city.player,game,(x,y)=>scene.city.blocked(x,y));
    game.punch(key==='j'?'left':'right');
  }
  if(key==='arrowleft')game.dash('left');
  if(key==='arrowright')game.dash('right');
  if(key==='f')game.pulse();
  if(key==='q')useQuickItem();
  if(key==='l')powerKeyAt=performance.now();
}
function keyUp(key){
  key=key.toLowerCase();
  cp?.keyUp(key);
  if(key==='l'&&powerKeyAt!==null){
    const held=(performance.now()-powerKeyAt)/1000;powerKeyAt=null;
    if(mode==='keyboard'&&game.phase==='playing'&&held>=game.mods.chargeHold){
      arena.lungeTowardFocus(scene.city.player,game,(x,y)=>scene.city.blocked(x,y));
      game.punch(game.nextHand(),{power:true});
    }
    if(mode==='keyboard'&&screen==='training'&&held>=CHARGE_HOLD)trainEvents.power=true;
  }
  keys.delete(key);updateKeyboard();
}
function stopWalking(){
  heldCodes.clear();
  padPointers.clear();
  directions.clear();
  scene.city.path.length=0;
  keys.delete('shift');
  handMove=handSneak=null;
  updateKeyboard();
}
// Phiếu 08: nhớ người chơi đang rời cửa sổ. Trận nào bắt đầu trong lúc đó (hết màn giới thiệu trùm, …)
// sẽ tự tạm dừng ở frame() kế tiếp. Quay lại cửa sổ, bấm hay gõ phím là xoá cờ.
let away=false,awayReason='';
function loseFocus(reason){
  away=true;awayReason=reason;
  clearKeys();
  stopWalking();
  if(game.phase==='playing')pause(reason);
  else if(exploring)pauseStreet(reason);
}
window.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.target.isContentEditable)return;
  // Một số bộ gõ đổi key thành Process giữa chừng. Giữ ánh xạ của
  // lần nhấn đầu, ngăn lệnh lặp đã nhả tự sinh hướng đi mới.
  const k=(e.repeat && heldCodes.get(e.code)) || normalizeKey(e);
  if(cp?.modal&&!title.visible&&[' ','enter','arrowleft','arrowright','arrowup','arrowdown'].includes(k))e.preventDefault();
  if(e.metaKey||e.ctrlKey||e.altKey){
    if(!title.visible&&screen==='game')stopWalking();
    return;
  }
  if(!title.visible&&screen==='game'){
    if(k==='backspace'){
      e.preventDefault();
      stopWalking();
      return;
    }
    if(exploring&&k==='escape'){
      if(!e.repeat){if(scene.city.path.length)stopWalking();else pauseStreet();}
      return;
    }
    if(!e.shiftKey&&k!=='shift')keys.delete('shift');
    // Chỉ các phím điều hướng liên tục, không áp dụng cho đòn lướt hoặc kỹ năng.
    if(isDirection(k)&&(exploring||(game.phase==='playing'&&mode==='keyboard'&&!k.startsWith('arrow')))){
      e.preventDefault();
      if(e.code && e.code!=='Unidentified'){
        const previous=heldCodes.get(e.code);
        if(previous && previous!==k)directions.release(previous);
        if(e.repeat && previous!==k)return;
        heldCodes.set(e.code,k);
      }else if(e.repeat&&!directions.keyboard.has(k))return;
      scene.city.path.length=0;
      if(!e.repeat)padPointers.clear();
      directions.press(k,e.repeat,performance.now());
      if(!e.repeat)updateKeyboard();
      return;
    }
  }
  if(!title.visible&&screen==='training'&&[' ','arrowdown','arrowup','arrowleft','arrowright'].includes(k))e.preventDefault();
  if((exploring&&k.startsWith('arrow'))||(mode==='keyboard'&&game.phase==='playing'&&[' ','arrowdown','arrowleft','arrowright'].includes(k)))e.preventDefault();
  keyDown(k,e.repeat);
},true);
window.addEventListener('keyup',e=>{
  const k=normalizeKey(e);
  const pressed=heldCodes.get(e.code);
  if(pressed||isDirection(k)){
    const key=pressed||k;
    directions.release(key,performance.now());
    for(const [code,held] of heldCodes)if(held===key)heldCodes.delete(code);
  }else if(!k||k==='process'||k==='unidentified'||k==='dead'){
    stopWalking();
  }
  if(!e.shiftKey)keys.delete('shift');
  keyUp(pressed||k);
},true);
window.addEventListener('resize',()=>{bossBarPlaced=false;truckBarPlaced=false;});
window.addEventListener('blur',()=>loseFocus('Trò chơi tạm dừng khi bạn rời cửa sổ.'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus('Trò chơi tạm dừng khi bạn chuyển trang.');else if(document.hasFocus())away=false;});
window.addEventListener('focus',()=>{away=false;});
for(const type of ['pointerdown','keydown'])addEventListener(type,()=>{away=false;},true);
window.addEventListener('pagehide',()=>loseFocus('Trò chơi tạm dừng khi bạn chuyển trang.'));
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
$('invBtn').onclick=()=>openInventory();
$('invEquip').onclick=()=>invActivate('equip');
$('invUse').onclick=()=>invActivate('use');
$('invQuick').onclick=()=>invActivate('quick');
$('invClose').onclick=()=>closeInventory();
// Hàm va chạm trong trận: vật cản của bản đồ + chỗ bị tháp/tường thành che thân (wall-shadow.js, 18/12/2026).
// arena.begin dùng để không đặt lính/Ronaldo vào trong tường hay chỗ bị tường cổng che.
function inWallShadow(x,y){return scene.wallCovered(x,y);}
function cityBlocked(x,y){return scene.city.blocked(x,y)||inWallShadow(x,y);}
$('routeBtn').onclick=()=>{
  if(!exploring||screen!=='game'||title.visible)return;
  stopWalking();
  // Đứng sát góc nhà thì tìm đường gốc không ra: xuất phát từ ô trống ngay cạnh (route-unstick.js).
  if(routeFromNearby(scene.city,()=>scene.city.routeToObjective())) game.message=`AN: Ronaldo đang tiến tới ${cp?.active&&cp.stage===2?'sân máy phát':run.current.short}.`;
};
$('scene').addEventListener('click',event=>{
  if(!exploring||screen!=='game'||title.visible||!event.detail||event.button!==0||event.metaKey||event.ctrlKey||event.altKey)return;
  if(directions.keyboard.size||padPointers.size)return;
  const bounds=$('scene').getBoundingClientRect();
  routeFromNearby(scene.city,()=>scene.city.clickAt(event.clientX-bounds.left,event.clientY-bounds.top,bounds.width,bounds.height,scene.unit));
});
$('pauseBtn').onclick=()=>{
  if(game.phase==='playing')pause();
  else if(game.phase==='paused')resume();
  else if(exploring&&screen==='game')pauseStreet();
  else if(exploring&&screen==='paused')resumeStreet();
};
$('soundBtn').onclick=()=>{soundOn=!soundOn;applySettings();$('soundBtn').textContent=soundOn?'🔊':'🔇';$('soundBtn').setAttribute('aria-label',`Âm thanh: ${soundOn?'bật':'tắt'}`);$('soundBtn').setAttribute('aria-pressed',String(soundOn));};

// Các nút hướng trên màn hình dùng chung trục với bàn phím.
const pad=$('walkPad'), padLabel=$('walkLabel');
const padButtons=[...pad.querySelectorAll('button')];
let lastPadState='',lastWalk='';
for(const button of padButtons){
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();
    if(!padPointers.size)stopWalking();
    button.setPointerCapture(e.pointerId);
    padPointers.set(e.pointerId,button.dataset.walk);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    button.addEventListener(name,e=>padPointers.delete(e.pointerId));
  }
}
function walkAxes(street){
  const has=k=>directions.keyboard.has(k)||(padPointers.size>0&&Array.from(padPointers.values()).includes(k));
  const active=(k,arrow)=>Number(has(k)||(street&&keys.has(arrow)));
  return [active('d','arrowright')-active('a','arrowleft'),active('s','arrowdown')-active('w','arrowup')];
}
function showWalk(x,y){
  const visible=mode==='keyboard'&&!title.visible&&screen==='game'&&(exploring||game.phase==='playing');
  const dirs=(x<0?'a':x>0?'d':'')+(y<0?'w':y>0?'s':'');
  if(!visible)lastWalk='';
  else if(dirs)lastWalk=dirs.toUpperCase();
  const label=!visible?'':dirs ? (scene.city.walking?'Đi ':'Bị chặn · ')+dirs.toUpperCase() :
    scene.city.path.length?'Tự đi · Esc':lastWalk?'Đã dừng · '+lastWalk:'Đã dừng';
  if(label===lastPadState)return;
  lastPadState=label;
  pad.classList.toggle('hidden',!visible);
  padLabel.textContent=label;
  for(const b of padButtons)b.classList.toggle('held',dirs.includes(b.dataset.walk));
}
function frame(now){
  let walkX=0,walkY=0;
  if(directions.expire(now))updateKeyboard();
  const dt=Math.min(.06,(now-previousTime)/1000);previousTime=now;
  audioFrame();
  if(s2){stage2Frame(now,dt);requestAnimationFrame(frame);return;}
  if(screen==='training')trainingFrame(dt);
  if(exploring&&screen==='game'&&!document.hidden&&!title.visible){
    let [mx,my]=walkAxes(true);
    walkX=mx;walkY=my;
    const camSneak=mode==='camera'&&handSneak&&now-handSneakAt<380;
    const sneaking=keys.has('shift')||!!camSneak;
    if(!mx&&!my&&camSneak){mx=handSneak.x;my=handSneak.y;}
    if(!mx&&!my&&mode==='camera'&&handMove&&now-handMoveAt<380){
      mx=handMove.x;
      my=handMove.y;
    }
    scene.sneaking=sneaking;
    const speed=sneaking?SNEAK_SPEED:1;
    if(mode==='keyboard'&&(mx||my))moveStraight(scene.city,dt,mx,my,speed);
    else scene.city.move(dt,mx,my,speed);
    const occ=scene.city.showLayers?scene.city.nearestOcclusion():null;
    if(occ&&occ.distance<2.5){
      const verb=occ.relation==='behind'?'đứng sau — vật thể che Ronaldo':'đứng trước — Ronaldo che vật thể';
      game.message=`Chiều sâu 2D: ${occ.label} (${verb})`;
    }
    road.tick(dt,scene.city.player,run.current?.id);
    if(cp?.active)cp.explore();
    else if(scene.city.atEncounter()){
      if(mode!=='camera'||(cameraValid&&calibrated))beginGame();
      else game.message='AN: Đưa tay vào khung camera để bắt đầu đánh.';
    }else{
      const roadSquad=road.triggerAt(scene.city.player,run.current?.id);
      if(roadSquad)startRoadFight(roadSquad);
    }
    if(exploring)streetFrame(dt,sneaking);
  }else{
    scene.sneaking=false;
    if(arena.active&&screen==='game'&&!document.hidden&&!title.visible){
      const los=(x0,y0,x1,y1)=>scene.city.sightBlocked(x0,y0,x1,y1);
      // Chỉ ghép một cặp cận chiến và đánh xa trong trận dọc đường.
      if(road.activeSquad&&game.phase==='playing'&&!game.boss){
        const near=road.detectNearby(scene.city.player,run.current?.id,{los,combat:game});
        if(near){
          const joined=road.joinSquad(game,near);
          for(let i=0;i<joined.length;i++)arena.placeEnemy(joined[i],scene.city.player,(x,y)=>scene.city.blocked(x,y),near,i);
        }
      }
      let [mx,my]=walkAxes(false);
      walkX=mx;walkY=my;
      if(!mx&&!my&&mode==='camera'&&handMove&&now-handMoveAt<380){mx=handMove.x;my=handMove.y;}
      arena.step(dt,{
        player:scene.city.player,
        combat:game,
        mx,my,
        movePlayer:(d,h,v,sp)=>{
          const p=scene.city.player, before={x:p.x,y:p.y};
          const r=mode==='keyboard'&&game.time>=game.dashUntil ? moveStraight(scene.city,d,h,v,sp) : scene.city.move(d,h,v,sp);
          keepOutOfShadow(scene.city.player,before,inWallShadow);
          return r;
        },
        blocked:cityBlocked,
        los
      });
    }
  }
  showWalk(walkX,walkY);
  updateStreetHint();
  if(mode==='camera'&&game.phase==='playing'&&now-lastValid>800)pause('Camera mất dấu bàn tay. Đưa tay vào khung rồi chọn Tiếp tục.');
  // Phiếu 08: người chơi đang rời cửa sổ thì trận vừa bắt đầu và phố đều dừng lại.
  if(away&&game.phase==='playing')pause(awayReason);
  if(away&&exploring&&screen==='game')pauseStreet(awayReason);
  // Phiếu 08: đang mở màn hình chờ (☰) thì trận không chạy ngầm, kể cả lúc giới thiệu trùm.
  if(!title.visible)game.tick(dt);
  if(arena.active&&game.phase==='playing')road.syncFight(run,game);
  for(const event of game.drainEvents()){
    if(cp?.active)cp.event(event);
    scene.event(event);beep(event.power?'power':event.type);
    if(event.type==='hit')lastHitPower=!!event.power;
    if(event.type==='perfect')progress.count('perfects');
    if(event.type==='combo')progress.count('combos');
    if(event.type==='kill'){progress.count('kills');if(lastHitPower)progress.unlock('nap-luc');}
    if(event.type==='introColor')showBigHint(event.color,event.text);
    if(event.type==='bossIntro')showBossCard();
    if(event.type==='bossFight')hideBossCard();
    if(event.type==='kill'&&event.enemy==='boss')progress.unlock('tuong-gac-cong');
    // Kết liễu trùm bằng đấm nạp lực: quay chậm 0,6 giây trước khi hiện bảng thắng.
    if(event.type==='finisher')finisherUntil=performance.now()+600;
  }
  if(cp?.active&&!title.visible&&!document.hidden)cp.frame(dt);
  updateBossBar();
  if(cp?.active){if(cp.stage===2)updateTruckBar();else if(cp.bossFight)cp.bar.update(game);else cp.bar.hide();}
  // Chỉ đọc trạng thái hiện có để chọn hình nạp lực.
  scene.charging=mode==='keyboard'?powerKeyAt!==null:
    cameraValid&&!needsNeutral&&handInput.fistSince!==null&&!handInput.punchArmed;
  if(!cp?.active||cp.ready)scene.render(game,performance.now()<finisherUntil?dt*.3:dt);
  if(cp?.active&&cp.stage===2)showGenerator(run.state==='fighting'||run.state==='lost'?game.generator:run.generator,run.generatorMax,run.progress);
  setText('hpText',game.hp);setWidth('hpBar',game.hp/game.maxHp*100);
  const cores=road.coresNow(run,game);
  if(cores!==shownCores){
    const el=$('coreCount');if(panelsB)el.innerHTML=`<img class="core-ico" src="./assets/icons/loi.webp" alt="">${cores}`;else el.textContent=`◈ ${cores}`;
    if(cores>shownCores){el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');}
    shownCores=cores;
  }
  handInput.chargeHold=game.mods.chargeHold;
  const foe=game.focus;
  setText('enemyText',game.enemyHp);setWidth('enemyBar',game.enemyHp/game.enemyMaxHp*100);
  setText('enemyName',foe?`MU2026 · ${foe.name.toUpperCase()}${foe.shield?' · KHIÊN':''}`:'MU2026');
  setText('kills',`${String(road.totalKills(run,game)).padStart(2,'0')} / ${run.total}`);
  setText('enemyState',game.time<game.staggerUntil?'ĐANG CHOÁNG':(cp?.active&&foeState(game))||
    (foe?.state==='windup'&&foe.seq?`BÁO ĐÒN ${ATTACK_COLORS[foe.seq[foe.seqIndex]].label}`:
    {approach:'ĐANG TIẾN TỚI',windup:'CHUẨN BỊ TẤN CÔNG',recover:'CƠ HỘI PHẢN CÔNG',dead:'ĐÃ BỊ HẠ',firing:'ĐANG BẮN',retreat:'ĐANG LÙI',kneel:'QUỴ GỐI — ĐẤM ĐI!'}[game.enemyState]??''));
  setText('dashStatus',cooldownText(game.dashReadyAt));
  setText('pulseStatus',cooldownText(game.pulseReadyAt));
  setText('powerStatus',cooldownText(game.powerReadyAt));
  skillSlot('skillDash',game.dashReadyAt,1.8);skillSlot('skillPower',game.powerReadyAt,4);skillSlot('skillPulse',game.pulseReadyAt,5);
  updateQuickSlot();
  // Lời nhắn tự mờ sau 4 giây không đổi, để chữ không nằm mãi trên màn.
  if(hudCache.fb!==game.message){hudCache.fb=game.message;$('feedbackLine').textContent=sayFor(mode,game.message);feedbackSince=performance.now();}
  if(!title.visible)radio(scene.actors,screen,game.message,Math.max(0,now-feedbackSince),scene.reduced);
  $('feedback').classList.toggle('quiet',performance.now()-feedbackSince>4000);
  $('feedback').classList.toggle('perfect',game.time<game.bonusUntil);
  $('feedback').classList.toggle('hurt',game.message.includes('Trúng đòn'));
  setText('clock',`${String(Math.floor(game.time/60)).padStart(2,'0')}:${String(Math.floor(game.time%60)).padStart(2,'0')}`);
  $('trackingDot').classList.toggle('good',mode==='camera'&&cameraValid&&now-lastValid<800);
  if(['camera','paused','calibrated'].includes(screen))$('overlayAction').disabled=mode==='camera'&&!cameraValid;
  if(!cp?.active&&game.phase!==lastPhase&&performance.now()>=finisherUntil){
    if(game.phase==='choice'){
      choiceIndex=0;setTimeout(markChoice,0);needsNeutral=mode==='camera';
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
    }else if(game.phase==='intro'){
      $('pauseBtn').disabled=true;clearKeys();
    }else if(lastPhase==='intro'&&game.phase==='playing'){
      $('pauseBtn').disabled=false;
    }else if(game.phase==='won'&&(run.patrolFight||road.activeSquad||!run.isFinal)){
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
      const lines=[`Hạ ${road.totalKills(run,game)}/${run.total} địch · còn ${game.hp} máu · ${road.coresNow(run,game)} lõi.`];
      if(won){
        lines.push('Sao: '+run.encounters.map(e=>'★'.repeat(progress.starsOf(e.id))+'☆'.repeat(3-progress.starsOf(e.id))).join(' · ')+'.');
        lines.push(`Cứu dân: ${street.rescuedCount}/${CIVILIANS.length}.`);
      }
      if(run.perks.length)lines.push(`Thẻ: ${run.perks.map(id=>cardInfo(id).name).join(', ')}.`);
      if(won)lines.push(`Găng mới mở: ${runGloves.length?runGloves.map(g=>g.name).join(', '):'không có'}.`);
      if(choiceNote)lines.push(choiceNote);
      const patrol=!won&&run.patrolFight;
      const onRoad=!won&&!!road.activeSquad;
      const atBoss=!won&&!patrol&&!onRoad&&run.current?.wave.includes('boss')&&game.bossEntry;
      if(!won)retryHelp.lost(fightPlace());
      const baseHp=Math.min(game.maxHp,Math.max(50,onRoad?road.entryHp:atBoss?game.bossEntry.hp:run.entryHp));
      const retryHp=won?baseHp:retryHelp.hp(fightPlace(),baseHp,game.maxHp);
      if(retryHp>baseHp)lines.push(`AN tiếp sức: +${retryHp-baseHp} máu cho lần này.`);
      const stats=lines.join('\n');
      showOverlay(game.phase,won?'Đã phá vòng vây!':'Ronaldo đã bị hạ',
        won?'AN: “Đã phá vòng vây! Trạm năng lượng đang bị tấn công. Ronaldo, tiến vào thành phố!”'
          :patrol?`Đánh lại lính tuần ngay tại chỗ với ${retryHp} máu. Đồ đã phá và người đã cứu vẫn giữ.`
          :onRoad?`Đánh lại cụm địch dọc đường ngay tại chỗ với ${retryHp} máu. Các địch đã hạ vẫn giữ.`
          :atBoss?`Đánh lại ngay từ TƯỚNG GÁC CỔNG với ${retryHp} máu. Hai binh giữ cổng và lựa chọn của bạn vẫn giữ.`
          :`Đánh lại ${run.current.short} với ${retryHp} máu. Các chốt đã phá vẫn giữ.`,
        won?'Vào Màn 2':(patrol||onRoad)?'Thử lại':'Thử lại chốt',won?startCampaign:()=>beginGame(true),won?stats+'\nLõi, thẻ và túi đồ đi theo sang Màn 2 · R: chơi lại Màn 1':stats);
    }
    lastPhase=game.phase;
  }
  requestAnimationFrame(frame);
}
// ===== Sân thử Màn 2 (phiếu 03, đợt code 1, hình tạm) =====
// __demo.stage2(dot, {gate:'engineers'|'civilians', difficulty:'de'|'thuong'|'kho'}) đặt Ronaldo ở quảng trường
// trước cổng Màn 1, máy phát vẽ tạm sau lưng, rồi chơi đợt `dot` (1–4; đợt 4 có XE PHÁO ĐIỆN TỪ, phiếu 04).
// Phím: ←/→ lướt (← về máy phát, → về bệ chắn), Enter/N “Đợt tiếp theo”, 1/2 chọn mạch, R thử lại đợt.
const STAGE2_PLINTH={x:92.6,y:37};
const CIRCUIT_TEXT={panel:'Bảng điều khiển độc lập',evacuation:'Tuyến sơ tán'};
let s2=null;
// Rời sân thử (vào Màn 1 hay bãi tập từ màn hình chờ): trả lại trận Màn 1, sân Màn 1 và giao diện Màn 1.
function stage2Stop(){
  if(!s2)return;
  s2=null;
  game=new Combat(2);
  scene.arena=arena;scene.stage2Field=null;
  $('genRow').classList.add('hidden');$('truckBar').classList.add('hidden');hideBossCard();
  document.body.classList.remove('boss-intro');scene.truckBoomAt=null;
  hideOverlay();clearKeys();updateChoiceBadge();
}
function stage2Start(dot=1,{gate='engineers',difficulty=null,circuit=null}={}){
  if(!scene?.sprites)return 'Đồ họa chưa tải xong';
  cp?.stop();
  if(!['engineers','civilians'].includes(gate))gate='engineers';
  const diff=DIFFICULTIES[difficulty]?difficulty:progress.settings.difficulty;
  if(mode==='none'){mode='keyboard';document.body.dataset.mode=mode;$('modeLabel').textContent='BÀN PHÍM';}
  if(title.visible)title.hide();
  dismissPanels();closeTraining();
  if(screen==='station'||screen==='inventory'||screen==='cards')screen='game';
  arena.end();setExploring(false);hideBossCard();
  const battle=new Stage2Battle({glove:progress.glove,difficulty:diff,perfectWindow:mode==='camera'?.78:.6});
  const r=new Stage2Run({gate,difficulty:diff}).jumpTo(dot,{circuit});
  const field=new Stage2Field();
  game=battle;
  s2={run:r,field,gate,difficulty:diff,lastPhase:null,truckAt:null};
  scene.city.freeRoam=false;scene.city.path.length=0;
  field.begin(STAGE2_PLINTH);
  scene.arena=field;scene.stage2Field=field;
  scene.city.player={...STAGE2_PLINTH};scene.city.camera={x:(STAGE2_PLINTH.x-STAGE2_PLINTH.y)*48,y:(STAGE2_PLINTH.x+STAGE2_PLINTH.y)*24};
  scene.reset();
  $('genRow').classList.remove('hidden');$('choiceBadge').classList.remove('hidden');
  $('choiceBadge').textContent=gate==='engineers'?'MÀN 1: ĐÃ ĐÓN ĐỘI KỸ SƯ':'MÀN 1: ĐÃ MỞ ĐƯỜNG HẦM';
  clearKeys();handInput.clearGestures();
  stage2Rest();
  return `Sân thử Màn 2 · đợt ${r.current.n} · ${gate} · ${diff}`;
}
function stage2Eyebrow(){$('overlayEyebrow').textContent='MÀN 2 · TRẠM NĂNG LƯỢNG · SÂN THỬ (HÌNH TẠM)';}
function stage2Status(){
  const r=s2.run;
  return `Khởi động ${r.progress}% · máy phát ${r.generator}/${r.generatorMax} · Ronaldo ${r.hp} máu · hạ ${r.kills(game)}/${r.total}`+
    (r.circuit?` · mạch: ${CIRCUIT_TEXT[r.circuit]}`:'');
}
// Nghỉ giữa đợt: chờ người chơi bấm “Đợt tiếp theo”.
function stage2Rest(){
  const r=s2.run,w=r.current;
  $('pauseBtn').disabled=true;
  const last=r.last&&!r.last.lost?r.last:null;
  const head=last?`${last.wave.label} xong · ${'★'.repeat(last.stars)}${'☆'.repeat(3-last.stars)}`:w.label;
  const lines=[];
  if(last){
    lines.push(`Hồi +${last.heal} máu. Máy phát không hồi.`);
    if(last.repair)lines.push(`Đội kỹ sư sửa máy phát +${last.repair}.`);
    else if(last.wave.n===3&&s2.gate==='civilians')lines.push('Đoàn dẫn đường báo tin qua bộ đàm: pháo thủ tới sẽ được báo sớm.');
    if(last.beat==='confession')lines.push('(Nhịp truyện: AN thú nhận — cảnh truyện làm ở đợt code 6.)');
  }
  lines.push(`Tiếp theo: ${w.label}.`);
  showOverlay('s2rest',head,lines.join(' '),'Đợt tiếp theo',stage2Next,stage2Status()+' · Enter / N');
  stage2Eyebrow();
}
function stage2Next(){
  if(!s2||s2.run.state!=='rest')return false;
  hideOverlay();clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  s2.run.enter(game);
  $('pauseBtn').disabled=false;
  return true;
}
function stage2Circuit(){
  $('pauseBtn').disabled=true;
  showOverlay('s2circuit','Chọn mạch điện',
    'AN: “Máy phát chạy lại rồi, nhưng nguồn dự phòng chỉ đủ một mạch.” Phím 1: cấp điện cho bảng điều khiển độc lập ở quảng trường. Phím 2: cấp điện cho tuyến sơ tán.',
    null,null,stage2Status()+' · giao diện tạm: phím 1 / 2');
  stage2Eyebrow();
}
function stage2Choose(c){
  if(!s2.run.chooseCircuit(c))return false;
  game.message=`AN: Đã cấp điện cho ${CIRCUIT_TEXT[c].toLowerCase()}.`;
  stage2Rest();
  return true;
}
function stage2Retry(){
  if(!s2||s2.run.state!=='lost')return false;
  hideOverlay();clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';
  s2.run.retry(game);
  $('pauseBtn').disabled=false;
  return true;
}
function stage2Key(key,repeat){
  if(repeat)return false;
  const st=s2.run.state;
  if(st==='won'&&(key==='r'||key==='enter')){stage2Start(4,{gate:s2.gate,difficulty:s2.difficulty,circuit:s2.run.circuit});return true;}
  if(st==='circuit'&&(key==='1'||key==='2')){stage2Choose(key==='1'?'panel':'evacuation');return true;}
  if(st==='rest'&&(key==='enter'||key==='n')){stage2Next();return true;}
  if(st==='lost'&&(key==='r'||key==='enter')){stage2Retry();return true;}
  if(st!=='fighting'&&key==='escape')return true;
  return false;
}
function showBigText(text,css){
  const el=$('bigHint');if(!el)return;
  el.textContent=text;el.style.setProperty('--hint',css);
  el.classList.remove('hidden');el.style.animation='none';void el.offsetWidth;el.style.animation='';
  clearTimeout(bigHintTimer);bigHintTimer=setTimeout(()=>el.classList.add('hidden'),1900);
}
// Xe pháo: thanh máu lớn ngang đỉnh màn hình như TƯỚNG GÁC CỔNG, một vạch ở 75 (index.html #truckBar).
let truckBarPlaced=false;
function updateTruckBar(){
  const t=game.truck,bar=$('truckBar');
  if(game.phase!=='intro'&&!$('bossCard').classList.contains('hidden'))hideBossCard();
  document.body.classList.toggle('boss-intro',game.phase==='intro');
  const show=!!t&&game.phase!=='intro';
  bar.classList.toggle('hidden',!show);
  if(!show){truckBarPlaced=false;return;}
  if(!truckBarPlaced){
    truckBarPlaced=true;
    const sc=$('scene').getBoundingClientRect(),bb=bar.getBoundingClientRect();
    let bottom=document.querySelector('.hud')?.getBoundingClientRect().bottom??sc.top;
    const q=document.querySelector('.quest')?.getBoundingClientRect();
    if(q&&q.height&&q.right>bb.left&&q.left<bb.right)bottom=Math.max(bottom,q.bottom);
    bar.style.top=`${Math.round(bottom-sc.top+8)}px`;
  }
  setWidth('truckFill',t.hp/t.maxHp*100);
  const vent=game.time<t.radiatorUntil;
  setText('truckPhase',t.truckPhase===1?'PHA 1 · PHÁO KÍCH · ĐỠ HOÀN HẢO ĐẠN LỚN ĐỂ PHẢN':t.state==='charge'?'PHA 2 · XE LAO VÀO!'
    :vent?`PHA 2 · KÉT TẢN NHIỆT MỞ ${Math.max(0,t.radiatorUntil-game.time).toFixed(1)}s — ĐẤM ×1,5`:'PHA 2 · HÚC ỦI · ĐỠ VÀNG, LƯỚT NÉ ĐỎ');
  bar.classList.toggle('p2',t.truckPhase===2);bar.classList.toggle('vent',vent);
}
function showGenerator(gen,max,percent){
  setText('genText',gen);setWidth('genBar',gen/max*100);setText('genBoot',`${percent}%`);
  $('genRow').classList.toggle('mid',gen<=60&&gen>30);$('genRow').classList.toggle('low',gen<=30);
}
// Chữ lớn và thẻ tên theo sự kiện của Màn 2: sân thử và chiến dịch dùng chung.
function stage2Event(event){
    if(event.type==='generatorHint')showBigText('Phía sau bạn là máy phát — hãy đỡ đạn!','#ffc94a');
    if(event.type==='mine')showBigText('MÌN! Lướt ← về máy phát, đấm để gỡ','#ff5a3a');
    if(event.type==='truckIntro')showBossCard('XE PHÁO ĐIỆN TỪ','TRÙM NHỎ MU2026 · ĐƯỜNG RAY PHÍA BẮC');
    if(event.type==='truckFight')hideBossCard();
    if(event.type==='truckPhase')showBigText('PHÁO QUÁ NHIỆT — XE LAO VÀO!','#ff8a3a');
    if(event.type==='radiator')showBigText('KÉT TẢN NHIỆT MỞ — ĐẤM ×1,5','#ffb070');
    if(event.type==='pulseBlocked')showBigText('GIÁP CHẶN SÓNG XUNG KÍCH','#bfe8ff');
    if(event.type==='truckDown')showBigText('XE PHÁO NỔ TUNG!','#ffd95a');
}
function stage2Frame(now,dt){
  const r=s2.run;
  // Hết nửa đầu đợt 4: nghỉ 1,1 giây như giữa hai địch rồi xe pháo vào (đoạn mở màn 4 giây, bỏ qua được).
  if(r.state==='boss-pending'&&s2.truckAt!==null&&now>=s2.truckAt){s2.truckAt=null;r.enter(game);$('pauseBtn').disabled=false;}
  if(mode==='camera'&&game.phase==='playing'&&now-lastValid>800)pause('Camera mất dấu bàn tay. Đưa tay vào khung rồi chọn Tiếp tục.');
  if(!document.hidden&&!title.visible)game.tick(dt);
  s2.field.step(scene.city.player,game);
  s2.field.progress=r.progress;   // máy phát vẽ tay bật đèn khi khởi động ≥ 50% (kịch bản 5.2)
  for(const event of game.drainEvents()){
    scene.event(event);beep(event.power?'power':event.type);
    if(event.type==='introColor')showBigHint(event.color,event.text);
    stage2Event(event);
  }
  updateTruckBar();
  scene.charging=mode==='keyboard'?powerKeyAt!==null:cameraValid&&!needsNeutral&&handInput.fistSince!==null&&!handInput.punchArmed;
  scene.render(game,dt);
  const inFight=r.state==='fighting'||r.state==='lost';
  const hp=inFight?game.hp:r.hp;
  setText('hpText',hp);setWidth('hpBar',hp/game.maxHp*100);
  showGenerator(inFight?game.generator:r.generator,r.generatorMax,r.progress);
  const foe=game.focus;
  setText('enemyText',game.enemyHp);setWidth('enemyBar',game.enemyHp/game.enemyMaxHp*100);
  setText('enemyName',foe?`MU2026 · ${foe.name.toUpperCase()}${foe.shield?' · KHIÊN':''}`:'MU2026');
  setText('kills',`${String(r.kills(game)).padStart(2,'0')} / ${r.total}`);
  setText('enemyState',game.mines.length?`MÌN ${Math.max(0,game.mines[0].explodeAt-game.time).toFixed(1)} GIÂY`:
    game.phase==='intro'&&game.truck?'XE PHÁO ĐANG VÀO':
    foe?.def?.truck&&foe.state==='windup'&&foe.truckPhase===1?(foe.seq?.[0]==='bullet'?'XE PHÁO XẢ LOẠT NHỎ':'XE PHÁO NẠP ĐẠN LỚN'):
    foe?.def?.truck&&foe.state==='charge'?'XE PHÁO LAO VÀO':foe?.def?.truck&&game.time<foe.radiatorUntil?'KÉT TẢN NHIỆT MỞ ×1,5':
    foe?.def?.cannon&&foe.state==='windup'?'PHÁO THỦ ĐANG NGẮM':foe?.def?.saboteur?'CHẠY TỚI MÁY PHÁT':
    foe?.state==='windup'&&foe.seq?`BÁO ĐÒN ${ATTACK_COLORS[foe.seq[foe.seqIndex]].label}`:
    {approach:'ĐANG TIẾN TỚI',windup:'CHUẨN BỊ TẤN CÔNG',recover:'CƠ HỘI PHẢN CÔNG',dead:'ĐÃ BỊ HẠ',firing:'ĐANG BẮN',retreat:'ĐANG LÙI'}[game.enemyState]??'');
  setText('dashStatus',cooldownText(game.dashReadyAt));setText('pulseStatus',cooldownText(game.pulseReadyAt));setText('powerStatus',cooldownText(game.powerReadyAt));
  skillSlot('skillDash',game.dashReadyAt,1.8);skillSlot('skillPower',game.powerReadyAt,4);skillSlot('skillPulse',game.pulseReadyAt,5);
  if(hudCache.fb!==game.message){hudCache.fb=game.message;$('feedbackLine').textContent=sayFor(mode,game.message);feedbackSince=performance.now();}
  if(!title.visible)radio(scene.actors,screen,game.message,Math.max(0,now-feedbackSince),scene.reduced);
  $('feedback').classList.toggle('quiet',performance.now()-feedbackSince>4000);
  $('feedback').classList.toggle('perfect',game.time<game.bonusUntil||game.message.startsWith('PHẢN ĐẠN'));
  $('feedback').classList.toggle('hurt',/Trúng|máy phát −|MÌN NỔ/.test(game.message));
  setText('clock',`${String(Math.floor(game.time/60)).padStart(2,'0')}:${String(Math.floor(game.time%60)).padStart(2,'0')}`);
  $('trackingDot').classList.toggle('good',mode==='camera'&&cameraValid&&now-lastValid<800);
  const res=r.update(game);
  if(res?.lost){
    $('pauseBtn').disabled=true;
    const hp=Math.min(game.maxHp,Math.max(50,r.entry.hp)),g=Math.max(40,r.entry.generator),truck=r.atTruck;
    showOverlay('lost',res.cause==='generator'?'Máy phát đã tắt':'Ronaldo đã bị hạ',
      truck?`Đánh lại ngay từ XE PHÁO ĐIỆN TỪ với ${hp} máu và máy phát ${g}. Binh xung kích và pháo thủ đã hạ vẫn giữ.`
        :`Đánh lại ${r.current.label} với ${hp} máu và máy phát ${g}. Các đợt đã qua và mạch đã chọn vẫn giữ.`,
      truck?'Thử lại từ xe pháo':'Thử lại đợt',stage2Retry,stage2Status()+' · R');
    stage2Eyebrow();
  }else if(res?.boss){
    // Nửa đầu đợt 4 xong: không hiện bảng, xe pháo vào sau 1,1 giây.
    s2.truckAt=now+1100;
    game.message='AN: Mặt đất rung lên… có thứ gì rất nặng đang tới trên đường ray phía bắc!';
  }else if(res?.truck){
    $('pauseBtn').disabled=true;
    const st=res.stars;
    showOverlay('s2won','Trạm năng lượng đã khởi động!',
      `XE PHÁO ĐIỆN TỪ đã nổ tung. Khởi động 100%. ${res.wave.label} ${'★'.repeat(st)}${'☆'.repeat(3-st)} · máy phát còn ${r.generator}/${r.generatorMax}`+
      (res.firstTruck?` · Hạ xe lần đầu: +${res.bonusCores} lõi (thành tích “Pháo đội im tiếng” hiện ở menu làm ở đợt code 6).`:'.')+
      ' Kết màn, chọn thẻ và sang Màn 3 làm ở các đợt code sau.','Chơi lại đợt 4',()=>stage2Start(4,{gate:s2.gate,difficulty:s2.difficulty,circuit:s2.run.circuit}),stage2Status()+' · R');
    stage2Eyebrow();
  }else if(res){
    if(r.state==='circuit')stage2Circuit();else stage2Rest();
  }
}
window.__demo={
  walk:()=>({directions:[...directions.keyboard.keys()],path:scene.city.path.length,pad:[...padPointers.values()],guardDrift:directions.guardDrift}),
  street:()=>street,
  road:()=>road,
  arena:()=>arena,
  stages:()=>stages.list(),
  streetPunch:()=>streetPunch(),
  setFacing:(x,y)=>{scene.city.facing={x,y};},
  inventory:()=>({open:screen==='inventory',index:invIndex,glove:progress.glove,quick:run.quick,quickCount:run.quickCount(),bag:run.street.bag.map(s=>({...s})),mods:{punch:game.mods.punch,gap:game.mods.punchGap,power:game.mods.powerDamage,hold:game.mods.chargeHold,combo:game.mods.comboWindow}}),
  unlockGlove:id=>progress.unlockGlove(id),
  station:()=>({open:screen==='station',index:stationIndex,options:stationOpts.map(o=>o.kind+':'+(o.id??'')),bag:run.street.bag.map(s=>({...s})),cores:run.cores}),
  snapshot:()=>({phase:game.phase,hp:game.hp,enemyHp:game.enemyHp,kills:game.kills,
    enemyState:game.enemyState,enemyClock:game.enemyClock,time:game.time,guard:game.guard,crouch:game.crouch,
    distance:game.distance,staggered:game.time<game.staggerUntil,
    enemies:game.enemies.map(e=>({type:e.type,hp:e.hp,state:e.state,distance:+e.distance.toFixed(2),shield:e.shield,mode:e.mode,color:e.seq?.[e.seqIndex]??null})),stunned:game.stunned(),
    dash:game.time<game.dashUntil?game.dashDirection:null,robotOffset:scene.playerOffset,
    powerReadyAt:game.powerReadyAt,lastHand:game.lastHand,
    bonus:game.time<game.bonusUntil,perfects:game.perfects,mode,cameraValid,calibrated,needsNeutral,input:'hands',
    renderedFrames:scene.frames,trackerEngine,handLatency:Math.round(handLatency),playerPose:scene.playerPose,enemyPose:scene.enemyPose,renderer:'2d',
    exploring,showLayers:scene.city.showLayers,nearestOcclusion:scene.city.nearestOcclusion(),
    choice:game.choice,stageChoice:scene.city.stageChoice,handMove:handMove?{...handMove}:null,
    run:{encounter:run.current?.id??null,fighting:run.fighting||!!road.activeSquad,roadSquad:road.activeSquad?.id??null,cleared:[...run.cleared],kills:road.totalKills(run,game),total:run.total,carriedHp:run.hp},
    world:{...scene.city.player},cameraPosition:{...scene.city.camera},
    layers:{
      tiles:scene.city.width*scene.city.height,
      uniqueTileVariants:scene.city.tileCache.size,
      props:scene.city.props.length,
      animatedAlarms:scene.city.layers.animated.filter(p=>p.type==='alarm').length,
      enemySpawns:scene.city.markers.enemySpawns.length
    }}),
  // Camera so với Ronaldo (điểm ảnh gốc): 0,0 là đang bám thẳng; kiểu trận cũ lệch +148/−22 (camera-center.js).
  view:()=>{const p=scene.city.player,c=scene.city.camera;return {player:{...p},dx:+(c.x-(p.x-p.y)*48).toFixed(2),dy:+(c.y-(p.x+p.y)*24).toFixed(2),freeRoam:scene.city.freeRoam};},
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
    if((!run.fighting&&!road.activeSquad)||game.phase!=='playing')return false;
    for(const e of game.enemies.slice(1))if(e.state!=='dead')game.damageEnemy(e,e.hp);
    if(game.enemies[0])game.enemies[0].shield=false;
    game.kills=game.total-1;game.enemyHp=10;game.distance=2.5;game.enemyState='recover';game.lastPunch=-1;
    if(game.choiceAfterKill&&!game.choice){game.choice='engineers';scene.city.setChoice('engineers');}
    return game.punch(game.nextHand());
  },
  // Thử nghiệm: truy cập trực tiếp trận đang đánh (hạ nhanh một địch, xem trạng thái).
  combat:()=>game,
  artwork:()=>({ready:!!scene.actors,hero:scene.playerFrame?.sheet,pose:scene.playerFrame?.pose,
    foes:scene.foeFrames,training:!!trainView.actor}),
  skipIntro:()=>game.skipIntro(),
  toggleLayers,
  campaign:()=>cp,
  audio:()=>({state:audio?.state??null,track:bank.track?.name??null,pending:bank.pending??null,loaded:bank.buffers.size,music:+(bank.musicOut?.gain.value??0).toFixed(3)}),
  store:()=>store,
  screen:()=>screen,
  // Sân thử Màn 2 (phiếu 03): xem đầu file phần "Sân thử Màn 2".
  stage2:(dot=1,opts={})=>stage2Start(dot,opts),
  stage2Next:()=>s2?stage2Next():false,
  stage2Choose:c=>s2?stage2Choose(c):false,
  stage2Retry:()=>s2?stage2Retry():false,
  stage2State:()=>s2?{state:s2.run.state,wave:s2.run.current?.n??null,progress:s2.run.progress,circuit:s2.run.circuit,
    hp:game.hp,generator:game.generator,runHp:s2.run.hp,runGenerator:s2.run.generator,kills:s2.run.kills(game),total:s2.run.total,stars:{...s2.run.stars},
    phase:game.phase,post:game.post,ronX:+game.ronX.toFixed(2),mines:game.mines.map(m=>+(m.explodeAt-game.time).toFixed(2)),
    projectiles:game.projectiles.map(p=>({back:p.back,left:+(p.arriveAt-game.time).toFixed(2)})),
    enemies:game.enemies.map(e=>({type:e.type,hp:e.hp,state:e.state,distance:+e.distance.toFixed(2),laneX:e.laneX!=null?+e.laneX.toFixed(2):undefined})),
    perfects:game.perfects,message:game.message,screen,
    segment:s2.run.segment,atTruck:s2.run.atTruck,cores:s2.run.cores,introLeft:game.phase==='intro'?+game.introLeft.toFixed(2):0,pulseReadyAt:game.pulseReadyAt,
    truck:game.enemies.filter(e=>e.def.truck).map(e=>({hp:e.hp,maxHp:e.maxHp,phase:e.truckPhase,state:e.state,distance:+e.distance.toFixed(2),
      color:e.seq?.[e.seqIndex]??null,kind:e.truckPhase===1?e.nextKind:null,windLeft:e.state==='windup'?+(e.windup-e.clock).toFixed(2):null,
      radiator:+Math.max(0,e.radiatorUntil-game.time).toFixed(2),staggered:game.time<e.staggerUntil}))[0]??null}:null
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
function afterReady(){if(purpose==='training')openTraining();else enterPlay();}
let wantCampaign=null;
// Vào đúng chỗ người chơi vừa chọn: chiến dịch Màn 2–3, hoặc Màn 1.
function enterPlay(){
  const want=wantCampaign;wantCampaign=null;
  if(want&&startCampaign(want))return;
  beginApproach();
}
function startCampaign(want={}){
  if(mode==='camera'&&(!cameraValid||!calibrated))return false;
  hideOverlay();dismissPanels();closeTraining();arena.end();setExploring(false);
  return cp.start(want);
}
function controlsReady(){return mode==='keyboard'||(mode==='camera'&&cameraValid&&calibrated);}
function play({resume,campaign=null}){
  stage2Stop();cp.stop();
  purpose='play';wantResume=resume;wantCampaign=campaign;
  closeTraining();title.hide();ambience.setScene('game');applySettings();
  if(controlsReady()){enterPlay();return;}
  if(campaign){showStartChoices(campaign.stage===3?'Quảng trường trung tâm':campaign.stage===2?'Trạm năng lượng':'Chơi tiếp chiến dịch','Chọn cách điều khiển rồi Ronaldo đi tiếp.');return;}
  showStartChoices(resume?'Chơi tiếp Màn 1':'Giữ cổng mở',resume?'Chọn cách điều khiển rồi Ronaldo đi tiếp từ chốt đã phá.':'Manchester mất điện. Phá 3 chốt MU2026 rồi mở cổng thành.');
}
function startTraining(){
  stage2Stop();cp.stop();
  dismissPanels();
  purpose='training';
  title.hide();ambience.setScene('game');applySettings();
  if(controlsReady()){openTraining();return;}
  showStartChoices('Luyện cử chỉ tay','Chọn cách điều khiển. Nên luyện bằng camera, bàn phím chỉ để xem các bước.');
}
function openTraining(){
  purpose='play';
  game.reset();setExploring(false);clearKeys();handInput.clearGestures();
  $('trainDone').textContent=progress.hasContinue?'Chơi tiếp Màn 1 →':'Vào Màn 1 →';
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
    guard:keys.has(' '),crouch:(keys.has('c')||keys.has('arrowdown'))&&course.step?.id!=='move'};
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
  if(cp.active)return cp.title;
  if(s2)return `Sân thử Màn 2 · đợt ${s2.run.current?.n??''}`;
  if(screen==='training')return 'Bãi tập';
  if(exploring&&run.current)return `Màn 1 · tới ${run.current.short}`;
  if(['paused','intro','choice'].includes(game.phase)&&run.current)return `Màn 1 · ${run.current.short}`;
  return null;
}
function returnToGame(){title.hide();ambience.setScene('game');}
const host={
  $,scene,progress,store,arena,viewport:document.querySelector('.viewport'),stage1Ids:run.encounters.map(e=>e.id),
  get mode(){return mode;},get screen(){return screen;},set screen(v){screen=v;},get game(){return game;},set game(v){game=v;},
  get titleVisible(){return title.visible;},
  // Đổi sang bộ luật của Màn 2–3 rồi trả lại bộ của Màn 1.
  enter(set){
    stage1Home??={run,street,road};
    ({run,street,road,game}=set);
    scene.run=run;scene.street=street;scene.road=null;scene.arena=arena;scene.stage2Field=null;
    arena.end();setExploring(false);dismissPanels();hideBossCard();stationLatch=null;lastPhase=game.phase;
    equipGlove(progress.glove);
  },
  leave(){
    if(!stage1Home)return;
    ({run,street,road}=stage1Home);
    stage1Home=null;
    game=new Combat(2);game.perfectWindow=mode==='camera'?.78:.6;lastPhase=game.phase;
    arena.end();setExploring(false);dismissPanels();hideBossCard();stationLatch=null;
    scene.run=run;scene.street=street;scene.road=road;scene.arena=arena;scene.stage2Field=null;scene.truckBoomAt=null;
    scene.setStage(null);
    $('genRow').classList.add('hidden');$('truckBar').classList.add('hidden');document.body.classList.remove('boss-intro');
    run.reset();street.load(run.street);scene.city.reset();
    if(screen!=='training')screen='game';
    equipGlove(progress.glove);clearKeys();updateChoiceBadge();applySettings();
  },
  setExploring,stopWalking,closeStation,openCards,openInventory:()=>openInventory('rest'),backToTitle,cityBlocked,stage2Event,beep,toast:showToast,
  bigText:(text,css)=>showBigText(sayFor(mode,text),css),hum:(kind,level)=>ambience.hum(kind,level),bossCard:showBossCard,
  clearAll(){clearKeys();handInput.clearGestures();needsNeutral=mode==='camera';},
  clearCombat(){clearCombatKeys();handInput.clearGestures();needsNeutral=mode==='camera';},
  pauseButton(on){$('pauseBtn').disabled=!on;},
  canFight(){if(mode!=='camera'||(cameraValid&&calibrated))return true;game.message='AN: Đưa tay vào khung camera để bắt đầu đánh.';return false;},
  finishing:()=>performance.now()<finisherUntil,
  newCampaign:()=>play({resume:false})
};
cp=new CampaignPlay(host);
title=new TitleScreen(progress,{
  campaign:store,campaignRecord:()=>cp.record(),  play,training:startTraining,unlockAudio:audioUnlock,canReturn,returnToGame,
  thunder:()=>{if(soundOn)ambience.thunder();},
  click:()=>{if(soundOn&&!bank.play('ui-click',progress.settings.sfx))ambience.click(progress.settings.sfx);},
  hover:()=>{if(soundOn&&!bank.play('ui-hover',progress.settings.sfx))ambience.click(progress.settings.sfx,true);},
  settingsChanged:()=>applySettings()
});
progress.onUnlock=a=>showToast(a);
progress.onGlove=g=>{
  if(!runGloves.some(x=>x.id===g.id))runGloves.push(g);
  setTimeout(()=>showToast({icon:art('gang-'+g.id),title:g.name,text:`${g.how}. Đổi găng trong kho đồ (phím I) hoặc ở trạm tiếp tế.`},'MỞ KHÓA GĂNG'),400);
};
$('menuBtn').onclick=backToTitle;
$('trainExit').onclick=backToTitle;
$('trainSkip').onclick=()=>{course.skip();trainView.render();if(course.done){$('trainDone').classList.remove('hidden');$('trainSkip').classList.add('hidden');}};
$('trainDone').onclick=()=>{purpose='play';wantResume=progress.hasContinue;closeTraining();beginApproach();};
// Bấm hay gõ phím đầu tiên ở bất kỳ đâu thì bật tiếng mưa (trình duyệt chặn âm thanh tự phát).
for(const type of ['pointerdown','keydown'])addEventListener(type,()=>audioUnlock(),{once:true,capture:true});
applySettings();
title.focusFirst();
requestAnimationFrame(frame);
