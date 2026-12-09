import * as THREE from './vendor/three.module.js';
import {buildCityGate} from './retro-arena.js';
import {ImpactEffects} from './retro-effects.js';
import {DASH_DURATION} from './game-core.js';
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const UP = V(0,1,0);

// Use measured joint directions, but keep the robot's own bone lengths.
export function retargetPose(world) {
  if(world?.length!==33)return restPose();
  const raw=world.map(p=>V(p.x,-p.y,-p.z));
  const direction=(a,b,fallback)=>{
    const v=raw[b].clone().sub(raw[a]);return v.lengthSq()>1e-7?v.normalize():fallback.clone();
  };
  const hipMid=raw[23].clone().add(raw[24]).multiplyScalar(.5);
  const shoulderMid=raw[11].clone().add(raw[12]).multiplyScalar(.5);
  const axis=shoulderMid.clone().sub(hipMid).normalize();
  if(axis.lengthSq()<.5)axis.copy(UP);
  const shoulders=direction(12,11,V(1,0,0)),hips=direction(24,23,V(1,0,0));
  const p=Array.from({length:33},()=>V(0,0,0));
  const pelvis=V(0,1.6,0),chest=pelvis.clone().addScaledVector(axis,1.1);
  p[0]=chest.clone().addScaledVector(axis,.55);
  for(let s=0;s<2;s++){
    const sign=s===0?1:-1;
    p[11+s]=chest.clone().addScaledVector(shoulders,sign*.64);
    p[23+s]=pelvis.clone().addScaledVector(hips,sign*.34);
    p[13+s]=p[11+s].clone().addScaledVector(direction(11+s,13+s,V(0,-1,0)),.68);
    p[15+s]=p[13+s].clone().addScaledVector(direction(13+s,15+s,V(0,-1,0)),.64);
    p[25+s]=p[23+s].clone().addScaledVector(direction(23+s,25+s,V(0,-1,0)),.74);
    p[27+s]=p[25+s].clone().addScaledVector(direction(25+s,27+s,V(0,-1,0)),.71);
  }
  const lift=.17-Math.min(p[27].y,p[28].y);
  for(const i of [0,11,12,13,14,15,16,23,24,25,26,27,28])p[i].y+=lift;
  return p;
}

export function restPose({left=0,right=0,guard=false,crouch=false}={}) {
  const p=Array.from({length:33},()=>V(0,0,0));
  const drop=crouch?0.62:0;
  p[0]=V(0,3.32-drop,.03);
  for (let s=0;s<2;s++) {
    const sign=s===0?1:-1, punch=s===0?left:right;
    p[11+s]=V(sign*.64,2.7-drop,0);
    p[13+s]=V(sign*(guard?.58:.8-punch*.2),2.02-drop+punch*.5+(guard?.43:0),.15+punch*.6+(guard?.25:0));
    p[15+s]=V(sign*(guard?.25:.66-punch*.16),1.5-drop+punch*1.15+(guard?1.17:0),.32+punch*1.05+(guard?.36:0));
    p[23+s]=V(sign*.34,1.6-drop,0);
    p[25+s]=V(sign*.36,.88-drop*.35,crouch?.5:.05);
    p[27+s]=V(sign*.38,.17,.08);
  }
  return p;
}

export class RobotScene {
  constructor(canvas) {
    this.canvas=canvas; this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color('#464231');
    this.camera=new THREE.OrthographicCamera(-10,10,6,-6,.1,100);
    this.camera.position.set(-8,15,15);
    this.camera.lookAt(.65,.33,-1.18);
    this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    this.renderer.shadowMap.enabled=true; this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.1;
    this.scene.add(new THREE.HemisphereLight(0xfff0d4,0x655e44,2.1));
    const sun=new THREE.DirectionalLight(0xffdb9e,2.65);
    sun.position.set(-7,15,6);
    sun.castShadow=true;
    sun.shadow.mapSize.set(1536,1536);
    Object.assign(sun.shadow.camera,{left:-16,right:16,top:15,bottom:-15,far:45});
    sun.shadow.normalBias=.035;
    sun.shadow.bias=-.0001;
    this.scene.add(sun);
    const rim=new THREE.DirectionalLight(0xabc7de,1.5);
    rim.position.set(6,6,-8);
    this.scene.add(rim);
    buildCityGate(this.scene,this.renderer);
    this.player=this.makeRobot('#889c92','#5bdde2');
    this.enemy=this.makeRobot('#634336','#ff7952');
    this.player.root.position.x=-2;
    this.player.root.rotation.y=Math.PI/2;
    this.enemy.root.position.x=3;
    this.enemy.root.rotation.y=-Math.PI/2;
    this.target=restPose();
    this.swing={left:-10,right:-10};
    this.poseUntil=0;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.effects=new ImpactEffects(this.scene,this.reduced);
    this.playerRing=this.groundRing('#5fe6e1',.85);
    this.playerRing.position.x=-2;
    this.warningRing=this.groundRing('#ff8a48',1);
    this.warningRing.visible=false;
    this.preparing=false;
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas);
    this.resize();
  }
  material(color,metal=.45) {return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:.36});}
  box(w,h,d,mat,parent=this.scene) {
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  groundRing(color,radius) {
    const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.68,depthWrite:false,toneMapped:false});
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,.026,6,56),mat);
    ring.rotation.x=-Math.PI/2;
    ring.position.y=.045;
    this.scene.add(ring);
    return ring;
  }

  plate(w,h,d,mat,parent) {
    const x=w/2;
    const y=h/2;
    const cut=Math.min(x,y)*.44;
    const shape=new THREE.Shape();
    shape.moveTo(-x+cut,-y);
    for(const [px,py] of [[x-cut,-y],[x,-y+cut],[x,y-cut],[x-cut,y],
      [-x+cut,y],[-x,y-cut],[-x,-y+cut],[-x+cut,-y]]) shape.lineTo(px,py);
    const geometry=new THREE.ExtrudeGeometry(shape,{
      depth:d,bevelEnabled:true,bevelSegments:1,steps:1,
      bevelThickness:.028,bevelSize:.028
    });
    geometry.translate(0,0,-d/2);
    const mesh=new THREE.Mesh(geometry,mat);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  makeRobot(base,accent) {
    const root=new THREE.Group();this.scene.add(root);
    const armor=this.material(base,.36),dark=this.material('#272b27'),black=this.material('#151e1e');
    const edge=this.material('#b39d76',.45);
    const lit=new THREE.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:1.4,metalness:.2,roughness:.3});
    const body=this.plate(1.14,.75,.66,armor,root);
    for(const x of [-.36,.36]) {
      const plate=this.plate(.31,.49,.16,edge,body);
      plate.position.set(x,-.04,.34);
      plate.rotation.z=x*.45;
    }
    for(const x of [-.32,.32]) {
      const powerPack=this.plate(.34,.59,.21,dark,body);
      powerPack.position.set(x,-.025,-.37);
      this.box(.21,.044,.025,edge,powerPack).position.set(0,.09,-.12);
      this.box(.21,.044,.025,edge,powerPack).position.set(0,-.04,-.12);
    }
    const chest=this.box(.69,.22,.08,lit,root);
    const pelvis=this.plate(.83,.3,.52,dark,root);
    const head=new THREE.Group();root.add(head);
    this.plate(.49,.39,.45,armor,head);
    const visor=this.box(.42,.12,.08,black,head);visor.position.set(0,.03,.24);
    const eye=this.box(.33,.035,.035,lit,head);eye.position.set(0,.04,.29);
    for(const x of [-.27,.27]) {
      this.plate(.095,.28,.14,edge,head).position.set(x,.10,.01);
      this.box(.035,.23,.045,dark,head).position.set(x,.28,0);
    }
    const core=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.09,12),lit);core.rotation.x=Math.PI/2;root.add(core);
    const limbs=[];
    for(const [a,b,width,depth] of [[11,13,.34,.37],[13,15,.31,.35],[12,14,.34,.37],[14,16,.31,.35],[23,25,.43,.47],[25,27,.37,.43],[24,26,.43,.47],[26,28,.37,.43]]) {
      const mesh=new THREE.Group();
      root.add(mesh);
      this.plate(width,1,depth,armor,mesh);
      this.plate(width*.65,.64,.09,dark,mesh).position.z=depth*.51;
      for(const y of [-.16,.12]) this.box(width*.63,.06,.07,edge,mesh).position.set(0,y,depth*.68);
      limbs.push({a,b,mesh});
    }
    const joints=[];for(const i of [11,12,13,14,23,24,25,26]) {
      const m=new THREE.Mesh(new THREE.SphereGeometry(.18,12,8),dark);root.add(m);joints.push({i,mesh:m});
    }
    const hands=[15,16].map(i=>({i,mesh:this.box(.34,.33,.34,dark,root)}));
    const feet=[27,28].map(i=>({i,mesh:this.plate(.46,.23,.68,armor,root)}));
    const shoulders=[11,12].map(i=>{
      const mesh=this.plate(.63,.39,.63,armor,root);
      this.plate(.43,.12,.43,edge,mesh).position.y=.22;
      this.box(.32,.065,.038,lit,mesh).position.set(0,.01,.33);
      return {i,mesh};
    });
    const knees=[25,26].map(i=>({i,mesh:this.box(.31,.26,.1,lit,root)}));
    const shield=new THREE.Mesh(new THREE.SphereGeometry(1.03,24,16),new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.17,depthWrite:false}));
    shield.position.set(0,2.3,.65);shield.scale.set(1,1.1,.2);shield.visible=false;root.add(shield);
    const robot={root,body,chest,pelvis,head,core,limbs,joints,hands,feet,shoulders,knees,shield,lit,points:restPose()};
    this.updateRobot(robot,restPose(),1);return robot;
  }
  updateRobot(robot,target,blend) {
    for(const i of [0,11,12,13,14,15,16,23,24,25,26,27,28])robot.points[i].lerp(target[i],blend);
    const p=robot.points,shoulder=p[11].clone().add(p[12]).multiplyScalar(.5),hip=p[23].clone().add(p[24]).multiplyScalar(.5);
    const axis=shoulder.clone().sub(hip).normalize(), q=new THREE.Quaternion().setFromUnitVectors(UP,axis);
    robot.body.position.copy(shoulder).addScaledVector(axis,-.35);robot.body.quaternion.copy(q);
    robot.chest.position.copy(robot.body.position).add(V(0,.13,.36));robot.chest.quaternion.copy(q);
    robot.core.position.copy(robot.body.position).add(V(0,-.15,.38));
    robot.pelvis.position.copy(hip);robot.pelvis.quaternion.copy(q);
    robot.head.position.copy(shoulder).addScaledVector(axis,.5);robot.head.quaternion.copy(q);
    for(const {a,b,mesh} of robot.limbs) {
      const d=p[b].clone().sub(p[a]);mesh.position.copy(p[a]).addScaledVector(d,.5);
      mesh.scale.y=Math.max(.05,d.length()-.16);mesh.quaternion.setFromUnitVectors(UP,d.normalize());
    }
    for(const {i,mesh} of [...robot.joints,...robot.hands,...robot.shoulders])mesh.position.copy(p[i]);
    for(const {i,mesh} of robot.feet)mesh.position.copy(p[i]).add(V(0,-.04,.14));
    for(const {i,mesh} of robot.knees)mesh.position.copy(p[i]).add(V(0,0,.24));
  }
  pose(world) {
    if(world?.length!==33)return;
    this.target=retargetPose(world);this.poseUntil=performance.now()+1000;
  }
  event(e,now) {
    if(e.type==='swing') this.swing[e.hand]=now;
    const nearEnemy=['hit','kill','combo'].includes(e.type);
    const x=nearEnemy?this.enemy.root.position.x-.3:this.player.root.position.x+.45;
    this.effects.show(e,V(x,nearEnemy?2.15:1.8,nearEnemy?0:this.player.root.position.z));
  }

  resize() {
    const {width,height}=this.canvas.getBoundingClientRect();
    if(!width||!height) return;
    this.renderer.setSize(width,height,false);
    const ratio=width/height;
    const halfHeight=Math.max(5.1,6.6/ratio);
    this.camera.left=-halfHeight*ratio;
    this.camera.right=halfHeight*ratio;
    this.camera.top=halfHeight;
    this.camera.bottom=-halfHeight;
    this.camera.updateProjectionMatrix();
  }

  render(game,dt,manual) {
    const now=performance.now()/1000;
    const pulse=hand=>Math.max(0,Math.sin(Math.min(1,(now-this.swing[hand])/.32)*Math.PI));
    const keyboard=manual || this.poseUntil<performance.now();
    const playerPose=keyboard?restPose({left:pulse('left'),right:pulse('right'),guard:game.guard,crouch:game.crouch}):this.target;
    this.updateRobot(this.player,playerPose,1-Math.exp(-dt*15));
    const dashRemaining=game.dashUntil-game.time;
    const dashProgress=1-THREE.MathUtils.clamp(dashRemaining/DASH_DURATION,0,1);
    const dashDirection=game.dashDirection==='left'?-1:1;
    const offset=dashRemaining>0?Math.sin(dashProgress*Math.PI)*dashDirection:0;
    this.player.root.position.z=offset*(this.reduced?.48:1.56);
    this.player.root.rotation.x=-offset*.15;
    this.playerRing.position.z=this.player.root.position.z;
    this.player.shield.visible=game.guard;
    this.player.lit.emissiveIntensity=game.time<game.bonusUntil?3.5:1.25;
    this.enemy.root.position.x=-2+game.distance;
    this.enemy.root.visible=!(game.enemyState==='dead' && game.enemyClock>.8);
    const staggered=game.time<game.staggerUntil;
    this.enemy.root.rotation.z=game.enemyState==='dead'
      ?-Math.min(1.4,game.enemyClock*2)
      :staggered?-.17:0;
    const wind=game.enemyState==='windup'?Math.min(1,game.enemyClock/1.2):0;
    const hit=game.enemyState==='recover'?Math.max(0,1-game.enemyClock/.3):0;
    const ep=restPose({right:hit});
    if(game.phase==='playing'&&game.enemyState==='approach'&&!this.reduced) {
      const stride=Math.sin(game.enemyClock*12);
      ep[27].z+=stride*.29;
      ep[28].z-=stride*.29;
      ep[27].y+=Math.max(0,stride)*.12;
      ep[28].y+=Math.max(0,-stride)*.12;
      ep[15].z-=stride*.13;
      ep[16].z+=stride*.13;
    }
    if(wind>0) {ep[14]=V(-.8,2.7,-.05);ep[16]=V(-.7,3.1,-.1);}
    this.enemy.lit.emissiveIntensity=wind>0?1.5+wind*3:1;
    this.updateRobot(this.enemy,ep,1-Math.exp(-dt*16));
    if(game.phase==='playing') this.preparing=game.enemyState==='windup'&&!staggered;
    if(game.phase!=='paused'&&game.phase!=='playing') this.preparing=false;
    this.warningRing.visible=this.preparing;
    this.warningRing.position.x=this.enemy.root.position.x;
    this.warningRing.scale.setScalar(1+wind*.72);
    this.warningRing.material.opacity=.35+wind*.54;
    this.effects.update(game.phase==='paused'?0:dt);
    this.renderer.render(this.scene,this.camera);
  }
}
