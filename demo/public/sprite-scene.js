import {stageArt, HERO, BOSS, TROOP, heroFrame, foeFrame} from './characters.js';
import {DASH_DURATION, ATTACK_COLORS} from './game-core.js';
import {CityMap, occlusionRelation, MAP_WIDTH, MAP_HEIGHT, ENCOUNTER_ORDER} from './city-map.js';
import {makeCoverTest, PICK_CITY_WALL} from './wall-shadow.js';
import {footprintCorners, shadowStrength} from './contact-shadow.js';
import {nearestFire} from './fire-light.js';
import {bodyMotion, trackFrame, NEUTRAL} from './motion-layer.js';
import {motionCell, MOTION_TYPES} from './enemy-cycle.js';
import {followCentered} from './camera-center.js';
import {squadOffset} from './squad-layout.js';
import {WORLD_PX} from './ground-painter.js';
import {CRATES, CARS, CIVILIANS, CHESTS, PATROLS, STATIONS, CONE, CHEST_SIGHT, CIVILIAN_SIGNAL} from './street.js';
import {STATION_GLOW, paintStationRing} from './bang-b.js';
import {releaseCanvas} from './stage-manager.js';
import {sortDepth, sortWithBoss} from './boss-overlap.js';
import {CampaignView} from './campaign-view.js';
import {HAND_ART, HAND_META, ENEMY_HAND_ART, ENEMY_ART_SCALE, HAND_SIZE, generatorCell, truckCell, saboteurPose, projectileArt, flameFrame, TINT_KEEP_WHITE} from './hand-art.js';

// Cảnh màn 1 kiểu nhập vai 2.5D vẽ tay: Manchester đêm mất điện, ánh sáng chủ yếu từ lửa và đèn dầu.
// Thứ tự vẽ: nền liền → đồ vật + nhân vật + NPC (sắp chiều sâu, lửa động gắn theo đồ vật) → khói
// → lớp tối (đục lỗ theo nguồn sáng) → quầng sáng ấm → tối dần ra mép → bụi tro → tên, thanh máu, hiệu ứng đòn.

const TILE = 224;
const SPRITES_URL = './assets/ronaldo-sprites.webp';
const POSE = {idle:0, walk:1, attack:2, guard:3, crouch:4, down:5, kneel:6, fire:7, rage:8};
// Trùm cổng thành: bảng 3×3 ô 448 px (6 tư thế chung + quỵ gối, bắn tên lửa, nổi giận), vẽ bằng Flow.
const BOSS_URL = './assets/boss-sprites.webp';
const BOSS_TILE = 448;
const ENEMY_ART = ['chuan','khien','khien-mat','sung','nang','lien-hoan','tuan'];
// Hiệu ứng vẽ bằng Flow (đợt 6), nền đen đã đổi sang trong suốt; thiếu file thì về cách vẽ bằng code.
const FX_ART = {shieldBreak:'khien-vo', laser:'laser', steam:'hoi-nuoc', tesla:'tia-dien', item:'hoi-mau'};
// Hiệu ứng nhiều khung vẽ bằng Flow (bảng 4×4 nền đen, cắt bằng tai-lieu/do-hoa-man1/cong-cu/cat_fx_khung.py).
// Có dải khung thì đòn đó phát dải khung thay cho vòng/tia vẽ bằng mã; thiếu file thì vẫn dùng kiểu cũ.
// size: cạnh mỗi khung trên màn hình, tính theo unit. start: bỏ mấy khung đầu (chấm sáng nhỏ) để trúng là nổ ngay.
// 16/12: dùng bản Nano Banana 3 (khung đều, 2K); bản Nano 2.1 vẫn giữ ở fx-dam-nap.webp (frames:14, size:1.9).
const FX_SHEETS = {power:{file:'dam-nap-nb3', cols:4, frames:15, start:2, fps:24, size:2.6}};
const ZOOM = 0.8;          // khung nhìn rộng hơn bản cũ
const HERO_GHOST_ALPHA = 0.55; // bóng Ronaldo khi bị nhà/tường che (paintHeroGhost)
const ACTOR = 1.24;        // nhân vật nhỏ lại so với bản đồ (cũ 1.38) → khoảng 0.7× trên màn hình
const LIGHT_RES = 4;       // lớp sáng vẽ ở 1/4 độ phân giải
const SHADOW_RES = 3;      // lớp bóng tiếp đất vẽ ở 1/3 độ phân giải rồi làm nhoè
const CONTACT_ALPHA = .6;  // độ đậm lớp bóng mềm rộng (contact-shadow.js)
const WARM_TINT = .7;      // độ nhuộm màu lửa lên vật ở gần (soft-light, bước 2)
const AMBIENT = [14, 16, 34, 0.13];
const FX = {
  hit:{color:'#ffb545',strength:1,label:'',target:'enemy',fire:true},
  charged:{color:'#fff18c',strength:1.9,label:'',target:'enemy',bolt:true,fire:true},
  perfect:{color:'#74e6ff',strength:2,label:'Đỡ hoàn hảo',bolt:true},
  block:{color:'#9bddee',strength:.8,label:''},
  dodge:{color:'#f4e5b6',strength:.75,label:'Né'},
  hurt:{color:'#ff623e',strength:1.15,label:''},
  kill:{color:'#ff8e3f',strength:2.1,label:'Hạ gục',target:'enemy',fire:true,flash:true},
  item:{color:'#6dffa8',strength:1.2,label:''},
  ion:{color:'#8fe8ff',strength:1.7,label:'Chắn ion'},
  tesla:{color:'#7fe6ff',strength:1.9,label:'Phóng điện',target:'enemy',bolt:true},
  guardWave:{color:'#8dffb0',strength:1.5,label:'Sóng gác cổng'},
  combo:{color:'#ffc857',strength:1.3,label:'Choáng',target:'enemy',fire:true},
  dash:{color:'#82ece3',strength:.85,label:''},
  shieldBlock:{color:'#cfe3f2',strength:.7,label:'Keng!',target:'enemy'},
  shieldBreak:{color:'#9fd8ff',strength:2.2,label:'Vỡ khiên',target:'enemy',bolt:true,flash:true},
  lock:{color:'#74e6ff',strength:2.2,label:'Khóa nhịp',target:'enemy',bolt:true},
  deflect:{color:'#ffd27a',strength:1.2,label:'Bật đạn'},
  pulse:{color:'#8ff0ff',strength:2.7,label:'',bolt:true,flash:true},
  armorBlock:{color:'#dfe8ef',strength:.8,label:'Keng!',target:'enemy'},
  plateBreak:{color:'#e8f0f6',strength:2.2,label:'Vỡ giáp',target:'enemy',bolt:true,flash:true},
  armorBroken:{color:'#ffd27a',strength:2.8,label:'GIÁP VỠ!',target:'enemy',bolt:true,flash:true,fire:true},
  overheat:{color:'#ff7a3a',strength:2,label:'Quá nhiệt',target:'enemy',fire:true},
  bossLand:{color:'#ffb067',strength:2.6,label:'',target:'enemy',fire:true,flash:true},
  bossPhase:{color:'#ff5a3c',strength:2.6,label:'',target:'enemy',flash:true},
  finisher:{color:'#fff18c',strength:3,label:'KẾT LIỄU',target:'enemy',bolt:true,flash:true,fire:true}
};

// Đường chạy của quân lính và dân thường (không đánh được), toạ độ ô.
const NPC_ROUTES = [
  // lính MU2026 làm cảnh nền: chỉ còn lính gác quảng trường cổng (khu A–C có 5 lính tuần đánh được, street.js)
  {kind:'soldier', loop:false, pts:[[92.4,24.6],[100.4,24.6]]},
  {kind:'soldier', loop:false, pts:[[93.8,30.8],[93.8,43.2]]},
  {kind:'soldier', loop:false, pts:[[92.2,50.4],[100.2,50.4]]},
  // dân thường chạy trên phố khu A và phía nam sân vận động
  {kind:'civilian', pts:[[3.6,20.0],[26.8,20.0]]},
  {kind:'civilian', look:'woman', pts:[[12.0,6.4],[12.0,63.0]]},
  {kind:'civilian', pts:[[21.0,63.0],[21.0,22.6],[4.0,22.6]]},
  {kind:'civilian', look:'boy', pts:[[4.0,53.0],[26.8,53.0]]},
  {kind:'civilian', pts:[[26.0,40.6],[3.6,40.6]]},
  {kind:'civilian', look:'woman', pts:[[3.6,33.0],[26.0,33.0]]},
  {kind:'civilian', pts:[[21.4,6.4],[21.4,63.0]]},
  {kind:'civilian', pts:[[41.5,64.0],[41.5,41.0],[57.6,41.0]]},
  {kind:'civilian', look:'boy', pts:[[57.6,40.6],[31.8,40.6]]},
  {kind:'civilian', pts:[[31.8,31.6],[57.6,31.6]]}
];


function loadImage(url) {
  const image = new Image();
  image.src = new URL(url,import.meta.url).href;
  return image.decode().then(() => image);
}

function loadJson(url) {
  return fetch(new URL(url,import.meta.url).href).then(r => {if (!r.ok) throw new Error(url); return r.json();});
}

// Danh sách đồ vật phố của Màn 1. Màn 2 và Màn 3 đưa danh sách của mình qua setStage().
const STAGE1_YARD = {crates: CRATES, cars: CARS, civilians: CIVILIANS, chests: CHESTS, stations: STATIONS};
function radialSprite(size, stops) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
  for (const [at,color] of stops) gr.addColorStop(at,color);
  g.fillStyle = gr;
  g.fillRect(0,0,size,size);
  return c;
}

function routeLength(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]);
  return total;
}

function routePoint(pts, d) {
  for (let i = 1; i < pts.length; i++) {
    const [ax,ay] = pts[i-1], [bx,by] = pts[i];
    const len = Math.hypot(bx-ax, by-ay);
    if (d <= len || i === pts.length-1) {
      const t = len ? Math.min(1, d/len) : 0;
      return {x: ax+(bx-ax)*t, y: ay+(by-ay)*t, dx: bx-ax, dy: by-ay};
    }
    d -= len;
  }
  return {x: pts[0][0], y: pts[0][1], dx: 1, dy: 0};
}

// Đòn nào phát dải khung Flow. Chỉ cú đấm nạp lực thật (power) mới nổ quả cầu lửa:
// cờ charged còn bật cho tia điện nhảy sang địch khác, sóng điện, vỡ giáp trùm và đòn phản sau đỡ hoàn hảo,
// những đòn đó giữ hiệu ứng vẽ bằng mã như cũ.
export function fxSheetFor(event) {
  return event?.type === 'hit' && event.power ? 'power' : null;
}

export class SpriteScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d',{alpha:false});
    if (!this.ctx) throw new Error('Canvas 2D unavailable');
    this.frames = 0;
    this.playerOffset = 0;
    this.playerPose = 'idle';
    this.enemyPose = 'idle';
    this.swingSide = 'left';
    this.swingAge = 1;
    this.age = 0;
    this.previousTime = 0;
    this.effects = [];
    this.fxSheets = {};
    for (const [k,sh] of Object.entries(FX_SHEETS))
      loadImage(`./assets/fx-${sh.file}.webp`).then(img => { this.fxSheets[k] = {...sh, img, cell: img.width / sh.cols}; }).catch(() => {});
    // Hình vẽ tay thay chỗ vẽ bằng code (hand-art.js). Thiếu file nào thì đúng chỗ đó vẽ bằng code như cũ.
    this.hand = {}; this.handMeta = {}; this.handEnemy = {}; this.handTints = new Map();
    for (const [k,f] of Object.entries(HAND_ART)) loadImage(`./assets/${f}`).then(img => { this.hand[k] = img; }).catch(() => {});
    for (const [k,f] of Object.entries(HAND_META)) loadJson(`./assets/${f}`).then(m => { this.handMeta[k] = m; }).catch(() => {});
    for (const [t,f] of Object.entries(ENEMY_HAND_ART)) loadImage(`./assets/${f}`).then(img => { this.handEnemy[t] = img; }).catch(() => {});
    this.smoke = [];
    this.embers = [];
    this.dust = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.city = new CityMap();
    this.stage1City = this.city;
    this.yard = STAGE1_YARD;
    this.view = null;            // CampaignView khi đang ở Màn 2 hoặc Màn 3
    this.indexCity();
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.holeSprite = radialSprite(128,[[0,'rgba(0,0,0,1)'],[.35,'rgba(0,0,0,.82)'],[.7,'rgba(0,0,0,.32)'],[1,'rgba(0,0,0,0)']]);
    this.smokeSprite = radialSprite(64,[[0,'rgba(58,54,50,.55)'],[.5,'rgba(52,48,46,.3)'],[1,'rgba(40,38,38,0)']]);
    this.glowSprites = new Map();
    this.stage1Npcs = this.npcs = NPC_ROUTES.map((route,i) => ({
      ...route, length: routeLength(route.pts), d: (i*7.3) % routeLength(route.pts), dir: 1,
      speed: route.kind === 'soldier' ? 1.9 + (i%3)*0.25 : 2.8 + (i%4)*0.35, pause: 0, seed: i*1.7, fade: 1
    }));
    this.questKey = '';
    this.minimap = document.getElementById('minimap');
    this.miniClock = 0;
    this.resetArt();
    const art=stageArt().catch(error=>{
      console.warn('Dùng lại bộ hình gốc vì không nạp được nhân vật 2046.',error);
      return null;
    });
    const original=(id,path)=>art.then(a=>a?.[id]?.image('base')??loadImage(path));
    this.ready = Promise.all([
      this.city.ready,
      original(HERO,SPRITES_URL),
      Promise.all([loadImage('./assets/m1-npc.webp'), loadJson('./assets/m1-npc.json')]).catch(() => [null,null]),
      original(BOSS,BOSS_URL).catch(() => null),
      // Sprite địch vẽ bằng Flow (đợt 6): thiếu file nào thì loại đó dùng hình tạm tô màu.
      Promise.all(ENEMY_ART.map(t => t==='chuan'?original(TROOP,'./assets/dich-chuan.webp').catch(()=>null):loadImage(`./assets/dich-${t}.webp`).catch(() => null))),
      Promise.all(Object.values(FX_ART).map(n => loadImage(`./assets/fx-${n}.webp`).catch(() => null))),
      art,
      // Khung đi bộ + khung giữa đòn vẽ thêm (enemy-cycle.js); thiếu file thì loại đó đi kiểu cũ.
      Promise.all(MOTION_TYPES.map(t => loadImage(`./assets/dich-${t}-dong.webp`).catch(() => null)))
    ]).then(([,sprites,[npcSheet,npcMeta],bossSheet,enemyArt,fxArt,actors,motionArt]) => {
      this.actors=actors;
      this.motionSheets = {};
      MOTION_TYPES.forEach((t,i) => { if (motionArt[i]) { motionArt[i].cellPx = motionArt[i].width/3; this.motionSheets[t] = motionArt[i]; } });
      this.fxArt = {};
      Object.keys(FX_ART).forEach((k,i) => { if (fxArt[i]) this.fxArt[k] = fxArt[i]; });
      this.sprites = sprites;
      if (bossSheet) {
        this.bossSheet = bossSheet;
        // Bản đỏ rực cho giai đoạn nổi giận, tô một lần lúc nạp.
        const c = document.createElement('canvas');
        c.width = bossSheet.width; c.height = bossSheet.height;
        const x = c.getContext('2d');
        x.filter = 'sepia(.8) saturate(3.2) hue-rotate(-28deg) brightness(.95) contrast(1.15)';
        x.drawImage(bossSheet,0,0);
        this.bossRage = c;
      }
      this.npcSheet = npcSheet;
      this.npcMeta = npcMeta;
      // Palette swap once at load, as in classic sprite games.
      const tint = filter => {
        const c = document.createElement('canvas');
        c.width = sprites.width; c.height = sprites.height;
        const context = c.getContext('2d');
        context.filter = filter;
        context.drawImage(sprites,0,0);
        return c;
      };
      this.enemySprites = enemyArt[0] ?? tint('sepia(.95) saturate(2.8) hue-rotate(331deg) brightness(.79)');
      // Hình tạm cho 5 loại địch (đợt 1): tô màu lại sprite cũ + vũ khí vẽ bằng code. Đợt 6 thay bằng hình Flow.
      this.enemySheets = {
        chuan: this.enemySprites, 'xung-kich': this.enemySprites,
        khien: tint('sepia(.9) saturate(1.5) hue-rotate(178deg) brightness(.84)'),
        sung: tint('sepia(.9) saturate(1.9) hue-rotate(52deg) brightness(.74)'),
        nang: tint('grayscale(.55) sepia(.5) saturate(1.3) brightness(.82) contrast(1.25)'),
        'lien-hoan': tint('sepia(.9) saturate(2.3) hue-rotate(248deg) brightness(.8)'),
        boss: tint('grayscale(.4) sepia(.6) saturate(1.6) hue-rotate(320deg) brightness(.6) contrast(1.35)')
      };
      this.enemyArt = {};
      ENEMY_ART.forEach((t,i) => { if (enemyArt[i]) this.enemyArt[t] = enemyArt[i]; });
      if (this.enemyArt.chuan) this.enemySheets.chuan = this.enemySheets['xung-kich'] = this.enemyArt.chuan;
      for (const t of ['khien','sung','nang','lien-hoan']) if (this.enemyArt[t]) this.enemySheets[t] = this.enemyArt[t];
    });
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
  }

  resize() {
    const {width,height} = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.dpr = Math.min(devicePixelRatio,1.7);
    this.canvas.width = Math.round(width*this.dpr);
    this.canvas.height = Math.round(height*this.dpr);
    this.unit = Math.min(width/9.8,height/7.5)*ZOOM;
    this.lightCanvas.width = Math.ceil(width/LIGHT_RES);
    this.lightCanvas.height = Math.ceil(height/LIGHT_RES);
    const v = document.createElement('canvas');
    v.width = Math.ceil(width/2); v.height = Math.ceil(height/2);
    const g = v.getContext('2d');
    const cx = v.width*.5, cy = v.height*.56, R = Math.hypot(v.width, v.height)*.5;
    const gr = g.createRadialGradient(cx,cy,R*.34,cx,cy,R);
    gr.addColorStop(0,'rgba(6,6,12,0)');
    gr.addColorStop(.6,'rgba(6,6,12,.1)');
    gr.addColorStop(1,'rgba(4,4,10,.4)');
    g.fillStyle = gr; g.fillRect(0,0,v.width,v.height);
    this.vignette = v;
    this.dust.length = 0;
    const count = this.reduced ? 12 : 46;
    for (let i = 0; i < count; i++) this.dust.push(this.newDust(true));
  }

  indexCity() {
    this.cityWalls = new Set(this.city.props.filter(PICK_CITY_WALL).map(p=>p.id));   // tháp cổng và tường thành
    this.facades = new Set(this.city.props.filter(p=>['building','wall','ruin','tower','gate'].includes(p.kind)).map(p=>p.id));
    this.wallCoverTest = null;
  }
  // Đổi bản đồ đang vẽ. stage = null: về Màn 1; {id, city, yard}: bản đồ và đồ vật của Màn 2 / Màn 3.
  setStage(stage) {
    this.city = stage?.city ?? this.stage1City;
    this.yard = stage?.yard ?? STAGE1_YARD;
    this.view = stage ? new CampaignView(this, stage) : null;
    this.npcs = stage ? [] : this.stage1Npcs;
    this.indexCity();
    releaseCanvas(this.miniAtlas?.canvas);
    this.miniAtlas = null;
    this.rescuedAt = null;
    this.streetFx = [];
    this.smoke.length = this.embers.length = 0;
    if (this.coreOrbs) this.coreOrbs.length = 0;
    this.lastFoeDist?.clear();
    this.questKey = '';
    this.reset();
  }

  resetArt() {
    this.hitAt=new Map();
    this.windColors=new Map();
    this.pulseAt=this.hurtAt=this.parryAt=this.rescueAt=-Infinity;
    this.powerSwing=false;
    this.roamSwing=1;
  }

  reset() {
    this.resetArt();
    this.effects.length = 0;
    this.swingSide = 'left';
    this.swingAge = 1;
    this.playerOffset = 0;
    this.previousTime = 0;
    this.city.setChoice(null);
  }

  event(event) {
    this.view?.event(event);
    if(event.type==='windup')this.windColors.set(event.uid,event.color);
    if(event.type==='hit'){
      this.hitAt.set(event.uid,this.age);
      if(event.power)this.powerSwing=true;
    }
    if(event.type==='hurt')this.hurtAt=this.age;
    if(event.type==='perfect')this.parryAt=this.age;
    if(event.type==='pulse')this.pulseAt=this.age;
    if(event.type==='rescue')this.rescueAt=this.age;
    if (event.type === 'swing') {
      this.powerSwing=false;
      this.swingAge = 0;
      this.swingSide = event.hand;
      return;
    }
    if (event.type === 'chosen') {
      this.city.setChoice(event.choice);
      return;
    }
    if (event.type === 'windup' && event.color === 'bullet') return;
    // Lõi năng lượng văng ra từ địch bị hạ rồi bay vào Ronaldo.
    if (event.type === 'streetCores') {
      this.coreOrbs ??= [];
      for (let i = 0; i < Math.min(event.n, 9); i++)
        this.coreOrbs.push({world: {x: event.x, y: event.y}, from: null, age: -i * .06, life: .85, spread: (Math.random() - .5) * 2, lift: .6 + Math.random() * .6});
      return;
    }
    if (event.type === 'kill' && event.cores > 0) {
      this.coreOrbs ??= [];
      for (let i = 0; i < Math.min(event.cores, 9); i++)
        this.coreOrbs.push({uid: event.uid, from: null, age: -i * .06, life: .85, spread: (Math.random() - .5) * 2, lift: .6 + Math.random() * .6});
    }
    if (['bossLand','armorBroken','bossPhase','finisher','plateBreak'].includes(event.type)) this.shakeLeft = event.type==='plateBreak'?.18:.45;
    // Xe pháo Màn 2 (hình tạm): rung khi lao vào / cắm càng, nổ thì khói che nửa sân.
    if (event.type==='truckPhase'||event.type==='radiator') this.shakeLeft=.3;
    if (event.type==='truckDown') { this.shakeLeft=.7; this.truckBoomAt=this.age; }
    if (event.type==='truckIntro') this.truckIntroAt=this.age;
    const key = event.charged?'charged':event.type;
    const style = FX[key];
    if (!style) return;
    const sheetKey = fxSheetFor(event);
    const sheet = sheetKey ? this.fxSheets?.[sheetKey] : null;
    // Hạ bằng đấm nạp lực phát cả 'kill' lẫn 'finisher' cùng chỗ: chỉ giữ chữ "KẾT LIỄU".
    const twin=event.type==='finisher'?'kill':event.type==='kill'?'finisher':null;
    const paired=twin&&this.effects.find(f=>f.type===twin&&f.uid===event.uid&&f.age<.3);
    if (paired&&twin==='kill') paired.label='';
    this.effects.push({
      style,
      key,
      sheetKey,
      type:event.type,
      label:event.damage?'−'+event.damage:paired&&twin==='finisher'?'':style.label,
      damage:!!event.damage,
      uid:event.uid,
      age:0,
      duration:sheet?Math.max(.7,(sheet.frames-(sheet.start??0))/sheet.fps):event.type==='pulse'?.8:.7,
      seed:Math.random()*6.28
    });
  }

  positions(game) {
    const base=this.city.screen(this.city.player,this.width,this.height,this.unit);
    if (this.arena?.active) {
      const f=game.focus, pos=f?this.arena.posOf(f):null;
      const enemy=pos?this.city.screen(pos,this.width,this.height,this.unit):{x:base.x+this.unit,y:base.y-this.unit*.345};
      return {player:base, enemy};
    }
    const dx=(1.00+(game.distance-2.5)*.77)*this.unit;
    return {
      player:{x:base.x+this.playerOffset*this.unit*.72,y:base.y+this.playerOffset*this.unit*.12},
      enemy:{x:base.x+dx,y:base.y-dx*.345}
    };
  }

  // Vị trí, tư thế của từng địch trong trận. Khi arena hoạt động, vẽ đúng tọa độ thật 2D trên bản đồ.
  foeViews(game,playing) {
    const {unit,width,height}=this;
    const base=this.city.screen(this.city.player,width,height,unit);
    this.lastFoeDist??=new Map();
    const out=[];
    for (const e of game.enemies) {
      const aPos=this.arena?.active?this.arena.posOf(e):null;
      let at, world, flip=true, moving=false;
      if (aPos) {
        at=this.city.screen(aPos,width,height,unit);
        world={x:aPos.x,y:aPos.y};
        flip=aPos.facingLeft;
        moving=playing&&aPos.moving;
      } else {
        const bridge=e.mode==='bridge';
        const dd=bridge?2.1:Math.min(e.distance-2.5,2)+Math.max(0,e.distance-4.5)*.45;
        const lane=bridge?.8:e.ranged&&e.distance>3.2?1:0;
        const dx=(1.00+dd*.77)*unit;
        at={x:base.x+dx+lane*unit*.18,y:base.y-dx*.345-lane*unit*.46};
        world=e.def.boss?{x:this.city.player.x+.45,y:this.city.player.y-.05}
          :{x:this.city.player.x+1.15+dd*.55-lane*.5,y:this.city.player.y-.55-dd*.42-lane*.5};
        const prev=this.lastFoeDist.get(e.uid);
        this.lastFoeDist.set(e.uid,e.distance);
        moving=playing&&prev!==undefined&&Math.abs(prev-e.distance)>1e-4;
      }
      const staggered=game.time<e.staggerUntil;
      const dead=e.state==='dead';
      const wind=e.state==='windup'&&!staggered;
      const recoil=(e.state==='recover'&&e.clock<.29||e.state==='firing')&&!staggered;
      let pose=dead?'down':wind?'guard':recoil?'attack':moving&&Math.floor(game.time*8)%2?'walk':'idle';
      // Địch Màn 2 có sprite vẽ riêng (hand-art.js): kẻ phá hoại cúi đặt mìn, ngã khi bị đấm; cỡ theo hình riêng.
      const own=this.handEnemy?.[e.type];
      if (own&&e.def.saboteur) pose=saboteurPose(e,game.mines,game.time,pose);
      const scale=(own&&ENEMY_ART_SCALE[e.type])||(e.def.scale??1);
      let drop=0;
      if (e.def.boss&&!e.def.core) {
        const sheet=!!this.bossSheet;
        if (e.state==='kneel') pose=sheet?'kneel':'crouch';
        else if (e.mode==='bridge'&&(wind||recoil)) pose=sheet?'fire':pose;
        else if (sheet&&e.bossPhase===3&&wind&&e.seq?.length>1) pose='rage';
        // Đoạn mở màn: nhảy từ trên tường xuống trong 0,9 giây đầu.
        if (game.phase==='intro') {
          const t=6-game.introLeft;
          drop=t<.9?-((1-t/.9)**2)*unit*4.5:0;
          if (t>=.9&&!this.bossLanded) { this.bossLanded=true; this.shakeLeft=.5; this.event({type:'bossLand',uid:e.uid}); }
          if (t<.9) this.bossLanded=false;
        }
      }
      out.push({e,at,world,flip,pose,dead,wind,moving,staggered,scale,size:unit*ACTOR*scale,
        bob:drop,   // nhấp nhô khi đi giờ do lớp chuyển động (motion-layer.js) lo; còn lại đoạn trùm nhảy xuống
        opacity:dead&&game.phase==='playing'?Math.min(1,(.91-e.clock)*3):1});
    }
    return out;
  }

  // Vũ khí vẽ tạm bằng code cho từng loại địch (địch quay mặt sang trái).
  paintWeapon(f,game) {
    const {ctx}=this, e=f.e, s=f.size, x=f.at.x, y=f.at.y+f.bob;
    if (f.dead) return;
    // Loại đã có sprite Flow thì vũ khí nằm sẵn trong hình.
    if (this.enemyArt?.[e.def.sprite??e.type]) return;
    const color=e.state==='windup'&&e.seq?e.seq[e.seqIndex]:null;
    ctx.save();
    ctx.globalAlpha=f.opacity;
    ctx.lineCap='round'; ctx.lineJoin='round';
    if (e.type==='khien'&&e.shield) {
      const sx=x-s*(f.wind?.34:.28), sy=y-s*.62, w=s*.2, h=s*.42;
      const g=ctx.createLinearGradient(sx-w/2,0,sx+w/2,0);
      g.addColorStop(0,'#c9d8e4'); g.addColorStop(.45,'#7f93a5'); g.addColorStop(1,'#33404c');
      ctx.fillStyle=g; ctx.strokeStyle='#e8f2fa'; ctx.lineWidth=Math.max(1.5,s*.018);
      ctx.beginPath(); ctx.roundRect(sx-w/2,sy,w,h,w*.35); ctx.fill(); ctx.stroke();
      ctx.fillStyle='#d9822b'; ctx.beginPath(); ctx.arc(sx,sy+h*.45,w*.18,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='rgba(30,36,44,.7)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(sx,sy+h*.1); ctx.lineTo(sx,sy+h*.9); ctx.stroke();
    } else if (e.type==='sung') {
      const gx=x-s*.08, gy=y-s*.5, len=s*.42;
      ctx.strokeStyle='#1d2226'; ctx.lineWidth=Math.max(2.5,s*.05);
      ctx.beginPath(); ctx.moveTo(gx,gy); ctx.lineTo(gx-len,gy-s*.02); ctx.stroke();
      ctx.strokeStyle='#59646b'; ctx.lineWidth=Math.max(1,s*.015);
      ctx.beginPath(); ctx.moveTo(gx,gy-s*.012); ctx.lineTo(gx-len,gy-s*.032); ctx.stroke();
      if (e.state==='firing'&&Math.floor(game.time*30)%2===0) {
        ctx.globalCompositeOperation='lighter';
        ctx.drawImage(this.glowSprite([255,210,120]),gx-len-s*.12,gy-s*.14,s*.24,s*.24);
      }
    } else if (e.type==='nang'||(e.type==='boss'&&!this.bossSheet)) {
      // Búa thủy lực: kéo ra sau khi quét lam, giơ cao khi đập đỏ.
      const up=color==='red', back=color==='blue';
      const hx=x+(back?s*.18:-s*.12), hy=y-s*(up?.98:.55);
      ctx.strokeStyle='#3a2a1c'; ctx.lineWidth=Math.max(2.5,s*.04);
      ctx.beginPath(); ctx.moveTo(x-s*.04,y-s*.5); ctx.lineTo(hx,hy); ctx.stroke();
      ctx.fillStyle=up?'#7a2a22':back?'#2a4a66':'#4a4f55'; ctx.strokeStyle='#c8ccd0'; ctx.lineWidth=Math.max(1.2,s*.012);
      ctx.beginPath(); ctx.roundRect(hx-s*.09,hy-s*.06,s*.18,s*.12,s*.02); ctx.fill(); ctx.stroke();
    } else if (e.type==='lien-hoan') {
      ctx.strokeStyle='#e6e9ff'; ctx.lineWidth=Math.max(1.5,s*.02);
      for (const [ox,oy] of [[-.22,-.5],[-.1,-.62]]) {
        ctx.beginPath(); ctx.moveTo(x+s*ox,y+s*oy); ctx.lineTo(x+s*(ox-.16),y+s*(oy-.1)); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Trùm: các mảnh giáp còn lại (chấm thép trên ngực), hơi nước lúc nổi giận / quá nhiệt, lỗ thông hơi sáng.
  paintBossExtras(f,game) {
    const {ctx}=this, e=f.e, s=f.size, x=f.at.x, y=f.at.y+f.bob;
    if (f.dead) return;
    ctx.save();
    if (!this.actors?.[BOSS]&&e.plates>0) {
      for (let i=0;i<e.plates;i++) {
        const px=x+s*(-.09+i*.06), py=y-s*.64;
        ctx.fillStyle='#d9e2ea'; ctx.strokeStyle='#2a2f35'; ctx.lineWidth=1;
        ctx.beginPath(); ctx.roundRect(px-s*.022,py-s*.016,s*.044,s*.032,s*.008); ctx.fill(); ctx.stroke();
      }
    }
    const overheat=game.time<e.overheatUntil;
    if ((e.bossPhase===3||overheat)&&!this.reduced) {
      ctx.globalCompositeOperation='lighter';
      const steam=this.fxArt?.steam;
      for (let i=0;i<5;i++) {
        const t=(this.age*1.4+i*.2)%1;
        const sx=x+s*(.12+Math.sin(i*2.3)*.05), sy=y-s*(.7+t*.45);
        if (steam&&!overheat) {
          // cụm hơi nước Flow: phồng to, bay lên, mờ dần (vẽ thường, không cộng sáng để khỏi cháy trắng)
          const w=s*.14*(1+t*1.2), h=w*steam.height/steam.width;
          ctx.globalCompositeOperation='source-over';
          ctx.globalAlpha=(1-t)*.42;
          ctx.drawImage(steam,sx-w/2,sy-h*.8,w,h);
          ctx.globalCompositeOperation='lighter';
          continue;
        }
        ctx.globalAlpha=(1-t)*(overheat?.5:.28);
        ctx.drawImage(this.glowSprite(overheat?[255,150,70]:[230,230,240]),sx-s*.09*(1+t),sy-s*.09*(1+t),s*.18*(1+t),s*.18*(1+t));
      }
      if (overheat) {
        ctx.globalAlpha=.5+.4*Math.abs(Math.sin(this.age*10));
        ctx.drawImage(this.glowSprite([255,90,30]),x+s*.02,y-s*.82,s*.26,s*.26);
      }
    }
    ctx.restore();
  }

  paintCoreOrbs(foeAt,player,dt) {
    const {ctx,unit}=this;
    const to={x:player.x,y:player.y-unit*ACTOR*.55};
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for (let i=this.coreOrbs.length-1;i>=0;i--) {
      const o=this.coreOrbs[i];
      o.age+=dt;
      if (o.age<0) continue;
      if (!o.from) { const at=o.world?this.city.screen(o.world,this.width,this.height,unit):foeAt.get(o.uid)??to; o.from={x:at.x,y:at.y-unit*ACTOR*(o.world?.25:.5)}; }
      const k=Math.min(1,o.age/o.life);
      if (k>=1) { this.coreOrbs.splice(i,1); continue; }
      // văng lên một chút rồi hút nhanh vào ngực Ronaldo
      const e=k*k*(3-2*k);
      const x=o.from.x+(to.x-o.from.x)*e+Math.sin(k*Math.PI)*o.spread*unit*.5;
      const y=o.from.y+(to.y-o.from.y)*e-Math.sin(k*Math.PI)*o.lift*unit;
      const r=unit*(.09+.05*Math.sin(k*Math.PI));
      ctx.globalAlpha=.9;
      ctx.drawImage(this.glowSprite([90,230,255]),x-r*3,y-r*3,r*6,r*6);
      ctx.fillStyle='#e8fdff';
      ctx.beginPath(); ctx.arc(x,y,r*.45,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  // Báo trước: vòng màu thu hẹp quanh vũ khí, khép lại đúng lúc đòn chạm (kịch bản v2.0 mục 4.1).
  paintTelegraph(f,player) {
    const e=f.e;
    if (e.state!=='windup'||!e.seq) return;
    const {ctx,unit}=this;
    const color=e.seq[e.seqIndex], info=ATTACK_COLORS[color];
    const p=Math.max(0,Math.min(1,e.clock/e.windup));
    const s=f.size;
    ctx.save();
    const dir=f.flip===false?1:-1;
    if (color==='bullet') {
      const gx=f.at.x+dir*s*.5, gy=f.at.y-s*.52, tx=player.x, ty=player.y-unit*ACTOR*.5;
      const on=Math.sin(this.age*(12+50*p))>-.3;
      ctx.globalCompositeOperation='lighter';
      const beam=this.fxArt?.laser;
      if (beam) {
        // tia laser Flow kéo dài từ nòng súng tới người chơi, dày dần khi sắp bắn
        const len=Math.hypot(tx-gx,ty-gy), th=unit*(.05+.09*p);
        ctx.save(); ctx.translate(gx,gy); ctx.rotate(Math.atan2(ty-gy,tx-gx));
        ctx.globalAlpha=on?.6+.4*p:.2;
        ctx.drawImage(beam,0,-th/2,len,th);
        ctx.restore();
      } else {
        ctx.strokeStyle=info.css; ctx.globalAlpha=on?.55+.45*p:.18; ctx.lineWidth=1+p*1.8;
        ctx.beginPath(); ctx.moveTo(gx,gy); ctx.lineTo(tx,ty); ctx.stroke();
      }
      const dr=unit*(.05+.05*p);
      ctx.drawImage(this.glowSprite([255,60,80]),tx-dr*3,ty-dr*3,dr*6,dr*6);
    } else {
      const cx=f.at.x+dir*s*.24, cy=f.at.y-s*.58+f.bob;
      const r0=unit*.14, r=r0+unit*.62*(1-p);
      // vòng đồng khắc vạch vẽ tay (tô theo màu đòn); độ co và lúc khép vẫn do code tính như cũ
      const drawn=this.frontRing('ringInner',cx,cy,r0,'#fffaeb',.7)&&this.frontRing('ring',cx,cy,r,info.css,.6+.4*p);
      if (!drawn) {
        ctx.lineWidth=Math.max(1.2,unit*.012);
        ctx.strokeStyle='rgba(255,250,235,.55)';
        ctx.beginPath(); ctx.arc(cx,cy,r0,0,Math.PI*2); ctx.stroke();
        ctx.globalAlpha=.55+.45*p; ctx.strokeStyle=info.css; ctx.lineWidth=Math.max(2.2,unit*.03);
        ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke();
      }
      if (color==='red') {
        ctx.globalAlpha=1;
        this.groundMark(player.x,player.y,unit*(.3+.45*(1-p)),info.css,.6+.4*p,2.6);
        ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha=.25+.35*Math.abs(Math.sin(this.age*14));
        ctx.drawImage(this.glowSprite([255,50,40]),f.at.x-s*.5,f.at.y-s*.95,s,s);
      } else if (color==='blue') {
        const hy=player.y-unit*ACTOR*.86;
        if (!this.handBeam({x:player.x-unit*.6,y:hy},{x:player.x+unit*.6,y:hy},unit*(.12+.06*p),info.css,.35+.6*p)) {
          ctx.globalAlpha=.25+.6*p; ctx.strokeStyle=info.css; ctx.lineWidth=Math.max(2,unit*.035);
          ctx.beginPath(); ctx.moveTo(player.x-unit*.55,hy); ctx.lineTo(player.x+unit*.55,hy); ctx.stroke();
        }
      }
    }
    // Chữ hành động nhỏ trên đầu địch: ĐỠ / CÚI / LƯỚT.
    const word={yellow:'ĐỠ',blue:'CÚI',red:'LƯỚT',bullet:this.stage2Field?.active?'ĐỠ':'LƯỚT'}[color];
    const fs=Math.round(Math.max(11,Math.min(16,unit*.15)));
    const ty=f.at.y-s*1.04;
    ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
    ctx.font=`800 ${fs}px "Barlow Condensed", sans-serif`; ctx.textAlign='center';
    ctx.lineWidth=3.5; ctx.strokeStyle='#140c08'; ctx.strokeText(word,f.at.x,ty);
    ctx.fillStyle=info.css; ctx.fillText(word,f.at.x,ty);
    ctx.restore();
  }

  glowSprite(color) {
    const key = color.join(',');
    let s = this.glowSprites.get(key);
    if (!s) {
      const [r,g,b] = color;
      s = radialSprite(128,[[0,`rgba(${r},${g},${b},1)`],[.25,`rgba(${r},${g},${b},.55)`],[.6,`rgba(${r},${g},${b},.16)`],[1,`rgba(${r},${g},${b},0)`]]);
      this.glowSprites.set(key,s);
    }
    return s;
  }

  ring(x,y,rx,color,opacity=1,width=1) {
    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0,opacity);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = Math.max(1.1,this.unit*.016)*width;
    this.ctx.beginPath();
    this.ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,rx*.43),0,0,Math.PI*2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  // ---- Hình vẽ tay (hand-art.js) ----
  // Hình trắng (vòng báo, vệt chân) tô theo màu, giữ chút lõi trắng cho ra chất vẽ tay. Lưu sẵn từng màu.
  handTint(key,color) {
    const img=this.hand[key];
    if (!img) return null;
    const id=key+'|'+color;
    let c=this.handTints.get(id);
    if (!c) {
      c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
      const g=c.getContext('2d');
      g.drawImage(img,0,0);
      g.globalCompositeOperation='source-atop'; g.globalAlpha=1-TINT_KEEP_WHITE; g.fillStyle=color;
      g.fillRect(0,0,c.width,c.height);
      this.handTints.set(id,c);
    }
    return c;
  }
  // Vệt sáng vẽ tay nằm trên mặt đất (thay elip vẽ bằng code); không có hình thì về ring().
  groundMark(x,y,rx,color,opacity=1,width=1) {
    const img=this.handTint('groundMark',color);
    if (!img) return this.ring(x,y,rx,color,opacity,width);
    const w=Math.max(.1,rx)*2.24, h=w*.43;
    const {ctx}=this;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=Math.max(0,Math.min(1,opacity*(.75+.12*width)));
    ctx.drawImage(img,x-w/2,y-h/2,w,h);
    ctx.restore();
  }
  // Vòng tròn vẽ tay nhìn thẳng (vòng báo đòn). Trả false nếu chưa có hình để chỗ gọi vẽ bằng code.
  frontRing(key,x,y,r,color,opacity=1) {
    const img=this.handTint(key,color);
    if (!img) return false;
    const {ctx}=this, d=Math.max(.1,r)*2/.94;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=Math.max(0,Math.min(1,opacity));
    ctx.drawImage(img,x-d/2,y-d/2,d,d);
    ctx.restore();
    return true;
  }
  // Tia vẽ tay (fx-tia-ngam) kéo từ a tới b; thick = bề dày px. Trả false nếu chưa có hình.
  handBeam(a,b,thick,color,opacity=1) {
    const img=color?this.handTint('aim',color):this.hand.aim;
    if (!img) return false;
    const {ctx}=this, len=Math.hypot(b.x-a.x,b.y-a.y);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=Math.max(0,Math.min(1,opacity));
    ctx.translate(a.x,a.y); ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    ctx.drawImage(img,0,-thick/2,len,thick);
    ctx.restore();
    return true;
  }
  // Một ô của tấm lưới vẽ tay: chân đế đặt ở (x, y), bề ngang đế = width px; flip lật ngang quanh chân.
  drawCell(img,meta,col,row,x,y,width,{flip=false,alpha=1}={}) {
    const {ctx}=this, k=width/meta.bodyW;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(x,y);
    if (flip) ctx.scale(-1,1);
    ctx.drawImage(img,col*meta.cellW,row*meta.cellH,meta.cellW,meta.cellH,-meta.footX*k,-meta.footY*k,meta.cellW*k,meta.cellH*k);
    ctx.restore();
  }
  // Thanh ngang vẽ tay (khung sắt viền đồng) bao quanh ruột thanh do code tô. Ba lát: hai đầu giữ nguyên, giữa kéo dài.
  barFrame(bx,by,w,h) {
    const img=this.hand.barFrame;
    if (!img) return false;
    const {ctx}=this, [sx0,sx1,sy0,sy1]=HAND_SIZE.barSlot;
    // lòng khung trùng đúng ruột thanh (bx, by, w, h); hai đầu đinh tán giữ tỉ lệ, đoạn giữa kéo dài
    const fh=h/(sy1-sy0), y=by-sy0*fh, k=fh/img.height;
    const capSrc=img.width*.2, capW=capSrc*k;
    const leftIn=sx0*img.width*k, rightIn=(1-sx1)*img.width*k;
    const x=bx-leftIn, fw=w+leftIn+rightIn;
    if (fw<=capW*2) { ctx.drawImage(img,x,y,fw,fh); return true; }
    ctx.drawImage(img,0,0,capSrc,img.height,x,y,capW,fh);
    ctx.drawImage(img,capSrc,0,img.width-capSrc*2,img.height,x+capW,y,fw-capW*2,fh);
    ctx.drawImage(img,img.width-capSrc,0,capSrc,img.height,x+fw-capW,y,capW,fh);
    return true;
  }

  // Ngọn lửa vẽ tay: vài lưỡi lửa hình giọt nước chồng cộng sáng, rung theo thời gian.
  paintFlame(x,y,size,t,seed,intensity=1,spread=1) {
    const {ctx} = this;
    if (size < 2) return;
    const strip=this.hand.flame;
    if (strip) {
      // dải 7 khung lửa vẽ tay, cộng sáng; mỗi ngọn lệch pha theo seed, chân lửa ở 95% ô
      const frames=Math.max(1,Math.round(strip.width/strip.height)), c=strip.height;
      const i=this.reduced?0:flameFrame(t,seed,frames,11);
      const h=size*1.55, w=h*Math.min(1.7,Math.max(.8,spread**.6));
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=Math.min(1,.82*intensity);
      ctx.drawImage(strip,i*c,0,c,c,x-w/2,y-h*.95,w,h);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const tongues = this.reduced ? 2 : 4;
    for (let i = 0; i < tongues; i++) {
      const ph = t*(7.5+i*1.9)+seed*3+i*2.1;
      const h = size*(.78+.22*Math.sin(ph))*(1-i*.14);
      const w = size*.3*(1-i*.1)*spread;
      const ox = Math.sin(ph*.7+i)*size*.07+(i-(tongues-1)/2)*w*.42;
      const tip = Math.sin(ph*1.3)*w*.5;
      ctx.beginPath();
      ctx.moveTo(x+ox-w,y);
      ctx.quadraticCurveTo(x+ox-w*.95,y-h*.5,x+ox+tip,y-h);
      ctx.quadraticCurveTo(x+ox+w*.95,y-h*.5,x+ox+w,y);
      ctx.quadraticCurveTo(x+ox,y+w*.45,x+ox-w,y);
      const g = ctx.createLinearGradient(0,y,0,y-h);
      g.addColorStop(0,`rgba(255,236,170,${.5*intensity})`);
      g.addColorStop(.35,`rgba(255,150,45,${.42*intensity})`);
      g.addColorStop(1,'rgba(190,40,10,0)');
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.restore();
  }

  // flipped: quay mặt sang trái; enemy: dùng bảng màu địch (mặc định theo flipped như bản cũ)
  paintActor(at,pose,flipped,{alpha=1,dx=0,dy=0,lean=0,stretch=1,enemy=flipped,sheet=null,scale=1,tile=TILE,frame=null,actor=null,motion=null,id=null,cell:cellAt=null}={}) {
    const {ctx,sprites,enemySprites,unit} = this;
    if (!sprites) return;
    sheet=sheet??(enemy?enemySprites:sprites);
    const cell=cellAt??POSE[pose];
    const size=unit*ACTOR*scale;
    // Nguồn sáng gần nhất (lò lửa, đèn dầu…): bóng ngả ra xa, viền sáng phía nguồn (bước 2, fire-light.js).
    const lit=this.fireLights&&alpha>.5?nearestFire(this.fireLights,at.x,at.y,at.y-size*.5):null;
    ctx.save();
    ctx.translate(at.x,at.y);
    ctx.save();
    const radius=size*(pose==='down'?.36:.27);
    if (lit) {
      // Bóng đổ ngả theo hướng từ chân lửa ra chân nhân vật, dài ra khi đứng gần lửa.
      const len=1+2.2*Math.sqrt(lit.k), off=radius*(len-1)*.8+unit*.06;
      ctx.translate(dx*.8+lit.ax*off,lit.ay*off*.6+unit*.03);
      ctx.rotate(Math.atan2(lit.ay*.6,lit.ax));
      ctx.scale(len,.4);
    } else {
      // Không gần nguồn sáng nào: bóng chéo Tây Bắc → Đông Nam như đồ vật.
      ctx.translate(dx*.8+unit*.16,unit*.04);
      ctx.scale(1,.36);
    }
    const shadow=ctx.createRadialGradient(0,0,0,0,0,radius);
    shadow.addColorStop(0,'rgba(10,8,6,.7)');
    shadow.addColorStop(.5,'rgba(10,8,6,.38)');
    shadow.addColorStop(1,'rgba(10,8,6,0)');
    ctx.globalAlpha=alpha*(lit?Math.min(1,.8+lit.k*.5):1);
    ctx.fillStyle=shadow;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.restore();
    // Lõi bóng sát bàn chân (18/12/2026, bước 1 "chạm đất"): vệt tối nhỏ, đậm, ngay dưới chân, không lệch,
    // để nhân vật đứng trên đất chứ không lơ lửng.
    ctx.save();
    ctx.translate(dx*.8,unit*.01);
    ctx.scale(1,.32);
    const core=size*(pose==='down'?.3:.15);
    const contact=ctx.createRadialGradient(0,0,0,0,0,core);
    contact.addColorStop(0,'rgba(6,4,3,.82)');
    contact.addColorStop(.6,'rgba(6,4,3,.45)');
    contact.addColorStop(1,'rgba(6,4,3,0)');
    ctx.globalAlpha=alpha;
    ctx.fillStyle=contact;
    ctx.fillRect(-core,-core,core*2,core*2);
    ctx.restore();
    // Lớp chuyển động cả người (motion-layer.js): nhấp nhô, nghiêng, thở, lấy đà, giật lùi. Co giãn quanh bàn chân.
    const m=motion?bodyMotion({...motion,facing:flipped?-1:1,reduced:this.reduced}):NEUTRAL;
    const paint=(c,fr,sh,ce)=>{
      if(fr)actor.draw(c,fr,0,0,size,false);
      else if(sh&&ce!==undefined){
        // Tấm khung đi bộ (cellPx = rộng / 3): lính nặng, liên hoàn dùng ô 288 cho búa, khăn bay; cùng tỉ lệ điểm ảnh với ô 224.
        const t=sh.cellPx??tile, box=size*t/tile;
        c.drawImage(sh,ce%3*t,Math.floor(ce/3)*t,t,t,-box*.5,-box*.925,box,box);
      }
    };
    const place=c=>{
      c.translate(dx+m.dx*size,dy+m.dy*size);
      c.rotate(lean+m.lean);
      c.scale((flipped?-1:1)*m.sx,stretch*m.sy);
    };
    const drawSprite=c=>{place(c);paint(c,frame,sheet,cell);};
    ctx.save();
    ctx.globalAlpha=alpha;
    drawSprite(ctx);
    // Hoà khung cũ lên trên trong vài phần trăm giây khi đổi tư thế, để không nhảy cái rụp.
    if (id&&!this.reduced) {
      this.frameMem??=new Map();
      const key=frame?frame.sheet+'/'+frame.pose:(sheet?.src??'')+'#'+cell;
      const {prev,p}=trackFrame(this.frameMem,id,key,{frame,sheet,cell},this.age);
      if (prev) {
        ctx.globalAlpha=alpha*(1-p)*.45;
        paint(ctx,prev.frame,prev.sheet,prev.cell);
      }
    }
    ctx.restore();
    ctx.restore();
    if (lit&&lit.k>.05&&!this.reduced) this.paintRim(at,size,lit,alpha,drawSprite);
  }

  // Viền sáng ấm phía nguồn sáng: hình nhân vật tô màu nguồn, trừ đi chính hình đó dịch ra xa nguồn vài điểm ảnh,
  // còn lại một dải mép quay về phía lửa; cộng sáng lên cảnh ('lighter').
  paintRim(at,size,lit,alpha,drawSprite) {
    const {ctx,dpr}=this;
    const R=this.rimCanvas??=document.createElement('canvas');
    const side=Math.ceil(size*2*dpr);
    if (R.width!==side||R.height!==side) R.width=R.height=side;
    const r=R.getContext('2d');
    const ox=side/2, oy=side*.7, w=Math.max(1.8,size*.032);
    r.setTransform(1,0,0,1,0,0); r.globalCompositeOperation='source-over'; r.globalAlpha=1; r.clearRect(0,0,side,side);
    r.setTransform(dpr,0,0,dpr,ox,oy); drawSprite(r);
    r.setTransform(1,0,0,1,0,0); r.globalCompositeOperation='source-in';
    const [cr,cg,cb]=lit.light.color??[255,170,90];
    r.fillStyle=`rgb(${cr},${cg},${cb})`; r.fillRect(0,0,side,side);
    r.globalCompositeOperation='destination-out';
    r.setTransform(dpr,0,0,dpr,ox-lit.ux*w*dpr,oy-lit.uy*w*dpr); drawSprite(r);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=Math.min(.75,.18+lit.k*2.2)*alpha;
    ctx.drawImage(R,at.x-ox/dpr,at.y-oy/dpr,side/dpr,side/dpr);
    ctx.restore();
  }

  // Tên + thanh máu trên đầu kiểu nhập vai: chữ viền tối, thanh có khung và vạch chia.
  paintName(at,title,health,color,raised,{small=false,bar=true,scale=1}={}) {
    const {ctx,unit} = this;
    const y=at.y-unit*ACTOR*scale*(raised?1.0:.92);
    const w=Math.max(small?30:44,unit*(small?.46:.7));
    const fs=Math.round(Math.max(small?9:11,Math.min(small?12:15,unit*(small?.11:.15))));
    ctx.save();
    if (bar) {
      const h=small?3:5, bx=at.x-w/2, by=y+4, framed=!!this.hand.barFrame;
      if (!framed) {
        ctx.fillStyle='rgba(18,12,8,.85)';
        ctx.fillRect(bx-1.5,by-1.5,w+3,h+3);
      }
      ctx.fillStyle='#3a2a20';
      ctx.fillRect(bx,by,w,h);
      const hp=Math.max(0,Math.min(1,health));
      const g=ctx.createLinearGradient(0,by,0,by+h);
      g.addColorStop(0,'#fff6d0'); g.addColorStop(.35,color); g.addColorStop(1,'#2a1a10');
      ctx.fillStyle=g;
      ctx.fillRect(bx,by,w*hp,h);
      if (!small) {
        ctx.fillStyle='rgba(18,12,8,.6)';
        for (let i=1;i<5;i++) ctx.fillRect(bx+w*i/5-.5,by,1,h);
      }
      if (framed) this.barFrame(bx,by,w,h);   // khung sắt viền đồng vẽ tay; ruột thanh vẫn tô theo % máu
    }
    // Không ghi tên trên đầu (đỡ rối màn); chỉ còn thanh máu.
    if (title) {
      ctx.font=`700 ${fs}px Georgia, serif`;
      ctx.textAlign='center';
      ctx.lineJoin='round';
      ctx.strokeStyle='#1c120b';
      ctx.lineWidth=small?2.5:3.5;
      ctx.strokeText(title,at.x,y);
      ctx.fillStyle=color;
      ctx.fillText(title,at.x,y);
    }
    ctx.restore();
  }

  paintBolt(x,y,angle,length,seed,width) {
    const {ctx} = this;
    ctx.beginPath();
    ctx.moveTo(x,y);
    let px=x, py=y;
    for (let step=1;step<=7;step++) {
      const r=length*step/7;
      const zig=Math.sin(seed+step*14.3)*length*.14;
      px=x+Math.cos(angle)*r+Math.cos(angle+1.57)*zig;
      py=y+Math.sin(angle)*r*.65+Math.sin(angle+1.57)*zig*.65;
      ctx.lineTo(px,py);
      if (step===3) {
        ctx.moveTo(px,py);
        ctx.lineTo(px+Math.cos(angle+.7)*length*.3,py+Math.sin(angle+.7)*length*.2);
        ctx.moveTo(px,py);
      }
    }
    ctx.lineWidth=width;
    ctx.stroke();
  }

  paintEffect(effect,at) {
    const {ctx,unit} = this;
    const {style,type,age,duration,seed,label} = effect;
    const p=age/duration;
    const x=at.x;
    const y=at.y;
    const strength=style.strength*unit*.9;
    const center=y-unit*ACTOR*.45;
    const sheet=effect.sheetKey?this.fxSheets?.[effect.sheetKey]:null;
    if (sheet) {
      this.paintSheetFrame(sheet,age,x,center);
      this.paintEffectLabel(effect,x,y);
      return;
    }
    // Sóng xung kích sáng: vòng trắng lõi + vòng màu ngoài, cộng sáng
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    if (style.flash && p<.25) {
      ctx.globalAlpha=(1-p/.25)*.55;
      const fr=strength*(.6+p*2);
      ctx.drawImage(this.glowSprite([255,240,200]),x-fr,center-fr,fr*2,fr*2);
    }
    const art=this.fxArt?.[type];
    if (art) {
      const grow=type==='item'?.7+p*.6:type==='tesla'?1:.8+p*.5;
      const w=strength*(type==='tesla'?1.1:1.3)*grow, h=w*art.height/art.width;
      const cy=type==='item'?y-unit*ACTOR*.4:center;
      ctx.globalAlpha=type==='tesla'?(Math.sin(age*60)>-.4?1-p:.15):(1-p)**.8;
      ctx.translate(x,cy);
      if (type==='item') ctx.rotate(age*2.4);
      if (type==='tesla') ctx.rotate((seed%1-.5)*.8);
      ctx.drawImage(art,-w/2,-h/2,w,h);
    }
    ctx.restore();
    this.ring(x,y,(.22+p*.85)*strength,style.color,(1-p)*.9,2.2);
    this.ring(x,y,(.16+p*.8)*strength,'#fffbe8',(1-p)*.75,1);
    if (type==='pulse') this.ring(x,y,(.09+p*.64)*strength,'#e1fbff',(1-p)*.7,1.6);
    // Lửa bùng quanh điểm trúng
    if (style.fire && p<.7) {
      const burst=(1-p/.7);
      const n=this.reduced?2:5;
      for (let i=0;i<n;i++) {
        const a=seed+i*1.26;
        const r=(.1+p*.55)*strength*.7;
        this.paintFlame(x+Math.cos(a)*r,center+unit*.25+Math.sin(a)*r*.45,strength*.32*burst,age*3,seed+i,burst*1.2,.9);
      }
    }
    const sparkCount=this.reduced?4:style.strength>1.5?19:11;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    ctx.strokeStyle=style.color;
    ctx.globalAlpha=(1-p)**1.4;
    for(let i=0;i<sparkCount;i++) {
      const angle=seed+i*2.4;
      const r=(.08+p*.55)*strength*(.7+.1*(i%5));
      const sx=Math.cos(angle)*r;
      const sy=Math.sin(angle)*r*.78;
      ctx.lineWidth=i%4===0?2.25:1.25;
      ctx.beginPath();
      ctx.moveTo(x+sx,center+sy);
      ctx.lineTo(x+sx*.62,center+sy*.62-3);
      ctx.stroke();
    }
    // Sét: tia gãy khúc có nhánh, lõi trắng viền màu
    if (style.bolt&&!this.reduced) {
      for (let bolt=0;bolt<5;bolt++) {
        const angle=seed+bolt*Math.PI*2/5+p*.8;
        const len=(.25+p*.65)*strength;
        ctx.strokeStyle=style.color;
        this.paintBolt(x,center,angle,len,seed+bolt*3+Math.floor(age*30),3.2);
        ctx.strokeStyle='#ffffff';
        this.paintBolt(x,center,angle,len,seed+bolt*3+Math.floor(age*30),1.1);
      }
    }
    ctx.restore();
    this.paintEffectLabel(effect,x,y);
  }

  // Một khung của dải hiệu ứng Flow, cộng sáng, tâm khung đặt ở điểm trúng.
  paintSheetFrame(sheet,age,x,cy) {
    const i=(sheet.start??0)+Math.floor(age*sheet.fps);
    if (i>=sheet.frames) return;
    const {ctx,unit}=this, c=sheet.cell, s=sheet.size*unit;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.drawImage(sheet.img,(i%sheet.cols)*c,Math.floor(i/sheet.cols)*c,c,c,x-s/2,cy-s/2,s,s);
    ctx.restore();
  }

  paintEffectLabel(effect,x,y) {
    const {ctx,unit}=this;
    const {style,type,age,duration,label}=effect;
    const p=age/duration;
    if (!label) return;
    // Số sát thương bay lên: phóng to rồi thu lại, trôi chéo, mờ dần
    ctx.save();
    const pop=p<.12?1.55-p/.12*.55:1;
    ctx.globalAlpha=1-Math.max(0,(p-.55)/.45);
    const big=effect.damage?(style.strength>1.5?.3:.24):(style.strength>1.5?.22:.17);
    ctx.font='900 '+Math.round(Math.max(14,unit*big)*pop)+'px Georgia, serif';
    ctx.textAlign='center';
    ctx.lineJoin='round';
    ctx.lineWidth=5;
    ctx.strokeStyle='#1d0f07';
    const textY=y-unit*ACTOR*((effect.damage?1.05:style.lift??1.55)+(style.rise??.6)*p)-Math.sin(p*Math.PI)*unit*.15;
    const textX=(type==='perfect'?x-unit*.34:x)+(effect.damage?p*unit*.3:0);
    ctx.strokeText(label,textX,textY);
    const g=ctx.createLinearGradient(0,textY-unit*.25,0,textY);
    g.addColorStop(0,'#fffbe6'); g.addColorStop(1,style.color);
    ctx.fillStyle=g;
    ctx.fillText(label,textX,textY);
    ctx.restore();
  }

  // ---------- NPC chạy nền ----------
  updateNpcs(dt) {
    for (const n of this.npcs) {
      if (n.pause>0) { n.pause-=dt; continue; }
      n.d += n.speed*dt*n.dir;
      if (n.d >= n.length || n.d <= 0) {
        if (n.kind==='soldier') {
          if (n.loop) n.d = n.d >= n.length ? n.d - n.length : n.d + n.length;
          else { n.dir *= -1; n.d = Math.max(0,Math.min(n.length,n.d)); n.pause = 1.2 + (n.seed%1)*1.5; }
        } else {
          n.d = 0; n.fade = 0;
        }
      }
      n.fade = Math.min(1, n.fade + dt*1.5);
    }
  }

  npcDrawables(time) {
    if (!this.npcSheet || !this.npcMeta) return [];
    const out=[];
    const {unit,width,height}=this;
    for (const n of this.npcs) {
      const at=routePoint(n.pts,n.d);
      const s=this.city.screen(at,width,height,unit);
      if (s.x<-60||s.x>width+60||s.y<-40||s.y>height+120) continue;
      const moving=n.pause<=0;
      const sdx=(at.dx-at.dy)*n.dir;
      const flip=sdx<0;
      const prefix=n.kind==='soldier'?'s':'c';
      const cycle=[1,2,3,2];
      const single=n.look==='woman'?4:n.look==='boy'?5:null;
      const frame=single??(moving?cycle[Math.floor(time*n.speed*3.2+n.seed*3)%4]:(n.kind==='soldier'?4:0));
      // khung đơn (phụ nữ, cậu bé): nhún lên xuống để ra dáng chạy
      const bob=single!==null&&moving?-Math.abs(Math.sin(time*n.speed*3.4+n.seed))*unit*.05:0;
      const ref=this.npcMeta[prefix+'0'];
      const meta=this.npcMeta[prefix+frame]||ref;
      if (!meta||!ref) continue;
      // cùng tỉ lệ cho mọi khung: chiều cao theo khung đứng (khung quỳ thấp hơn thật)
      const h=unit*ACTOR*(n.kind==='soldier'?.74:.66)*meta.h/ref.h;
      const w=h*meta.w/meta.h;
      const end=n.kind==='civilian'?Math.min(1,(n.length-n.d)/1.2):1;
      const alpha=Math.max(0,Math.min(n.fade,end));
      const r=.2;
      out.push({
        id:'__npc'+n.seed, npc:n, at:s,
        minX:at.x-r,maxX:at.x+r,minY:at.y-r,maxY:at.y+r,
        sortY:s.y,
        draw:()=>{
          const {ctx}=this;
          ctx.save();
          ctx.globalAlpha=alpha*.85;
          ctx.translate(s.x+unit*.1,s.y+unit*.02);
          ctx.scale(1,.34);
          ctx.drawImage(this.smokeSprite,-h*.24,-h*.24,h*.48,h*.48);
          ctx.restore();
          ctx.save();
          ctx.globalAlpha=alpha;
          ctx.translate(s.x,s.y+bob);
          if (flip) ctx.scale(-1,1);
          const bx=meta.baseX??meta.botX;
          ctx.drawImage(this.npcSheet,meta.x,meta.y,meta.w,meta.h,-w*bx,-h*meta.botY,w,h);
          ctx.restore();
        }
      });
    }
    return out;
  }

  // ---------- Binh gác ở chốt & Tướng Gác Cổng ở cuối ----------
  guardDrawables(game) {
    if (!this.enemySprites) return [];
    if (this.view) return this.view.guards(game);
    const out=[], {unit,width,height}=this, run=this.run;
    const active=this.city.activeEncounter();
    for (const id of ENCOUNTER_ORDER) {
      if (this.city.isCleared(id)) continue;
      // Cổng thành: Tướng Gác Cổng đứng ở bãi trống cạnh đường vào cổng; ẩn khi đang vào trận đấu trùm.
      if (id==='cong') {
        if (id===active&&run?.fighting&&!run.patrolFight&&(game.boss||game.phase==='won')) continue;
        // Tướng Gác Cổng đứng giữa bãi trống phía bắc đường vào cổng (18/12/2026, Duy bảo dời khỏi cổng): thấy trọn
        // người, cách tường thành ~9 ô nên không bị tường che, ngoài khu đánh ở cổng (y 33–40). Vẽ theo chiều sâu như mọi vật.
        const x=95.4, y=28.6, s=this.city.screen({x,y},width,height,unit);
        if (s.x<-140||s.x>width+140||s.y<-80||s.y>height+220) continue;
        const r=.4, bob=0, sz=unit*ACTOR*(this.bossSheet?1.55:1.35);   // tượng đứng yên, không nhấp nhô (trông như lơ lửng)
        out.push({id:'__guard-boss', guard:true, at:s, minX:x-r,maxX:x+r,minY:y-r,maxY:y+r, sortY:s.y,
          screenBox:{l:s.x-sz*.5,r:s.x+sz*.5,t:s.y-sz*.925,b:s.y+sz*.1},
          draw:()=>this.paintActor(s,'idle',true,{dy:bob,sheet:this.bossSheet||this.enemySheets?.nang,scale:this.bossSheet?1.55:1.35,tile:this.bossSheet?BOSS_TILE:TILE})});
        continue;
      }
      // Chốt 1–3: khi có hệ thống rải địch dọc đường, chỉ vẽ cụm chốt cuối ở barie bằng đúng loại địch của nó.
      if (id===active&&run?.fighting&&!run.patrolFight) continue;
      const encDef=run?.encounters?.find(e=>e.id===id);
      const lastItem=encDef?.wave?.at(-1);
      const lastTypes=Array.isArray(lastItem)?lastItem:lastItem?[lastItem]:['chuan'];
      const guards=this.city.encounters[id].guards;
      for (let i=0;i<lastTypes.length;i++) {
        const type=lastTypes[i];
        const [x,y]=guards[i]??guards[0];
        const s=this.city.screen({x,y},width,height,unit);
        if (s.x<-80||s.x>width+80||s.y<-40||s.y>height+160) continue;
        const r=.22, bob=Math.sin(this.age*2.2+i*1.7)*unit*.012;
        const sheet=this.enemySheets?.[type]??this.enemySprites;
        out.push({id:`__guard-${id}-${i}`, guard:true, at:s, minX:x-r,maxX:x+r,minY:y-r,maxY:y+r, sortY:s.y,
          draw:()=>this.paintActor(s,i%2&&!this.reduced&&Math.sin(this.age*1.3+i)>.6?'guard':'idle',true,{sheet,scale:type==='nang'?1.3:1,
            id:`__guard-${id}-${i}`,motion:{t:this.age,phase:i*1.7,heavy:type==='nang'}})});
      }
    }
    return out;
  }

  // ---------- Cụm địch rải ngẫu nhiên dọc đường & địch lang thang khắp 4 khu ----------
  roadDrawables(game,time) {
    if (!this.road||!this.enemySprites) return [];
    const out=[], {ctx,unit,width,height}=this, pl=this.city.player, roam=this.city.freeRoam;
    const squads=this.road.visibleSquads(this.run?.cleared??[]);
    for (const sq of squads) {
      const near=roam&&Math.hypot(pl.x-sq.x,pl.y-sq.y)<=9;
      const walking=sq.kind==='roamer'&&sq.pause<=0;
      const flip=sq.kind==='roamer'?(sq.vx-sq.vy)<0:true;
      for (let i=0;i<sq.group.length;i++) {
        const type=sq.group[i];
        const {x:ox,y:oy}=squadOffset(i,sq.group.length);   // cùng chỗ đứng với lúc vào trận (squad-layout.js)
        const x=sq.x+ox, y=sq.y+oy;
        const s=this.city.screen({x,y},width,height,unit);
        if (s.x<-100||s.x>width+100||s.y<-60||s.y>height+180) continue;
        const r=.24, bob=Math.sin(time*(walking?6:2.4)+x+i*1.3)*unit*(walking?.022:.012);
        const sheet=this.enemySheets?.[type]??this.enemySprites;
        const pose=walking?(Math.floor(time*6+i)%2?'walk':'idle'):type==='sung'?'guard':(!this.reduced&&Math.sin(time*1.5+x+i)>.65?'guard':'idle');
        out.push({id:`__road-${sq.id}-${i}`, guard:true, at:s, minX:x-r,maxX:x+r,minY:y-r,maxY:y+r, sortY:s.y,
          draw:()=>{
            if (near&&i===0) {
              const pulse=.35+.2*Math.sin(time*5+x);
              ctx.save(); ctx.strokeStyle=sq.kind==='roamer'?`rgba(255,156,74,${pulse.toFixed(2)})`:`rgba(255,104,68,${pulse.toFixed(2)})`; ctx.lineWidth=1.8;
              ctx.beginPath(); ctx.ellipse(s.x,s.y,unit*.48,unit*.22,0,0,Math.PI*2); ctx.stroke(); ctx.restore();
            }
            const mc=walking&&this.motionSheets?.[type]?motionCell({type,moving:true,t:time,phase:x+i*1.3,heavy:type==='nang'}):null;
            this.paintActor(s,pose,flip,{sheet:mc!==null?this.motionSheets[type]:sheet,cell:mc,scale:type==='nang'?1.3:1,id:`__road-${sq.id}-${i}`,
              motion:{t:time,moving:walking,phase:x+i*1.3,heavy:type==='nang'}});
          }});
      }
    }
    return out;
  }

  // ---------- Đồ vật phố (kịch bản v2.0 mục 4.6) ----------
  // Hình tạm: đồ vật và người có sẵn trong atlas + vẽ bằng code. Đợt 6 thay bằng hình vẽ Flow.
  fakeProp(sprite,x,y,{point=null,w=0,h=0,flip=false}={}) {
    return {sprite,x,y,point,flip,wTiles:w,hTiles:h,minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2};
  }
  // Vẽ một hình đồ vật: squash ép dẹt quanh chân, sink lún xuống đất (cắt ở mặt đất), dark tối đi.
  drawSprite(rect,{flip=false,alpha=1,sink=0,squash=1,dark=0,dx=0}={}) {
    const {ctx}=this, {meta,left,top,drawW,drawH}=rect;
    const foot=top+drawH*meta.botY, h=drawH*squash, t=foot-drawH*meta.botY*squash+sink;
    ctx.save();
    ctx.globalAlpha=alpha;
    if (sink) { ctx.beginPath(); ctx.rect(left-drawW,top-drawH,drawW*3,foot-top+drawH+drawH*.05); ctx.clip(); }
    if (dark) ctx.filter=`brightness(${(1-dark).toFixed(2)}) saturate(${(1-dark*.6).toFixed(2)})`;
    if (flip) { ctx.translate(left+drawW+dx,t); ctx.scale(-1,1); ctx.drawImage(meta.sheet,meta.x,meta.y,meta.w,meta.h,0,0,drawW,h); }
    else ctx.drawImage(meta.sheet,meta.x,meta.y,meta.w,meta.h,left+dx,t,drawW,h);
    ctx.restore();
  }
  npcFrame(name,s,height,{flip=false,alpha=1,rot=0,dy=0}={}) {
    const meta=this.npcMeta?.[name], ref=this.npcMeta?.[name[0]+'0'];
    if (!meta||!ref||!this.npcSheet) return;
    const h=height*meta.h/ref.h, w=h*meta.w/meta.h, bx=meta.baseX??meta.botX;
    const {ctx}=this;
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.translate(s.x,s.y+dy);
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1,1);
    ctx.drawImage(this.npcSheet,meta.x,meta.y,meta.w,meta.h,-w*bx,-h*meta.botY,w,h);
    ctx.restore();
  }
  drawChest(s,time) {
    const {ctx,unit}=this, w=unit*.44, h=unit*.24;
    ctx.save();
    ctx.translate(s.x,s.y);
    ctx.fillStyle='rgba(0,0,0,.38)';
    ctx.beginPath(); ctx.ellipse(0,0,w*.62,h*.34,0,0,Math.PI*2); ctx.fill();
    ctx.lineWidth=Math.max(1.5,unit*.016); ctx.strokeStyle='#22120a';
    ctx.fillStyle='#5b3419'; ctx.fillRect(-w/2,-h,w,h); ctx.strokeRect(-w/2,-h,w,h);
    ctx.beginPath(); ctx.moveTo(-w/2,-h); ctx.quadraticCurveTo(0,-h*1.85,w/2,-h); ctx.closePath();
    ctx.fillStyle='#71431f'; ctx.fill(); ctx.stroke();
    ctx.fillStyle='#d9a744';
    ctx.fillRect(-w/2,-h*.64,w,h*.13);
    ctx.fillRect(-w*.3,-h*1.38,w*.08,h*1.38); ctx.fillRect(w*.22,-h*1.38,w*.08,h*1.38);
    ctx.fillStyle='#ffe39a'; ctx.fillRect(-w*.07,-h*.78,w*.14,h*.3);
    ctx.restore();
  }
  // Lính tuần đang đánh trận nhỏ thì Combat vẽ, không vẽ ở phố.
  patrolHidden(p) { return this.run?.patrolFight?.id===p.id; }

  streetDrawables(game,time) {
    const S=this.street, city=this.city;
    if (!S||!city.propMeta) return [];
    const {unit,width,height}=this, out=[];
    const box=(id,o,rx,ry,draw)=>{
      const s=city.screen(o,width,height,unit);
      if (s.x<-200||s.x>width+200||s.y<-120||s.y>height+260) return;
      out.push({id,minX:o.x-rx,maxX:o.x+rx,minY:o.y-ry,maxY:o.y+ry,sortY:s.y,draw:()=>draw(s)});
    };
    // Hình Flow đợt 6 (atlas m1-pho): có thì dùng, thiếu thì về hình atlas cũ / vẽ bằng code.
    const has=name=>!!city.propMeta[name];
    for (const c of this.yard.crates) {
      const barrel=c.kind==='barrel';
      if (!S.crateAlive(c)) {
        // thùng gỗ vỡ để lại đống ván (không chặn đường)
        if (barrel||!has('thung-vo')) continue;
        const rect=city.spriteRect(this.fakeProp('thung-vo',c.x,c.y,{point:96}),width,height,unit);
        if (rect) box('__crate'+c.id,c,c.r,c.r,()=>this.drawSprite(rect,{alpha:.92}));
        continue;
      }
      const name=barrel?'barrels':has('thung')?'thung':'crates';
      const rect=city.spriteRect(this.fakeProp(name,c.x,c.y,{point:barrel?74:84}),width,height,unit);
      if (rect) box('__crate'+c.id,c,c.r,c.r,()=>this.drawSprite(rect));
    }
    for (const c of this.yard.cars) {
      const hits=S.carHits(c);
      const jolt=this.streetFx?.some(f=>f.id===c.id&&f.age<.25)?Math.sin(this.age*70)*unit*.025:0;
      if (has('xe-1')) {
        // xe hỏng 3 mức: còn vỏ → bẹp → cháy rụi (đã đẩy khỏi lối)
        const name=hits>=3?'xe-3':hits>=1?'xe-2':'xe-1';
        const rect=city.spriteRect(this.fakeProp(name,c.x,c.y,{w:c.vertical?.95:2.6,h:c.vertical?2.6:.95,flip:c.vertical}),width,height,unit);
        if (rect) box('__car'+c.id,c,c.rx,c.ry,()=>this.drawSprite(rect,{flip:c.vertical,sink:hits===2?rect.drawH*.06:0,dark:hits===2?.12:0,dx:jolt}));
        continue;
      }
      const rect=city.spriteRect(this.fakeProp('car',c.x,c.y,{w:c.vertical?.95:2.6,h:c.vertical?2.6:.95,flip:c.vertical}),width,height,unit);
      if (!rect) continue;
      box('__car'+c.id,c,c.rx,c.ry,()=>hits>=3
        ?this.drawSprite(rect,{flip:c.vertical,squash:.5,dark:.6,alpha:.85})
        :this.drawSprite(rect,{flip:c.vertical,sink:hits*rect.drawH*.07,dark:hits*.13,dx:jolt}));
    }
    const npcH=unit*ACTOR*.62;
    if (!this.rescuedAt) { this.rescuedAt=new Map(); for (const v of this.yard.civilians) if (S.rescued(v)) this.rescuedAt.set(v.id,-99); }
    for (const [k,v] of this.yard.civilians.entries()) {
      if (S.rescued(v)) {
        // Dân vừa được cứu: vẫy cảm ơn 3 giây rồi chạy đi 1,5 giây (chỉ để xem, không lưu).
        if (!this.rescuedAt.has(v.id)) this.rescuedAt.set(v.id,time);
        const t=time-this.rescuedAt.get(v.id);
        if (this.view?.drawRescued(v,k,t,box)) continue;
        if (t>4.5||!has('dan-vay')) continue;
        const run=t>3, look=run?'dan-chay':k%2?'dan-nu':'dan-vay';
        const at={x:v.x+.5+(run?(t-3)*1.6:0),y:v.y+.4};
        const rect=city.spriteRect(this.fakeProp(look,at.x,at.y,{point:run?62:look==='dan-nu'?33:44}),width,height,unit);
        if (rect) box('__civ'+v.id,at,.2,.2,()=>this.drawSprite(rect,{alpha:run?Math.max(0,1-(t-3)/1.5):1}));
        continue;
      }
      const hits=S.rescueHits(v);
      const jolt=hits&&this.streetFx?.some(f=>f.type==='rubble'&&f.x===v.x&&f.age<.25)?Math.sin(this.age*70)*unit*.02:0;
      if (this.view?.drawTrapped(v,k,S,box,jolt,hits,time)) continue;
      const look=v.zone==='A'||v.zone==='C'?'c4':'c5';
      if (v.timed) {
        const rect=city.spriteRect(this.fakeProp('car',v.x,v.y,{w:2.2,h:.9}),width,height,unit);
        box('__civ'+v.id,v,v.r,v.r,s=>{
          this.npcFrame(look,{x:s.x-unit*.3,y:s.y-unit*.06},npcH*.9,{flip:true});
          if (rect) this.drawSprite(rect,{sink:hits*rect.drawH*.05,dark:.25,dx:jolt});
          this.paintFlame(s.x+unit*.12,s.y-unit*.42,unit*.36*(1-hits*.22),time,v.x);
        });
      } else if (v.tied) {
        box('__civ'+v.id,v,v.r,v.r,s=>{
          const {ctx}=this;
          ctx.save(); ctx.fillStyle='#4a3020'; ctx.strokeStyle='#1d120a'; ctx.lineWidth=1.5;
          ctx.fillRect(s.x+unit*.08+jolt,s.y-unit*.78,unit*.07,unit*.8); ctx.strokeRect(s.x+unit*.08+jolt,s.y-unit*.78,unit*.07,unit*.8);
          ctx.restore();
          this.npcFrame(look,s,npcH,{flip:true});
          ctx.save(); ctx.strokeStyle='#c9b27a'; ctx.lineWidth=Math.max(1.5,unit*.02);
          for (const k of [.35,.5]) { ctx.beginPath(); ctx.moveTo(s.x-unit*.14,s.y-npcH*k); ctx.lineTo(s.x+unit*.15+jolt,s.y-npcH*k-unit*.03); ctx.stroke(); }
          ctx.restore();
        });
      } else if (has('do-nat')) {
        // đống gạch đổ có người kẹt bên trong (hình Flow vẽ sẵn cả người)
        const rect=city.spriteRect(this.fakeProp('do-nat',v.x,v.y,{point:150}),width,height,unit);
        box('__civ'+v.id,v,v.r,v.r,()=>{ if (rect) this.drawSprite(rect,{sink:hits*rect.drawH*.06,dx:jolt}); });
      } else {
        const rect=city.spriteRect(this.fakeProp(v.zone==='A'?'scoreboard':'seats',v.x,v.y,{point:v.zone==='A'?120:104}),width,height,unit);
        box('__civ'+v.id,v,v.r,v.r,s=>{
          this.npcFrame(look,{x:s.x-unit*.22,y:s.y-unit*.1},npcH*.85,{flip:true});
          if (rect) this.drawSprite(rect,{sink:hits*rect.drawH*.06,dx:jolt});
        });
      }
    }
    for (const c of this.yard.chests) {
      if (S.chestOpened(c)) {
        if (!has('ruong-mo')) continue;
        const rect=city.spriteRect(this.fakeProp('ruong-mo',c.x,c.y,{point:80}),width,height,unit);
        if (rect) box('__chest'+c.id,c,c.r,c.r,()=>this.drawSprite(rect));
        continue;
      }
      if (!S.chestVisible(c,city.player)) continue;
      if (has('ruong')) {
        const rect=city.spriteRect(this.fakeProp('ruong',c.x,c.y,{point:80}),width,height,unit);
        if (rect) box('__chest'+c.id,c,c.r,c.r,()=>this.drawSprite(rect));
      } else box('__chest'+c.id,c,c.r,c.r,s=>this.drawChest(s,time));
    }
    for (const st of this.yard.stations) {
      const an=has('xe-an');
      const rect=city.spriteRect(an?this.fakeProp('xe-an',st.x,st.y,{w:1.9,h:1.3}):this.fakeProp('van',st.x,st.y,{w:1.7,h:1.15,flip:true}),width,height,unit);
      if (rect) box('__station'+st.id,st,st.rx,st.ry,()=>this.drawSprite(rect,{flip:!an}));
    }
    const cycle=['s1','s2','s3','s2'];
    for (const p of S.patrols) {
      if (this.patrolHidden(p)) continue;
      const down=p.status!=='patrol';
      const sx=Math.cos(p.facing)-Math.sin(p.facing);
      box('__patrol'+p.id,p,.22,.22,s=>{
        const moving=p.pause<=0;
        // Lính tuần cầm đèn pin vẽ bằng Flow: hai bước đi (ô walk + ô crouch), báo động thì chồm tới.
        const art=this.enemyArt?.tuan;
        if (art) {
          const step=Math.floor(time*p.speed*3.2+p.length)%2;
          const pose=down?'down':p.alert||p.meter>.5?'guard':moving?(step?'crouch':'walk'):'idle';
          this.paintActor(s,pose,sx<0,{sheet:art,alpha:down?.85:1,id:'__patrol'+p.id,
            motion:down?null:{t:time,moving,speed:p.alert?1.4:.85,phase:p.length,act:p.alert?'windup':null}});
          return;
        }
        if (down) { this.npcFrame('s4',{x:s.x-unit*.32,y:s.y},unit*ACTOR*.7,{rot:-Math.PI/2,alpha:.8}); return; }
        const frame=moving?cycle[Math.floor(time*p.speed*3.2+p.length)%4]:'s4';
        this.npcFrame(frame,s,unit*ACTOR*.74,{flip:sx<0});
      });
    }
    return out;
  }

  paintStreetGround(time) {
    const S=this.street;
    if (!S) return;
    const {ctx,unit,width,height}=this;
    for (const st of this.yard.stations) {
      const s=this.city.screen(st,width,height,unit);
      if (s.x<-200||s.x>width+200||s.y<-100||s.y>height+100) continue;
      const pulse=1+.06*Math.sin(time*3);
      paintStationRing(ctx,s.x,s.y,unit*1.9*pulse,unit*.82*pulse);
    }
  }

  streetLights(time) {
    const S=this.street;
    if (!S) return [];
    const {unit,width,height}=this, out=[], city=this.city;
    const near=s=>s.x>-unit*4&&s.x<width+unit*4&&s.y>-unit*4&&s.y<height+unit*4;
    for (const st of this.yard.stations) {
      const s=city.screen(st,width,height,unit);
      if (near(s)) out.push({x:s.x,y:s.y,sx:s.x,sy:s.y-unit*.6,r:unit*2.4,power:.8,color:STATION_GLOW.light});
    }
    for (const v of this.yard.civilians) {
      if (S.rescued(v)) continue;
      const s=city.screen(v,width,height,unit);
      const blink=.5+.5*Math.sin(time*5+v.x);
      if (near(s)) out.push({x:s.x,y:s.y,sx:s.x,sy:s.y-unit*.5,r:unit*1.6,power:.35+blink*.5,color:[235,240,255]});
    }
    for (const p of S.patrols) {
      if (p.status!=='patrol'||this.patrolHidden(p)) continue;
      const a=p.facing+p.sweep, len=this.sneaking?CONE.sneakRange:CONE.range;
      const tip=city.screen({x:p.x+Math.cos(a)*len*.62,y:p.y+Math.sin(a)*len*.62},width,height,unit);
      const s=city.screen(p,width,height,unit);
      if (near(s)||near(tip)) out.push({x:tip.x,y:tip.y,sx:s.x,sy:s.y-unit*.45,r:unit*1.5,power:.55,color:[255,244,200],cone:true});
    }
    for (const f of this.streetFx??[]) {
      if (f.type!=='carFire'&&f.type!=='flare') continue;
      const s=city.screen(f,width,height,unit), k=1-f.age/f.life;
      out.push({x:s.x,y:s.y,sx:s.x,sy:s.y-unit*.5,r:unit*2.6,power:k,color:[255,150,64],fire:true});
    }
    return out;
  }

  paintStreetOverlay(time,dt) {
    const S=this.street;
    if (!S) return;
    const {ctx,unit,width,height}=this, city=this.city, pl=city.player;
    const roam=city.freeRoam;
    this.streetFx??=[];
    const LIFE={crate:.7,carHit:.5,carFire:1.8,flare:1.2,rubble:.6,rescued:2.6,chest:1.3,takedown:1.1};
    for (const f of S.fx.splice(0)) this.streetFx.push({...f,age:0,life:LIFE[f.type]??1,seed:Math.random()*10});
    const font=px=>`800 ${Math.round(px)}px "Barlow Condensed", system-ui, sans-serif`;
    const label=(text,x,y,color,px=12)=>{
      ctx.font=font(px); ctx.textAlign='center';
      ctx.lineWidth=4; ctx.strokeStyle='rgba(14,9,5,.92)'; ctx.strokeText(text,x,y);
      ctx.fillStyle=color; ctx.fillText(text,x,y);
    };
    // Nón đèn pin của lính tuần: 60°, dài 6 ô (4 ô khi Ronaldo đang lẻn). Đổi màu theo thanh “!”.
    if (roam) for (const p of S.patrols) {
      if (p.status!=='patrol'||this.patrolHidden(p)) continue;
      const s0=city.screen(p,width,height,unit);
      if (s0.x<-unit*8||s0.x>width+unit*8||s0.y<-unit*6||s0.y>height+unit*6) continue;
      const a=p.facing+p.sweep, len=this.sneaking?CONE.sneakRange:CONE.range;
      const warm=p.meter;
      const col=`${255},${Math.round(236-150*warm)},${Math.round(150-110*warm)}`;
      const torch=this.hand.torch&&this.handTint('torch',`rgb(${255},${Math.round(236-150*Math.round(warm*4)/4)},${Math.round(150-110*Math.round(warm*4)/4)})`);
      if (torch) {
        // vệt đèn pin vẽ tay (bụi trong luồng sáng), cắt đúng hình quạt phát hiện 60° × 6 ô (4 ô khi lẻn) như hình code cũ:
        // ngoài nón là an toàn, trong nón là bị thấy. Hình bè sớm (nửa tầm đã phủ 60% bề cao) nên vẽ cao 1,75 lần dây cung rồi cắt.
        const tip=city.screen({x:p.x+Math.cos(a)*len,y:p.y+Math.sin(a)*len},width,height,unit);
        const e1=city.screen({x:p.x+Math.cos(a-CONE.half)*len,y:p.y+Math.sin(a-CONE.half)*len},width,height,unit);
        const e2=city.screen({x:p.x+Math.cos(a+CONE.half)*len,y:p.y+Math.sin(a+CONE.half)*len},width,height,unit);
        const L=Math.hypot(tip.x-s0.x,tip.y-s0.y), spread=Math.hypot(e2.x-e1.x,e2.y-e1.y)*1.75;
        ctx.save();
        ctx.beginPath(); ctx.moveTo(s0.x,s0.y);
        for (let i=0;i<=10;i++) {
          const b=a-CONE.half+CONE.half*2*i/10;
          const q=city.screen({x:p.x+Math.cos(b)*len,y:p.y+Math.sin(b)*len},width,height,unit);
          ctx.lineTo(q.x,q.y);
        }
        ctx.closePath(); ctx.clip();
        ctx.globalCompositeOperation='screen'; ctx.globalAlpha=.6+warm*.35;
        ctx.translate(s0.x,s0.y); ctx.rotate(Math.atan2(tip.y-s0.y,tip.x-s0.x));
        ctx.drawImage(torch,-L*.04,-spread/2,L*1.08,spread);
        ctx.restore();
        continue;
      }
      ctx.save();
      ctx.globalCompositeOperation='screen';
      const tip=city.screen({x:p.x+Math.cos(a)*len,y:p.y+Math.sin(a)*len},width,height,unit);
      const g=ctx.createLinearGradient(s0.x,s0.y,tip.x,tip.y);
      g.addColorStop(0,`rgba(${col},${(.30+warm*.25).toFixed(2)})`); g.addColorStop(1,`rgba(${col},.04)`);
      ctx.fillStyle=g;
      ctx.beginPath(); ctx.moveTo(s0.x,s0.y);
      for (let i=0;i<=10;i++) {
        const b=a-CONE.half+CONE.half*2*i/10;
        const q=city.screen({x:p.x+Math.cos(b)*len,y:p.y+Math.sin(b)*len},width,height,unit);
        ctx.lineTo(q.x,q.y);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // Thanh “!” trên đầu lính tuần, và dấu HẠ GỌN khi đứng sau lưng.
    const takedown=roam?S.takedownTarget(pl):null;
    for (const p of S.patrols) {
      if (p.status!=='patrol'||this.patrolHidden(p)) continue;
      const s=city.screen(p,width,height,unit), top=s.y-unit*ACTOR*.78;
      if (p.meter>0.01||p.alert) {
        const w=unit*.5, h=Math.max(4,unit*.06);
        ctx.save();
        if (this.hand.barFrame) { ctx.fillStyle='#2a1c14'; ctx.fillRect(s.x-w/2,top-h,w,h); }
        else { ctx.fillStyle='rgba(10,6,4,.85)'; ctx.fillRect(s.x-w/2-2,top-h-2,w+4,h+4); }
        ctx.fillStyle=p.meter>.66?'#ff4a2e':p.meter>.33?'#ffb03a':'#ffe27a';
        ctx.fillRect(s.x-w/2,top-h,w*Math.min(1,p.meter),h);
        this.barFrame(s.x-w/2,top-h,w,h);
        ctx.restore();
        label('!',s.x-w/2-unit*.12,top,p.meter>.66?'#ff4a2e':'#ffe27a',unit*.2);
      }
      if (p===takedown) {
        const pulse=.5+.5*Math.sin(time*8);
        this.groundMark(s.x,s.y,unit*(.3+pulse*.05),'#ffffff',.7+pulse*.3,2);
        label('HẠ GỌN',s.x,top-unit*.2,'#ffffff',unit*.17);
      }
    }
    // Dân kẹt: bong bóng “Cứu với!” khi tới gần 12 ô, số cú đã đấm.
    for (const v of this.yard.civilians) {
      if (S.rescued(v)||Math.hypot(v.x-pl.x,v.y-pl.y)>CIVILIAN_SIGNAL) continue;
      const s=city.screen(v,width,height,unit);
      if (s.x<-80||s.x>width+80||s.y<-80||s.y>height+80) continue;
      const bob=Math.sin(time*3+v.x)*unit*.03, y=s.y-unit*1.05+bob;
      ctx.save();
      ctx.font=font(unit*.15);
      const tw=ctx.measureText('Cứu với!').width+unit*.16;
      const bub=this.hand.bubble;
      if (bub) {
        // giấy da vẽ tay, đuôi chỉ xuống người kẹt; phần thân giấy chiếm 76% chiều cao hình
        const bw=tw*1.35, bh=bw*bub.height/bub.width;
        ctx.drawImage(bub,s.x-bw/2,y-bh*.62,bw,bh);
      } else {
        ctx.fillStyle='rgba(250,246,232,.95)'; ctx.strokeStyle='#2a1a10'; ctx.lineWidth=1.5;
        ctx.beginPath(); ctx.roundRect(s.x-tw/2,y-unit*.2,tw,unit*.26,unit*.08); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s.x-unit*.05,y+unit*.06); ctx.lineTo(s.x,y+unit*.14); ctx.lineTo(s.x+unit*.05,y+unit*.06); ctx.fill();
      }
      ctx.fillStyle='#8a1d12'; ctx.textAlign='center'; ctx.fillText('Cứu với!',s.x,y);
      const hits=S.rescueHits(v);
      for (let i=0;i<3;i++) {
        ctx.beginPath(); ctx.arc(s.x+(i-1)*unit*.1,y+unit*.24,unit*.035,0,Math.PI*2);
        ctx.fillStyle=i<hits?'#ffd25a':'rgba(30,20,12,.8)'; ctx.fill();
      }
      ctx.restore();
    }
    // Rương: lấp lánh vàng. Trạm tiếp tế: chữ TRẠM AN.
    for (const c of this.yard.chests) {
      if (!S.chestVisible(c,pl)) continue;
      const s=city.screen(c,width,height,unit);
      ctx.save(); ctx.globalCompositeOperation='lighter';
      for (let i=0;i<3;i++) {
        const t=(time*1.3+i/3)%1, x=s.x+Math.cos(i*2.1+time)*unit*.18, y=s.y-unit*.3-t*unit*.25;
        ctx.globalAlpha=Math.sin(t*Math.PI)*.9;
        ctx.drawImage(this.glowSprite([255,210,90]),x-unit*.06,y-unit*.06,unit*.12,unit*.12);
      }
      ctx.restore();
    }
    for (const st of this.yard.stations) {
      const s=city.screen(st,width,height,unit);
      if (s.x<-100||s.x>width+100||s.y<-100||s.y>height+100) continue;
      label('TRẠM TIẾP TẾ AN',s.x,s.y-unit*1.05,STATION_GLOW.label,unit*.15);
    }
    // Hiệu ứng ngắn: vỡ thùng, xe trúng đòn / bốc cháy, lửa bùng, rương mở, hạ gọn, dân được cứu đi về trạm.
    for (let i=this.streetFx.length-1;i>=0;i--) {
      const f=this.streetFx[i];
      f.age+=dt;
      if (f.age>=f.life) { this.streetFx.splice(i,1); continue; }
      const k=f.age/f.life, s=city.screen(f,width,height,unit);
      if (f.type==='crate'||f.type==='rubble'||f.type==='carHit') {
        ctx.save();
        for (let j=0;j<10;j++) {
          const ang=(j/10)*Math.PI*2+f.seed, v=unit*(.4+(j%3)*.25);
          const x=s.x+Math.cos(ang)*v*k, y=s.y-unit*.3+Math.sin(ang)*v*k*.5+k*k*unit*.6;
          ctx.globalAlpha=1-k;
          ctx.fillStyle=f.type==='carHit'?(j%2?'#ffd27a':'#b8b0a0'):f.type==='rubble'?'#a89a86':j%2?'#8b5a2b':'#c08a4a';
          ctx.fillRect(x,y,unit*.06,unit*.03);
        }
        ctx.globalAlpha=(1-k)*.6;
        ctx.drawImage(this.smokeSprite,s.x-unit*.5*(1+k),s.y-unit*.5-unit*.3*k,unit*(1+k),unit*(1+k));
        ctx.restore();
      } else if (f.type==='carFire'||f.type==='flare') {
        this.paintFlame(s.x,s.y-unit*.2,unit*(f.type==='carFire'?1.1:.8)*(1-k*.6),time,f.seed,1.4*(1-k*.4),1.5);
        if (f.type==='flare'&&k<.6) label('LỬA BÙNG LẠI!',s.x,s.y-unit*1.25,'#ff8a4a',unit*.17);
      } else if (f.type==='chest') {
        ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=1-k;
        const r=unit*(.4+k*1.4);
        ctx.drawImage(this.glowSprite([255,214,110]),s.x-r,s.y-unit*.3-r,r*2,r*2);
        ctx.restore();
        label('RƯƠNG MỞ!',s.x,s.y-unit*.8-k*unit*.4,'#ffd86a',unit*.17);
      } else if (f.type==='takedown') {
        this.groundMark(s.x,s.y-unit*.4,unit*(.3+k*1.2),'#ffffff',1-k,3);
        label('HẠ GỌN!',s.x,s.y-unit*1.1-k*unit*.3,'#ffffff',unit*.22);
      } else if (f.type==='rescued') {
        const x=s.x+k*unit*2.2, y=s.y+k*unit*.3;
        this.npcFrame(['c1','c2','c3','c2'][Math.floor(f.age*8)%4],{x,y},unit*ACTOR*.62,{alpha:Math.min(1,(1-k)*2.5)});
        if (k<.6) label('Cảm ơn Ronaldo!',s.x,s.y-unit*1.1,'#e8fbff',unit*.16);
      }
    }
  }

  paintStreetMinimap(g,P,dot,k,dpr) {
    const markers=collectStreetMinimapMarkers(this.street,this.city.player,this.yard);
    const blink=.5+.5*Math.sin(this.age*5);
    for (const st of markers.stations) {
      const p=P(st.x,st.y);
      g.beginPath(); g.arc(p.x,p.y,4.6*dpr,0,Math.PI*2); g.fillStyle='rgba(8,26,16,.9)'; g.fill();
      g.fillStyle=STATION_GLOW.mini;
      g.fillRect(p.x-3.1*dpr,p.y-1.1*dpr,6.2*dpr,2.2*dpr);
      g.fillRect(p.x-1.1*dpr,p.y-3.1*dpr,2.2*dpr,6.2*dpr);
    }
    for (const c of markers.chests) {
      const p=P(c.x,c.y);
      g.fillStyle='rgba(30,18,0,.95)'; g.fillRect(p.x-3.8*dpr,p.y-3.2*dpr,7.6*dpr,6.4*dpr);
      g.fillStyle='#ffd25a'; g.fillRect(p.x-2.8*dpr,p.y-2.2*dpr,5.6*dpr,4.4*dpr);
    }
    for (const v of markers.civilians) {
      dot(v.x,v.y,5.2,`rgba(255,255,255,${(.18+blink*.26).toFixed(2)})`);
      dot(v.x,v.y,3.1,`rgba(255,255,255,${(.7+blink*.3).toFixed(2)})`);
    }
    for (const p of markers.patrols) {
      const a=p.angle, len=CONE.range, o=P(p.x,p.y);
      const l=P(p.x+Math.cos(a-CONE.half)*len,p.y+Math.sin(a-CONE.half)*len), r=P(p.x+Math.cos(a+CONE.half)*len,p.y+Math.sin(a+CONE.half)*len);
      g.beginPath(); g.moveTo(o.x,o.y); g.lineTo(l.x,l.y); g.lineTo(r.x,r.y); g.closePath();
      g.fillStyle=p.alert?'rgba(255,90,60,.48)':'rgba(255,236,160,.32)'; g.fill();
      dot(p.x,p.y,3.4,'rgba(24,6,4,.95)');
      dot(p.x,p.y,2.4,'#ff4a2e');
    }
  }

  // ---------- Khói, tàn lửa, bụi tro ----------
  newDust(anywhere) {
    return {x:Math.random()*(this.width||1000),y:anywhere?Math.random()*(this.height||700):-5,
      vx:-6-Math.random()*10,vy:6+Math.random()*10,size:.8+Math.random()*1.6,a:.12+Math.random()*.2,seed:Math.random()*6};
  }

  updateParticles(dt,fires) {
    const scale=this.unit/132, W=this.width, H=this.height;
    if (!this.reduced) {
      for (const f of fires) {
        // Chỉ sinh khói & tàn lửa cho đám cháy trong khung nhìn (+120px) để tiết kiệm CPU/GC.
        if (f.x<-120||f.x>W+120||f.y<-120||f.y>H+120) continue;
        if (Math.random()<dt*(f.size>30*scale?2.8:1.5)) this.smoke.push({wx:f.wx,wy:f.wy,ox:f.ox,oy:f.oy-f.size/scale*.6,
          vx:-6-Math.random()*8,vy:-22-Math.random()*10,age:0,life:3.0+Math.random()*1.4,size:f.size/scale*(.5+Math.random()*.3),seed:Math.random()*6});
        if (Math.random()<dt*2.2) this.embers.push({wx:f.wx,wy:f.wy,ox:f.ox+(Math.random()-.5)*f.size/scale*.4,oy:f.oy-f.size/scale*.4,
          vx:(Math.random()-.5)*20,vy:-40-Math.random()*40,age:0,life:.85+Math.random()*.7,seed:Math.random()*6});
      }
    }
    for (const list of [this.smoke,this.embers]) {
      for (let i=list.length-1;i>=0;i--) {
        const p=list[i];
        p.age+=dt;
        if (p.age>=p.life) { list.splice(i,1); continue; }
        p.ox+=p.vx*dt+Math.sin(p.age*2+p.seed)*dt*6;
        p.oy+=p.vy*dt;
      }
    }
    if (this.smoke.length>140) this.smoke.splice(0,this.smoke.length-140);
    if (this.embers.length>100) this.embers.splice(0,this.embers.length-100);
    for (const d of this.dust) {
      d.x+=(d.vx+Math.sin(this.age*.6+d.seed)*4)*dt;
      d.y+=d.vy*dt;
      if (d.y>this.height+5||d.x<-5) Object.assign(d,this.newDust(false),{x:Math.random()*this.width*1.2});
    }
  }

  paintSmoke() {
    const {ctx,unit,width,height}=this;
    const scale=unit/132;
    ctx.save();
    for (const p of this.smoke) {
      const base=this.city.screen({x:p.wx,y:p.wy},width,height,unit);
      const k=p.age/p.life;
      const s=p.size*scale*(1+k*2.4);
      const x=base.x+p.ox*scale, y=base.y+p.oy*scale;
      if (x<-s||x>width+s||y<-s||y>height+s) continue;
      ctx.globalAlpha=Math.min(1,k*5)*(1-k)*.75;
      ctx.drawImage(this.smokeSprite,x-s,y-s,s*2,s*2);
    }
    ctx.restore();
  }

  paintEmbers() {
    const {ctx,unit,width,height}=this;
    const scale=unit/132;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for (const p of this.embers) {
      const base=this.city.screen({x:p.wx,y:p.wy},width,height,unit);
      const x=base.x+p.ox*scale, y=base.y+p.oy*scale;
      if (x<-4||x>width+4||y<-4||y>height+4) continue;
      const k=p.age/p.life;
      ctx.globalAlpha=(1-k)*(.6+.4*Math.sin(p.age*30+p.seed));
      ctx.fillStyle=k<.4?'#ffd58a':'#ff7a2a';
      ctx.fillRect(x,y,2,2);
    }
    ctx.globalCompositeOperation='source-over';
    for (const d of this.dust) {
      ctx.globalAlpha=d.a;
      ctx.fillStyle='#d8ccb4';
      ctx.fillRect(d.x,d.y,d.size,d.size);
    }
    ctx.restore();
  }

  // ---------- Ánh sáng: lớp tối đục lỗ theo nguồn sáng, rồi quầng ấm cộng sáng ----------
  paintLighting(lights,time) {
    const {ctx,width,height,unit}=this;
    const lc=this.lightCtx, L=this.lightCanvas, s=1/LIGHT_RES;
    lc.globalCompositeOperation='copy';
    lc.fillStyle=`rgba(${AMBIENT[0]},${AMBIENT[1]},${AMBIENT[2]},${AMBIENT[3]})`;
    lc.fillRect(0,0,L.width,L.height);
    // Culling nguồn sáng ngoài khung hình để giữ 60 FPS khi màn có nhiều đèn/lửa.
    const visibleLights=lights.filter(l=>{
      const pad=l.r*1.2;
      return l.x>=-pad&&l.x<=width+pad&&l.y>=-pad&&l.y<=height+pad;
    });
    lc.globalCompositeOperation='destination-out';
    for (const l of visibleLights) {
      lc.globalAlpha=Math.min(1,l.power);
      const rx=l.r, ry=l.r*.72;
      lc.drawImage(this.holeSprite,(l.x-rx)*s,(l.y-ry-l.r*.18)*s,rx*2*s,ry*2*s);
    }
    lc.globalAlpha=1;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(L,0,0,L.width*LIGHT_RES,L.height*LIGHT_RES);
    // Ánh màu nguồn lên mọi thứ ở gần (bước 2): soft-light giữ chi tiết, nhuộm cam vật quanh lò lửa.
    ctx.globalCompositeOperation='soft-light';
    for (const l of visibleLights) {
      if (l.hero||l.cone) continue;
      const tr=l.r*.95;
      ctx.globalAlpha=WARM_TINT*Math.min(1,l.power);
      ctx.drawImage(this.glowSprite(l.color),l.sx-tr,(l.y+l.sy)/2-tr*.75,tr*2,tr*1.5);
    }
    // quầng ấm: trên mặt đất quanh chân nguồn sáng và quanh ngọn lửa
    ctx.globalCompositeOperation='screen';
    for (const l of visibleLights) {
      if (l.hero) continue;
      const sprite=this.glowSprite(l.color);
      ctx.globalAlpha=.34*Math.min(1,l.power);
      const gr=l.r*1.1;
      ctx.drawImage(sprite,l.x-gr,l.y-gr*.55,gr*2,gr*1.1);
      if (l.cone) {
        // tia đèn pha: hình quạt từ đầu đèn tới vũng sáng, mờ dần
        const dx=l.x-l.sx, dy=l.y-l.sy, len=Math.hypot(dx,dy)||1, nx=-dy/len, ny=dx/len, w=l.r*.75;
        const g=ctx.createLinearGradient(l.sx,l.sy,l.x,l.y);
        g.addColorStop(0,'rgba(236,240,255,.32)'); g.addColorStop(1,'rgba(236,240,255,.06)');
        ctx.globalAlpha=1; ctx.fillStyle=g;
        ctx.beginPath(); ctx.moveTo(l.sx-nx*3,l.sy-ny*3); ctx.lineTo(l.x+nx*w,l.y+ny*w*.5); ctx.lineTo(l.x-nx*w,l.y-ny*w*.5); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha=.5*Math.min(1,l.power);
      const cr=l.r*(l.fire?.42:l.cone?.12:.28);
      ctx.drawImage(sprite,l.sx-cr,l.sy-cr,cr*2,cr*2);
    }
    ctx.restore();
    ctx.drawImage(this.vignette,0,0,width,height);
  }

  // ---------- Bản đồ nhỏ kiểu radar bám theo Ronaldo (phóng to rõ đường, nhà, địch và mũi tên mục tiêu) ----------
  buildMiniAtlas() {
    const S=6; // 6px mỗi ô bản đồ (660×420)
    const MW=this.city.width??MAP_WIDTH, MH=this.city.height??MAP_HEIGHT;
    const bg=document.createElement('canvas');
    bg.width=MW*S; bg.height=MH*S;
    const g=bg.getContext('2d');
    g.fillStyle='#14161b';
    g.fillRect(0,0,bg.width,bg.height);
    const col={asphalt:'#4c5360',sidewalk:'#353b44',pitch:'#243f2a',mud:'#2b2620',dirt:'#25241f',grass:'#222e21'};
    for (let y=0;y<MH;y++) {
      const row=this.city.ground[y];
      if (!row) continue;
      for (let x=0;x<MW;x++) {
        const m=row[x]?.material;
        g.fillStyle=col[m]??'#25241f';
        g.fillRect(x*S,y*S,S,S);
      }
    }
    // Vạch tim đại lộ chính cho dễ định hướng ngay lập tức
    const [road0,road1]=this.view?.roadLine??[[4,37],[100,37]];
    g.strokeStyle='rgba(255,232,175,.32)';
    g.lineWidth=1.5;
    g.setLineDash([8,8]);
    g.beginPath(); g.moveTo(road0[0]*S,road0[1]*S); g.lineTo(road1[0]*S,road1[1]*S); g.stroke();
    g.setLineDash([]);
    // Khối nhà, tường, cổng: màu đậm có viền sáng sắc nét để tách rõ lối đi
    for (const p of this.city.props) {
      if (!['building','wall','gate','story','plant'].includes(p.kind)) continue;
      const x=p.minX*S, y=p.minY*S, w=(p.maxX-p.minX)*S, h=(p.maxY-p.minY)*S;
      g.fillStyle=p.kind==='building'?'#1a1513':p.kind==='story'?'#273a32':'#231b16';
      g.fillRect(x,y,w,h);
      g.strokeStyle=p.kind==='building'?'#7d5438':p.kind==='story'?'#5c9e82':'#9e7348';
      g.lineWidth=1.2;
      g.strokeRect(x+.5,y+.5,Math.max(1,w-1),Math.max(1,h-1));
    }
    this.miniAtlas={canvas:bg,scale:S};
  }

  paintMinimap(game,enemyWorld) {
    const c=this.minimap;
    if (!c||!this.city.ground?.length) return;
    const W=c.clientWidth||150, H=c.clientHeight||150;
    const dpr=Math.min(devicePixelRatio,2);
    if (c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)) { c.width=Math.round(W*dpr); c.height=Math.round(H*dpr); }
    if (!this.miniAtlas) this.buildMiniAtlas();

    const g=c.getContext('2d');
    const cx=c.width/2, cy=c.height/2, R=Math.min(cx,cy);
    const pl=this.city.player;
    // Bán kính hiển thị ~21 ô quanh Ronaldo, xoay 45° khớp 100% 4 phím WASD trên màn hình
    const tilePx=R/21;
    const k=tilePx*0.7071;
    const P=(x,y)=>({x:cx+((x-pl.x)-(y-pl.y))*k, y:cy+((x-pl.x)+(y-pl.y))*k});

    g.save();
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,c.width,c.height);
    g.beginPath(); g.arc(cx,cy,R,0,Math.PI*2); g.clip();
    g.fillStyle='#101319'; g.fillRect(0,0,c.width,c.height);

    // Vẽ nền bản đồ phóng to bám theo Ronaldo
    const S=this.miniAtlas.scale;
    const a=k/S;
    g.save();
    g.setTransform(a,a,-a,a, cx-(pl.x-pl.y)*k, cy-(pl.x+pl.y)*k);
    g.drawImage(this.miniAtlas.canvas,0,0);
    g.restore();

    // Lưới radar mảnh cho dễ ước lượng khoảng cách
    g.strokeStyle='rgba(255,235,190,.09)'; g.lineWidth=dpr;
    for (const f of [.45,.82]) { g.beginPath(); g.arc(cx,cy,R*f,0,Math.PI*2); g.stroke(); }

    const dot=(x,y,r,color)=>{
      const p=P(x,y);
      if (Math.hypot(p.x-cx,p.y-cy)>R+10*dpr) return;
      g.beginPath(); g.arc(p.x,p.y,r*dpr,0,Math.PI*2); g.fillStyle=color; g.fill();
    };
    const blink=.5+.5*Math.sin(this.age*4);
    const active=this.city.activeEncounter();

    const order=this.city.order??ENCOUNTER_ORDER;
    // Barie chốt chưa mở: vẽ thanh chắn đỏ-vàng cắt ngang đại lộ
    for (const id of order) {
      const enc=this.city.encounters[id];
      if (this.city.isCleared(id)) continue;
      if (enc.strip) {
        const mx=(enc.strip.x0+enc.strip.x1)/2, my=(enc.strip.y0+enc.strip.y1)/2;
        const [p1,p2]=enc.strip.axis==='y'?[P(enc.strip.x0,my),P(enc.strip.x1,my)]:[P(mx,enc.strip.y0),P(mx,enc.strip.y1)];
        g.strokeStyle='rgba(255,86,58,.9)'; g.lineWidth=2.6*dpr;
        g.beginPath(); g.moveTo(p1.x,p1.y); g.lineTo(p2.x,p2.y); g.stroke();
      }
    }

    this.paintStreetMinimap(g,P,dot,k,dpr);

    // Chốt & Tướng Gác Cổng
    for (const id of order) {
      const enc=this.city.encounters[id];
      if (this.city.isCleared(id)) { dot(enc.zone.x,enc.zone.y,2.8,'#7fe0a8'); continue; }
      if (id==='cong') {
        dot(102.4,37.0,5.2,'rgba(36,6,4,.95)');
        dot(102.4,37.0,3.8,'#ff2e20');
        dot(102.4,37.0,1.6,'#ffd580');
      } else if (enc.guards.length) {
        const [gx,gy]=enc.guards[0];
        dot(gx,gy,3.4,'rgba(30,6,4,.92)');
        dot(gx,gy,2.3,'#ff5236');
      }
      if (id===active) {
        const zp=P(enc.zone.x,enc.zone.y);
        const dz=Math.hypot(zp.x-cx,zp.y-cy);
        if (dz<=R-6*dpr) {
          g.beginPath(); g.arc(zp.x,zp.y,(4.5+blink*2.2)*dpr,0,Math.PI*2);
          g.strokeStyle=`rgba(255,218,120,${(.55+blink*.4).toFixed(2)})`; g.lineWidth=1.8*dpr; g.stroke();
          dot(enc.zone.x,enc.zone.y,2.6,'#ffe184');
        } else {
          // Mục tiêu ngoài tầm radar: vẽ mũi tên vàng bám sát mép trong vòng tròn chỉ đúng hướng đi tới!
          const ang=Math.atan2(zp.y-cy,zp.x-cx);
          const mr=R-8*dpr, tipX=cx+Math.cos(ang)*(mr+4*dpr), tipY=cy+Math.sin(ang)*(mr+4*dpr);
          const bx=cx+Math.cos(ang)*(mr-3.5*dpr), by=cy+Math.sin(ang)*(mr-3.5*dpr);
          const nx=-Math.sin(ang)*4.2*dpr, ny=Math.cos(ang)*4.2*dpr;
          g.beginPath(); g.moveTo(tipX,tipY); g.lineTo(bx+nx,by+ny); g.lineTo(bx-nx,by-ny); g.closePath();
          g.fillStyle='#ffd86b'; g.fill();
          g.strokeStyle='#241404'; g.lineWidth=1.2*dpr; g.stroke();
        }
      }
    }

    this.view?.minimap(g,dot,{R,cx,cy,dpr});
    // Cụm địch dọc đường & địch lang thang
    if (this.road) {
      for (const sq of this.road.visibleSquads(this.run?.cleared??[])) {
        const isRoam=sq.kind==='roamer';
        dot(sq.x,sq.y,isRoam?3.2:3.7,'rgba(28,8,4,.92)');
        dot(sq.x,sq.y,isRoam?2.2:2.6,isRoam?'#ff9c4a':'#ff5a32');
      }
    }
    // Địch đang đánh trong trận (tọa độ thật 2D)
    if (this.arena?.active) {
      for (const pos of this.arena.positions.values()) {
        dot(pos.x,pos.y,4.4,'rgba(255,235,190,.85)');
        dot(pos.x,pos.y,3.1,'#ff2a1e');
      }
    } else if (enemyWorld) {
      dot(enemyWorld.x,enemyWorld.y,3.6,'#ff3824');
    }

    // Ronaldo ở chính giữa tâm radar (chấm xanh ngọc + hướng nhìn)
    const fx=this.city.facing?.x??1, fy=this.city.facing?.y??0;
    const fang=Math.atan2(fx+fy,fx-fy);
    g.save();
    g.translate(cx,cy); g.rotate(fang);
    g.beginPath(); g.moveTo(6.4*dpr,0); g.lineTo(-4.2*dpr,4.2*dpr); g.lineTo(-2.2*dpr,0); g.lineTo(-4.2*dpr,-4.2*dpr); g.closePath();
    g.fillStyle='#8effc1'; g.fill();
    g.strokeStyle='#071b10'; g.lineWidth=1.5*dpr; g.stroke();
    g.restore();

    // Tối dịu mép trong vòng tròn để nổi khung đồng
    const vig=g.createRadialGradient(cx,cy,R*.68,cx,cy,R);
    vig.addColorStop(0,'rgba(0,0,0,0)'); vig.addColorStop(1,'rgba(0,0,0,.48)');
    g.fillStyle=vig; g.fillRect(0,0,c.width,c.height);
    g.restore();
  }

  updateQuest(game) {
    if (typeof document==='undefined') return;
    const el=document.getElementById('questList');
    if (!el||!this.run) return;
    const run=this.run, city=this.city, roam=city.freeRoam, pl=city.player;
    const active=city.activeEncounter();
    const items=this.view?this.view.quest(game):run.encounters.map(enc=>{
      const done=city.isCleared(enc.id), isActive=enc.id===active;
      const n=run.enemiesOf(enc), alarm=run.alarmed(enc.id)&&!done?' · BÁO ĐỘNG':'';
      const roadK=this.road?.stageKills(enc.id)??0;
      const inRoad=isActive&&this.road?.activeSquad?.encounter===enc.id;
      const k=done?n:inRoad?Math.min(roadK+game.kills,n):isActive&&run.fighting&&!run.patrolFight?Math.min(game.kills,n):roadK;
      let text=`${enc.label} (${k}/${n})${alarm}`;
      if (isActive&&roam) {
        const z=city.encounters[enc.id].zone;
        const left=Math.max(0,n-roadK);
        text=`Tới ${enc.short} · còn ${Math.round(Math.hypot(z.x-pl.x,z.y-pl.y))} ô · ${left}/${n} địch${alarm}`;
      }
      return [done?'done':isActive?'active':'todo',text];
    });
    if (!this.view) {
    const choiceText=game.choice==='engineers'?'Đã hạ cầu hàng, đón đội kỹ sư':game.choice==='civilians'?'Đã mở đường hầm cho đoàn dân':'Ở cổng: chọn hạ cầu hàng hay mở đường hầm';
    items.push([game.choice?'done':game.phase==='choice'?'active':'todo',choiceText]);
    items.push([run.finished?'active':'todo','Tiến vào thành phố, tới trạm năng lượng']);
    if (this.street) {
      const r=this.street.rescuedCount;
      items.push([r>=CIVILIANS.length?'done side':'side',`Phụ · Không bỏ ai lại: cứu dân ${r}/${CIVILIANS.length}`]);
    }
    }
    const key=items.map(i=>i.join(':')).join('|');
    if (key===this.questKey) return;
    this.questKey=key;
    el.innerHTML='';
    for (const [state,text] of items) {
      const li=document.createElement('li');
      li.className=state;
      li.textContent=text;
      el.appendChild(li);
    }
  }

  // Lưu một vùng nhỏ ngay sau khi vẽ nhân vật. Khi nhà phía trước phủ lên
  // Ronaldo, chỉ làm trong phần mái quanh người, vẫn giữ đúng chiều sâu hai bên.
  drawStreetLayers(items,player,size) {
    const {ctx,dpr}=this;
    const i=items.findIndex(item=>item.id==='__player');
    const cx=player.x,cy=player.y-size*.4;
    const last=items.findLastIndex(item=>{
      if(!this.facades.has(item.id)&&!item.boss)return false;   // trùm che Ronaldo thì cũng hiện bóng mờ
      const box=item.screenBox;
      return box && box.l<cx+.33*size && box.r>cx-.33*size &&
        box.t<cy+.46*size && box.b>cy-.46*size;
    });
    if(i<0||last<=i){for(const item of items)item.draw();return;}
    // Ronaldo bị nhà/tường che: vẽ xong lớp che cuối cùng thì phủ một bóng mờ của riêng Ronaldo lên trên
    // (18/12/2026, phương án 1). Trước đây chép cả vùng tròn quanh Ronaldo dán đè lên tường, nên lính và mặt đất
    // trong vùng đó trông như đứng trên đỉnh tháp cổng.
    for(let n=0;n<items.length;n++){
      items[n].draw();
      if(n===last)this.paintHeroGhost(items[i],cx,cy,size);
    }
  }

  // Bóng tiếp đất dưới mọi đồ vật đang hiện (contact-shadow.js): đa giác chân đế vẽ vào lớp nhỏ, nhoè một lần,
  // phủ lên nền đất trước khi vẽ đồ vật, để vật trông như đặt trên đất chứ không phải ảnh dán.
  paintContactShadows() {
    const {ctx,width,height,unit}=this;
    const w=Math.ceil(width/SHADOW_RES), h=Math.ceil(height/SHADOW_RES), k=1/SHADOW_RES;
    const A=this.shadowA??=document.createElement('canvas'), B=this.shadowB??=document.createElement('canvas');
    for (const c of [A,B]) if (c.width!==w||c.height!==h) { c.width=w; c.height=h; }
    const a=A.getContext('2d'), b=B.getContext('2d');
    const visible=this.city.props.filter(prop=>{
      const rect=this.city.spriteRect(prop,width,height,unit);
      return rect&&!(rect.left+rect.drawW<-60||rect.left>width+60||rect.top+rect.drawH<-60||rect.top>height+80);
    });
    if (!visible.length) return;
    // Hai lớp: bóng mềm rộng (đổ nhẹ về Đông Nam) + bóng gọn đậm sát đế (chỗ vật chạm đất).
    const passes=[{pad:undefined,shift:undefined,blur:.16,alpha:CONTACT_ALPHA},{pad:.05,shift:.06,blur:.05,alpha:.55}];
    for (const pass of passes) {
      a.setTransform(1,0,0,1,0,0); a.clearRect(0,0,w,h); a.fillStyle='#000';
      for (const prop of visible) {
        const pts=footprintCorners(prop,{pad:pass.pad,shift:pass.shift}).map(q=>this.city.screen(q,width,height,unit));
        a.globalAlpha=shadowStrength(prop);
        a.beginPath(); a.moveTo(pts[0].x*k,pts[0].y*k);
        for (let i=1;i<4;i++) a.lineTo(pts[i].x*k,pts[i].y*k);
        a.closePath(); a.fill();
      }
      b.setTransform(1,0,0,1,0,0); b.clearRect(0,0,w,h);
      b.filter=`blur(${Math.max(1,unit*pass.blur*k).toFixed(1)}px)`;
      b.drawImage(A,0,0);
      b.filter='none';
      ctx.save();
      ctx.globalAlpha=pass.alpha;
      ctx.imageSmoothingEnabled=true;
      ctx.drawImage(B,0,0,w*SHADOW_RES,h*SHADOW_RES);
      ctx.restore();
    }
  }

  // Chỗ đứng (x, y) bị tháp/tường thành che thân (wall-shadow.js). app.js dùng làm vật cản trong trận.
  // Chưa có hình đồ vật thì trả false.
  wallCovered(x,y) {
    if (!this.city.propMeta||!this.unit) return false;
    this.wallCoverTest??=makeCoverTest({
      props:this.city.props.filter(PICK_CITY_WALL),
      screenOf:p=>this.city.screen(p,this.width,this.height,this.unit),
      rectOf:prop=>this.city.spriteRect(prop,this.width,this.height,this.unit),
      alphaAt:(meta,flip,u,v)=>this.spriteAlpha(meta,flip,u,v),
      behind:(p,prop)=>occlusionRelation(p,prop)==='behind',
      bodySize:()=>this.unit*ACTOR
    });
    return this.wallCoverTest(x,y);
  }

  // Độ đặc của hình đồ vật tại toạ độ 0..1 (mặt nạ nửa cỡ, đọc một lần cho mỗi hình rồi giữ lại).
  spriteAlpha(meta,flip,u,v) {
    this.alphaMasks??=new Map();
    let m=this.alphaMasks.get(meta);
    if (!m) {
      const w=Math.max(1,Math.round(meta.w/2)), h=Math.max(1,Math.round(meta.h/2));
      const c=document.createElement('canvas'); c.width=w; c.height=h;
      const g=c.getContext('2d',{willReadFrequently:true});
      g.drawImage(meta.sheet,meta.x,meta.y,meta.w,meta.h,0,0,w,h);
      m={w,h,data:g.getImageData(0,0,w,h).data};
      this.alphaMasks.set(meta,m);
    }
    const px=Math.min(m.w-1,Math.max(0,Math.floor((flip?1-u:u)*m.w))), py=Math.min(m.h-1,Math.max(0,Math.floor(v*m.h)));
    return m.data[(py*m.w+px)*4+3];
  }

  // Bóng Ronaldo xuyên tường: vẽ Ronaldo vào khung phụ, ánh xanh nhạt, phủ lên cảnh ở độ mờ HERO_GHOST_ALPHA.
  // Chỗ Ronaldo không bị che thì bóng trùng đúng hình gốc nên gần như không đổi.
  paintHeroGhost(item,cx,cy,size) {
    const {ctx,dpr}=this;
    const ghost=this.heroGhost??=document.createElement('canvas');
    const side=Math.ceil(size*1.56*dpr),r=side/2;
    if(ghost.width!==side||ghost.height!==side)ghost.width=ghost.height=side;
    const c=ghost.getContext('2d');
    const x=Math.round(cx*dpr-r),y=Math.round(cy*dpr-r);
    c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,side,side);
    c.setTransform(dpr,0,0,dpr,-x,-y);
    const main=this.ctx;
    this.ctx=c;
    try{item.draw();}finally{this.ctx=main;}
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
    c.globalCompositeOperation='source-atop';c.fillStyle='rgba(150,225,255,.3)';c.fillRect(0,0,side,side);
    c.globalCompositeOperation='source-over';
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=HERO_GHOST_ALPHA;
    ctx.drawImage(ghost,x,y);ctx.restore();
  }

  render(game,dt) {
    if (!this.width || !this.height) return;
    this.fireLights=null;
    const {ctx,dpr,unit,width,height} = this;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    // Rung màn khi trùm tiếp đất, vỡ giáp, đổi giai đoạn (tắt nếu người chơi chọn giảm chuyển động).
    if (this.shakeLeft>0) {
      this.shakeLeft-=dt;
      if (!this.reduced) { const k=Math.max(0,this.shakeLeft)*unit*.12; ctx.translate((Math.random()-.5)*k,(Math.random()-.5)*k); }
    }
    const roam=this.city.freeRoam;
    const effectDt=!roam&&game.phase==='paused'?0:dt;
    const clockTime = this.reduced ? 0 : this.age;
    // Màn 1: camera bám thẳng Ronaldo cả lúc đánh, không trượt sang phải khi vào trận (camera-center.js). Màn 2 giữ kiểu cũ.
    followCentered(this.city,dt,!!this.stage2Field?.active);
    this.city.paintGround(ctx,width,height,unit,clockTime);
    if (!this.sprites) return;
    this.frames++;
    this.age+=effectDt;
    const objects=this.city.drawables(ctx,width,height,unit,clockTime);
    const fires=this.city.fires(width,height,unit);
    const fireById=new Map(fires.map(f=>[f.id,f]));
    for (const o of objects) {
      const f=fireById.get(o.id);
      if (!f) continue;
      const draw=o.draw;
      o.draw=()=>{draw(); this.paintFlame(f.x,f.y,f.size,clockTime,f.seed);};
    }
    this.updateNpcs(effectDt);
    this.updateParticles(effectDt,fires);
    const npcs=this.npcDrawables(clockTime);
    objects.push(...npcs);
    const guards=this.guardDrawables(game);
    objects.push(...guards);
    objects.push(...this.roadDrawables(game,clockTime));
    objects.push(...this.streetDrawables(game,clockTime));
    if (this.view) objects.push(...this.view.drawables(game,clockTime,effectDt));
    const r=0.22, size=unit*ACTOR;
    const hero=this.actors?.[HERO];
    const playerArt=options=>{
      const frame=hero&&hero.available(heroFrame(hero,game.mods.glove,this.playerPose,options));
      this.playerFrame=frame;
      return {actor:hero,frame};
    };
    this.foeFrames=[];
    let player, enemy=null, enemyWorld=null, playing=false, guarded=false, wind=false, enemyDead=true, foes=[];

    if (roam) {
      player=this.city.screen(this.city.player,width,height,unit);
      this.roamSwing=(this.roamSwing??1)+effectDt;
      this.playerPose=this.roamSwing<.3?'attack':this.sneaking?'crouch':this.city.walking&&Math.floor(this.city.walkClock*8)%2?'walk':'idle';
      const art=playerArt({walk:this.city.walkClock,moving:this.city.walking,sneak:this.sneaking,
        route:this.city.path.length>0,attack:this.roamSwing,rescue:this.age-this.rescueAt});
      const at=player;
      objects.push({
        id:'__player',
        minX:this.city.player.x-r,maxX:this.city.player.x+r,
        minY:this.city.player.y-r,maxY:this.city.player.y+r,
        sortY:at.y,
        screenBox:{l:at.x-size*.5,r:at.x+size*.5,t:at.y-size*.925,b:at.y+size*.1},
        draw:()=>this.paintActor(at,this.playerPose,this.city.facingLeft,{enemy:false,...art,id:'__player',
          motion:{t:this.age,moving:this.city.walking,speed:this.city.path.length>0?1.25:this.sneaking?.7:1,act:this.roamSwing<.3?'attack':null,actAge:this.roamSwing}})
      });
    } else {
      if (game.time<this.previousTime) this.reset();
      this.previousTime=game.time;
      playing=game.phase==='playing';
      this.swingAge+=effectDt;
      const dashTime=game.dashUntil-game.time;
      const dash=dashTime>0?Math.sin((1-Math.min(1,dashTime/DASH_DURATION))*Math.PI):0;
      this.playerOffset=dash*(game.dashDirection==='left'?-1:1)*(this.reduced?.67:1.45);
      ({player} = this.positions(game));
      const attack=this.swingAge<.32;
      guarded=game.guard&&playing;
      const duck=game.crouch&&playing;
      const freeArena=!!this.arena?.active;
      const walkAnim=freeArena&&this.arena.playerMoving&&Math.floor(this.city.walkClock*8)%2;
      this.playerPose=game.phase==='lost'?'down':duck?'crouch':guarded?'guard':
        attack?(this.swingAge<.045?'guard':'attack'):dash>.05||walkAnim?'walk':'idle';
      const pWorld = freeArena ? {...this.city.player} : {x: this.city.player.x + this.playerOffset * 0.45, y: this.city.player.y - this.playerOffset * 0.35};
      const pFlip = freeArena ? this.arena.playerFacingLeft : false;
      const art=playerArt({walk:this.city.walkClock,moving:freeArena&&this.arena.playerMoving,dash:dashTime,attack:this.swingAge,power:this.powerSwing,
        charge:this.charging&&playing,pulse:this.age-this.pulseAt,
        parry:this.age-this.parryAt<.16,hurt:this.age-this.hurtAt<.15});
      const p=player;
      if(dash>.1&&!this.reduced) {
        objects.push({
          id:'__ghost',
          minX:pWorld.x-r,maxX:pWorld.x+r,minY:pWorld.y-r,maxY:pWorld.y+r,
          sortY:p.y-.1,
          draw:()=>this.paintActor({x:p.x-this.playerOffset*unit*.28,y:p.y},'walk',pFlip,{alpha:.25,enemy:false,...art})
        });
      }
      foes=this.foeViews(game,playing);
      if (this.stage2Field?.active) objects.push(...this.stage2Drawables(game));
      for (const f of foes) {
        if (f.dead&&f.e.clock>=.91) continue;
        const w=f.world;
        const actor=f.e.def.core?this.view?.bossActor:this.actors?.[f.e.def.boss?BOSS:TROOP];
        const frame=f.e.def.core?this.view?.bossFrame(f,game,this.age-this.hitAt.get(f.e.uid)<.14):actor&&foeFrame(this.actors,f,game,this.age-this.hitAt.get(f.e.uid)<.14,this.windColors.get(f.e.uid));
        if(frame)this.foeFrames.push({id:actor.meta.id,pose:frame.pose,sheet:frame.sheet});
        objects.push({
          id:'__enemy'+f.e.uid,
          boss:!!f.e.def.boss,
          minX:w.x-r,maxX:w.x+r,minY:w.y-r,maxY:w.y+r,
          sortY:f.at.y,
          // Trùm vung tay rộng hơn khung người và có lúc nhảy từ trên cao xuống (bob): khung phải ôm trọn hình để tường xếp đúng.
          screenBox:f.e.def.boss?{l:f.at.x-f.size*.78,r:f.at.x+f.size*.78,t:f.at.y+Math.min(0,f.bob)-f.size*1.2,b:f.at.y+f.size*.2}
            :{l:f.at.x-f.size*.5,r:f.at.x+f.size*.5,t:f.at.y-f.size*.925,b:f.at.y+f.size*.1},
          draw:()=>{
            if (f.e.def.truck) { this.paintTruck(f,game); return; }
            const boss=f.e.def.boss&&this.bossSheet;
            const rage=boss&&f.e.bossPhase===3;
            const hitAge=this.age-(this.hitAt.get(f.e.uid)??-9);
            const own=this.handEnemy?.[f.e.type];
            const kind=own?f.e.type:(f.e.def.sprite??f.e.type), heavy=f.e.type==='nang'||!!f.e.def.boss, phase=f.e.uid*1.7;
            const bare=f.e.type==='khien'&&!f.e.shield&&this.enemyArt?.['khien-mat'];
            // Khung vẽ thêm: vòng bước 4 ô, khung giữa đòn, khung thu đòn (lính khiên mất khiên thì đi kiểu cũ).
            const mc=boss||bare||!this.motionSheets?.[kind]?null:motionCell({type:kind,moving:f.moving,t:this.age,heavy,phase,
              state:f.e.state,clock:f.e.clock,windup:f.e.windup,dead:f.dead,staggered:f.staggered,hurt:hitAge<.25});
            this.paintActor(f.at,f.pose,f.flip??true,{actor,frame,alpha:f.opacity,dy:f.bob,lean:f.staggered?-.12:0,enemy:true,id:'__enemy'+f.e.uid,
              motion:f.dead?null:{t:this.age,moving:f.moving,phase,heavy,
                act:hitAge<.25?'hurt':mc===4?null:f.wind?'windup':f.pose==='attack'?'attack':null,actAge:hitAge<.25?hitAge:f.e.clock},
              sheet:mc!==null?this.motionSheets[kind]:boss?(rage&&f.pose!=='rage'?this.bossRage:this.bossSheet):bare?bare:own??this.enemySheets?.[kind],
              cell:mc,scale:f.scale,tile:boss?BOSS_TILE:TILE});
            if (f.e.def.core) this.view?.bossExtras(f,game);
            else if (f.e.def.boss) this.paintBossExtras(f,game);
            this.paintWeapon(f,game);
          }
        });
      }
      const main=foes.find(f=>f.e===game.focus)??null;
      if (main) { enemy=main.at; enemyWorld=main.world; enemyDead=main.dead; wind=main.wind; }
      const lunge=attack?Math.sin(this.swingAge/.32*Math.PI):0;
      const pDir=pFlip?-1:1;
      objects.push({
        id:'__player',
        minX:pWorld.x-r,maxX:pWorld.x+r,minY:pWorld.y-r,maxY:pWorld.y+r,
        sortY:p.y,
        screenBox:{l:p.x-size*.5,r:p.x+size*.5,t:p.y-size*.925,b:p.y+size*.1},
        draw:()=>this.paintActor(p,this.playerPose,pFlip,{
          enemy:false,...art,id:'__player',
          motion:{t:this.age,moving:freeArena&&this.arena.playerMoving,act:this.age-this.hurtAt<.25?'hurt':null,actAge:this.age-this.hurtAt},
          dx:pDir*lunge*unit*.19,dy:lunge*unit*(this.swingSide==='left'?-.09:-.03),
          lean:pDir*(this.swingSide==='left'?lunge*.065:lunge*.13),
          stretch:!this.reduced&&this.playerPose==='idle'?1+Math.sin(this.age*4)*.014:1
        })
      });
    }

    // vòng chân dưới nhân vật (trước khi sắp chiều sâu, nằm trên mặt đất)
    // Nguồn sáng của khung hình: tính trước khi vẽ nhân vật để viền sáng/bóng theo lửa (fire-light.js, bước 2).
    const baseLights=this.city.lights(width,height,unit,clockTime);
    this.fireLights=baseLights;
    this.paintContactShadows();
    this.groundMark(player.x,player.y,unit*.26,'#a6e1bd',.55);
    if(roam) this.city.paintMarker(ctx,width,height,unit,clockTime);
    this.paintStreetGround(clockTime);
    this.view?.ground(game,foes,player,clockTime);
    // Trùm xếp chiều sâu như mọi vật: đứng sau cổng thành thì tháp và tường che (boss-overlap.js).
    this.drawStreetLayers(sortWithBoss(objects,list=>sortDepth(list,o=>this.cityWalls.has(o.id)),o=>this.facades.has(o.id)),player,size);
    this.paintSmoke();

    const lights=baseLights.slice();
    lights.push({x:player.x,y:player.y,sx:player.x,sy:player.y,r:unit*2.6,power:.75,color:[170,200,255],hero:true});
    for (const f of foes) if (!f.dead) lights.push({x:f.at.x,y:f.at.y,sx:f.at.x,sy:f.at.y,r:unit*1.4,power:.5,color:[255,120,80],hero:true});
    lights.push(...this.streetLights(clockTime));
    if (this.view) lights.push(...this.view.lights(game,clockTime));
    // Máy phát vẽ tay có đèn: hắt ánh vàng xuống sân khi khởi động ≥ 50%, ánh đỏ yếu khi còn tắt.
    if (this.stage2Field?.active&&this.hand.generator) {
      const gs=this.city.screen(this.stage2Field.generatorPos,width,height,unit), lit=(this.stage2Field.progress??0)>=50;
      lights.push({x:gs.x,y:gs.y,sx:gs.x,sy:gs.y-unit*.9,r:unit*(lit?3.4:1.6),power:lit?.9:.35,color:lit?[255,210,110]:[255,90,70]});
    }
    const foeAt=new Map(foes.map(f=>[f.e.uid,f.at]));
    const effectAt=ef=>ef.style.target==='enemy'?(foeAt.get(ef.uid)??enemy??player):player;
    for (const ef of this.effects) {
      const at=effectAt(ef);
      const k=1-ef.age/ef.duration;
      lights.push({x:at.x,y:at.y,sx:at.x,sy:at.y-unit*.5,r:unit*ef.style.strength*1.6,power:k,color:[255,200,140],fire:true});
    }
    this.paintLighting(lights,clockTime);
    this.paintEmbers();
    this.paintStreetOverlay(clockTime,effectDt);

    if(guarded) this.groundMark(player.x,player.y-unit*.45,unit*.38,'#7befff',.7,1.4);
    // Tấm chắn ion đang bật: bong bóng xanh quanh Ronaldo. Pin quá tải: vòng vàng chạy dưới chân.
    if(!roam&&playing&&game.ionActive) this.groundMark(player.x,player.y-unit*.5,unit*(.52+.03*Math.sin(clockTime*6)),'#8fe8ff',.75,2.4);
    if(!roam&&playing&&game.overcharged) this.groundMark(player.x,player.y,unit*(.42+.06*Math.sin(clockTime*9)),'#ffd95a',.65,2);
    // Lúc đi bộ không vẽ tên hay thanh máu đầy trên đầu ai; chỉ trong trận mới có thanh máu.
    if(!roam&&playing) {
      this.paintName(player,'',game.hp/game.maxHp,'#9ff0b8',guarded);
      for (const f of foes) if (!f.dead&&!f.e.def.boss&&!f.e.def.truck) this.paintName(f.at,'',f.e.hp/f.e.maxHp,f.e.shield?'#bfe0ff':'#ffab72',f.wind,{scale:f.scale});
      for (const f of foes) if (!f.dead) this.paintTelegraph(f,player);
    }
    if (!roam&&this.stage2Field?.active) this.paintStage2(game,foes,player);
    this.view?.overlay(game,foes,player,effectDt);
    if (this.coreOrbs?.length) this.paintCoreOrbs(foeAt,player,effectDt);
    for (let index=this.effects.length-1;index>=0;index--) {
      const effect=this.effects[index];
      effect.age+=effectDt;
      if(effect.age>=effect.duration) this.effects.splice(index,1);
      else this.paintEffect(effect,effectAt(effect));
    }
    this.miniClock-=dt;
    if (this.miniClock<=0) {
      this.miniClock=.12;
      this.paintMinimap(game,!roam&&!enemyDead?enemyWorld:null);
      this.updateQuest(game);
    }
  }

  // ---- Sân thử Màn 2 (đợt code 1): vẽ tạm bằng code, chờ đồ họa Flow ở đợt code 5 ----
  // Máy phát và bệ chắn: một vật trên bản đồ. Đổi hình theo độ bền: >60 chạy êm, 30–60 tóe lửa, <30 khói đen.
  stage2Drawables(game) {
    const field=this.stage2Field, g=field.generatorPos, pl=field.plinth;
    const {ctx,unit,width,height}=this;
    const out=[];
    const gs=this.city.screen(g,width,height,unit), ps=this.city.screen(pl,width,height,unit);
    out.push({id:'__plinth',minX:pl.x-.6,maxX:pl.x+.6,minY:pl.y-.6,maxY:pl.y+.6,sortY:ps.y-unit*.6,draw:()=>{
      const art=this.hand.plinth;
      if (art) {
        const w=unit*HAND_SIZE.plinth, h=w*art.height/art.width, [ax,ay]=HAND_SIZE.plinthAnchor;
        ctx.drawImage(art,ps.x-w*ax,ps.y-h*ay,w,h);
        return;
      }
      ctx.save();
      ctx.fillStyle='rgba(120,128,140,.55)'; ctx.strokeStyle='#ffc94a'; ctx.lineWidth=Math.max(1.5,unit*.02);
      ctx.beginPath(); ctx.ellipse(ps.x,ps.y,unit*.62,unit*.3,0,0,Math.PI*2); ctx.fill(); ctx.setLineDash([unit*.08,unit*.06]); ctx.stroke();
      ctx.restore();
    }});
    out.push({id:'__generator',minX:g.x-1,maxX:g.x+1,minY:g.y-1,maxY:g.y+1,sortY:gs.y,draw:()=>{
      const hp=game.generator/game.generatorMax, t=this.age;
      if (this.hand.generator&&this.handMeta.generator) return this.paintGenerator(game,gs,hp,t);
      const w=unit*1.15, h=unit*1.25, x=gs.x, y=gs.y;
      ctx.save();
      ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x,y,w*.7,w*.28,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#39434c'; ctx.fillRect(x-w/2,y-h,w,h);
      ctx.fillStyle='#4d5a64'; ctx.fillRect(x-w/2,y-h,w,h*.16);
      ctx.strokeStyle='#1a2026'; ctx.lineWidth=2; ctx.strokeRect(x-w/2,y-h,w,h);
      for (let i=1;i<4;i++) { ctx.beginPath(); ctx.moveTo(x-w/2+w*i/4,y-h*.8); ctx.lineTo(x-w/2+w*i/4,y-h*.1); ctx.stroke(); }
      const core=hp>.6?[255,214,90]:hp>.3?[255,140,50]:[255,60,40];
      const flick=hp>.6?1:hp>.3?.7+.3*Math.abs(Math.sin(t*17)):.45+.55*Math.abs(Math.sin(t*6));
      ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=flick;
      ctx.drawImage(this.glowSprite(core),x-unit*.7,y-h*.55-unit*.7,unit*1.4,unit*1.4);
      ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1;
      ctx.fillStyle=`rgb(${core.join(',')})`; ctx.beginPath(); ctx.arc(x,y-h*.55,unit*.14,0,Math.PI*2); ctx.fill();
      if (hp<=.6&&hp>.3&&Math.sin(t*23)>.6) { ctx.strokeStyle='#bfe8ff'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(x+w*.4,y-h); ctx.lineTo(x+w*.55,y-h*1.12); ctx.lineTo(x+w*.48,y-h*1.2); ctx.stroke(); }
      if (hp<=.3) for (let i=0;i<3;i++) {
        const k=((t*.6+i/3)%1); ctx.globalAlpha=.5*(1-k); ctx.fillStyle='#222';
        ctx.beginPath(); ctx.arc(x+Math.sin(i*2+t)*unit*.15,y-h-k*unit*1.1,unit*(.12+k*.25),0,Math.PI*2); ctx.fill();
      }
      ctx.globalAlpha=1;
      ctx.font=`800 ${Math.round(Math.max(10,unit*.12))}px "Barlow Condensed", sans-serif`; ctx.textAlign='center';
      ctx.lineWidth=3; ctx.strokeStyle='#140c08'; ctx.strokeText('MÁY PHÁT',x,y-h-unit*.08); ctx.fillStyle='#ffd95a'; ctx.fillText('MÁY PHÁT',x,y-h-unit*.08);
      ctx.restore();
    }});
    return out;
  }
  // Máy phát vẽ tay: 3 mức hư × đèn tắt/sáng (hand-art.js generatorCell). Thêm chút sống động bằng hình vẽ tay sẵn có:
  // lõi chập chờn khi hư, tia điện (fx-tia-dien) lúc tóe lửa, cụm khói (fx-khoi-nho) bay lên khi khói đen.
  paintGenerator(game,gs,hp,t) {
    const {ctx,unit}=this, meta=this.handMeta.generator, field=this.stage2Field;
    const {col,row}=generatorCell(hp,field.progress??0);
    const w=unit*HAND_SIZE.generator, x=gs.x, y=gs.y;
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(x,y-w*.02,w*.55,w*.2,0,0,Math.PI*2); ctx.fill();
    ctx.restore();
    this.drawCell(this.hand.generator,meta,col,row,x,y,w);
    const [cx,cy]=HAND_SIZE.generatorCore, core={x:x+cx*w,y:y+cy*w};
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    if (row===1) {
      const flick=col===0?.55+.08*Math.sin(t*3):col===1?.35+.3*Math.abs(Math.sin(t*17)):.2+.35*Math.abs(Math.sin(t*6));
      ctx.globalAlpha=flick;
      ctx.drawImage(this.glowSprite([255,200,80]),core.x-unit*.55,core.y-unit*.55,unit*1.1,unit*1.1);
    }
    const bolt=this.fxArt?.tesla;
    if (col===1&&bolt&&!this.reduced&&Math.sin(t*23)>.55) {
      const bw=unit*.42, bh=bw*bolt.height/bolt.width, side=Math.sin(t*5)>0?1:-1;
      ctx.globalAlpha=.9; ctx.translate(x+side*w*.3,y-w*.42); ctx.rotate(side*.5);
      ctx.drawImage(bolt,-bw/2,-bh/2,bw,bh);
    }
    ctx.restore();
    const puff=this.hand.puff;
    if (col===2&&puff&&!this.reduced) {
      ctx.save();
      for (let i=0;i<3;i++) {
        const k=(t*.45+i/3)%1, s=unit*(.35+k*.7), ph=s*puff.height/puff.width;
        ctx.globalAlpha=.55*(1-k)*Math.min(1,k*4);
        ctx.drawImage(puff,x+w*.18+Math.sin(i*2+t)*unit*.12-s/2,y-w*.62-k*unit*1.4-ph/2,s,ph);
      }
      ctx.restore();
    }
  }
  // XE PHÁO ĐIỆN TỪ vẽ tạm bằng code (đồ họa Flow ở đợt code 5): xích, thân, tháp pháo, càng ủi, két tản nhiệt.
  paintTruck(f,game) {
    if (this.hand.truck&&this.handMeta.truck) return this.paintTruckArt(f,game);
    const {ctx,unit}=this, e=f.e, t=this.age;
    const x=f.at.x, y=f.at.y, w=unit*1.45, h=unit*.7;
    const dead=f.dead, open=!dead&&game.time<e.radiatorUntil, charge=e.state==='charge';
    const wind=!dead&&e.state==='windup'&&e.seq, color=wind?e.seq[e.seqIndex]:null;
    const shake=charge||open&&game.time-(e.radiatorUntil-2.5)<.25?Math.sin(t*60)*unit*.03:0;
    ctx.save();
    ctx.translate(x+shake,y);
    // bóng
    ctx.fillStyle='rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(0,0,w*.62,h*.3,0,0,Math.PI*2); ctx.fill();
    // xích
    ctx.fillStyle=dead?'#1a1612':'#23272b'; ctx.strokeStyle='#0c0e10'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-w*.55,-h*.36,w*1.1,h*.36,h*.16); ctx.fill(); ctx.stroke();
    ctx.fillStyle=dead?'#2a221a':'#4a5056';
    const tread=(f.moving||charge)&&!dead?(t*6)%1:0;
    for (let i=0;i<9;i++) { const tx=-w*.5+((i+tread)/9)*w; ctx.fillRect(tx,-h*.33,w*.05,h*.3); }
    // thân
    const body=dead?'#2b2420':'#5b2e2a';
    ctx.fillStyle=body; ctx.strokeStyle='#160b08'; ctx.lineWidth=2.2;
    ctx.beginPath(); ctx.moveTo(-w*.5,-h*.36); ctx.lineTo(-w*.42,-h*.78); ctx.lineTo(w*.44,-h*.78); ctx.lineTo(w*.52,-h*.36); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle=dead?'#3a2f28':'#7a3a33'; ctx.fillRect(-w*.4,-h*.76,w*.82,h*.1);
    if (!dead) {
      ctx.font=`900 ${Math.round(Math.max(9,unit*.13))}px "Barlow Condensed", sans-serif`; ctx.textAlign='center';
      ctx.fillStyle='#e8c070'; ctx.fillText('MU2026',w*.08,-h*.48);
    }
    // két tản nhiệt bên hông (phía Ronaldo): mở ra sáng cam đỏ khi đòn đỏ cắm càng
    const kx=-w*.36, ky=-h*.7, kw=w*.24, kh=h*.28;
    ctx.fillStyle=open?'#2a0a04':'#30363b'; ctx.fillRect(kx,ky,kw,kh);
    for (let i=0;i<5;i++) { ctx.fillStyle=open?'#ff7a2a':'#59626a'; ctx.fillRect(kx+kw*.08,ky+kh*(.1+i*.18),kw*.84,kh*.08); }
    if (open) {
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=.55+.35*Math.abs(Math.sin(t*10));
      ctx.drawImage(this.glowSprite([255,120,40]),kx-kw*.6,ky-kh*1.2,kw*2.2,kh*3.4);
      ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
      ctx.font=`900 ${Math.round(Math.max(10,unit*.15))}px "Barlow Condensed", sans-serif`; ctx.textAlign='center';
      ctx.lineWidth=3; ctx.strokeStyle='#140c08'; ctx.strokeText('KÉT ×1,5',kx+kw/2,ky-kh*.35);
      ctx.fillStyle='#ffb070'; ctx.fillText('KÉT ×1,5',kx+kw/2,ky-kh*.35);
    }
    // càng ủi phía trước: đòn vàng kéo lùi, đòn đỏ giơ cao rồi cắm xuống đất
    const pk=wind?Math.min(1,e.clock/e.windup):0;
    const plowUp=color==='red'?pk*h*.55:0, plowBack=color==='yellow'?pk*w*.06:0;
    const planted=open;
    ctx.fillStyle=dead?'#2b2a28':planted?'#8a8f94':'#6f767c'; ctx.strokeStyle='#15181b'; ctx.lineWidth=2;
    ctx.beginPath();
    const px=-w*.56+plowBack, py=planted?h*.05:-h*.12-plowUp;
    ctx.moveTo(px,py); ctx.lineTo(px-w*.12,py-h*.12); ctx.lineTo(px-w*.12,py-h*.52); ctx.lineTo(px,py-h*.44); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (planted&&!this.reduced) { ctx.strokeStyle='rgba(60,40,28,.8)'; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(px-w*.18,h*.08); ctx.lineTo(px+w*.06,h*.1); ctx.stroke(); }
    // tháp pháo + nòng điện từ (quay về phía Ronaldo, bên trái)
    const tx=w*.06, ty=-h*.92;
    ctx.fillStyle=dead?'#2a2420':'#6a3530'; ctx.strokeStyle='#160b08'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(tx,ty,w*.2,h*.16,0,0,Math.PI*2); ctx.fill(); ctx.stroke();
    const hot=e.truckPhase===2&&!dead;
    const bx=tx-w*.12, by=ty-h*.04, len=w*.48;
    ctx.fillStyle=dead?'#1e1a18':hot?'#7a3a20':'#3c444b'; ctx.fillRect(bx-len,by-h*.06,len,h*.12);
    for (let i=0;i<3;i++) { ctx.fillStyle=hot?'#ff6a2a':'#4fb6ff'; ctx.globalAlpha=dead?.2:hot?.7:.45+.4*Math.abs(Math.sin(t*4+i)); ctx.fillRect(bx-len*(.25+i*.25),by-h*.075,len*.06,h*.15); }
    ctx.globalAlpha=1;
    if (color==='yellow'&&e.truckPhase===1||color==='bullet') {
      ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=.4+.6*pk;
      ctx.drawImage(this.glowSprite(color==='bullet'?[255,80,90]:[255,200,70]),bx-len-unit*.45,by-unit*.45,unit*.9,unit*.9);
      ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
    }
    // pha 2: nòng quá nhiệt bốc hơi
    if (hot&&!this.reduced) for (let i=0;i<3;i++) {
      const k=(t*.8+i/3)%1; ctx.globalAlpha=.35*(1-k); ctx.fillStyle='#ddd';
      ctx.beginPath(); ctx.arc(bx-len*.6+Math.sin(i*3+t)*unit*.06,by-k*unit*.8,unit*(.06+k*.14),0,Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha=1;
    if (dead) {
      // xác xe cháy âm ỉ
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=.35+.25*Math.abs(Math.sin(t*7));
      ctx.drawImage(this.glowSprite([255,110,40]),-w*.3,-h*1.3,w*.6,h*.9);
      ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
    }
    ctx.restore();
    if (!dead&&game.time<e.staggerUntil) this.ring(x,y-h*.5,unit*.9,'#bfe8ff',.5,2);
  }
  // Xe pháo vẽ tay (xe-phao.webp, 6 khung theo truckCell): ánh két tản nhiệt, nòng nạp điện, xác cháy, hơi nòng quá nhiệt.
  paintTruckArt(f,game) {
    const {ctx,unit}=this, e=f.e, t=this.age, meta=this.handMeta.truck;
    const w=unit*HAND_SIZE.truck, left=f.flip!==false, dir=left?-1:1;
    const dead=f.dead, open=!dead&&game.time<e.radiatorUntil, charge=e.state==='charge';
    const shake=charge||open&&game.time-(e.radiatorUntil-2.5)<.25?Math.sin(t*60)*unit*.03:0;
    const cell=truckCell(e,game.time);
    // pha 2 xe áp sát: hình vẽ tay to hơn hình tạm, lùi thêm 0,2 bề ngang để lưỡi ủi không che Ronaldo
    const x=f.at.x+shake-dir*(e.truckPhase===2?w*.2:0), y=f.at.y;
    ctx.save();
    ctx.globalAlpha=f.opacity??1;
    ctx.fillStyle='rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(x,y-w*.02,w*.58,w*.17,0,0,Math.PI*2); ctx.fill();
    ctx.restore();
    this.drawCell(this.hand.truck,meta,cell%3,Math.floor(cell/3),x,y,w,{flip:left});
    const wind=!dead&&e.state==='windup'&&e.seq, color=wind?e.seq[e.seqIndex]:null;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    if (open) {
      const [rx,ry]=HAND_SIZE.truckRadiator, r=unit*.75;
      ctx.globalAlpha=.45+.35*Math.abs(Math.sin(t*10));
      ctx.drawImage(this.glowSprite([255,120,40]),x+dir*rx*w-r,y+ry*w-r,r*2,r*2);
    }
    if (wind&&e.truckPhase===1) {
      const [mx,my]=HAND_SIZE.truckAimMuzzle, pk=Math.min(1,e.clock/e.windup), r=unit*(.3+.3*pk);
      ctx.globalAlpha=.35+.6*pk;
      ctx.drawImage(this.glowSprite(color==='bullet'?[255,80,90]:[255,200,70]),x+dir*mx*w-r,y+my*w-r,r*2,r*2);
    }
    if (dead) {
      ctx.globalAlpha=.3+.25*Math.abs(Math.sin(t*7));
      ctx.drawImage(this.glowSprite([255,110,40]),x-w*.3,y-w*.55,w*.6,w*.45);
    }
    ctx.restore();
    const steam=this.fxArt?.steam;
    if (e.truckPhase===2&&!dead&&steam&&!this.reduced) {
      const [mx,my]=HAND_SIZE.truckMuzzle;
      for (let i=0;i<3;i++) {
        const k=(t*.8+i/3)%1, sw=unit*(.25+k*.4), sh=sw*steam.height/steam.width;
        ctx.save(); ctx.globalAlpha=.4*(1-k);
        ctx.drawImage(steam,x+dir*mx*w*.8-sw/2+Math.sin(i*3+t)*unit*.05,y+my*w-k*unit*.7-sh*.8,sw,sh);
        ctx.restore();
      }
    }
    if (!dead&&game.time<e.staggerUntil) this.groundMark(x,y,w*.6,'#bfe8ff',.6,2);
  }
  // Miệng nòng xe trên màn hình: hình vẽ tay thì lấy theo số đo trong hình (nòng giơ cao lúc ngắm).
  truckMuzzle(f) {
    if (!(this.hand.truck&&this.handMeta.truck)) return {x:f.at.x-this.unit*.78,y:f.at.y-this.unit*.67};
    const w=this.unit*HAND_SIZE.truck, dir=f.flip!==false?-1:1;
    const [mx,my]=f.e.state==='windup'&&f.e.truckPhase===1?HAND_SIZE.truckAimMuzzle:HAND_SIZE.truckMuzzle;
    return {x:f.at.x+dir*mx*w,y:f.at.y+my*w};
  }
  // Đạn lớn: vòng báo to quanh nòng xe và quanh Ronaldo; khói nổ che nửa sân khi xe nổ.
  paintTruckFx(game,foes,player,muzzle,chest) {
    const {ctx,unit,width,height}=this;
    for (const f of foes) {
      const e=f.e;
      if (f.dead||!e.def.truck||e.state!=='windup'||e.truckPhase!==1||e.seq?.[0]!=='yellow') continue;
      const p=Math.max(0,Math.min(1,e.clock/e.windup)), m=muzzle(f);
      // vòng thu hẹp to, khép lại đúng lúc bắn
      const r=unit*(.35+1.5*(1-p));
      if (this.handBeam(m,chest,unit*(.12+.2*p),null,.45+.55*p)&&this.frontRing('ringInner',m.x,m.y,unit*.35,'#fffaeb',.75)
          &&this.frontRing('ring',m.x,m.y,r,'#ffc94a',.5+.5*p)) continue;
      ctx.globalAlpha=.4+.6*p; ctx.strokeStyle='#ffc94a'; ctx.lineWidth=2+p*3.5; ctx.setLineDash([unit*.16,unit*.08]);
      ctx.beginPath(); ctx.moveTo(m.x,m.y); ctx.lineTo(chest.x,chest.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle='rgba(255,250,235,.6)'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(m.x,m.y,unit*.35,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle='#ffc94a'; ctx.lineWidth=Math.max(3,unit*.05); ctx.beginPath(); ctx.arc(m.x,m.y,r,0,Math.PI*2); ctx.stroke();
      ctx.globalAlpha=1;
    }
    // khói nổ
    if (this.truckBoomAt!=null) {
      const age=this.age-this.truckBoomAt;
      if (age>7) this.truckBoomAt=null;
      else {
        const field=this.stage2Field, mid={x:(field.generatorPos.x+field.plinth.x)/2+3,y:field.plinth.y-1.5};
        const c=this.city.screen(mid,width,height,unit);
        if (age<.5) {
          ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=1-age/.5;
          ctx.drawImage(this.glowSprite([255,190,90]),c.x-unit*3,c.y-unit*3,unit*6,unit*6);
          ctx.globalCompositeOperation='source-over';
        }
        const fade=age<5?1:1-(age-5)/2;
        const boom=this.hand.boom, smokes=[this.hand.smokeA,this.hand.smokeB].filter(Boolean);
        if (boom&&smokes.length) {
          // quả nổ vẽ tay phồng lên rồi tắt trong 0,8 giây, sau đó 12 cụm khói vẽ tay lan rộng che nửa sân
          if (age<.8) {
            const s=unit*(1.6+age*3.2), k=1-age/.8;
            ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=k;
            ctx.drawImage(boom,c.x-s/2,c.y-unit*1.1-s/2,s,s*boom.height/boom.width);
            ctx.globalCompositeOperation='source-over';
          }
          for (let i=0;i<12;i++) {
            const img=smokes[i%smokes.length], a=i*2.39, rr=unit*(1.1+(i%5)*.5)*(1+Math.min(age,3)*.25);
            const sx=c.x+Math.cos(a)*rr*1.6, sy=c.y+Math.sin(a)*rr*.7-Math.min(age,4)*unit*.15;
            const sz=unit*(2.2+(i%3)*.7)*(1+Math.min(age,4)*.18);
            ctx.globalAlpha=.85*fade*Math.min(1,age*2.5);
            ctx.save(); ctx.translate(sx,sy); if (i%2) ctx.scale(-1,1);
            ctx.drawImage(img,-sz/2,-sz*.6,sz,sz*img.height/img.width);
            ctx.restore();
          }
          ctx.globalAlpha=1;
          return;
        }
        // khói sáng hơn khói phố (được lửa nổ chiếu) để nổi trên nền đêm
        this.truckSmoke??=radialSprite(64,[[0,'rgba(190,178,165,.8)'],[.5,'rgba(130,120,112,.5)'],[1,'rgba(80,76,72,0)']]);
        for (let i=0;i<14;i++) {
          const a=i*2.39, rr=unit*(1.2+(i%5)*.55)*(1+Math.min(age,3)*.25);
          const sx=c.x+Math.cos(a)*rr*1.6, sy=c.y+Math.sin(a)*rr*.7-Math.min(age,4)*unit*.15;
          const sz=unit*(1.4+(i%3)*.5)*(1+Math.min(age,4)*.2);
          ctx.globalAlpha=.8*fade;
          ctx.drawImage(this.truckSmoke,sx-sz,sy-sz,sz*2,sz*2);
        }
        ctx.globalAlpha=1;
      }
    }
  }
  // Đạn vàng / đạn phản lam, vạch ngắm vàng của pháo thủ, mìn và đồng hồ 4 giây trên máy phát, mũi tên đỏ kẻ phá hoại.
  paintStage2(game,foes,player) {
    const field=this.stage2Field, {ctx,unit,width,height}=this;
    const chest={x:player.x,y:player.y-unit*ACTOR*.5};
    const muzzle=f=>f.e.def.truck?this.truckMuzzle(f):({x:f.at.x+(f.flip===false?1:-1)*f.size*.45,y:f.at.y-f.size*.55});
    const byUid=new Map(foes.map(f=>[f.e.uid,f]));
    ctx.save();
    for (const f of foes) {
      if (f.dead||!f.e.def.cannon||f.e.state!=='windup') continue;
      const p=Math.max(0,Math.min(1,f.e.clock/f.e.windup)), m=muzzle(f);
      if (!this.handBeam(m,chest,unit*(.07+.12*p),null,.4+.6*p)) {
        ctx.globalAlpha=.35+.6*p; ctx.strokeStyle='#ffc94a'; ctx.lineWidth=1+p*2.4; ctx.setLineDash([unit*.12,unit*.07]);
        ctx.beginPath(); ctx.moveTo(m.x,m.y); ctx.lineTo(chest.x,chest.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.globalAlpha=.35+.6*p; ctx.globalCompositeOperation='lighter';
      ctx.drawImage(this.glowSprite([255,200,70]),m.x-unit*.3,m.y-unit*.3,unit*.6,unit*.6);
      ctx.globalCompositeOperation='source-over';
    }
    this.paintTruckFx(game,foes,player,muzzle,chest);
    for (const pr of game.projectiles) {
      const f=byUid.get(pr.uid); if (!f) continue;
      const m=muzzle(f), k=Math.max(0,Math.min(1,(game.time-pr.firedAt)/(pr.arriveAt-pr.firedAt)));
      const a=pr.back?chest:m, b=pr.back?m:chest;
      const x=a.x+(b.x-a.x)*k, y=a.y+(b.y-a.y)*k-Math.sin(k*Math.PI)*unit*.25;
      ctx.globalAlpha=1; ctx.globalCompositeOperation='lighter';
      const big=pr.big?2:pr.bounce?.7:1;   // đạn lớn của xe to gấp đôi, viên bật ngược nhỏ
      const orb=this.hand[projectileArt(pr)];
      if (orb) {
        // quả cầu năng lượng vẽ tay, đuôi lửa quay ngược hướng bay; đầu quả cầu ở 78% bề ngang hình
        const ang=Math.atan2((b.y-a.y)-Math.cos(k*Math.PI)*Math.PI*unit*.25,b.x-a.x);
        const oh=unit*(pr.big?.62:.34)*(pr.bounce?.7:1), ow=oh*orb.width/orb.height;
        ctx.drawImage(this.glowSprite(pr.back?[90,180,255]:[255,205,70]),x-unit*.25*big,y-unit*.25*big,unit*.5*big,unit*.5*big);
        ctx.save(); ctx.translate(x,y); ctx.rotate(ang); ctx.drawImage(orb,-ow*.78,-oh/2,ow,oh); ctx.restore();
        ctx.globalCompositeOperation='source-over';
        continue;
      }
      ctx.drawImage(this.glowSprite(pr.back?[90,180,255]:[255,205,70]),x-unit*.32*big,y-unit*.32*big,unit*.64*big,unit*.64*big);
      ctx.globalCompositeOperation='source-over';
      ctx.fillStyle=pr.back?'#bfe6ff':'#fff1b0'; ctx.beginPath(); ctx.arc(x,y,unit*.07*big,0,Math.PI*2); ctx.fill();
    }
    const gs=this.city.screen(field.generatorPos,width,height,unit);
    const mineArt=this.hand.mineOff&&this.hand.mineOn;
    game.mines.forEach((mi,i)=>{
      const left=Math.max(0,mi.explodeAt-game.time), on=Math.sin(this.age*(8+(4-left)*6))>0;
      if (mineArt) {
        // mìn vẽ tay dán ở chân máy phát, đèn đỏ nháy nhanh dần; còn đúng con số đếm ngược để đọc kịp
        const img=on?this.hand.mineOn:this.hand.mineOff, mw=unit*HAND_SIZE.mine, mh=mw*img.height/img.width;
        const x=gs.x-unit*.12+i*unit*.34, y=gs.y-unit*.06;
        ctx.globalAlpha=1; ctx.drawImage(img,x-mw/2,y-mh*.8,mw,mh);
        if (on) { ctx.globalCompositeOperation='lighter'; ctx.drawImage(this.glowSprite([255,50,40]),x-unit*.3,y-mh*.5-unit*.3,unit*.6,unit*.6); ctx.globalCompositeOperation='source-over'; }
        ctx.font=`900 ${Math.round(Math.max(12,unit*.18))}px "Barlow Condensed", sans-serif`; ctx.textAlign='center';
        ctx.lineWidth=3.5; ctx.strokeStyle='#140c08'; const txt=left.toFixed(1);
        ctx.strokeText(txt,x,y-mh*.95); ctx.fillStyle='#ff6a4a'; ctx.fillText(txt,x,y-mh*.95);
        return;
      }
      const x=gs.x-unit*.3+i*unit*.3, y=gs.y-unit*.25;
      ctx.globalAlpha=1; ctx.fillStyle=on?'#ff3a2a':'#6a1410'; ctx.beginPath(); ctx.arc(x,y,unit*.1,0,Math.PI*2); ctx.fill();
      ctx.font=`900 ${Math.round(Math.max(12,unit*.2))}px "Barlow Condensed", sans-serif`; ctx.textAlign='center';
      ctx.lineWidth=3.5; ctx.strokeStyle='#140c08'; const txt=`MÌN ${left.toFixed(1)}s`;
      ctx.strokeText(txt,gs.x,gs.y-unit*1.75-i*unit*.24); ctx.fillStyle='#ff6a4a'; ctx.fillText(txt,gs.x,gs.y-unit*1.75-i*unit*.24);
    });
    for (const f of foes) {
      if (f.dead||!f.e.def.saboteur||f.e.state!=='run'||f.e.laneX<5.5) continue;
      if (Math.sin(this.age*12)<0) continue;
      const x=f.at.x, y=f.at.y-f.size*1.05;
      const arrow=this.hand.arrow;
      if (arrow) { const ah=unit*HAND_SIZE.arrow, aw=ah*arrow.width/arrow.height; ctx.drawImage(arrow,x-aw/2,y-ah*.75,aw,ah); continue; }
      ctx.fillStyle='#ff3a2a'; ctx.beginPath(); ctx.moveTo(x-unit*.16,y-unit*.12); ctx.lineTo(x+unit*.16,y-unit*.12); ctx.lineTo(x,y+unit*.08); ctx.fill();
    }
    ctx.restore();
  }

  // Giải phóng bộ đệm Canvas riêng của màn khi chuyển sang màn khác (Màn 2, Màn 3).
  dispose() {
    releaseCanvas(this.miniAtlas?.canvas);
    this.miniAtlas=null;
    releaseCanvas(this.miniBg);
    this.miniBg=null;
    releaseCanvas(this.lightCanvas);
    releaseCanvas(this.heroGhost);this.heroGhost=null;
    releaseCanvas(this.rimCanvas);this.rimCanvas=null;
    releaseCanvas(this.shadowA);releaseCanvas(this.shadowB);this.shadowA=this.shadowB=null;
    releaseCanvas(this.city?.groundCanvas);
    if (this.city) this.city.groundCanvas=null;
    this.smoke.length=0;
    this.embers.length=0;
    this.effects.length=0;
    if(this.coreOrbs)this.coreOrbs.length=0;
    this.observer?.disconnect();
    this.actors?.[BOSS]?.release();
    this.actors=null;
    this.bossSheet=null;
    releaseCanvas(this.bossRage);
    this.bossRage=null;
  }
}

// Gom các chấm phố cho bản đồ nhỏ: trạm tiếp tế (xanh), rương đã biết hoặc trong tầm mắt và chưa mở (vàng),
// dân còn kẹt trong tầm tín hiệu (trắng), lính tuần còn tuần tra (đỏ có nón).
export function collectStreetMinimapMarkers(street, player = null, yard = STAGE1_YARD) {
  if (!street) return {stations: [], chests: [], civilians: [], patrols: []};
  const stations = yard.stations.map(st => ({id: st.id, x: st.x, y: st.y}));
  const chests = [];
  for (const c of yard.chests) {
    if (street.chestOpened(c)) continue;
    const known = street.chestKnown(c);
    const near = player ? Math.hypot(c.x - player.x, c.y - player.y) <= CHEST_SIGHT : false;
    if (!known && !near) continue;
    chests.push({id: c.id, x: c.x, y: c.y, known});
  }
  const civilians = [];
  for (const v of yard.civilians) {
    if (street.rescued(v)) continue;
    if (player && Math.hypot(v.x - player.x, v.y - player.y) > CIVILIAN_SIGNAL) continue;
    civilians.push({id: v.id, x: v.x, y: v.y});
  }
  const patrols = street.activePatrols().map(p => ({
    id: p.id, x: p.x, y: p.y, angle: p.facing + p.sweep, alert: p.meter > 0.5
  }));
  return {stations, chests, civilians, patrols};
}
