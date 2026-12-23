import {characters} from './characters.js';

const intros={
  ronaldo:['Hộ vệ số 07','Manchester mất điện. Ronaldo giữ lời thề cũ, giữ cổng mở cho những người còn ở ngoài thành phố.','power'],
  an:['Trợ lý hệ thống thành phố','Qua bộ đàm, AN dẫn đường cho Ronaldo và điều phối các trạm tiếp tế.','speak'],
  mu2026:['Quân đoàn MU2026','Từng là robot cứu hộ, giờ đội xung kích nhận lệnh phong tỏa mọi ngả đường về thành phố.','attack'],
  'tuong-gac-cong':['Màn 1 · Cổng thành phố','Bốn tấm giáp che kín thân máy. Khi tấm cuối vỡ, Tướng Gác Cổng quỵ xuống trước khi gọi viện binh.','smash'],
  'ke-pha-thanh':['Màn 3 · Quảng trường trung tâm','Kẻ Phá Thành canh giữ thiết bị gây nhiễu. Sau mỗi đòn, lõi năng lượng mở ra trong khoảnh khắc.','phase']
};

function paint(canvas,actor,f){
  if(canvas.dataset.frame===actor.meta.id+'/'+f.sheet+'/'+f.pose)return;
  const ctx=canvas.getContext('2d'),size=canvas.width;
  ctx.clearRect(0,0,size,size);
  actor.draw(ctx,f,size*.5,size*f.anchor.y,size,false);
  canvas.dataset.frame=actor.meta.id+'/'+f.sheet+'/'+f.pose;
}

export function radio(actors,screen,message,ms,reduced){
  const a=actors?.an;
  if(!a)return;
  const feedback=document.getElementById('feedback');
  const inline=screen==='game'&&message.includes('AN:')&&ms<4000;
  feedback.classList.toggle('transmitting',inline);
  const target=inline?'feedback':({station:'stationPanel',cards:'cardPick',won:'overlay',choice:'overlay',cp:'cpPanel'})[screen];
  const overlay=document.getElementById('overlay');
  overlay.classList.toggle('with-radio',target==='overlay');
  if(!target)return;
  const cv=document.querySelector('#'+target+' .an-portrait');
  const frame=screen==='station'?a.info('aface','calm'):screen==='cards'?a.info('aface','relieved'):
    screen==='choice'||screen==='cp'?a.info('aradio','serious'):screen==='won'?a.info('aradio','warning'):
    reduced?a.info('aradio','neutral'):a.sample(ms<2300?'speak':'listen',ms);
  paint(cv,a,frame);
}

// Khi đóng hồ sơ, ngừng vòng vẽ ngay khi phần tử rời trang.
export async function showRoster(panel){
  const root=panel.querySelector('.roster');
  try{
    const bank=await characters();
    if(!root.isConnected)return;
    root.innerHTML=`<div class="roster-tabs"></div>
      <div class="roster-detail"><canvas width="448" height="448"></canvas>
      <div><small></small><h3></h3><p></p></div></div>
      <div class="roster-controls"><select aria-label="Động tác và tư thế"></select>
      <button type="button">Tạm dừng</button></div>`;
    const select=root.querySelector('select'),cv=root.querySelector('canvas'),play=root.querySelector('.roster-controls button');
    let revision=0,actor,clip,last=0,elapsed=0,running=false;
    const tabs=root.querySelector('.roster-tabs');
    const state=()=>{play.disabled=!clip;play.textContent=!clip?'Tư thế':running?'Tạm dừng':'Phát';};
    function choose(){
      elapsed=0;
      clip=actor.meta.clips.find(c=>c.key===select.value);
      running=!!clip&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      state();
      paint(cv,actor,clip?actor.sample(clip.key,0):actor.info(...select.value.split('/')));
    }
    function tick(now){
      if(!root.isConnected)return;
      if(running&&clip){
        elapsed+=Math.min(80,now-last);
        paint(cv,actor,actor.sample(clip.key,elapsed,true));
      }
      last=now;requestAnimationFrame(tick);
    }
    async function change(a){
      const n=++revision;
      running=false;play.disabled=select.disabled=true;
      const {id,name,sheets,clips}=a.meta,[role,desc,initial]=intros[id];
      for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.actor===id));
      await Promise.allSettled(sheets.map(s=>a.load(s.key)));
      const ready=sheets.filter(s=>a.image(s.key));
      const playable=clips.filter(c=>c.frames.every(f=>a.image(f.sheet)));
      if(!ready.length){
        if(n===revision)root.querySelector('p').textContent='Chưa tải được hình. Chọn lại nhân vật để thử lại.';
        return;
      }
      if(n!==revision||!root.isConnected)return;
      actor=a;
      root.querySelector('small').textContent=role;
      root.querySelector('h3').textContent=name;
      root.querySelector('p').textContent=desc+(ready.length<sheets.length?' Một số hình chưa tải được.':'');
      cv.setAttribute('aria-label',name);
      function group(label,options){
        const el=document.createElement('optgroup');el.label=label;el.append(...options);return el;
      }
      select.replaceChildren(group('Động tác',playable.map(c=>new Option(c.label,c.key))),
        ...ready.map(s=>group(s.name,s.keys.map((k,i)=>new Option(s.labels[i],s.key+'/'+k)))));
      select.disabled=false;select.value=initial;if(select.selectedIndex<0)select.selectedIndex=0;choose();
      root.dataset.actor=id;
    }
    for(const a of Object.values(bank)){
      const b=document.createElement('button'),badge=document.createElement('canvas');
      badge.width=badge.height=96;
      b.type='button';b.title=a.meta.name;b.setAttribute('aria-label',a.meta.name);b.dataset.actor=a.meta.id;
      b.append(badge);b.onclick=()=>change(a);tabs.append(b);
      const face=a.meta.id==='an'?['aface','calm']:['portraits','front'];
      a.load(face[0]).then(()=>paint(badge,a,a.info(...face))).catch(()=>{b.textContent=a.meta.name});
    }
    select.onchange=choose;
    play.onclick=()=>{running=!running;state()};
    await change(bank.ronaldo);
    requestAnimationFrame(tick);
  }catch{root.textContent='Không mở được hồ sơ nhân vật. Hãy tải lại trò chơi.'}
}
