export function fixture(gesture='point',side='left'){
  const lm=Array.from({length:21},()=>({x:side==='left'?.7:.3,y:.75,z:0}));
  lm[1]={...lm[0],x:lm[0].x-.08,y:.68};lm[2]={...lm[1],x:lm[0].x-.12,y:.6};
  lm[3]={...lm[2],y:.55};lm[4]={...lm[3],y:.5};
  const extended={open:[0,1,2,3],point:[0],victory:[0,1],three:[0,1,2],fist:[]}[gesture];
  for(let f=0;f<4;f++){
    const base=5+f*4,x=lm[0].x+(f-1.5)*.04,y=.58+(f===0||f===3?.02:0);
    lm[base]={x,y,z:0};lm[base+1]={x,y:y-.06,z:0};
    lm[base+2]={x,y:extended.includes(f)?y-.12:y+.02,z:0};
    lm[base+3]={x,y:extended.includes(f)?y-.18:y+.08,z:0};
  }
  return lm;
}
