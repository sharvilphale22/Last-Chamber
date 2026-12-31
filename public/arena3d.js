import * as T from './vendor/three.module.js';
import {syncSound,soundEnabled,toggleSound} from './soundscape.js';
export {soundEnabled,toggleSound,volumes,setVolume,soundCue,audioState} from './soundscape.js';

const seatPositions=[[-2.35,0,1.65],[2.35,0,1.65],[-2.35,0,-1.65],[2.35,0,-1.65]];
const defaults=['#42b9d5','#d94350','#ac8be3','#d5ab67'];
let stage=null;
function material(color,roughness=.8,metalness=0,extra={}) {
 return new T.MeshStandardMaterial({color,roughness,metalness,...extra});
}
function texture() {
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d');g.fillStyle='#7d7770';g.fillRect(0,0,512,512);
 let seed=41;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 for(let i=0;i<36000;i++){let v=Math.floor(65+rnd()*110);g.fillStyle='rgba('+v+','+v+','+v+',.24)';g.fillRect(rnd()*512,rnd()*512,1+rnd()*3,1+rnd()*3);}
 for(let y=0;y<512;y+=64){g.fillStyle='#423e3b';g.fillRect(0,y,512,3);for(let x=(y/64%2)*64;x<512;x+=128)g.fillRect(x,y,3,64);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,2);return t;
}
function mesh(parent,geo,mat,x=0,y=0,z=0) {
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function box(p,x,y,z,a,b,c,m){return mesh(p,new T.BoxGeometry(a,b,c),m,x,y,z);}
function cyl(p,x,y,z,a,b,h,m,n=24){return mesh(p,new T.CylinderGeometry(a,b,h,n),m,x,y,z);}
function torus(p,x,y,z,r,t,m){const o=mesh(p,new T.TorusGeometry(r,t,10,64),m,x,y,z);o.rotation.x=Math.PI/2;return o;}
function rod(p,a,b,r,m) {
 const v=new T.Vector3(...b).sub(new T.Vector3(...a));
 const o=mesh(p,new T.CylinderGeometry(r,r,v.length(),10),m,...new T.Vector3(...a).addScaledVector(v,.5).toArray());
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
}
function ghostModel(c={},i=0) {
 const g=new T.Group(), color=c.aura||defaults[i], eye=c.eyes||color;
 const robe=material(c.body==='Shadow'?'#151322':c.body==='Crystal'?'#426579':'#25394b',.63,.24,{emissive:color,emissiveIntensity:.025,side:T.DoubleSide});
 const trim=material(color,.35,.5,{emissive:color,emissiveIntensity:.22});
 const dark=material('#080e19',.8,.15);
 // A folded spectral mantle drapes over the seat and forward.
 const verts=[],indices=[],N=48;
 const rings=[[1.85,.25,0],[1.68,.49,0],[1.38,.42,.04],[1.02,.52,.19],[.70,.51,.35],[.39,.42,.52]];
 rings.forEach(([y,r,z],j)=>{
  for(let k=0;k<N;k++){let a=k/N*Math.PI*2, f=1+.16*Math.cos(a*12);
   verts.push(Math.cos(a)*r*f,y+(j===5?.07*Math.cos(a*7):0),z+Math.sin(a)*r*f*.78);
   if(j){let q=j*N+k, n=j*N+(k+1)%N;indices.push(q,n,q-N,n,n-N,q-N);}
  }
 });
 const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();mesh(g,geo,robe);
 const headPivot=new T.Group();headPivot.position.y=1.85;g.add(headPivot);
 const head=new T.Group();head.position.y=-1.85;headPivot.add(head);g.userData.headPivot=headPivot;
 const hood=mesh(head,new T.SphereGeometry(1,24,18),robe,0,2.04,0);hood.scale.set(.37,.49,.37);
 const face=mesh(head,new T.SphereGeometry(1,24,16),dark,0,2.05,.245);face.scale.set(.265,.345,.16);
 for(const x of [-.115,.115]){
  const e=mesh(head,new T.SphereGeometry(1,12,8),material(eye,.25,.1,{emissive:eye,emissiveIntensity:3}),x,2.09,.38);
  e.scale.set(.083,.034,.032);e.rotation.z=x>0?.23:-.23;
 }
 // Raised hood seams and cloak embroidery remain visible from the rear.
 const seam=material(color,.55,.35,{emissive:color,emissiveIntensity:.08});
 for(const x of [-.24,0,.24]) {
  const curve=new T.CatmullRomCurve3([new T.Vector3(x*.5,2.47,-.06),new T.Vector3(x,2.19,-.35),new T.Vector3(x*.8,1.88,-.28)]);
  mesh(head,new T.TubeGeometry(curve,16,.012,6,false),seam);
 }
 for(const x of [-.3,-.15,0,.15,.3]){
  const curve=new T.CatmullRomCurve3([new T.Vector3(x*.8,1.68,-.28),new T.Vector3(x,1.25,-.24),new T.Vector3(x*1.2,.77,.01)]);
  mesh(g,new T.TubeGeometry(curve,12,.009,5,false),seam);
 }
 const clasp=mesh(g,new T.OctahedronGeometry(.09),trim,0,1.72,.34);
 torus(g,0,1.72,0,.32,.035,trim).scale.z=.8;
 for(const s of [-1,1]){
  const sleeve=mesh(g,new T.SphereGeometry(1,16,12),robe,s*.43,1.39,.14);
  sleeve.scale.set(.19,.4,.22);sleeve.rotation.x=-.48;sleeve.rotation.z=s*.2;
 }
 if(c.mask==='Crown') for(let n=-1;n<=1;n++){mesh(head,new T.ConeGeometry(.06,.23,5),trim,n*.14,2.43,.15);}
 if(c.body==='Crystal'||c.mantle==='Armor') for(const s of [-1,1]) {
  const shoulder=mesh(g,new T.OctahedronGeometry(.23),trim,s*.42,1.66,0);shoulder.scale.set(1,.7,1);
 }
 return g;
}
function disposeTree(root) {
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(o=>{
  if(o.geometry) geometries.add(o.geometry);
  for(const m of (Array.isArray(o.material)?o.material:[o.material])) if(m) {
   materials.add(m);
   for(const value of Object.values(m)) if(value?.isTexture) textures.add(value);
  }
 });
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
}
function chair(p) {
 const metal=material('#30343c',.4,.8), leather=material('#35262a',.68,.12);
 box(p,0,.64,0,.78,.15,.78,leather);
 const back=box(p,0,1.18,-.35,.8,1.03,.13,leather);back.rotation.x=-.09;
 for(const x of [-.4,.4]){
  rod(p,[x,.02,-.37],[x,1.7,-.4],.045,metal);
  rod(p,[x,.03,.36],[x,.61,.3],.05,metal);
  rod(p,[x,.86,-.36],[x,.86,.35],.035,metal);
  rod(p,[x,.62,.31],[x,.86,.31],.032,metal);
 }
 rod(p,[-.42,1.7,-.4],[.42,1.7,-.4],.05,metal);
}
function woodTexture() {
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 g.fillStyle='#54392a';g.fillRect(0,0,512,512);
 for(let y=0;y<512;y++) {
  const v=35+Math.floor(12*Math.sin(y*.42)+8*Math.sin(y*.09));
  g.strokeStyle='rgba('+(v+40)+','+(v+14)+','+(v+3)+',.65)';g.lineWidth=1;
  g.beginPath();g.moveTo(0,y);g.bezierCurveTo(160,y+4*Math.sin(y*.07),350,y-5*Math.cos(y*.04),512,y);g.stroke();
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function build(el) {
 const scene=new T.Scene();scene.background=new T.Color('#111018');scene.fog=new T.FogExp2('#15141d',.035);
 const camera=new T.PerspectiveCamera(36,1,.1,50);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 el.prepend(renderer.domElement);
 const stone=material('#655e59',.98,0,{map:texture()}), iron=material('#272a30',.53,.75), brass=material('#806747',.42,.72);
 box(scene,0,-.16,0,15,.3,14,stone);
 box(scene,0,2.8,-6,15,5.7,.3,stone);
 box(scene,-7,2.8,0,.3,5.7,13,stone);box(scene,7,2.8,0,.3,5.7,13,stone);
 box(scene,0,5.6,0,15,.25,14,iron);
 for(let x=-6;x<=6;x+=2){
  box(scene,x,2.6,-5.75,.24,5.2,.34,iron);
  box(scene,x,4.85,-5.55,.45,.2,.5,brass);
 }
 for(let y of [1,3.9,4.1]) rod(scene,[-7,y,-5.65],[7,y,-5.65],y===1?.07:.045,iron);
 for(const x of [-6.7,6.7]) for(let z=-4;z<5;z+=2.5) rod(scene,[x,0,z],[x,5.4,z],.13,iron);
 const table=new T.Group();scene.add(table);
 const top=cyl(table,0,1.02,0,1.55,1.55,.18,material('#b59a86',.58,.12,{map:woodTexture()}),12);top.scale.set(1.22,1,.87);
 const rim=cyl(table,0,.91,0,1.59,1.59,.09,brass,12);rim.scale.set(1.22,1,.87);
 cyl(table,0,.47,0,.34,.49,.86,iron);cyl(table,0,.09,0,.7,.8,.13,iron);
 for(const r of [.85,1.05]){const o=torus(table,0,1.116,0,r,.009,brass);o.scale.set(1.2,1,.82);}
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  mesh(table,new T.SphereGeometry(.034,8,6),brass,1.79*Math.cos(a),.95,1.28*Math.sin(a));
 }
 
 // Central spectral relic
 const relic=new T.Group();relic.position.y=1.19;table.add(relic);
 const glow=material('#72d8e9',.2,.55,{emissive:'#42b9d5',emissiveIntensity:1.7});
 cyl(relic,0,.02,0,.32,.38,.09,iron);
 const rotor=new T.Group();rotor.position.y=.24;relic.add(rotor);
 const ring=torus(rotor,0,0,0,.27,.033,brass);ring.rotation.z=.45;
 const ring2=torus(rotor,0,0,0,.21,.025,glow);ring2.rotation.x=.5;
 mesh(rotor,new T.OctahedronGeometry(.17),glow);
 const lamp=new T.Group();scene.add(lamp);
 rod(lamp,[0,5.5,0],[0,4.05,0],.035,iron);
 cyl(lamp,0,4.04,0,.2,.73,.35,iron);
 cyl(lamp,0,3.86,0,.7,.7,.045,material('#ffd8a0',.3,.1,{emissive:'#ffb562',emissiveIntensity:2}));
 const spot=new T.SpotLight('#ffcb8b',90,13,Math.PI/3.7,.65,1.5);
 spot.position.set(0,3.82,0);spot.target.position.set(0,.6,0);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-.0003;scene.add(spot,spot.target);
 scene.add(new T.AmbientLight('#a0b4cf',1.8));
 const fill=new T.PointLight('#469cb9',26,12);fill.position.set(-4,2.8,-3);scene.add(fill);
 const rimLight=new T.DirectionalLight('#91b8d2',1.05);rimLight.position.set(3,4,6);scene.add(rimLight);
 const beam=mesh(scene,new T.CylinderGeometry(.57,2.3,2.6,48,1,true),new T.MeshBasicMaterial({color:'#e9b472',transparent:true,opacity:.025,side:T.DoubleSide,depthWrite:false}),0,2.5,0);
 beam.castShadow=false;
 const danger=new T.PointLight('#e33947',0,8);danger.position.set(0,2,0);scene.add(danger);
 const aimLine=mesh(scene,new T.CylinderGeometry(.012,.012,1,8),new T.MeshBasicMaterial({color:'#70e4ff',transparent:true,opacity:.65,depthWrite:false}));
 aimLine.visible=false;aimLine.castShadow=false;
 const reticle=new T.Group();scene.add(reticle);
 torus(reticle,0,0,0,.38,.014,new T.MeshBasicMaterial({color:'#70e4ff'}));
 const wave=mesh(scene,new T.TorusGeometry(1,.025,8,64),new T.MeshBasicMaterial({color:'#70e4ff',transparent:true,depthWrite:false}));
 wave.rotation.x=Math.PI/2;wave.castShadow=false;wave.visible=false;
 const seats=seatPositions.map(([x,y,z])=>{
  const seat=new T.Group();seat.position.set(x,y,z);seat.rotation.y=Math.atan2(-x,-z);scene.add(seat);chair(seat);
  const avatar=new T.Group();seat.add(avatar);return {seat,avatar,signature:'',model:null};
 });
 const points=new Float32Array(240*3);
 for(let i=0;i<240;i++){points[i*3]=(Math.random()-.5)*12;points[i*3+1]=Math.random()*5;points[i*3+2]=(Math.random()-.5)*10;}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(points,3));
 const dust=new T.Points(pg,new T.PointsMaterial({color:'#edcc9e',size:.018,transparent:true,opacity:.55,depthWrite:false}));scene.add(dust);
 // Soft smoke sprites use a generated radial texture.
 const sc=document.createElement('canvas');sc.width=sc.height=128;const sg=sc.getContext('2d'),gr=sg.createRadialGradient(64,64,0,64,64,64);
 gr.addColorStop(0,'rgba(150,155,175,.13)');gr.addColorStop(1,'rgba(150,155,175,0)');sg.fillStyle=gr;sg.fillRect(0,0,128,128);
 const st=new T.CanvasTexture(sc),smoke=[];
 for(let i=0;i<12;i++){const s=new T.Sprite(new T.SpriteMaterial({map:st,transparent:true,opacity:.32,depthWrite:false}));s.position.set((Math.random()-.5)*10,.4+Math.random()*2,-4+Math.random()*7);s.scale.set(3,1.1,1);scene.add(s);smoke.push(s);}
 const labels=seatPositions.map(()=>{const d=document.createElement('button');d.type='button';d.className='seat-label';el.append(d);return d;});
 const start=performance.now(),v=new T.Vector3();
 let width=0,height=0,frame,room=null,disposed=false,prev=0,angle=0;
 function resize(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h||w===width&&h===height)return;width=w;height=h;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function animate(now){
  if(disposed)return;frame=requestAnimationFrame(animate);resize();if(!width)return;
  const dt=prev?Math.min(.05,(now-prev)/1000):0;prev=now;
  const t=(now-start)/1000, intro=Math.max(0,1-t/3), narrow=width<650;
  camera.position.set(0,4.2+intro*1.7,Math.max(8.2,10.5/(width/height))+intro*2.2);camera.lookAt(0,1.35,0);
  const finalTwo=room?.phase==='duel' && room.players.filter(p=>p.hp>0).length===2;
  spot.intensity=(finalTwo?103:90)*(.98+.013*Math.sin(t*6)+.01*Math.sin(t*17));
  if(finalTwo) camera.position.z-=.12;
  camera.updateMatrixWorld();
  const age=room?.lastResult?(Date.now()-room.lastResult.at)/1000:99;
  const burst=Math.max(0,1-age/2.4), spin=burst*burst;
  angle+=dt*(.55+spin*17);rotor.rotation.y=angle;rotor.rotation.z=Math.sin(t*.5)*.15;
  relic.position.y=1.19+Math.sin(t*1.7)*.012;
  const aimIndex=room?.players?.findIndex(p=>p.id===room.aim?.target)??-1;
  aimLine.visible=reticle.visible=aimIndex>=0;
  if(aimIndex>=0) {
   const [x,,z]=seatPositions[aimIndex],end=new T.Vector3(x,1.6,z),origin=new T.Vector3(0,1.42,0);
   const dir=end.clone().sub(origin),length=dir.length();
   aimLine.position.copy(origin).addScaledVector(dir,.5);
   aimLine.scale.y=length;aimLine.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
   reticle.position.set(x,1.55,z);
  }
  const targetIndex=room?.players?.findIndex(p=>p.id===room.lastResult?.targetId)??-1;
  wave.visible=targetIndex>=0 && age>=0 && age<1.5;
  if(wave.visible) {
   const [x,,z]=seatPositions[targetIndex],progress=age/1.5;
   wave.position.set(x,1.2,z);wave.scale.setScalar(.25+progress*1.05);
   wave.material.color.set(room.lastResult.surge?'#ee6975':'#70e4ff');wave.material.opacity=1-progress;
  }
  danger.intensity=room?.lastResult?.surge?35*burst:0;
  if(room?.phase==='finished') {
   const wi=room.players.findIndex(p=>p.id===room.winner);
   if(wi>=0){danger.position.set(seatPositions[wi][0],2.8,seatPositions[wi][2]);danger.color.set('#75d9eb');danger.intensity=20;}
  } else {danger.position.set(0,2,0);danger.color.set('#e33947');}
  table.position.y=burst*.008*Math.sin(t*55);
  dust.rotation.y=Math.sin(t*.12)*.07;
  smoke.forEach((s,i)=>{s.position.x+=Math.sin(t*.23+i)*.002;});
  seats.forEach((s,i)=>{
   const p=room?.players?.[i],sig=JSON.stringify(p?.cosmetic||defaults[i]);
   const occupied=!room || i<room.players.length;
   s.seat.visible=occupied;labels[i].hidden=!occupied;
   if(!occupied) return;
   if(s.signature!==sig){if(s.model) disposeTree(s.model);s.avatar.clear();s.model=ghostModel(p?.cosmetic||{aura:defaults[i],eyes:defaults[i]},i);s.avatar.add(s.model);s.signature=sig;}
   const hit=room?.lastResult?.targetId===p?.id&&room?.lastResult?.surge?burst:0;
   s.avatar.position.y=.025*Math.sin(t*1.8+i)+hit*.08;
   s.avatar.rotation.z=hit*.12*Math.sin(t*20);
   if(s.model) {s.model.userData.headPivot.rotation.y=.09*Math.sin(t*.8+i);s.model.userData.headPivot.rotation.z=hit*.13*Math.sin(t*14);}
   const fade=p?.hp===0?Math.max(0,1-age/.9):1;
   s.avatar.visible=fade>0;
   s.avatar.scale.setScalar(Math.max(.001,fade));
   v.set(0,2.65,0).applyMatrix4(s.seat.matrixWorld).project(camera);
   const d=labels[i];d.style.left=(v.x*.5+.5)*width+'px';d.style.top=(-v.y*.5+.5)*height+'px';
   d.className='seat-label'+(room?.turn===p?.id?' active':'')+(p?.hp===0?' eliminated':'');
   const label=p?p.name:'Open seat', detail=p?p.role+' · '+p.hp+'/3':'';
   if(d.dataset.label!==label+'|'+detail) {
    d.replaceChildren();const name=document.createElement('span'),sub=document.createElement('small');
    name.textContent=label;sub.textContent=detail;d.append(name,sub);d.dataset.label=label+'|'+detail;
   }
   d.dataset.act='seat-target';d.dataset.player=p?.id||'';
   d.disabled=!!room?.preview || room?.phase!=='duel' || room.turn!==room.selfId || !p || p.hp<=0 || Date.now()<(room.turnAt||0);
  });
  renderer.render(scene,camera);
 }
 scene.updateMatrixWorld(true);frame=requestAnimationFrame(animate);
 return {el,update(r){room=r;syncSound(r);},dispose(){disposed=true;cancelAnimationFrame(frame);disposeTree(scene);renderer.dispose();el.remove();}};
}
export function mountArena(container,room) {
 if(!stage){const el=document.createElement('div');el.className='world-stage';container.append(el);
  try{stage=build(el);}catch(e){el.innerHTML='<div class="world-fallback">3D graphics unavailable. Use the controls below to continue.</div>';stage={el,update(){},dispose(){el.remove();}};}
 } else container.append(stage.el);
 stage.update(room);
}
export function unmountArena(){if(stage){stage.dispose();stage=null;}syncSound(null);if(soundEnabled()) toggleSound();}

