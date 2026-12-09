import * as THREE from './vendor/three.module.js';

const COLORS = {hit:'#ffb858', charged:'#8bf8ff', perfect:'#87f8ff', block:'#89dfde',
  dodge:'#b8e2dc', pulse:'#7ddafe', dash:'#98ecce', combo:'#ffc65c', hurt:'#ff6a46', kill:'#ffd363'};
const arc = new THREE.TorusGeometry(1,.027,7,64);
const sparkGeometry = new THREE.ConeGeometry(.045,.28,5);
const UP = new THREE.Vector3(0,1,0);

export class ImpactEffects {
  constructor(scene, reduced) {
    this.scene = scene;
    this.reduced = reduced;
    this.active = [];
  }

  add(mesh, duration, update, dispose = () => {}) {
    this.scene.add(mesh);
    this.active.push({mesh,duration,age:0,update,dispose});
  }

  show(event, position) {
    const color = COLORS[event.charged?'charged':event.type];
    if (!color) return;
    const strong = event.charged || ['perfect','kill','pulse','combo'].includes(event.type);
    const ring = new THREE.Mesh(arc, new THREE.MeshBasicMaterial({
      color, transparent:true, opacity:.85, depthWrite:false, toneMapped:false
    }));
    ring.position.set(position.x,.07,position.z);
    ring.rotation.x=-Math.PI/2;
    ring.scale.setScalar(.45);
    this.add(ring,.46,progress=>{
      ring.scale.setScalar(.45+progress*(event.type==='pulse'?4.5:strong?2.2:1.45));
      ring.material.opacity=.85*(1-progress);
    },()=>ring.material.dispose());

    if (!['dodge','dash'].includes(event.type)) {
      const cloud = new THREE.Group();
      cloud.position.copy(position);
      const sparkMaterial = new THREE.MeshBasicMaterial({
        color, transparent:true, opacity:1, depthWrite:false, toneMapped:false
      });
      const sparks = [];
      for (let i=0;i<(this.reduced?6:strong?28:18);i++) {
        const angle = i*2.39996;
        const velocity = new THREE.Vector3(Math.cos(angle)*(2+Math.random()*3),
          Math.random()*4-1.15, Math.sin(angle)*(2+Math.random()*3));
        const spark = new THREE.Mesh(sparkGeometry,sparkMaterial);
        spark.quaternion.setFromUnitVectors(UP,velocity.clone().normalize());
        spark.scale.setScalar(.6+Math.random()*.7);
        cloud.add(spark);
        sparks.push({spark,velocity});
      }
      this.add(cloud,.44,progress=>{
        sparkMaterial.opacity=1-progress;
        for(const {spark,velocity} of sparks) {
          spark.position.copy(velocity).multiplyScalar(progress*.44);
          spark.position.y-=progress*progress*.29;
        }
      },()=>sparkMaterial.dispose());

      const flash=new THREE.PointLight(color,strong?30:14,6,2);
      flash.position.copy(position);
      this.add(flash,.24,progress=>{flash.intensity=(strong?30:14)*(1-progress)**2;},()=>flash.dispose());
    }
    if (strong && !this.reduced) this.lightning(position,color,event.type==='kill');

    const label = event.damage ? '−'+event.damage : ({perfect:'ĐỠ HOÀN HẢO',dodge:'NÉ',kill:'HẠ GỤC'})[event.type];
    if (label) this.label(label,position,color,event.type==='kill'?3.55:2.65);
  }

  lightning(position,color,isKill) {
    const bolts=new THREE.Group();
    bolts.position.copy(position);
    const material=new THREE.MeshBasicMaterial({
      color, transparent:true, opacity:1, depthWrite:false, toneMapped:false,
      blending:THREE.AdditiveBlending
    });
    for(let i=0;i<5;i++) {
      const angle=i*Math.PI*2/5;
      const points=Array.from({length:7},(_,step)=>{
        const radius=.16+step*(isKill?.36:.24);
        const shake=(Math.random()-.5)*.35;
        return new THREE.Vector3(Math.cos(angle)*radius+shake,
          .8-step*.32+(Math.random()-.5)*.23,Math.sin(angle)*radius-shake);
      });
      const curve=new THREE.CatmullRomCurve3(points);
      bolts.add(new THREE.Mesh(new THREE.TubeGeometry(curve,18,.027,4,false),material));
    }
    this.add(bolts,.29,progress=>{material.opacity=1-progress;},()=>{
      for(const bolt of bolts.children) bolt.geometry.dispose();
      material.dispose();
    });
  }

  label(text,position,color,height) {
    const canvas=document.createElement('canvas');
    canvas.width=384;
    canvas.height=96;
    const ctx=canvas.getContext('2d');
    ctx.font='900 56px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineJoin='round';
    ctx.lineWidth=9;
    ctx.strokeStyle='#241711';
    ctx.fillStyle=color;
    ctx.strokeText(text,192,50);
    ctx.fillText(text,192,50);
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.SpriteMaterial({map:texture,depthTest:false,depthWrite:false,toneMapped:false});
    const sprite=new THREE.Sprite(material);
    sprite.scale.set(3.5,.875,1);
    sprite.position.set(position.x,height,position.z);
    sprite.renderOrder=5;
    this.add(sprite,.76,progress=>{
      sprite.position.y=height+progress*.9;
      material.opacity=1-Math.max(0,(progress-.46)/.54);
    },()=>{texture.dispose();material.dispose();});
  }

  update(dt) {
    for(let i=this.active.length-1;i>=0;i--) {
      const effect=this.active[i];
      effect.age+=dt;
      if(effect.age>=effect.duration) {
        this.scene.remove(effect.mesh);
        effect.dispose();
        this.active.splice(i,1);
      } else effect.update(effect.age/effect.duration);
    }
  }
}
