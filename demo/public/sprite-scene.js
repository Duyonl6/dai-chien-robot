import {DASH_DURATION} from './game-core.js';
import {CityMap, sortIsometricDrawables, MAP_WIDTH, MAP_HEIGHT, ENCOUNTER_ORDER} from './city-map.js';
import {WORLD_PX} from './ground-painter.js';

// Cảnh màn 1 kiểu nhập vai 2.5D vẽ tay: Manchester đêm mất điện, ánh sáng chủ yếu từ lửa và đèn dầu.
// Thứ tự vẽ: nền liền → đồ vật + nhân vật + NPC (sắp chiều sâu, lửa động gắn theo đồ vật) → khói
// → lớp tối (đục lỗ theo nguồn sáng) → quầng sáng ấm → tối dần ra mép → bụi tro → tên, thanh máu, hiệu ứng đòn.

const TILE = 224;
const SPRITES_URL = './assets/ronaldo-sprites.webp';
const POSE = {idle:0, walk:1, attack:2, guard:3, crouch:4, down:5};
const ZOOM = 0.8;          // khung nhìn rộng hơn bản cũ
const ACTOR = 1.24;        // nhân vật nhỏ lại so với bản đồ (cũ 1.38) → khoảng 0.7× trên màn hình
const LIGHT_RES = 4;       // lớp sáng vẽ ở 1/4 độ phân giải
const AMBIENT = [14, 16, 34, 0.13];
const FX = {
  hit:{color:'#ffb545',strength:1,label:'',target:'enemy',fire:true},
  charged:{color:'#fff18c',strength:1.9,label:'',target:'enemy',bolt:true,fire:true},
  perfect:{color:'#74e6ff',strength:2,label:'Đỡ hoàn hảo',bolt:true},
  block:{color:'#9bddee',strength:.8,label:''},
  dodge:{color:'#f4e5b6',strength:.75,label:'Né'},
  hurt:{color:'#ff623e',strength:1.15,label:''},
  kill:{color:'#ff8e3f',strength:2.1,label:'Hạ gục',target:'enemy',fire:true,flash:true},
  combo:{color:'#ffc857',strength:1.3,label:'Choáng',target:'enemy',fire:true},
  dash:{color:'#82ece3',strength:.85,label:''},
  pulse:{color:'#8ff0ff',strength:2.7,label:'',bolt:true,flash:true}
};

// Đường chạy của quân lính và dân thường (không đánh được), toạ độ ô.
const NPC_ROUTES = [
  // lính MU2026: tuần quanh trại quân, sân tập trung, quảng trường cổng, sân vận động
  {kind:'soldier', loop:true, pts:[[62.2,9.6],[76.6,9.6],[76.6,31.0],[62.2,31.0]]},
  {kind:'soldier', loop:true, pts:[[76.6,31.0],[62.2,31.0],[62.2,9.6],[76.6,9.6]]},
  {kind:'soldier', loop:true, pts:[[62.2,42.2],[76.6,42.2],[76.6,61.6],[62.2,61.6]]},
  {kind:'soldier', loop:false, pts:[[66.2,14.8],[66.2,26.4]]},
  {kind:'soldier', loop:false, pts:[[81.4,30.2],[89.2,30.2]]},
  {kind:'soldier', loop:false, pts:[[81.4,44.2],[89.2,44.2]]},
  {kind:'soldier', loop:false, pts:[[86.0,18.6],[86.0,24.4]]},
  {kind:'soldier', loop:false, pts:[[92.4,24.6],[100.4,24.6]]},
  {kind:'soldier', loop:false, pts:[[93.8,30.8],[93.8,43.2]]},
  {kind:'soldier', loop:false, pts:[[92.2,50.4],[100.2,50.4]]},
  {kind:'soldier', loop:false, pts:[[31.8,6.4],[57.6,6.4]]},
  {kind:'soldier', loop:false, pts:[[40.8,15.2],[51.0,15.2]]},
  {kind:'soldier', loop:false, pts:[[32.0,23.6],[32.0,27.6]]},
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
    this.smoke = [];
    this.embers = [];
    this.dust = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.city = new CityMap();
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.holeSprite = radialSprite(128,[[0,'rgba(0,0,0,1)'],[.35,'rgba(0,0,0,.82)'],[.7,'rgba(0,0,0,.32)'],[1,'rgba(0,0,0,0)']]);
    this.smokeSprite = radialSprite(64,[[0,'rgba(58,54,50,.55)'],[.5,'rgba(52,48,46,.3)'],[1,'rgba(40,38,38,0)']]);
    this.glowSprites = new Map();
    this.npcs = NPC_ROUTES.map((route,i) => ({
      ...route, length: routeLength(route.pts), d: (i*7.3) % routeLength(route.pts), dir: 1,
      speed: route.kind === 'soldier' ? 1.9 + (i%3)*0.25 : 2.8 + (i%4)*0.35, pause: 0, seed: i*1.7, fade: 1
    }));
    this.questKey = '';
    this.minimap = document.getElementById('minimap');
    this.miniClock = 0;
    this.ready = Promise.all([
      this.city.ready,
      loadImage(SPRITES_URL),
      Promise.all([loadImage('./assets/m1-npc.webp'), loadJson('./assets/m1-npc.json')]).catch(() => [null,null])
    ]).then(([,sprites,[npcSheet,npcMeta]]) => {
      this.sprites = sprites;
      this.npcSheet = npcSheet;
      this.npcMeta = npcMeta;
      // Palette swap once at load, as in classic sprite games.
      const enemy = document.createElement('canvas');
      enemy.width = sprites.width;
      enemy.height = sprites.height;
      const context = enemy.getContext('2d');
      context.filter = 'sepia(.95) saturate(2.8) hue-rotate(331deg) brightness(.79)';
      context.drawImage(sprites,0,0);
      this.enemySprites = enemy;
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

  reset() {
    this.effects.length = 0;
    this.swingSide = 'left';
    this.swingAge = 1;
    this.playerOffset = 0;
    this.previousTime = 0;
    this.city.setChoice(null);
  }

  event(event) {
    if (event.type === 'swing') {
      this.swingAge = 0;
      this.swingSide = event.hand;
      return;
    }
    if (event.type === 'chosen') {
      this.city.setChoice(event.choice);
      return;
    }
    const style = FX[event.charged?'charged':event.type];
    if (!style) return;
    this.effects.push({
      style,
      type:event.type,
      label:event.damage?'−'+event.damage:style.label,
      damage:!!event.damage,
      age:0,
      duration:event.type==='pulse'?.8:.7,
      seed:Math.random()*6.28
    });
  }

  positions(game) {
    const base=this.city.screen(this.city.player,this.width,this.height,this.unit);
    const dx=(1.00+(game.distance-2.5)*.77)*this.unit;
    return {
      player:{x:base.x+this.playerOffset*this.unit*.72,y:base.y+this.playerOffset*this.unit*.12},
      enemy:{x:base.x+dx,y:base.y-dx*.345}
    };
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

  // Ngọn lửa vẽ tay: vài lưỡi lửa hình giọt nước chồng cộng sáng, rung theo thời gian.
  paintFlame(x,y,size,t,seed,intensity=1,spread=1) {
    const {ctx} = this;
    if (size < 2) return;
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
  paintActor(at,pose,flipped,{alpha=1,dx=0,dy=0,lean=0,stretch=1,enemy=flipped}={}) {
    const {ctx,sprites,enemySprites,unit} = this;
    if (!sprites) return;
    const sheet=enemy?enemySprites:sprites;
    const cell=POSE[pose];
    const size=unit*ACTOR;
    ctx.save();
    ctx.translate(at.x,at.y);
    ctx.save();
    // Unified NW -> SE directional ground shadow matching map props.
    ctx.translate(dx*.8+unit*.16,unit*.04);
    ctx.scale(1,.36);
    const radius=size*(pose==='down'?.36:.27);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,radius);
    shadow.addColorStop(0,'rgba(10,8,6,.7)');
    shadow.addColorStop(.5,'rgba(10,8,6,.38)');
    shadow.addColorStop(1,'rgba(10,8,6,0)');
    ctx.globalAlpha=alpha;
    ctx.fillStyle=shadow;
    ctx.fillRect(-radius,-radius,radius*2,radius*2);
    ctx.restore();
    ctx.globalAlpha=alpha;
    ctx.translate(dx,dy);
    ctx.rotate(lean);
    ctx.scale(flipped?-1:1,stretch);
    ctx.drawImage(sheet,cell%3*TILE,Math.floor(cell/3)*TILE,TILE,TILE,
      -size*.5,-size*.925,size,size);
    ctx.restore();
  }

  // Tên + thanh máu trên đầu kiểu nhập vai: chữ viền tối, thanh có khung và vạch chia.
  paintName(at,title,health,color,raised,{small=false,bar=true}={}) {
    const {ctx,unit} = this;
    const y=at.y-unit*ACTOR*(raised?1.0:.92);
    const w=Math.max(small?30:44,unit*(small?.46:.7));
    const fs=Math.round(Math.max(small?9:11,Math.min(small?12:15,unit*(small?.11:.15))));
    ctx.save();
    if (bar) {
      const h=small?3:5, bx=at.x-w/2, by=y+4;
      ctx.fillStyle='rgba(18,12,8,.85)';
      ctx.fillRect(bx-1.5,by-1.5,w+3,h+3);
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
    }
    ctx.font=`700 ${fs}px Georgia, serif`;
    ctx.textAlign='center';
    ctx.lineJoin='round';
    ctx.strokeStyle='#1c120b';
    ctx.lineWidth=small?2.5:3.5;
    ctx.strokeText(title,at.x,y);
    ctx.fillStyle=color;
    ctx.fillText(title,at.x,y);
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
    // Sóng xung kích sáng: vòng trắng lõi + vòng màu ngoài, cộng sáng
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    if (style.flash && p<.25) {
      ctx.globalAlpha=(1-p/.25)*.55;
      const fr=strength*(.6+p*2);
      ctx.drawImage(this.glowSprite([255,240,200]),x-fr,center-fr,fr*2,fr*2);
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
    const textY=y-unit*ACTOR*((effect.damage?1.05:1.55)+.6*p)-Math.sin(p*Math.PI)*unit*.15;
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

  // ---------- Binh gác ở chốt (đứng chờ; vào trận thì lên từng tên) ----------
  guardDrawables(game) {
    if (!this.enemySprites) return [];
    const out=[], {unit,width,height}=this, run=this.run;
    const active=this.city.activeEncounter();
    for (const id of ENCOUNTER_ORDER) {
      if (this.city.isCleared(id)) continue;
      const guards=this.city.encounters[id].guards;
      let count=guards.length;
      if (id===active&&run?.fighting) count=Math.max(0,guards.length-game.kills-(game.phase==='won'?0:1));
      for (let i=guards.length-count;i<guards.length;i++) {
        const [x,y]=guards[i];
        const s=this.city.screen({x,y},width,height,unit);
        if (s.x<-80||s.x>width+80||s.y<-40||s.y>height+160) continue;
        const r=.22, bob=Math.sin(this.age*2.2+i*1.7)*unit*.012;
        out.push({id:`__guard-${id}-${i}`, guard:true, at:s, minX:x-r,maxX:x+r,minY:y-r,maxY:y+r, sortY:s.y,
          draw:()=>this.paintActor(s,i%2&&!this.reduced&&Math.sin(this.age*1.3+i)>.6?'guard':'idle',true,{dy:bob})});
      }
    }
    return out;
  }

  // ---------- Khói, tàn lửa, bụi tro ----------
  newDust(anywhere) {
    return {x:Math.random()*(this.width||1000),y:anywhere?Math.random()*(this.height||700):-5,
      vx:-6-Math.random()*10,vy:6+Math.random()*10,size:.8+Math.random()*1.6,a:.12+Math.random()*.2,seed:Math.random()*6};
  }

  updateParticles(dt,fires) {
    const scale=this.unit/132;
    if (!this.reduced) {
      for (const f of fires) {
        if (Math.random()<dt*(f.size>30*scale?3.2:1.8)) this.smoke.push({wx:f.wx,wy:f.wy,ox:f.ox,oy:f.oy-f.size/scale*.6,
          vx:-6-Math.random()*8,vy:-22-Math.random()*10,age:0,life:3.2+Math.random()*1.6,size:f.size/scale*(.5+Math.random()*.3),seed:Math.random()*6});
        if (Math.random()<dt*2.6) this.embers.push({wx:f.wx,wy:f.wy,ox:f.ox+(Math.random()-.5)*f.size/scale*.4,oy:f.oy-f.size/scale*.4,
          vx:(Math.random()-.5)*20,vy:-40-Math.random()*40,age:0,life:.9+Math.random()*.8,seed:Math.random()*6});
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
    if (this.smoke.length>220) this.smoke.splice(0,this.smoke.length-220);
    if (this.embers.length>160) this.embers.splice(0,this.embers.length-160);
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
      const k=p.age/p.life;
      ctx.globalAlpha=(1-k)*(.6+.4*Math.sin(p.age*30+p.seed));
      ctx.fillStyle=k<.4?'#ffd58a':'#ff7a2a';
      ctx.fillRect(base.x+p.ox*scale,base.y+p.oy*scale,2,2);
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
    lc.globalCompositeOperation='destination-out';
    for (const l of lights) {
      lc.globalAlpha=Math.min(1,l.power);
      const rx=l.r, ry=l.r*.72;
      lc.drawImage(this.holeSprite,(l.x-rx)*s,(l.y-ry-l.r*.18)*s,rx*2*s,ry*2*s);
    }
    lc.globalAlpha=1;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(L,0,0,L.width*LIGHT_RES,L.height*LIGHT_RES);
    // quầng ấm: trên mặt đất quanh chân nguồn sáng và quanh ngọn lửa
    ctx.globalCompositeOperation='screen';
    for (const l of lights) {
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

  // ---------- Bản đồ nhỏ & nhiệm vụ ----------
  paintMinimap(game,enemyWorld) {
    const c=this.minimap;
    if (!c||!this.city.groundCanvas) return;
    const W=c.clientWidth||200, H=c.clientHeight||100;
    const dpr=Math.min(devicePixelRatio,2);
    if (c.width!==Math.round(W*dpr)) { c.width=Math.round(W*dpr); c.height=Math.round(H*dpr); this.miniBg=null; }
    const span=(MAP_WIDTH+MAP_HEIGHT)*48;
    const k=Math.min(c.width/span,c.height/((MAP_WIDTH+MAP_HEIGHT)*24));
    const ox=(c.width-span*k)/2+MAP_HEIGHT*48*k, oy=(c.height-(MAP_WIDTH+MAP_HEIGHT)*24*k)/2;
    const P=(x,y)=>({x:ox+(x-y)*48*k,y:oy+(x+y)*24*k});
    if (!this.miniBg) {
      const bg=document.createElement('canvas'); bg.width=c.width; bg.height=c.height;
      const g=bg.getContext('2d');
      g.save();
      const q=k/WORLD_PX;
      g.setTransform(48*q,24*q,-48*q,24*q,ox,oy);
      g.drawImage(this.city.groundCanvas,0,0);
      g.restore();
      g.fillStyle='rgba(8,10,20,.35)'; g.fillRect(0,0,bg.width,bg.height);
      for (const p of this.city.props) {
        if (!['building','wall','gate','story'].includes(p.kind)) continue;
        const a=P(p.minX,p.minY), b=P(p.maxX,p.minY), cc=P(p.maxX,p.maxY), d=P(p.minX,p.maxY);
        g.beginPath(); g.moveTo(a.x,a.y); g.lineTo(b.x,b.y); g.lineTo(cc.x,cc.y); g.lineTo(d.x,d.y); g.closePath();
        g.fillStyle=p.kind==='building'?'#6b3a2a':p.kind==='story'?'#4a6a5a':'#8a5a3a'; g.fill();
      }
      this.miniBg=bg;
    }
    const g=c.getContext('2d');
    g.setTransform(1,0,0,1,0,0);
    g.drawImage(this.miniBg,0,0);
    const dot=(x,y,r,color)=>{const p=P(x,y); g.beginPath(); g.arc(p.x,p.y,r*dpr,0,Math.PI*2); g.fillStyle=color; g.fill();};
    for (const n of this.npcs) { const at=routePoint(n.pts,n.d); dot(at.x,at.y,1.1,n.kind==='soldier'?'#e0573f':'#d8d0b8'); }
    const blink=.5+.5*Math.sin(this.age*4);
    const active=this.city.activeEncounter();
    for (const id of ENCOUNTER_ORDER) {
      const enc=this.city.encounters[id];
      if (this.city.isCleared(id)) { dot(enc.zone.x,enc.zone.y,2,'#7fe0a8'); continue; }
      for (const [x,y] of enc.guards) dot(x,y,1.5,'#ff5a3c');
      if (id===active) dot(enc.zone.x,enc.zone.y,3.2,`rgba(255,215,120,${.4+blink*.5})`);
    }
    if (enemyWorld) dot(enemyWorld.x,enemyWorld.y,2.4,'#ff5a3c');
    const pl=this.city.player;
    dot(pl.x,pl.y,3,'#0d1a12');
    dot(pl.x,pl.y,2.2,'#9ff7c4');
    // khung tầm nhìn
    const vw=this.width/(this.unit/132)/2, vh=this.height/(this.unit/132)/2;
    const cam=this.city.camera;
    g.strokeStyle='rgba(255,236,190,.55)'; g.lineWidth=dpr;
    g.strokeRect(ox+(cam.x-vw)*k,oy+(cam.y-vh*1.14)*k,vw*2*k,vh*2*k);
  }

  updateQuest(game) {
    if (typeof document==='undefined') return;
    const el=document.getElementById('questList');
    if (!el||!this.run) return;
    const run=this.run, city=this.city, roam=city.freeRoam, pl=city.player;
    const active=city.activeEncounter();
    const items=run.encounters.map(enc=>{
      const done=city.isCleared(enc.id), isActive=enc.id===active;
      const k=done?enc.enemies:isActive&&run.fighting?Math.min(game.kills,enc.enemies):0;
      let text=`${enc.label} (${k}/${enc.enemies})`;
      if (isActive&&roam) {
        const z=city.encounters[enc.id].zone;
        text=`Tới ${enc.short} · còn ${Math.round(Math.hypot(z.x-pl.x,z.y-pl.y))} ô · ${enc.enemies} địch`;
      }
      return [done?'done':isActive?'active':'todo',text];
    });
    const choiceText=game.choice==='engineers'?'Đã hạ cầu hàng, đón đội kỹ sư':game.choice==='civilians'?'Đã mở đường hầm cho đoàn dân':'Ở cổng: chọn hạ cầu hàng hay mở đường hầm';
    items.push([game.choice?'done':game.phase==='choice'?'active':'todo',choiceText]);
    items.push([run.finished?'active':'todo','Tiến vào thành phố, tới trạm năng lượng']);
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

  render(game,dt) {
    if (!this.width || !this.height) return;
    const {ctx,dpr,unit,width,height} = this;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const roam=this.city.freeRoam;
    const effectDt=!roam&&game.phase==='paused'?0:dt;
    const clockTime = this.reduced ? 0 : this.age;
    this.city.follow(dt);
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
    const r=0.22, size=unit*ACTOR;
    let player, enemy=null, enemyWorld=null, playing=false, guarded=false, wind=false, enemyDead=true;

    if (roam) {
      player=this.city.screen(this.city.player,width,height,unit);
      this.playerPose=this.city.walking&&Math.floor(this.city.walkClock*8)%2?'walk':'idle';
      const at=player;
      objects.push({
        id:'__player',
        minX:this.city.player.x-r,maxX:this.city.player.x+r,
        minY:this.city.player.y-r,maxY:this.city.player.y+r,
        sortY:at.y,
        screenBox:{l:at.x-size*.5,r:at.x+size*.5,t:at.y-size*.925,b:at.y+size*.1},
        draw:()=>this.paintActor(at,this.playerPose,this.city.facingLeft,{enemy:false})
      });
    } else {
      if (game.time<this.previousTime) this.reset();
      this.previousTime=game.time;
      playing=game.phase==='playing';
      this.swingAge+=effectDt;
      const dashTime=game.dashUntil-game.time;
      const dash=dashTime>0?Math.sin((1-Math.min(1,dashTime/DASH_DURATION))*Math.PI):0;
      this.playerOffset=dash*(game.dashDirection==='left'?-1:1)*(this.reduced?.67:1.45);
      ({player,enemy} = this.positions(game));
      const attack=this.swingAge<.32;
      guarded=game.guard&&playing;
      const duck=game.crouch&&playing;
      this.playerPose=game.phase==='lost'?'down':duck?'crouch':guarded?'guard':
        attack?(this.swingAge<.045?'guard':'attack'):dash>.05?'walk':'idle';
      enemyDead=game.enemyState==='dead';
      const staggered=game.time<game.staggerUntil;
      wind=game.enemyState==='windup'&&!staggered;
      const recoil=game.enemyState==='recover'&&game.enemyClock<.29&&!staggered;
      const walk=game.enemyState==='approach'&&playing;
      this.enemyPose=enemyDead?'down':wind?'guard':recoil?'attack':walk&&Math.floor(game.enemyClock*8)%2?'walk':'idle';
      const pWorld = {x: this.city.player.x + this.playerOffset * 0.45, y: this.city.player.y - this.playerOffset * 0.35};
      enemyWorld = {x: this.city.player.x + 1.15 + (game.distance - 2.5) * 0.55, y: this.city.player.y - 0.55 - (game.distance - 2.5) * 0.42};
      const eWorld=enemyWorld;
      const p=player, e=enemy;
      if(dash>.1&&!this.reduced) {
        objects.push({
          id:'__ghost',
          minX:pWorld.x-r,maxX:pWorld.x+r,minY:pWorld.y-r,maxY:pWorld.y+r,
          sortY:p.y-.1,
          draw:()=>this.paintActor({x:p.x-this.playerOffset*unit*.28,y:p.y},'walk',false,{alpha:.25})
        });
      }
      if(!enemyDead||game.enemyClock<.91) {
        const bob=walk&&!this.reduced?-Math.abs(Math.sin(game.enemyClock*12))*unit*.055:0;
        const opacity=enemyDead&&game.phase==='playing'?Math.min(1,(.91-game.enemyClock)*3):1;
        objects.push({
          id:'__enemy',
          minX:eWorld.x-r,maxX:eWorld.x+r,minY:eWorld.y-r,maxY:eWorld.y+r,
          sortY:e.y,
          screenBox:{l:e.x-size*.5,r:e.x+size*.5,t:e.y-size*.925,b:e.y+size*.1},
          draw:()=>this.paintActor(e,this.enemyPose,true,{alpha:opacity,dy:bob,lean:staggered?-.12:0})
        });
      }
      const lunge=attack?Math.sin(this.swingAge/.32*Math.PI):0;
      objects.push({
        id:'__player',
        minX:pWorld.x-r,maxX:pWorld.x+r,minY:pWorld.y-r,maxY:pWorld.y+r,
        sortY:p.y,
        screenBox:{l:p.x-size*.5,r:p.x+size*.5,t:p.y-size*.925,b:p.y+size*.1},
        draw:()=>this.paintActor(p,this.playerPose,false,{
          dx:lunge*unit*.19,dy:lunge*unit*(this.swingSide==='left'?-.09:-.03),
          lean:this.swingSide==='left'?lunge*.065:lunge*.13,
          stretch:!this.reduced&&this.playerPose==='idle'?1+Math.sin(this.age*4)*.014:1
        })
      });
    }

    // vòng chân dưới nhân vật (trước khi sắp chiều sâu, nằm trên mặt đất)
    this.ring(player.x,player.y,unit*.26,'#a6e1bd',.55);
    if(wind) this.ring(enemy.x,enemy.y,unit*(.27+game.enemyClock*.18),'#fca44f',.53+game.enemyClock*.26,1.4);
    if(roam) this.city.paintMarker(ctx,width,height,unit,clockTime);
    for(const item of sortIsometricDrawables(objects)) item.draw();
    this.paintSmoke();

    const lights=this.city.lights(width,height,unit,clockTime);
    lights.push({x:player.x,y:player.y,sx:player.x,sy:player.y,r:unit*2.6,power:.75,color:[170,200,255],hero:true});
    if (enemy&&!enemyDead) lights.push({x:enemy.x,y:enemy.y,sx:enemy.x,sy:enemy.y,r:unit*1.4,power:.5,color:[255,120,80],hero:true});
    for (const ef of this.effects) {
      const at=ef.style.target==='enemy'&&enemy?enemy:player;
      const k=1-ef.age/ef.duration;
      lights.push({x:at.x,y:at.y,sx:at.x,sy:at.y-unit*.5,r:unit*ef.style.strength*1.6,power:k,color:[255,200,140],fire:true});
    }
    this.paintLighting(lights,clockTime);
    this.paintEmbers();

    if(guarded) this.ring(player.x,player.y-unit*.45,unit*.38,'#7befff',.7,1.4);
    for (const n of npcs) {
      if (n.npc.kind!=='soldier') continue;
      const d=Math.hypot(n.at.x-player.x,n.at.y-player.y);
      if (d<unit*4.2) this.paintName({x:n.at.x,y:n.at.y+unit*ACTOR*.22},'Lính MU2026',1,'#e9866a',false,{small:true,bar:false});
    }
    for (const g of guards) {
      const d=Math.hypot(g.at.x-player.x,g.at.y-player.y);
      if (d<unit*5.5) this.paintName(g.at,'Binh xung kích',1,'#ffab72',false,{small:true,bar:true});
    }
    if (roam) this.paintName(player,'Ronaldo',1,'#b7f3cb',false);
    else if(playing) {
      this.paintName(player,'Ronaldo',game.hp/100,'#9ff0b8',guarded);
      if(!enemyDead) this.paintName(enemy,'Binh xung kích',game.enemyHp/40,'#ffab72',wind);
    }
    for (let index=this.effects.length-1;index>=0;index--) {
      const effect=this.effects[index];
      effect.age+=effectDt;
      if(effect.age>=effect.duration) this.effects.splice(index,1);
      else this.paintEffect(effect,effect.style.target==='enemy'&&enemy?enemy:player);
    }
    this.miniClock-=dt;
    if (this.miniClock<=0) {
      this.miniClock=.12;
      this.paintMinimap(game,!roam&&!enemyDead?enemyWorld:null);
      this.updateQuest(game);
    }
  }
}
