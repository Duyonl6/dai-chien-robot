import {prepare} from './sprite-player.js';
import {DASH_DURATION} from './game-core.js';

export const HERO='ronaldo', TROOP='mu2026', BOSS='tuong-gac-cong';
export const gloveSheet=id=>!id||id==='tieu-chuan'?'base':'gang-'+id;
const root=new URL('./assets/robot-2046/',import.meta.url);
let pending;
export function characters(){
  return pending??=fetch(new URL('characters.json',root)).then(async response=>{
    if(!response.ok)throw Error('Thiếu danh mục robot');
    const list=await response.json();
    return Object.fromEntries(list.map(c=>[c.id,prepare(c,new URL(c.id+'/',root))]));
  });
}

// Chỉ nạp bảng dùng trong Màn 1. Chân dung và các bảng của Màn 3 nạp khi mở hồ sơ.
export async function stageArt(){
  const actors=await characters();
  const stage={};
  await Promise.all([HERO,TROOP,BOSS,'an'].map(async id=>{
    const actor=actors[id];
    if(!actor)return;
    const needed=actor.meta.sheets.filter(s=>s.key!=='portraits'&&!s.key.startsWith('gang-'));
    await Promise.all(needed.map(s=>actor.load(s.key).catch(()=>{
      console.warn('Không tải được bảng nhân vật',id,s.key);
    })));
    if(actor.image('base'))stage[id]=actor;
  }));
  return stage;
}

export function heroFrame(actor,glove,pose,{walk=0,moving=false,sneak=false,route=false,
  dash=0,attack=1,power=false,pulse=1,charge=false,parry=false,hurt=false,rescue=2}={}){
  // Bốn găng nâng cấp dùng đúng sáu ô riêng, kể cả khi đỡ, lướt và ngã.
  const sheet=gloveSheet(glove);
  if(sheet!=='base'){
    if(pose!=='down'){
      if(dash>0)pose='walk';
      else if(pulse<.4)pose=pulse<.1?'guard':'attack';
      else if(charge||parry)pose='guard';
      else if(moving&&!sneak&&(pose==='idle'||pose==='walk'))pose=Math.floor(walk*8)%2?'walk':'idle';
    }
    return actor.info(sheet,pose);
  }
  if(pose==='down')return actor.info('base','down');
  if(dash>0)return actor.info('rmotion',dash<DASH_DURATION*.23?'brake':'dash');
  if(pulse<.46)return actor.sample('pulse',pulse*2300);
  if(parry)return actor.info('rskill','parry');
  if((pose==='guard'&&attack>=.32)||(pose==='crouch'&&(!moving||!sneak)))return actor.info('base',pose);
  if(charge)return actor.info('rskill','charge');
  if(attack<.32)return power?actor.sample('power',1000+attack*1380):actor.sample('punch',280+attack*1000);
  if(hurt)return actor.info('rskill','hit');
  if(moving&&pose!=='attack')return actor.sample(sneak?'sneak':route?'run':'walk',walk*1000);
  if(rescue<1.32)return actor.sample('rescue',rescue*1000);
  return actor.info('base',pose);
}

export function foeFrame(actors,view,game,hit=false,lastColor){
  const {e,pose,dead,wind,moving,staggered}=view;
  const t=e.clock, color=e.seq?.[e.seqIndex]??lastColor;
  if(e.def.boss){
    const a=actors[BOSS],action=k=>a.info('gact',k),phase=k=>a.info('gphase',k);
    if(dead)return t<.35?phase('kneel'):a.info('base','down');
    if(game.phase==='intro'){
      const elapsed=6-game.introLeft;
      if(elapsed<1.8)return action(elapsed<.9?'leap':elapsed<1.17?'land':elapsed<1.44?'rise':'order');
    }
    if(e.state==='kneel')return phase('kneel');
    if(e.mode==='bridge')return wind||e.state==='firing'?a.info('base','fire'):action('order');
    if(game.time<e.overheatUntil)return phase('overheat');
    if(wind){
      if(color==='blue')return action('coil');
      if(color==='red')return action(t<e.windup*.34?'backswing':'overhead');
      return action('backswing');
    }
    if(e.state==='recover'&&t<.38&&lastColor){
      return color==='red'?action(t<.15?'strike':'grounded'):action(t<.17?'sweep':'follow');
    }
    if(e.bossPhase===3)return phase('rage');
    if(e.plates>0)return phase('armor'+e.plates);
    return phase(hit?'hit':'exposed');
  }
  if(!['chuan','xung-kich'].includes(e.type))return null;
  const a=actors[TROOP],act=k=>a.info('tact',k);
  if(dead)return t<.13?act('flinch'):t<.3?act('launch'):t<.5?act('crash'):a.info('base','down');
  if(hit||staggered)return act('flinch');
  if(wind)return act('windup');
  if(pose==='attack')return act(t<.13?'hook':'follow');
  if(moving)return a.sample('walk',game.time*1000);
  return a.info('base',pose);
}

export function trainingFrame(actor,kind,t,pose){
  if(kind==='power')return actor.sample('power',760+t*690);
  if(kind==='pulse')return actor.sample('pulse',t*1050);
  if(kind==='dash')return actor.sample('dash',t*550);
  if(kind==='move')return actor.sample('walk',t*620);
  if(kind==='punch')return actor.sample('punch',230+t*410);
  return actor.info('base',pose);
}
