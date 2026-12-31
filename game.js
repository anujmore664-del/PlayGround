import * as THREE from 'three';

const stage=document.querySelector('#stage');
const ui={score:document.querySelector('#score'),speed:document.querySelector('#speed'),speedFill:document.querySelector('#speedFill'),gate:document.querySelector('#gate'),progress:document.querySelector('#progressFill'),distance:document.querySelector('#distance'),toast:document.querySelector('#toast'),intro:document.querySelector('#intro'),finish:document.querySelector('#finish'),finishCopy:document.querySelector('#finishCopy'),finalScore:document.querySelector('#finalScore'),best:document.querySelector('#best'),status:document.querySelector('#statusText')};
const scene=new THREE.Scene();scene.background=new THREE.Color(0xd9eaf1);scene.fog=new THREE.Fog(0xd9eaf1,34,145);
const camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,240);camera.position.set(0,2.8,12.4);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;stage.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe9f8ff,0x8aa4ad,2.05));
const sun=new THREE.DirectionalLight(0xfff5e8,3.15);sun.position.set(-8,16,7);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-16;sun.shadow.camera.right=16;sun.shadow.camera.top=22;sun.shadow.camera.bottom=-22;sun.shadow.bias=-.00025;scene.add(sun);
const game={started:false,finished:false,elapsed:0,lastFrame:0,speed:0,vx:0,x:0,z:4,air:0,jumpV:0,score:0,gate:0,toastTimer:0};
const input={left:false,right:false,brake:false,jump:false};
const gates=[];const arms=[];const legs=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mat(color,roughness=.72,metalness=0,extra={}){return new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});}
function mesh(geometry,material,parent,position=[0,0,0],cast=true){const m=new THREE.Mesh(geometry,material);m.position.set(...position);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;}
function group(parent,position=[0,0,0]){const g=new THREE.Group();g.position.set(...position);parent.add(g);return g;}
function capsuleBetween(parent,a,b,radius,material){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),delta=B.clone().sub(A);const m=mesh(new THREE.CapsuleGeometry(radius,Math.max(.01,delta.length()-radius*2),4,8),material,parent,A.clone().add(B).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;}

function buildWorld(){
 const ice=mesh(new THREE.PlaneGeometry(34,190),mat(0xc6e0e8,.24,.12,{color:0xc6e0e8}),scene,[0,-.12,-52],false);ice.rotation.x=-Math.PI/2;ice.receiveShadow=true;
 const rink=mesh(new THREE.PlaneGeometry(200,220),mat(0xe6f0f1,.92),scene,[0,-.27,-54],false);rink.rotation.x=-Math.PI/2;
 const lane=mesh(new THREE.PlaneGeometry(11.5,175),new THREE.MeshStandardMaterial({color:0xe1f1f3,roughness:.25,metalness:.06,transparent:true,opacity:.52}),scene,[0,-.105,-53],false);lane.rotation.x=-Math.PI/2;
 const edgeMat=mat(0xf8fbfa,.8);for(const x of [-5.85,5.85]){const edge=mesh(new THREE.BoxGeometry(.13,.35,178),edgeMat,scene,[x,.02,-53],false);}
 const railMat=mat(0xadc4c9,.64,.18);for(const x of [-6.3,6.3]){mesh(new THREE.BoxGeometry(.12,.65,180),railMat,scene,[x,.18,-53],false);}
 const mountainMats=[mat(0xb7cbd0,.94),mat(0xc4d5d7,.95),mat(0xa9c1c8,.94)];
 for(let i=0;i<12;i++){const x=(i-5.5)*15,z=-58-(i%3)*13,h=18+(i*17%16),r=9+(i*7%5);const geo=new THREE.ConeGeometry(r,h,5);const peak=mesh(geo,mountainMats[i%3],scene,[x,h/2-1,z],false);peak.rotation.y=i*.7;}
 const treeMat=mat(0x294a4c,.95),snowMat=mat(0xe8f1ef,.95),trunkMat=mat(0x766e63,.9);
 for(let i=0;i<82;i++){const side=i%2?1:-1,z=6-(i*13%150),x=side*(8.7+(i*19%100)/16),height=4.4+(i*13%37)/10;const t=group(scene,[x,0,z]);mesh(new THREE.CylinderGeometry(.12,.23,height*.2,6),trunkMat,t,[0,height*.1,0],false);for(let j=0;j<3;j++){const h=height*(.53-j*.13),rad=height*(.25-j*.035);const c=mesh(new THREE.ConeGeometry(rad,h,7),treeMat,t,[0,height*.23+j*height*.19,0],false);c.rotation.y=i*.91;const cap=mesh(new THREE.ConeGeometry(rad*.72,h*.68,7),snowMat,t,[0,height*.28+j*height*.19,0],false);cap.rotation.y=i*.91;}}
 const gateMat=mat(0xe48465,.38,.08,{emissive:0x401006,emissiveIntensity:.15});const poleMat=mat(0xf4f4ed,.47,.1);
 for(let i=0;i<6;i++){const z=-16-i*17,x=[-2.1,1.65,-1.25,2.05,-1.8,1.1][i],g=group(scene,[x,0,z]);
  for(const side of [-1,1]){const pole=mesh(new THREE.CylinderGeometry(.065,.09,1.55,10),poleMat,g,[side*1.7,.76,0]);pole.rotation.z=side*.05;const orb=mesh(new THREE.SphereGeometry(.115,12,8),gateMat,g,[side*1.7,1.55,0]);}
  const bar=mesh(new THREE.CylinderGeometry(.055,.055,3.5,10),gateMat,g,[0,1.55,0]);bar.rotation.z=Math.PI/2;
  const flag=mesh(new THREE.PlaneGeometry(.48,.25),new THREE.MeshStandardMaterial({color:i%2?0x77aeb1:0xe48465,side:THREE.DoubleSide,roughness:.8}),g,[.6,1.35,.02]);flag.rotation.y=-.12;
  gates.push({x,z,group:g,passed:false});
 }
}

function fabricMaterial(base){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,128,128);
 for(let y=0;y<128;y+=3){ctx.fillStyle=`rgba(255,255,255,${y%6===0?.055:.022})`;ctx.fillRect(0,y,128,1);}
 for(let x=0;x<128;x+=4){ctx.fillStyle=`rgba(8,24,34,${x%8===0?.06:.025})`;ctx.fillRect(x,0,1,128);}
 const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2,2);
 return new THREE.MeshStandardMaterial({color:0xffffff,map:texture,roughness:.84,metalness:.015});
}
function ellipsoid(parent,material,position,scale,segments=20){const m=mesh(new THREE.SphereGeometry(1,segments,Math.max(12,Math.floor(segments*.7))),material,parent,position);m.scale.set(...scale);return m;}
function buildSkater(){
 const root=group(scene,[0,0,4]);
 const skin=mat(0xc78d70,.72),skinLight=mat(0xdba78b,.76),hair=mat(0x302b2b,.88),hairHi=mat(0x433b38,.85);
 const jacket=fabricMaterial('#164b5b'),pants=fabricMaterial('#172d3d'),glove=fabricMaterial('#263d49');
 const seamMat=mat(0x88b2b6,.8),dark=mat(0x101d27,.64),sole=mat(0x273943,.48),bladeMat=mat(0xc3d2d4,.22,.86),eyeMat=mat(0x293b40,.35),white=mat(0xf3f4ec,.68);
 const torso=group(root,[0,1.12,0]);
 // Tailored jacket: shaped chest, waist, shoulder panels and a high insulated collar.
 ellipsoid(torso,jacket,[0,.16,0],[.285,.39,.185],28);
 ellipsoid(torso,jacket,[0,-.12,.005],[.25,.22,.17],24);
 ellipsoid(torso,jacket,[0,.43,0],[.31,.17,.18],24);
 ellipsoid(torso,jacket,[0,.49,-.01],[.245,.09,.17],22);
 const zip=mesh(new THREE.BoxGeometry(.012,.55,.012),seamMat,torso,[0,.16,-.187]);
 const collar=mesh(new THREE.TorusGeometry(.17,.045,10,24),jacket,torso,[0,.52,0]);collar.rotation.x=Math.PI/2;
 // Jacket panel piping and articulated shoulder/arm assemblies.
 for(const side of [-1,1]){
  const seam=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.25,.36,-.06),new THREE.Vector3(side*.28,.12,-.145),new THREE.Vector3(side*.22,-.12,-.14)]);
  mesh(new THREE.TubeGeometry(seam,18,.008,6,false),seamMat,torso,[0,0,0],false);
  const shoulder=group(torso,[side*.29,.4,0]);
  ellipsoid(shoulder,jacket,[0,-.08,0],[.145,.19,.15],20);
  capsuleBetween(shoulder,[0,-.1,0],[side*.015,-.31,-.015],.105,jacket);
  const elbow=group(shoulder,[side*.015,-.31,-.015]);ellipsoid(elbow,jacket,[0,0,0],[.11,.105,.11],16);
  capsuleBetween(elbow,[0,0,0],[side*.015,-.24,-.025],.082,jacket);
  const cuff=mesh(new THREE.CylinderGeometry(.085,.088,.075,16),dark,elbow,[side*.015,-.21,-.025]);
  const hand=group(elbow,[side*.015,-.3,-.025]);ellipsoid(hand,glove,[0,-.015,-.012],[.09,.105,.072],18);
  // Five separated fingers and a thumb give the glove a believable silhouette.
  for(let f=0;f<4;f++){const x=(f-1.5)*.041;const len=[.075,.094,.088,.068][f];capsuleBetween(hand,[x,-.065,-.01],[x+side*.008,-.065-len,-.016],.018,glove);}
  capsuleBetween(hand,[side*.07,-.002,-.01],[side*.12,-.055,-.025],.025,glove);
  arms.push({s:side,shoulder,elbow});
 }
 // Natural face, ears, jaw, nose, eyes, brows and short swept-back hair.
 const head=group(torso,[0,.68,-.005]);
 ellipsoid(head,skin,[0,0,0],[.174,.222,.16],28);
 ellipsoid(head,skin,[0,-.105,-.012],[.139,.095,.14],24);
 for(const side of [-1,1]){
  ellipsoid(head,skinLight,[side*.174,-.012,0],[.038,.068,.043],16);
  ellipsoid(head,skinLight,[side*.065,.036,-.145],[.027,.019,.012],14);
  ellipsoid(head,eyeMat,[side*.065,.036,-.155],[.012,.012,.006],12);
  const brow=ellipsoid(head,hair,[side*.065,.073,-.148],[.036,.009,.012],12);brow.rotation.z=side*.1;
  ellipsoid(head,skinLight,[side*.094,-.055,-.09],[.05,.036,.035],14);
 }
 const nose=ellipsoid(head,skinLight,[0,-.005,-.172],[.031,.052,.036],16);nose.rotation.x=-.18;
 const mouth=mesh(new THREE.BoxGeometry(.06,.008,.008),mat(0x754b45,.8),head,[0,-.107,-.149]);
 ellipsoid(head,skinLight,[0,-.133,-.045],[.084,.033,.09],16);
 // Hair cap and swept crown; no helmet obscures the face.
 ellipsoid(head,hair,[0,.147,.015],[.178,.105,.17],24);
 ellipsoid(head,hairHi,[-.05,.207,.015],[.105,.038,.11],18).rotation.z=-.12;
 ellipsoid(head,hair,[0,.119,-.125],[.15,.047,.075],18);
 // Performance jacket details: padded shoulder patches, chest badge and cuffs.
 ellipsoid(torso,mat(0xe6eee9,.55),[.205,.34,-.12],[.065,.09,.018],16);
 ellipsoid(torso,mat(0xd98565,.48),[.205,.34,-.137],[.034,.052,.008],14);
 // Anatomical legs with cloth-covered thigh and shin segments.
 for(const side of [-1,1]){
  const hip=group(root,[side*.145,.82,0]);
  ellipsoid(hip,pants,[0,-.11,0],[.14,.215,.15],22);
  capsuleBetween(hip,[0,-.08,0],[side*.01,-.39,-.01],.115,pants);
  ellipsoid(hip,pants,[side*.01,-.4,-.01],[.105,.12,.11],18);
  const knee=group(hip,[side*.01,-.4,-.01]);
  capsuleBetween(knee,[0,0,0],[0,-.34,-.015],.084,pants);
  const shin=ellipsoid(knee,pants,[0,-.2,-.01],[.09,.19,.105],20);shin.rotation.x=-.04;
  // Slim technical ankle boot with reinforced toe, lacing and metal blade assembly.
  const boot=group(knee,[0,-.36,-.04]);
  ellipsoid(boot,dark,[0,.02,-.055],[.108,.145,.19],22);
  ellipsoid(boot,sole,[0,-.09,-.055],[.112,.035,.2],20);
  const tongue=ellipsoid(boot,mat(0x354956,.58),[0,.053,-.15],[.063,.095,.055],18);
  for(let lace=0;lace<4;lace++){
   const y=.1-lace*.039;const line=mesh(new THREE.CylinderGeometry(.006,.006,.075,6),white,boot,[0,y,-.202]);line.rotation.z=lace%2?.55:-.55;
  }
  const holder=mesh(new THREE.BoxGeometry(.075,.035,.32),mat(0x32434a,.34,.35),boot,[0,-.13,-.05]);
  const blade=mesh(new THREE.BoxGeometry(.024,.035,.39),bladeMat,boot,[0,-.168,-.055]);
  for(const z of [-.225,.115]){const tooth=mesh(new THREE.BoxGeometry(.027,.055,.035),bladeMat,boot,[0,-.172,z]);}
  legs.push({s:side,hip,knee,boot});
 }
 return {root,torso,head};
}

buildWorld();
const skater=buildSkater();
const {root,torso,head}=skater;
try{ui.best.textContent=String(Number(localStorage.getItem('glide-best')||0)).padStart(5,'0');}catch{}
function showToast(message){ui.toast.textContent=message;ui.toast.classList.add('show');game.toastTimer=1.35;}
function beginRun(){
 game.started=true;game.finished=false;game.elapsed=0;game.speed=0;game.vx=0;game.x=0;game.z=4;game.air=0;game.jumpV=0;game.score=0;game.gate=0;game.toastTimer=0;
 for(const g of gates)g.passed=false;
 ui.intro.classList.add('hidden');ui.finish.classList.add('hidden');ui.status.textContent='RUN IN PROGRESS';
 showToast('FIND YOUR EDGE');
}
function finish(){
 if(game.finished)return;game.finished=true;game.started=false;ui.finishCopy.textContent=game.score>3000?'A clean line from start to finish. Beautifully skated.':'Your next run is where the rhythm begins.';
 ui.finalScore.textContent=String(game.score).padStart(5,'0');ui.finish.classList.remove('hidden');ui.status.textContent='RUN COMPLETE';
 try{const best=Math.max(game.score,Number(localStorage.getItem('glide-best')||0));localStorage.setItem('glide-best',String(best));ui.best.textContent=String(best).padStart(5,'0');}catch{}
}
function jump(){if(game.started&&!game.finished&&game.air===0){game.jumpV=4.8;game.air=.001;}}
document.querySelector('#startBtn').addEventListener('click',beginRun);
document.querySelector('#retryBtn').addEventListener('click',beginRun);
const keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ShiftLeft:'brake',ShiftRight:'brake'};
addEventListener('keydown',e=>{if(keyMap[e.code]){input[keyMap[e.code]]=true;e.preventDefault();}if(e.code==='Space'){if(!e.repeat)jump();e.preventDefault();}if(e.code==='Enter'&&!game.started)beginRun();});
addEventListener('keyup',e=>{if(keyMap[e.code])input[keyMap[e.code]]=false;});
addEventListener('blur',()=>{input.left=input.right=input.brake=input.jump=false;});
for(const button of document.querySelectorAll('[data-control]')){
 const control=button.dataset.control;
 const down=e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);if(control==='jump')jump();else input[control]=true;};
 const up=e=>{e.preventDefault();if(control!=='jump')input[control]=false;};
 button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);
}
document.querySelector('#soundBtn').addEventListener('click',e=>{const enabled=e.currentTarget.dataset.muted==='true';e.currentTarget.dataset.muted=String(!enabled);e.currentTarget.style.opacity=enabled?'1':'.48';});

function update(dt){
 if(game.started&&!game.finished){
  game.elapsed+=dt;
  const targetSpeed=input.brake?2.2:9.25;
  game.speed=THREE.MathUtils.damp(game.speed,targetSpeed,input.brake?3.1:1.05,dt);
  const steer=(input.right?1:0)-(input.left?1:0);
  game.vx=THREE.MathUtils.damp(game.vx,steer*4.4,steer?2.8:2.1,dt);
  game.x+=game.vx*dt;
  if(Math.abs(game.x)>4.3){game.x=Math.sign(game.x)*4.3;game.vx*=-.34;game.speed=Math.max(2,game.speed-1.5);showToast('FIND YOUR EDGE');}
  game.z-=game.speed*dt;
  if(game.air>0){game.air+=game.jumpV*dt;game.jumpV-=12.2*dt;if(game.air<=0){game.air=0;game.jumpV=0;}}
  for(const g of gates){if(!g.passed&&game.z<=g.z){g.passed=true;game.gate++;const gap=Math.abs(game.x-g.x);if(gap<1.55){const clean=Math.max(0,1-Math.abs(game.vx)*.09);const points=Math.round((900+game.speed*35)*clean);game.score+=points;showToast(gap<.5?'PERFECT LINE  +'+points:'CLEAN GATE  +'+points);}else{game.speed=Math.max(2,game.speed-1.25);showToast('GATE MISSED  ·  RESET YOUR LINE');}}}
  if(game.z<-120)finish();
 }
 // Character-led movement with a stable torso and coordinated limbs.
 const stride=game.started?THREE.MathUtils.clamp(game.speed/9.25,0,1):0;
 const carve=THREE.MathUtils.clamp(game.vx/5,-1,1);
 root.position.set(THREE.MathUtils.damp(root.position.x,game.x,9,dt),game.air,game.z);
 root.rotation.y=THREE.MathUtils.damp(root.rotation.y,-carve*.16,5,dt);
 torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-carve*.075,5,dt);
 torso.rotation.x=game.started?-.035*stride:Math.sin(game.elapsed*1.7)*.008;
 head.rotation.z=-torso.rotation.z*.24;
 for(const {s,shoulder,elbow} of arms){const phase=game.elapsed*5.5+s*.7;shoulder.rotation.z=s*(-.11+carve*.15)+Math.sin(phase)*.035*stride;shoulder.rotation.x=-.08+Math.sin(phase)*.045*stride;elbow.rotation.z=s*(.12+Math.abs(carve)*.045)+Math.sin(phase+1)*.025*stride;}
 for(const {s,hip,knee,boot} of legs){const phase=game.elapsed*5.5+s*Math.PI;hip.rotation.x=Math.sin(phase)*.105*stride;hip.rotation.z=carve*.035;knee.rotation.x=.08+Math.max(0,Math.sin(phase))*.16*stride;boot.rotation.x=-knee.rotation.x*.27;boot.rotation.z=-carve*.035;}
 const camTarget=new THREE.Vector3(game.x*.76,.92+game.air*.34,game.z-3.15);
 const camPos=new THREE.Vector3(game.x*.58,2.8+game.air*.12,game.z+6.4);
 camera.position.lerp(camPos,1-Math.exp(-3.8*dt));camera.lookAt(camTarget);
 for(const g of gates){const intensity=g.passed?.015:.17;g.group.traverse(o=>{if(o.material&&o.material.emissive)o.material.emissiveIntensity=intensity;});}
 if(game.toastTimer>0){game.toastTimer-=dt;if(game.toastTimer<=0)ui.toast.classList.remove('show');}
 const kmh=Math.round(game.speed*3.6);ui.speed.textContent=String(kmh);ui.speedFill.style.width=`${Math.min(100,kmh/38*100)}%`;
 ui.score.textContent=String(game.score).padStart(5,'0');ui.gate.textContent=String(game.gate);
 const progress=THREE.MathUtils.clamp(-game.z/120,0,1);ui.progress.style.width=`${progress*100}%`;ui.distance.textContent=`${Math.max(0,Math.ceil(120+game.z))} M`;
}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.04,Math.max(.001,(now-game.lastFrame)/1000||.016));game.lastFrame=now;update(dt);renderer.render(scene,camera);}
requestAnimationFrame(frame);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));});
