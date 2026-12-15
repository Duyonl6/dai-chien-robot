// Trình vẽ Canvas 2D. resolve là URL thư mục nhân vật, có dấu / ở cuối.
export function prepare(meta, resolve) {
  const images=new Map(), pending=new Map(), tables=new Map(meta.sheets.map(s=>[s.key,s]));
  const actions=new Map(meta.clips.map(c=>[c.key,c]));
  const url=path=>new URL(path,resolve).href;
  async function load(key){
    if(images.has(key))return;
    if(pending.has(key))return pending.get(key);
    const s=tables.get(key);
    if(!s)throw Error('Thiếu bảng '+key);
    const im=new Image();
    im.src=url(s.file);
    const task=im.decode().then(()=>{
      if(im.naturalWidth!==s.tile*s.cols||im.naturalHeight!==s.tile*s.rows)throw Error('Sai kích thước '+key);
      if(pending.get(key)===task)images.set(key,im);
    }).finally(()=>{if(pending.get(key)===task)pending.delete(key);});
    pending.set(key,task);
    return task;
  }
  function available(frame){
    if(images.has(frame.sheet))return frame;
    const poses=tables.get('base').keys;
    return info('base',poses.includes(frame.pose)?frame.pose:poses[0]);
  }
  function info(sheet,pose){
    const s=tables.get(sheet),i=s.keys.indexOf(pose);
    if(i<0)throw Error('Thiếu ô '+sheet+'/'+pose);
    return {sheet,pose,i,x:i%s.cols*s.tile,y:Math.floor(i/s.cols)*s.tile,size:s.tile,anchor:s.anchor};
  }
  function sample(key,ms,loop){
    const c=actions.get(key);if(!c)throw Error('Thiếu động tác '+key);
    const repeat=loop??c.loop;
    let local=Math.max(0,ms);
    local=repeat?local%c.duration:Math.min(local,c.duration-0.001);
    let start=0;
    for(const [j,f] of c.frames.entries()){
      if(local<start+f.ms)return {...info(f.sheet,f.pose),j,start,ms:f.ms,done:!repeat&&ms>=c.duration};
      start+=f.ms;
    }
  }
  function draw(ctx,f,x,y,size=f.size,mirror=meta.flipXInGame&&f.anchor.y!==.5){
    f=available(f);
    const im=images.get(f.sheet);
    if(!im?.naturalWidth)throw Error('Hãy nạp bảng '+f.sheet+' trước khi vẽ');
    ctx.save();ctx.translate(x,y);if(mirror)ctx.scale(-1,1);
    ctx.drawImage(im,f.x,f.y,f.size,f.size,-size*f.anchor.x,-size*f.anchor.y,size,size);ctx.restore();
  }
  async function preload(key){
    const used=key?[...new Set(actions.get(key).frames.map(f=>f.sheet))]:[...tables.keys()];
    await Promise.all(used.map(load))
  }
  return {url,info,load,preload,sample,draw,available,meta,image:key=>images.get(key),release:()=>{pending.clear();images.clear();}};
}
