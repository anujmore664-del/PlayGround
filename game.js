import * as THREE from 'three';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const tracks = [
  {name:'MONZA · GP',full:'Modern Grand Prix Circuit',tag:'ITALIAN GRAND PRIX',sky:0x667b8a,ground:0x263629,road:0x292d31,accent:0xd8ff3e,weather:'SUNNY',length:'5.79 KM'},
  {name:'NEON HARBOR',full:'Night City Racing Circuit',tag:'HARBOR NIGHT RUN',sky:0x101a32,ground:0x101c22,road:0x202833,accent:0x45d9ff,weather:'NIGHT',length:'4.82 KM'},
  {name:'SILVERSTORM',full:'Rainy Formula Racing Circuit',tag:'SILVERSTONE · WET',sky:0x52616d,ground:0x24332c,road:0x333a40,accent:0x65c9ff,weather:'HEAVY RAIN',length:'5.89 KM'},
  {name:'DUNE RUN',full:'Desert Racing Track',tag:'SAHARA DESERT',sky:0xc69a68,ground:0x9f784c,road:0x39342e,accent:0xffbd55,weather:'SUNNY',length:'6.14 KM'},
  {name:'EAGLE PASS',full:'Mountain Racing Circuit',tag:'ALPINE GRAND PRIX',sky:0x667f8b,ground:0x334439,road:0x292d31,accent:0xd8ff3e,weather:'CLOUDY',length:'5.12 KM'},
  {name:'TITAN ARENA',full:'Professional Stadium Circuit',tag:'TITAN STADIUM',sky:0x8b8190,ground:0x394039,road:0x292d31,accent:0xff665e,weather:'SUNSET',length:'4.60 KM'}
];

const cars = [
  {name:'ARX-01',team:'SCUDERIA',color:0xd73435,top:0xf7f0e8,handling:1,power:1},
  {name:'VORTEX V8',team:'NORTHSTAR GP',color:0x197bd1,top:0xe9f1f6,handling:1.05,power:.96},
  {name:'SPECTRE 09',team:'NIGHTWAVE',color:0x282c38,top:0x52e4cc,handling:1.12,power:.94},
  {name:'BOLT R',team:'VOLT MOTORSPORT',color:0xe8d33a,top:0x17202c,handling:.96,power:1.08},
  {name:'MISTRAL',team:'AZURE RACING',color:0x29aaa8,top:0xf6f5e9,handling:1.08,power:.97},
  {name:'FALCON 7',team:'ARROW WORKS',color:0xd96828,top:0x20252d,handling:1.01,power:1.05},
  {name:'NOVA GT',team:'ORBITAL',color:0x7736c6,top:0xe2caff,handling:1.09,power:.99},
  {name:'PHANTOM',team:'BLACKLINE',color:0x25282e,top:0xe45050,handling:1.02,power:1.03},
  {name:'AURORA X',team:'POLARIS GP',color:0x98c7d5,top:0x24323e,handling:1.06,power:.98},
  {name:'TURBO ACE',team:'APEX JUNIOR',color:0x54a64b,top:0xe8e8dd,handling:.98,power:1.02}
];

let trackIndex=0, carIndex=0, carColor=null, weatherOverride=null;
let upgrades={power:0,accel:0,handling:0,brakes:0};
let mode='quick', playing=false, paused=false, camMode=0;
let raceTime=0, playerS=0, playerSpeed=0, steer=0, lateral=0, lateralVel=0, lap=1, finished=false;
let lastFrame=performance.now(), frame=0;
const held={left:false,right:false,brake:false,gas:false};
const keys=new Set();
let audioCtx=null, engineOsc=null, engineGain=null;

const scene=new THREE.Scene();
const canvas=$('#world');
let renderer,camera,worldGroup,carGroup,playerMesh;
let ai=[];

renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
renderer.outputColorSpace=THREE.SRGBColorSpace;
camera=new THREE.PerspectiveCamera(46,innerWidth/innerHeight,.1,500);

scene.add(new THREE.HemisphereLight(0xc7d9ed,0x182117,2.1));
const sun=new THREE.DirectionalLight(0xffe7c1,3.5);
sun.position.set(-45,70,28); sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-115; sun.shadow.camera.right=115;
sun.shadow.camera.top=115; sun.shadow.camera.bottom=-115;
scene.add(sun);
scene.add(new THREE.AmbientLight(0x8297ad,.35));

const mat=(color,rough=.55,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const roadMat=mat(0x292d31,.89), curbRed=mat(0xe6e8e6,.75), curbAlt=mat(0xd83d3b,.8);
const barrierMat=mat(0xc7c9c4,.48,.38), tireMat=mat(0x101215,.8);
const glassMat=new THREE.MeshPhysicalMaterial({color:0x162630,roughness:.17,metalness:.45,clearcoat:1,transparent:true,opacity:.92});

function path(t){return new THREE.Vector3(70*Math.cos(t)+8*Math.cos(2*t),0,43*Math.sin(t));}
const pathSamples=[];
let totalLength=0;

function buildPath(){
  pathSamples.length=0; totalLength=0; let prev;
  for(let i=0;i<=1600;i++){
    const t=i/1600*Math.PI*2,p=path(t);
    if(prev) totalLength+=p.distanceTo(prev);
    pathSamples.push({t,s:totalLength,p}); prev=p;
  }
}
buildPath();

function atDistance(s,lane=0){
  s=((s%totalLength)+totalLength)%totalLength;
  let lo=0,hi=pathSamples.length-1;
  while(lo<hi){let mid=(lo+hi)>>1;if(pathSamples[mid].s<s)lo=mid+1;else hi=mid;}
  const a=pathSamples[Math.max(0,lo-1)],b=pathSamples[lo];
  const f=(s-a.s)/Math.max(.001,b.s-a.s);
  const p=a.p.clone().lerp(b.p,f);
  const tangent=b.p.clone().sub(a.p).normalize();
  const normal=new THREE.Vector3(-tangent.z,0,tangent.x);
  p.addScaledVector(normal,lane);
  return{p,tangent,normal,t:b.t};
}

function box(parent,w,h,d,material,x=0,y=0,z=0){
  const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o;
}

function makeCar(index,player=false){
  const data=cars[index],group=new THREE.Group();
  const body=mat(carColor&&player?carColor:data.color,.27,.42);
  const accent=mat(data.top,.3,.28),carbon=mat(0x11151b,.35,.5),metal=mat(0xaeb6bb,.24,.84);
  box(group,1.65,.3,3.5,body,0,.63,0);
  const nose=new THREE.Mesh(new THREE.CylinderGeometry(.12,.53,2.25,5),body);
  nose.rotation.x=Math.PI/2; nose.position.set(0,.65,-2.05); nose.scale.set(1,.72,1); group.add(nose);
  const tub=new THREE.Mesh(new THREE.SphereGeometry(.68,16,10),accent); tub.scale.set(.48,.54,.77); tub.position.set(0,.9,-.25); group.add(tub);
  const cockpit=new THREE.Mesh(new THREE.SphereGeometry(.43,16,10),glassMat); cockpit.scale.set(.75,.62,1); cockpit.position.set(0,1.16,-.24); group.add(cockpit);
  box(group,2.8,.13,.48,carbon,0,.78,-3.05); box(group,2.36,.12,.48,body,0,.9,-3.02);
  box(group,2.35,.12,.47,carbon,0,.53,1.55); box(group,.12,.48,.5,body,-1.13,.76,1.55); box(group,.12,.48,.5,body,1.13,.76,1.55);
  const wheels=[];
  for(const x of[-1,1]){
    box(group,.19,.47,.66,body,x*1.02,.57,-.45);
    for(const z of[-1.7,1.05]){
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.34,20),tireMat);
      wheel.rotation.z=Math.PI/2; wheel.position.set(x*1.17,.46,z); wheel.castShadow=true; group.add(wheel); wheels.push(wheel);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.355,16),metal); hub.rotation.z=Math.PI/2; hub.position.set(x*1.17,.46,z); group.add(hub);
    }
  }
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.32,.045,8,18,Math.PI),metal); halo.rotation.z=Math.PI; halo.position.set(0,1.32,-.25); group.add(halo);
  group.userData={wheelMeshes:wheels,data}; return group;
}

function stripGeometry(center,width,material,y=0){
  const verts=[],indices=[],n=720;
  for(let i=0;i<=n;i++){
    const pt=atDistance(totalLength*i/n);
    for(const d of[center-width/2,center+width/2]){const p=pt.p.clone().addScaledVector(pt.normal,d);verts.push(p.x,y,p.z);}
  }
  for(let i=0;i<n;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3)); g.setIndex(indices); g.computeVertexNormals();
  const m=new THREE.Mesh(g,material); m.receiveShadow=true; worldGroup.add(m);
}

function buildWorld(){
  if(worldGroup) scene.remove(worldGroup);
  worldGroup=new THREE.Group(); carGroup=new THREE.Group(); scene.add(worldGroup); scene.add(carGroup);
  const t=tracks[trackIndex];
  scene.background=new THREE.Color(t.sky); scene.fog=new THREE.FogExp2(t.sky,.0027);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260),mat(t.ground,.95)); ground.rotation.x=-Math.PI/2; ground.position.y=-.12; ground.receiveShadow=true; worldGroup.add(ground);
  stripGeometry(0,14,roadMat,-.06);
  stripGeometry(-5.9,1.15,curbRed,-.02); stripGeometry(5.9,1.15,curbAlt,-.02);
  stripGeometry(-7.7,.55,barrierMat,.08); stripGeometry(7.7,.55,barrierMat,.08);
  for(let i=0;i<150;i+=5){
    const p=atDistance(totalLength*i/150);
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,2.2,8),barrierMat);
    post.position.copy(p.p).add(new THREE.Vector3(0,1,-0)); post.position.addScaledVector(p.normal,8.7); worldGroup.add(post);
  }
  const wet=(weatherOverride||t.weather)==='HEAVY RAIN';
  if(wet){
    const rainCount=900,positions=new Float32Array(rainCount*3);
    for(let i=0;i<rainCount;i++){positions[i*3]=(Math.random()-.5)*120;positions[i*3+1]=Math.random()*38;positions[i*3+2]=(Math.random()-.5)*120;}
    const rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const points=new THREE.Points(rg,new THREE.PointsMaterial({color:0xaad8ff,size:.09,transparent:true,opacity:.65})); points.userData.rain=true; worldGroup.add(points);
  }
}

function spawnCars(){
  ai.forEach(a=>carGroup?.remove(a.obj)); ai=[];
  carGroup?.clear();
  playerMesh=makeCar(carIndex,true); carGroup.add(playerMesh);
  for(let i=0;i<9;i++){
    const obj=makeCar((i+carIndex+1)%cars.length,false); carGroup.add(obj);
    ai.push({obj,s:-totalLength*(i+1)/70,lane:(i%2?-1:1)*(2.2+Math.floor(i/2)*1.15),speed:35+i*.7,base:36+i*.9});
  }
}

function setCarLabel(){
  $('#car-title').textContent=`${cars[carIndex].name} · ${cars[carIndex].team}`;
  $('#menu-track').textContent=tracks[trackIndex].name;
}

function formatTime(ms){const m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60,n=Math.floor(ms%1000);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(n).padStart(3,'0')}`;}
function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(el._timer);el._timer=setTimeout(()=>el.classList.remove('show'),1800);}
function playBeep(freq=660,duration=.08){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=freq;o.connect(g);g.connect(audioCtx.destination);g.gain.setValueAtTime(.035,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.start();o.stop(audioCtx.currentTime+duration+.01);}

function startEngine(){
  if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();engineOsc=audioCtx.createOscillator();engineGain=audioCtx.createGain();engineOsc.type='sawtooth';engineOsc.frequency.value=55;engineGain.gain.value=.008;engineOsc.connect(engineGain);engineGain.connect(audioCtx.destination);engineOsc.start();}
  if(audioCtx.state==='suspended')audioCtx.resume();
}

function closePanel(){ $('#panel').classList.remove('open'); }
function showPanel(title,sub,html){$('#panel-title').textContent=title;$('#panel-sub').textContent=sub;$('#panel-content').innerHTML=html;$('#panel').classList.add('open');}

function garage(){
  showPanel('CAR GARAGE','Tune your machine.',`<div class="cards">${cars.map((c,i)=>`<button class="choice ${i===carIndex?'active':''}" data-car="${i}"><strong>${c.name}</strong><small>${c.team}</small></button>`).join('')}</div><div class="dialog-actions"><button class="btn primary" data-action="race"><span>RACE THIS MACHINE</span><span>↗</span></button></div>`);
}

function trackPicker(){
  showPanel('TRACK SELECTION','Choose your battleground.',`<div class="cards">${tracks.map((t,i)=>`<button class="choice ${i===trackIndex?'active':''}" data-track="${i}"><strong>${t.name}</strong><small>${t.length} · ${t.weather}</small></button>`).join('')}</div><div class="dialog-actions"><button class="btn primary" data-action="race"><span>LOAD TRACK</span><span>↗</span></button></div>`);
}

function settings(){
  showPanel('SETTINGS','Calibrate your race.',`<div class="choice active"><strong>CAMERA</strong><small>Press C or use the CAM control to change view.</small></div><div class="choice"><strong>CONTROLS</strong><small>Keyboard: W/A/S/D or arrows · C for camera · Esc for pause.</small></div><div class="choice"><strong>QUALITY</strong><small>Adaptive rendering enabled for mobile and desktop.</small></div>`);
}

function startRace(){
  closePanel(); startEngine(); playing=true; paused=false; finished=false; raceTime=0; playerS=0; playerSpeed=0; lateral=0; lateralVel=0; lap=1;
  buildWorld(); spawnCars(); setCarLabel();
  $('#menu').style.opacity='0'; $('#menu').style.pointerEvents='none'; $('#shade').style.opacity='.15'; $('#hud').classList.add('show');
  let n=3; const cd=$('#countdown');cd.textContent=n;cd.classList.add('show');
  const timer=setInterval(()=>{n--; if(n>0)cd.textContent=n;else if(n===0){cd.textContent='GO';playing=true;}else{clearInterval(timer);cd.classList.remove('show');}},700);
}

function pauseGame(){if(!playing||finished)return;paused=!paused;if(paused){showPanel('RACE PAUSED','Your session is on hold.',`<div class="dialog-actions"><button class="btn primary" data-action="resume"><span>RESUME RACE</span><span>▶</span></button></div>`);}else closePanel();}

function finishRace(){
  if(finished)return; finished=true; playing=false;
  $('#finish-copy').textContent=`P${1+ai.filter(x=>x.s>playerS).length} · 03 LAPS · ${formatTime(raceTime)}`;
  $('#finish').classList.add('show'); $('#hud').classList.remove('show');
}

function home(){
  playing=false; finished=false; paused=false; raceTime=0; playerS=0; playerSpeed=0; lap=1;
  $('#finish').classList.remove('show'); $('#hud').classList.remove('show'); $('#menu').style.opacity='1'; $('#menu').style.pointerEvents='auto'; $('#shade').style.opacity='1';
  closePanel(); buildWorld(); spawnCars(); setCarLabel();
}

function updatePhysics(dt){
  const wet=(weatherOverride||tracks[trackIndex].weather)==='HEAVY RAIN';
  const grip=(wet?.76:1)*(cars[carIndex].handling+upgrades.handling*.035);
  const offroad=Math.abs(lateral)>5.8;
  const throttle=held.gas||keys.has('ArrowUp')||keys.has('KeyW');
  const brake=held.brake||keys.has('ArrowDown')||keys.has('KeyS');
  const left=held.left||keys.has('ArrowLeft')||keys.has('KeyA');
  const right=held.right||keys.has('ArrowRight')||keys.has('KeyD');
  const power=cars[carIndex].power+upgrades.power*.045;
  const accel=throttle?17*(1+upgrades.accel*.12)*power:0;
  const braking=brake?30*(1+upgrades.brakes*.12):0;
  playerSpeed+=(accel-braking-(playerSpeed>0?1.05:0))*dt;
  playerSpeed=Math.max(0,Math.min(playerSpeed,83+upgrades.power*4));
  const steering=Number(right)-Number(left); steer+=(steering-steer)*Math.min(1,dt*8);
  const steerResponse=(.7+playerSpeed/84)*grip;
  lateralVel+=steer*steerResponse*dt*5.5; lateralVel-=lateralVel*dt*(offroad?1.4:3.8);
  if(!steering) lateralVel-=lateralVel*dt*2.5;
  lateral+=lateralVel*dt;
  if(Math.abs(lateral)>6.5){lateral=Math.sign(lateral)*6.5;lateralVel*=-.35;playerSpeed*=.985;}

  const prev=playerS; playerS+=playerSpeed*dt;
  lap=Math.floor(playerS/totalLength)+1;
  if(playerS>=totalLength*3){lap=3;finishRace();}
  if(lap!==Math.floor(prev/totalLength)+1&&playerS>prev){playBeep(660);toast(`LAP ${lap} / 3`);}

  for(let i=0;i<ai.length;i++){
    const a=ai[i]; let target=a.base;
    if(a.s%totalLength>totalLength*.35&&a.s%totalLength<totalLength*.48)target*=.82;
    a.speed+=(target-a.speed)*dt*.35; a.s+=a.speed*dt;
    const pt=atDistance(a.s,a.lane); a.obj.position.set(pt.p.x,.06,pt.p.z);
    a.obj.rotation.y=Math.atan2(-pt.tangent.x,-pt.tangent.z);
    for(const w of a.obj.userData.wheelMeshes)w.rotation.x-=a.speed*dt*1.6;
  }
  const pp=atDistance(playerS,lateral); playerMesh.position.set(pp.p.x,.06,pp.p.z);
  playerMesh.rotation.y=Math.atan2(-pp.tangent.x,-pp.tangent.z)+steer*Math.min(.15,playerSpeed*.0015);
  for(const w of playerMesh.userData.wheelMeshes)w.rotation.x-=playerSpeed*dt*1.8;

  if(engineOsc&&audioCtx){engineOsc.frequency.setTargetAtTime(48+playerSpeed*3.1,audioCtx.currentTime,.08);engineGain.gain.setTargetAtTime(.006+playerSpeed/9000,audioCtx.currentTime,.1);}
  $('#speed').textContent=String(Math.round(playerSpeed*3.6)).padStart(3,'0');
  $('#lap').textContent=lap; $('#timer').textContent=formatTime(raceTime);
  $('#gear').textContent=playerSpeed<5?'N':Math.min(8,Math.floor(playerSpeed/11)+1);
  $('#rpmbar').style.width=`${Math.min(100,(playerSpeed%11)/11*100)}%`;
  $('#place').textContent=String(1+ai.filter(x=>x.s>playerS).length).padStart(2,'0');
}

function updateMenuCar(dt){
  if(!playerMesh)return;
  const p=atDistance(frame*.45); playerMesh.position.set(p.p.x,.06,p.p.z);
  playerMesh.rotation.y=Math.atan2(-p.tangent.x,-p.tangent.z);
}

function updateCamera(dt){
  if(!playerMesh)return;
  if(playing){
    const p=atDistance(playerS,lateral),target=new THREE.Vector3(p.p.x,p.p.y+.7,p.p.z);
    const back=camMode===0?12:camMode===1?.6:camMode===2?2.4:19;
    const height=camMode===0?5.3:camMode===1?1.25:camMode===2?1:8;
    let desired;
    if(camMode===1)desired=target.clone().add(p.tangent.clone().multiplyScalar(.4)).add(new THREE.Vector3(0,height,0));
    else if(camMode===2)desired=target.clone().add(p.tangent.clone().multiplyScalar(2)).add(new THREE.Vector3(0,height,0));
    else desired=target.clone().addScaledVector(p.tangent,-back).add(new THREE.Vector3(0,height,0));
    camera.position.lerp(desired,1-Math.exp(-dt*(camMode===3?1.5:4.2)));
    camera.lookAt(target.clone().addScaledVector(p.tangent,camMode===1?18:camMode===2?20:8));
  }else{
    const p=atDistance(0),target=p.p.clone().add(new THREE.Vector3(0,.6,0));
    const desired=target.clone().add(new THREE.Vector3(19,11,25));
    camera.position.lerp(desired,1-Math.exp(-dt*1.4)); camera.lookAt(target);
  }
}

function drawMap(){
  const c=$('#minimap'); if(!c)return;
  const ctx=c.getContext('2d'),w=c.width,h=c.height;ctx.clearRect(0,0,w,h);
  ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=7;ctx.beginPath();
  for(let i=0;i<=300;i++){const p=path(i/300*Math.PI*2),x=w/2+p.x*.72,y=h/2+p.z*.72;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.stroke();
  ctx.strokeStyle='#d8ff3e';ctx.lineWidth=1.2;ctx.stroke();
  function dot(s,l,color,r){const q=atDistance(s,l).p;ctx.fillStyle=color;ctx.beginPath();ctx.arc(w/2+q.x*.72,h/2+q.z*.72,r,0,Math.PI*2);ctx.fill();}
  dot(playerS,lateral,'#d8ff3e',3.5); ai.forEach(a=>dot(a.s,a.lane,'#f35f58',2.3));
}

window.addEventListener('keydown',e=>{
  keys.add(e.code); if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(e.code==='Escape')pauseGame();
  if(e.code==='KeyC'&&playing){camMode=(camMode+1)%4;toast(['CHASE CAM','COCKPIT CAM','BUMPER CAM','CINEMATIC CAM'][camMode]);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));

$$('[data-hold]').forEach(b=>{
  const k=b.dataset.hold;
  const down=e=>{e.preventDefault();held[k]=true;b.setPointerCapture?.(e.pointerId);};
  const up=e=>{e.preventDefault();held[k]=false;};
  b.addEventListener('pointerdown',down); b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up); b.addEventListener('lostpointercapture',up);
});

document.addEventListener('click',e=>{
  const choice=e.target.closest('[data-car], [data-track]');
  if(choice?.dataset.car){carIndex=Number(choice.dataset.car);garage();setCarLabel();}
  if(choice?.dataset.track){trackIndex=Number(choice.dataset.track);weatherOverride=null;trackPicker();setCarLabel();buildWorld();spawnCars();}
  const act=e.target.closest('[data-action]')?.dataset.action;
  if(!act)return;
  if(act==='race'||act==='quick')startRace();
  if(act==='career')showPanel('CAREER MODE','Your rookie season starts now.',`<div class="choice active"><strong>ROAD TO THE APEX</strong><small>Race three championship rounds and earn upgrades.</small></div><div class="dialog-actions"><button class="btn primary" data-action="race"><span>BEGIN CHAMPIONSHIP</span><span>↗</span></button></div>`);
  if(act==='garage')garage(); if(act==='tracks')trackPicker(); if(act==='settings')settings();
  if(act==='camera'){camMode=(camMode+1)%4;toast(['CHASE CAM','COCKPIT CAM','BUMPER CAM','CINEMATIC CAM'][camMode]);}
  if(act==='pause')pauseGame(); if(act==='resume'){closePanel();paused=false;playing=!finished;startEngine();}
  if(act==='home')home(); if(act==='exit')toast('RACING SESSION SAVED');
});
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closePanel();});

window.addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});

function animate(now){
  requestAnimationFrame(animate);
  const dt=Math.min(.04,(now-lastFrame)/1000||.016);lastFrame=now;frame++;
  if(playing&&!paused){raceTime+=dt*1000;updatePhysics(dt);}else updateMenuCar(dt);
  updateCamera(dt); if(playing)drawMap(); renderer.render(scene,camera);
}

buildWorld();spawnCars();setCarLabel();camera.position.set(97,11,25);camera.lookAt(78,0,0);requestAnimationFrame(animate);

const loadSteps=['BUILDING THE GRID','WARMING THE POWER UNIT','CALIBRATING TELEMETRY','LIGHTS OUT'];
let load=0;
const loader=setInterval(()=>{
  load=Math.min(100,load+Math.ceil(Math.random()*7)); $('#loadbar').style.width=load+'%';$('#loadpct').textContent=String(load).padStart(2,'0')+'%';
  $('#loadstatus').textContent=load<30?loadSteps[0]:load<60?loadSteps[1]:load<88?loadSteps[2]:loadSteps[3];
  if(load>=100){clearInterval(loader);setTimeout(()=>$('#loading').classList.add('hide'),350);}
},90);
