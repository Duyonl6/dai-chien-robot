import {DASH_DURATION} from './game-core.js';
import {CityMap, sortIsometricDrawables} from './city-map.js';

const TILE = 224;
const SPRITES_URL = './assets/ronaldo-sprites.webp';
const POSE = {idle:0, walk:1, attack:2, guard:3, crouch:4, down:5};
const FX = {
  hit:{color:'#ffb545',strength:1,label:'',target:'enemy'},
  charged:{color:'#fff18c',strength:1.9,label:'',target:'enemy'},
  perfect:{color:'#74e6ff',strength:2,label:'Đỡ hoàn hảo'},
  block:{color:'#9bddee',strength:.8,label:''},
  dodge:{color:'#f4e5b6',strength:.75,label:'Né'},
  hurt:{color:'#ff623e',strength:1.15,label:''},
  kill:{color:'#ff8e3f',strength:2.1,label:'Hạ gục',target:'enemy'},
  combo:{color:'#ffc857',strength:1.3,label:'Choáng',target:'enemy'},
  dash:{color:'#82ece3',strength:.85,label:''},
  pulse:{color:'#8ff0ff',strength:2.7,label:''}
};

function loadImage(url) {
  const image = new Image();
  image.src = new URL(url,import.meta.url).href;
  return image.decode().then(() => image);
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
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.city = new CityMap();
    this.ready = Promise.all([this.city.ready,loadImage(SPRITES_URL)])
      .then(([,sprites]) => {
        this.sprites = sprites;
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
    this.unit = Math.min(width/9.8,height/7.5);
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
      age:0,
      duration:event.type==='pulse'?.73:.60,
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

  ring(x,y,rx,color,opacity=1) {
    this.ctx.save();
    this.ctx.globalAlpha = opacity;
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = Math.max(1.1,this.unit*.016);
    this.ctx.beginPath();
    this.ctx.ellipse(x,y,rx,rx*.43,0,0,Math.PI*2);
    this.ctx.stroke();
    this.ctx.restore();
  }

  paintActor(at,pose,flipped,{alpha=1,dx=0,dy=0,lean=0,stretch=1}={}) {
    const {ctx,sprites,enemySprites,unit} = this;
    if (!sprites) return;
    const sheet=flipped?enemySprites:sprites;
    const cell=POSE[pose];
    const size=unit*1.38;
    ctx.save();
    ctx.translate(at.x,at.y);
    ctx.save();
    // Unified NW -> SE directional ground shadow matching map props.
    ctx.translate(dx*.8+unit*.16,unit*.04);
    ctx.scale(1,.36);
    const radius=size*(pose==='down'?.36:.27);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,radius);
    shadow.addColorStop(0,'rgba(14,12,10,.64)');
    shadow.addColorStop(.5,'rgba(14,12,10,.34)');
    shadow.addColorStop(1,'rgba(14,12,10,0)');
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

  paintName(at,title,health,color,raised) {
    const {ctx,unit} = this;
    const y=at.y-unit*(raised?1.38:1.25);
    const w=Math.max(39,unit*.63);
    ctx.save();
    ctx.fillStyle='#251814';
    ctx.fillRect(at.x-w/2,y+4,w,4);
    ctx.fillStyle=color;
    ctx.fillRect(at.x-w/2,y+4,w*Math.max(0,health),3);
    ctx.font='700 '+Math.max(10,Math.min(15,unit*.136))+'px Georgia, serif';
    ctx.textAlign='center';
    ctx.lineJoin='round';
    ctx.strokeStyle='#21170f';
    ctx.lineWidth=3;
    ctx.strokeText(title,at.x,y);
    ctx.fillStyle=color;
    ctx.fillText(title,at.x,y);
    ctx.restore();
  }

  paintEffect(effect,at) {
    const {ctx,unit} = this;
    const {style,type,age,duration,seed,label} = effect;
    const p=age/duration;
    const x=at.x;
    const y=at.y;
    const strength=style.strength*unit;
    this.ring(x,y,(.22+p*.73)*strength,style.color,(1-p)*.83);
    if (type==='pulse') this.ring(x,y,(.09+p*.64)*strength,'#e1fbff',(1-p)*.7);
    const sparkCount=this.reduced?4:style.strength>1.5?19:11;
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.lineCap='round';
    ctx.strokeStyle=style.color;
    ctx.shadowColor=style.color;
    ctx.shadowBlur=this.reduced?0:9;
    ctx.globalAlpha=(1-p)**1.4;
    for(let i=0;i<sparkCount;i++) {
      const angle=seed+i*2.4;
      const r=(.08+p*.51)*strength*(.7+.1*(i%5));
      const sx=Math.cos(angle)*r;
      const sy=Math.sin(angle)*r*.78;
      const center=y-unit*.56;
      ctx.lineWidth=i%4===0?2.25:1.25;
      ctx.beginPath();
      ctx.moveTo(x+sx,center+sy);
      ctx.lineTo(x+sx*.66,center+sy*.66-3);
      ctx.stroke();
    }
    if (style.strength>1.5&&!this.reduced) {
      for (let bolt=0;bolt<5;bolt++) {
        const angle=seed+bolt*Math.PI*2/5+p;
        ctx.beginPath();
        ctx.moveTo(x,y-unit*.55);
        for (let step=1;step<=7;step++) {
          const r=(.08+p*.6)*strength*step/7;
          const zig=Math.sin(seed+step*14+bolt)*unit*.095;
          ctx.lineTo(x+Math.cos(angle)*r+zig,y-unit*.55+Math.sin(angle)*r*.65-zig);
        }
        ctx.lineWidth=2.3;
        ctx.stroke();
      }
    }
    ctx.restore();
    if (!label) return;
    ctx.save();
    ctx.globalAlpha=1-Math.max(0,(p-.46)/.54);
    ctx.font='bold '+Math.round(Math.max(14,unit*(style.strength>1.5?.23:.18)))+'px Georgia, serif';
    ctx.textAlign='center';
    ctx.lineJoin='round';
    ctx.lineWidth=4;
    ctx.strokeStyle='#24160e';
    ctx.fillStyle=style.color;
    const textY=y-unit*(1.52+.72*p);
    const textX=type==='perfect'?x-unit*.34:x;
    ctx.strokeText(label,textX,textY);
    ctx.fillText(label,textX,textY);
    ctx.restore();
  }

  render(game,dt) {
    if (!this.width || !this.height) return;
    const {ctx,dpr,unit} = this;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const clockTime = this.reduced ? 0 : this.age;
    this.city.follow(dt);
    this.city.paintGround(ctx,this.width,this.height,unit,clockTime);
    if (!this.sprites) return;
    const objects=this.city.drawables(ctx,this.width,this.height,unit,clockTime);
    if (this.city.freeRoam) {
      this.frames++;
      const at=this.city.screen(this.city.player,this.width,this.height,unit);
      this.city.paintMarker(ctx,this.width,this.height,unit,clockTime);
      this.age+=dt;
      this.playerPose=this.city.walking&&Math.floor(this.city.walkClock*8)%2?'walk':'idle';
      const r=0.22, size=unit*1.38;
      objects.push({
        id:'__player',
        minX:this.city.player.x-r,maxX:this.city.player.x+r,
        minY:this.city.player.y-r,maxY:this.city.player.y+r,
        sortY:at.y,
        screenBox:{l:at.x-size*.5,r:at.x+size*.5,t:at.y-size*.925,b:at.y+size*.1},
        draw:()=>this.paintActor(at,this.playerPose,this.city.facingLeft)
      });
      for(const item of sortIsometricDrawables(objects)) item.draw();
      this.paintName(at,'Ronaldo',1,'#b7f3cb',false);
      return;
    }
    this.frames++;
    if (game.time<this.previousTime) this.reset();
    this.previousTime=game.time;
    const playing=game.phase==='playing';
    const effectDt=game.phase==='paused'?0:dt;
    this.age+=effectDt;
    this.swingAge+=effectDt;
    const dashTime=game.dashUntil-game.time;
    const dash=dashTime>0?Math.sin((1-Math.min(1,dashTime/DASH_DURATION))*Math.PI):0;
    this.playerOffset=dash*(game.dashDirection==='left'?-1:1)*(this.reduced?.67:1.45);
    const {player,enemy} = this.positions(game);
    const attack=this.swingAge<.32;
    const guarded=game.guard&&playing;
    const duck=game.crouch&&playing;
    this.playerPose=game.phase==='lost'?'down':duck?'crouch':guarded?'guard':
      attack?(this.swingAge<.045?'guard':'attack'):dash>.05?'walk':'idle';
    const enemyDead=game.enemyState==='dead';
    const staggered=game.time<game.staggerUntil;
    const wind=game.enemyState==='windup'&&!staggered;
    const recoil=game.enemyState==='recover'&&game.enemyClock<.29&&!staggered;
    const walk=game.enemyState==='approach'&&playing;
    this.enemyPose=enemyDead?'down':wind?'guard':recoil?'attack':walk&&Math.floor(game.enemyClock*8)%2?'walk':'idle';

    this.ring(player.x,player.y,unit*.28,'#a6e1bd',.62);
    if(wind) this.ring(enemy.x,enemy.y,unit*(.29+game.enemyClock*.19),'#fca44f',.53+game.enemyClock*.26);
    if(guarded) this.ring(player.x,player.y-unit*.52,unit*.40,'#7befff',.66);
    const pWorld = {x: this.city.player.x + this.playerOffset * 0.45, y: this.city.player.y - this.playerOffset * 0.35};
    const eWorld = {x: this.city.player.x + 1.15 + (game.distance - 2.5) * 0.55, y: this.city.player.y - 0.55 - (game.distance - 2.5) * 0.42};
    const r = 0.22, size = unit * 1.38;
    if(dash>.1&&!this.reduced) {
      objects.push({
        id:'__ghost',
        minX:pWorld.x-r,maxX:pWorld.x+r,minY:pWorld.y-r,maxY:pWorld.y+r,
        sortY:player.y-.1,
        draw:()=>this.paintActor({
          x:player.x-this.playerOffset*unit*.28,y:player.y
        },'walk',false,{alpha:.25})
      });
    }
    if(!enemyDead||game.enemyClock<.91) {
      const bob=walk&&!this.reduced?-Math.abs(Math.sin(game.enemyClock*12))*unit*.055:0;
      const opacity=enemyDead&&game.phase==='playing'?Math.min(1,(.91-game.enemyClock)*3):1;
      objects.push({
        id:'__enemy',
        minX:eWorld.x-r,maxX:eWorld.x+r,minY:eWorld.y-r,maxY:eWorld.y+r,
        sortY:enemy.y,
        screenBox:{l:enemy.x-size*.5,r:enemy.x+size*.5,t:enemy.y-size*.925,b:enemy.y+size*.1},
        draw:()=>this.paintActor(enemy,this.enemyPose,true,{
          alpha:opacity,dy:bob,lean:staggered?-.12:0
        })
      });
    }
    const lunge=attack?Math.sin(this.swingAge/.32*Math.PI):0;
    objects.push({
      id:'__player',
      minX:pWorld.x-r,maxX:pWorld.x+r,minY:pWorld.y-r,maxY:pWorld.y+r,
      sortY:player.y,
      screenBox:{l:player.x-size*.5,r:player.x+size*.5,t:player.y-size*.925,b:player.y+size*.1},
      draw:()=>this.paintActor(player,this.playerPose,false,{
        dx:lunge*unit*.19,dy:lunge*unit*(this.swingSide==='left'?-.09:-.03),
        lean:this.swingSide==='left'?lunge*.065:lunge*.13,
        stretch:!this.reduced&&this.playerPose==='idle'?1+Math.sin(this.age*4)*.014:1
      })
    });
    for(const item of sortIsometricDrawables(objects)) item.draw();
    if(playing) {
      this.paintName(player,'Ronaldo',game.hp/100,'#b7f3cb',guarded);
      if(!enemyDead) this.paintName(enemy,'Binh xung kích',game.enemyHp/40,'#ffc18c',wind);
    }

    for (let index=this.effects.length-1;index>=0;index--) {
      const effect=this.effects[index];
      effect.age+=effectDt;
      if(effect.age>=effect.duration) this.effects.splice(index,1);
      else this.paintEffect(effect,effect.style.target==='enemy'?enemy:player);
    }
  }
}
