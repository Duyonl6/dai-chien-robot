import * as THREE from './vendor/three.module.js';

function randomSource(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function buildCityGate(scene, renderer) {
  const random = randomSource(207);
  const material = (color, extra) => new THREE.MeshStandardMaterial({color, roughness:.86, ...extra});
  const steel = material('#48544e', {metalness:.38});
  const dark = material('#252f2f');
  const concrete = material('#80776a');
  const trim = material('#a58f65');
  const light = new THREE.MeshBasicMaterial({color:'#9ce4be'});
  const amber = new THREE.MeshBasicMaterial({color:'#f5b359'});
  const earth = material('#766f50');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(46,46), earth);
  ground.rotation.x = -Math.PI/2;
  ground.receiveShadow = true;
  scene.add(ground);
  new THREE.TextureLoader().load('/assets/cong-hai-dang-ground.webp', texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.repeat.set(1.53,1.53);
    texture.offset.set(-.265,-.265);
    earth.color.set('#eeeeee');
    earth.map = texture;
    earth.needsUpdate = true;
  }, undefined, () => {
    // The earth base material remains visible if an asset is unavailable.
  });

  const cube = new THREE.BoxGeometry(1,1,1);
  function block(parent, mat, x, y, z, w, h, d) {
    const mesh = new THREE.Mesh(cube,mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Fortified city entrance at the back of the dirt forecourt.
  const gate = new THREE.Group();
  gate.position.set(.5,0,-6.8);
  scene.add(gate);
  for (const x of [-3.1,3.1]) {
    block(gate,dark,x,.19,0,2.1,.38,2.6);
    block(gate,concrete,x,1.49,0,1.42,2.85,1.65);
    block(gate,steel,x,2.79,0,1.61,.4,1.87);
    block(gate,dark,x,1.55,.87,.7,1.87,.15);
    block(gate,trim,x,1.5,.96,.14,1.59,.1);
    block(gate,light,x,2.47,.92,.5,.13,.075);
    for(let i=0;i<4;i++) block(gate,steel,x,.79+i*.29,.98,.53,.09,.06);
  }
  block(gate,steel,0,2.94,0,6.5,.62,1.17);
  block(gate,dark,0,2.6,.34,4.9,.22,.55);
  for(let i=-2;i<=2;i++) block(gate,i===0?amber:trim,i*.82,2.88,.62,.44,.13,.06);
  for (const x of [-8.2,8.2]) {
    block(gate,concrete,x,.66,-.13,8.2,1.32,1.22);
    block(gate,steel,x,1.35,-.15,8.2,.23,1.49);
    for (let i=-2;i<=2;i++) block(gate,dark,x+i*1.48,.67,.51,.11,1.23,.12);
  }
  const sign = document.createElement('canvas');
  sign.width = 512;
  sign.height = 100;
  const signContext = sign.getContext('2d');
  signContext.fillStyle = '#29312f';
  signContext.fillRect(0,0,512,100);
  signContext.strokeStyle = '#a49268';
  signContext.lineWidth = 5;
  signContext.strokeRect(6,6,500,88);
  signContext.fillStyle = '#fff1cc';
  signContext.font = 'bold 49px sans-serif';
  signContext.textAlign = 'center';
  signContext.textBaseline = 'middle';
  signContext.fillText('CỔNG HẢI ĐĂNG',256,54);
  const signTexture = new THREE.CanvasTexture(sign);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.6,.51),
    new THREE.MeshBasicMaterial({map:signTexture}));
  plaque.position.set(0,3.06,.64);
  gate.add(plaque);

  for (const [x,z,angle] of [[-5.3,2.5,.22],[5.8,2.8,-.3],[8.2,-2.6,-.3],[-5.9,-3.8,.13],[-8.4,.7,1.26]]) {
    const barricade = new THREE.Group();
    barricade.position.set(x,0,z);
    barricade.rotation.y = angle;
    scene.add(barricade);
    block(barricade,dark,0,.12,0,2,.24,.58);
    block(barricade,concrete,0,.37,0,1.8,.41,.46);
    block(barricade,steel,0,.61,0,1.62,.15,.29);
    for(let i=-2;i<=2;i++) block(barricade,trim,i*.27,.43,.24,.12,.09,.026).rotation.z=.53;
  }

  const trunkMaterial = material('#4b3827');
  const leafMaterials = ['#404b29','#555c30','#6a6437','#776239','#625830'].map(color => material(color));
  const crownGeometry = new THREE.IcosahedronGeometry(1,1);
  const trunkGeometry = new THREE.CylinderGeometry(.085,.2,1,7);
  for (const [x,z,scale] of [[-8.6,-3.6,1.2],[-8.4,5.5,.98],[8.4,5.9,.95],[7,-3.5,.97],
    [-11,1.1,.85],[10,-6,1.1],[11,1,1.2],[-9,-8,1.27],[1,-10,.9],[5.9,8.2,.9]]) {
    const tree = new THREE.Group();
    tree.position.set(x,0,z);
    tree.scale.setScalar(scale);
    scene.add(tree);
    const trunk = new THREE.Mesh(trunkGeometry,trunkMaterial);
    trunk.scale.y=2.15;
    trunk.position.y=1.08;
    trunk.castShadow=true;
    tree.add(trunk);
    for(let i=0;i<22;i++) {
      const crown=new THREE.Mesh(crownGeometry,leafMaterials[i%leafMaterials.length]);
      const radius=.41+random()*.64;
      crown.position.set((random()-.5)*2.2,1.85+random()*1.4,(random()-.5)*2.1);
      crown.scale.set(radius,radius*.65,radius*.83);
      crown.rotation.set(random()*4,random()*4,random()*4);
      crown.castShadow=true;
      tree.add(crown);
    }
  }

  // Scatter rock fragments and dry vegetation beyond the combat lane.
  const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),material('#74695a'),215);
  const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,3),material('#716538'),430);
  const placement = new THREE.Object3D();
  for (const [batch, isGrass] of [[rock,false],[grass,true]]) {
    for(let i=0;i<batch.count;i++) {
      const x=(random()-.5)*27;
      const side=random()>.5?1:-1;
      const z=side*(2.22+random()*9);
      const size=(isGrass?.075:.15)+random()*(isGrass?.14:.25);
      placement.position.set(x,size*.17,z);
      placement.rotation.set((random()-.5)*.65,random()*6.28, (random()-.5)*.4);
      placement.scale.set(size*(isGrass?.17:1),size*(isGrass?1.65:.34),size*(isGrass?.17:.72));
      placement.updateMatrix();
      batch.setMatrixAt(i,placement.matrix);
      batch.setColorAt(i,new THREE.Color().setScalar(.47+random()*.66));
    }
    batch.receiveShadow=true;
    scene.add(batch);
  }
}
