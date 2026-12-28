import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.1/build/three.module.js';

const mount=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x86b9d1);
scene.fog=new THREE.Fog(0x86b9d1,150,430);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;mount.appendChild(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xc9f0ff,0x263344,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffd5a5,3.2);sun.position.set(-80,120,-100);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-160;sun.shadow.camera.right=160;sun.shadow.camera.top=160;sun.shadow.camera.bottom=-160;scene.add(sun);
const fill=new THREE.DirectionalLight(0x49cfff,1.1);fill.position.set(100,50,80);scene.add(fill);
const world=new THREE.Group();scene.add(world);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1100,900),new THREE.MeshStandardMaterial({color:0x526d61,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.42;ground.receiveShadow=true;world.add(ground);
const ocean=new THREE.Mesh(new THREE.PlaneGeometry(1000,750),new THREE.MeshStandardMaterial({color:0x246e91,roughness:.28,metalness:.18,transparent:true,opacity:.93}));ocean.rotation.x=-Math.PI/2;ocean.position.set(0,-.55,-270);world.add(ocean);
const sunDisk=new THREE.Mesh(new THREE.CircleGeometry(18,48),new THREE.MeshBasicMaterial({color:0xffbd83}));sunDisk.position.set(-155,73,-350);sunDisk.lookAt(camera.position);world.add(sunDisk);

const segments=240,roadWidth=15;
const centers=[],tangents=[],normals=[];
for(let i=0;i<segments;i++){
  const t=i/segments*Math.PI*2;
  centers.push(new THREE.Vector3(62*Math.cos(t),.13,43*Math.sin(t)+7*Math.sin(2*t)));
}
for(let i=0;i<segments;i++){
  const tangent=centers[(i+1)%segments].clone().sub(centers[(i-1+segments)%segments]).normalize();
  tangents.push(tangent);normals.push(new THREE.Vector3(tangent.z,0,-tangent.x).normalize());
}
function stripGeometry(halfWidth,yOffset=0){
  const positions=[],indices=[];
  for(let i=0;i<segments;i++){
    const c=centers[i],n=normals[i];positions.push(c.x+n.x*halfWidth,c.y+yOffset,c.z+n.z*halfWidth,c.x-n.x*halfWidth,c.y+yOffset,c.z-n.z*halfWidth);
    const j=(i+1)%segments,a=i*2,b=a+1,d=j*2,cx=d+1;indices.push(a,b,d,b,cx,d);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
const road=new THREE.Mesh(stripGeometry(roadWidth/2),new THREE.MeshStandardMaterial({color:0x303b49,roughness:.78,metalness:.12,side:THREE.DoubleSide}));road.receiveShadow=true;world.add(road);
const shoulder=new THREE.Mesh(stripGeometry(roadWidth/2+1.5,-.025),new THREE.MeshStandardMaterial({color:0xd9d7c8,roughness:1,side:THREE.DoubleSide}));world.add(shoulder);
const curbMatA=new THREE.MeshStandardMaterial({color:0xff4d8d,roughness:.65,emissive:0x39071b});
const curbMatB=new THREE.MeshStandardMaterial({color:0xf5f2e7,roughness:.7});
for(let side of [-1,1])for(let i=0;i<segments;i+=3){
  const c=centers[i],n=normals[i],w=roadWidth/2+.63;const curb=new THREE.Mesh(new THREE.BoxGeometry(1.7,.18,.76),((i/3)%2?curbMatA:curbMatB));curb.position.set(c.x+n.x*w,.21,c.z+n.z*w);curb.rotation.y=Math.atan2(tangents[i].x,tangents[i].z);curb.castShadow=true;world.add(curb);
}
const edgeMat=new THREE.MeshBasicMaterial({color:0xb8e6e9});
for(let side of [-1,1]){const edge=new THREE.Mesh(stripGeometry(roadWidth/2-.45,.045),edgeMat);edge.scale.x=1;edge.position.x=0;world.add(edge);}
// Dashed center line segments create a clear racing line without hiding the asphalt.
const dashMat=new THREE.MeshBasicMaterial({color:0xf8e8b6});
for(let i=0;i<segments;i+=8){const c=centers[i],d=new THREE.Mesh(new THREE.BoxGeometry(.16,.035,3.1),dashMat);d.position.set(c.x,.19,c.z);d.rotation.y=Math.atan2(tangents[i].x,tangents[i].z);world.add(d);}

const boostGatePositions=[];const gates=[];
for(const idx of [30,82,143,198]){
  const c=centers[idx],t=tangents[idx],n=normals[idx];boostGatePositions.push(c.clone());
  const group=new THREE.Group();group.position.copy(c);group.rotation.y=Math.atan2(t.x,t.z);world.add(group);
  const cyan=new THREE.MeshStandardMaterial({color:0x62f5ff,emissive:0x17cde8,emissiveIntensity:2.5,metalness:.25,roughness:.28});
  for(const x of [-roadWidth*.47,roadWidth*.47]){const post=new THREE.Mesh(new THREE.BoxGeometry(.28,5.4,.32),cyan);post.position.set(x,2.7,0);group.add(post);}
  const beam=new THREE.Mesh(new THREE.BoxGeometry(roadWidth, .3,.34),cyan);beam.position.y=5.35;group.add(beam);
  const arch=new THREE.Mesh(new THREE.TorusGeometry(4.5,.11,8,36,Math.PI),new THREE.MeshBasicMaterial({color:0x74f7ff}));arch.position.y=1.2;arch.rotation.z=Math.PI;group.add(arch);
  const pad=new THREE.Mesh(new THREE.BoxGeometry(roadWidth-1,.035,2.5),new THREE.MeshBasicMaterial({color:0x27eaff,transparent:true,opacity:.44,emissive:0x12c6e8}));pad.position.y=.12;group.add(pad);
  gates.push(group);
}

// Coastal palms, low-rise resort blocks, and lamps establish scale around the circuit.
const palmTrunk=new THREE.MeshStandardMaterial({color:0x785b48,roughness:1});
const palmLeaf=new THREE.MeshStandardMaterial({color:0x286d61,roughness:.85,side:THREE.DoubleSide});
const buildingMats=[0x30475b,0x596a76,0x786a64,0x324f60].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.82}));
const windowMat=new THREE.MeshStandardMaterial({color:0xffd18c,emissive:0x7d4720,emissiveIntensity:.55});
for(let i=0;i<segments;i+=9){
  const c=centers[i],n=normals[i];
  for(const side of [-1,1]){
    const p=c.clone().addScaledVector(n,side*(roadWidth/2+12+Math.random()*7));
    if(i%18===0){
      const h=7+Math.random()*15,w=7+Math.random()*8,dep=7+Math.random()*7;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,dep),buildingMats[(i/9|0)%buildingMats.length]);b.position.set(p.x,h/2-.3,p.z);b.castShadow=true;b.receiveShadow=true;world.add(b);
      for(let y=2.2;y<h-1;y+=2.8)for(let x=-w/2+1.3;x<w/2-.5;x+=2.6){const win=new THREE.Mesh(new THREE.BoxGeometry(.8,1.15,.06),windowMat);win.position.set(p.x+x,y,p.z+dep/2+.04);world.add(win);}
    }else{
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,5.2,7),palmTrunk);trunk.position.set(p.x,2.6,p.z);trunk.rotation.z=(Math.random()-.5)*.16;trunk.castShadow=true;world.add(trunk);
      const crown=new THREE.Group();crown.position.set(p.x,5.05,p.z);world.add(crown);
      for(let k=0;k<7;k++){const a=k/7*Math.PI*2;const leaf=new THREE.Mesh(new THREE.ConeGeometry(.54,5.5,5),palmLeaf);leaf.position.set(Math.sin(a)*1.75,0,Math.cos(a)*1.75);leaf.rotation.z=Math.cos(a)*1.12;leaf.rotation.x=Math.sin(a)*1.12;leaf.rotation.y=a;leaf.castShadow=true;crown.add(leaf);}
    }
    if(i%24===0){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,6,8),new THREE.MeshStandardMaterial({color:0x36434d,metalness:.65,roughness:.35}));pole.position.set(p.x+side*2,3,p.z+side*2);world.add(pole);const lamp=new THREE.Mesh(new THREE.SphereGeometry(.22,12,8),new THREE.MeshBasicMaterial({color:0xffe6be}));lamp.position.set(p.x+side*2,6,p.z+side*2);world.add(lamp);}
  }
}

const kart=new THREE.Group();scene.add(kart);
const bodyMat=new THREE.MeshStandardMaterial({color:0x12b9d4,metalness:.42,roughness:.28});
const darkMat=new THREE.MeshStandardMaterial({color:0x101a28,metalness:.4,roughness:.42});
const pinkMat=new THREE.MeshStandardMaterial({color:0xff4d8d,emissive:0xff246c,emissiveIntensity:1.6,metalness:.25,roughness:.28});
const glowMat=new THREE.MeshBasicMaterial({color:0x45f4ff});
function part(parent,geometry,material,pos,scale){const m=new THREE.Mesh(geometry,material);m.position.set(...pos);if(scale)m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
part(kart,new THREE.BoxGeometry(2.35,.58,3.55),bodyMat,[0,.82,0]);
part(kart,new THREE.BoxGeometry(2.08,.22,1.16),pinkMat,[0,1.18,.85]);
part(kart,new THREE.BoxGeometry(1.62,.42,1.42),darkMat,[0,1.22,-.58]);
part(kart,new THREE.BoxGeometry(1.75,.12,.34),glowMat,[0,.55,1.65]);
for(const side of [-1,1]){part(kart,new THREE.BoxGeometry(.17,.18,2.15),pinkMat,[side*1.14,.67,-.05]);part(kart,new THREE.BoxGeometry(.24,.16,.3),new THREE.MeshBasicMaterial({color:0xffffff}),[side*.78,1.02,1.43]);}
const seat=part(kart,new THREE.BoxGeometry(.72,.72,.72),darkMat,[0,1.5,-.55]);seat.rotation.x=-.14;
const driver=new THREE.Group();driver.position.set(0,1.75,-.38);kart.add(driver);
part(driver,new THREE.SphereGeometry(.39,16,12),new THREE.MeshStandardMaterial({color:0x35283b,roughness:.65}),[0,.12,0],[1,.92,.82]);
part(driver,new THREE.SphereGeometry(.34,18,14),new THREE.MeshStandardMaterial({color:0xffcb9c,roughness:.76}),[0,.68,.09]);
part(driver,new THREE.SphereGeometry(.38,18,12),new THREE.MeshStandardMaterial({color:0xffcf4e,metalness:.24,roughness:.35}),[0,.83,.03],[1,.73,.96]);
part(driver,new THREE.BoxGeometry(.46,.13,.14),darkMat,[0,.71,.37]);
const wheels=[];const tireMat=new THREE.MeshStandardMaterial({color:0x11151d,roughness:.88});const hubMat=new THREE.MeshStandardMaterial({color:0x8cabc0,metalness:.82,roughness:.26});
for(const x of [-1.12,1.12])for(const z of [-1.13,1.13]){const g=new THREE.Group();g.position.set(x,.48,z);kart.add(g);const tire=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.35,18),tireMat);tire.rotation.z=Math.PI/2;tire.castShadow=true;g.add(tire);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.37,12),hubMat);hub.rotation.z=Math.PI/2;g.add(hub);wheels.push({group:g,front:z>0});}
const underglow=new THREE.PointLight(0x26e9ff,2,9);underglow.position.set(0,.35,0);kart.add(underglow);
const flameMat=new THREE.MeshBasicMaterial({color:0xff9f4b,transparent:true,opacity:.92});kart.userData.flames=[];
for(const side of [-1,1]){const flame=part(kart,new THREE.ConeGeometry(.2,.88,10),flameMat,[side*.55,.72,-2.05]);flame.rotation.x=-Math.PI/2;flame.visible=false;kart.userData.flames.push(flame);}

const sparks=[];const sparkMat=new THREE.MeshBasicMaterial({color:0x62f7ff});
for(let i=0;i<28;i++){const mesh=new THREE.Mesh(new THREE.SphereGeometry(.09,6,5),sparkMat);mesh.visible=false;scene.add(mesh);sparks.push({mesh,life:0,velocity:new THREE.Vector3()});}
const toast=document.querySelector('#toast');
const state={mode:'intro',time:60,countdownEnd:0,counting:0,speed:0,yaw:0,driftCharge:0,boostTime:0,boosts:0,laps:0,bestSpeed:0,progress:0,lastProgress:0,gateLap:[-1,-1,-1,-1],toastTimer:0,prevFrame:performance.now()};
const keys=new Set();let soundEnabled=true,audioCtx=null,engineOsc=null,engineGain=null;
function initAudio(){if(audioCtx){audioCtx.resume();return;}audioCtx=new (window.AudioContext||window.webkitAudioContext)();engineOsc=audioCtx.createOscillator();engineGain=audioCtx.createGain();engineOsc.type='sawtooth';engineOsc.frequency.value=55;engineGain.gain.value=0;engineOsc.connect(engineGain).connect(audioCtx.destination);engineOsc.start();}
function beep(freq=600,duration=.12){if(!soundEnabled)return;try{initAudio();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='triangle';osc.frequency.value=freq;gain.gain.setValueAtTime(.055,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);osc.connect(gain).connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);}catch(e){}}
function announce(text){toast.textContent=text;toast.classList.add('show');state.toastTimer=1.15;}
function setVisibleHUD(on){for(const id of ['raceHud','progress','bottomHud'])document.querySelector(`#${id}`).classList.toggle('visible',on);}
function resetRace(){keys.clear();driftWasHeld=false;state.mode='countdown';state.countdownEnd=performance.now()+3200;state.counting=0;state.time=60;state.speed=0;state.yaw=0;state.driftCharge=0;state.boostTime=0;state.boosts=0;state.laps=0;state.bestSpeed=0;state.progress=0;state.lastProgress=0;state.gateLap=[-1,-1,-1,-1];state.toastTimer=0;kart.position.copy(centers[0]);kart.position.y=.12;kart.rotation.set(0,0,0);document.querySelector('#timer').textContent='60.0';document.querySelector('#timer').style.color='';document.querySelector('#lap').innerHTML='01<span style="color:#8e9bb0"> / ∞</span>';document.querySelector('#speed').textContent='0';document.querySelector('#progressFill').style.width='0%';document.querySelector('#countdown').classList.add('show');document.querySelector('#results').classList.add('hidden');document.querySelector('#intro').classList.add('hidden');setVisibleHUD(true);initAudio();}
document.querySelector('#startBtn').addEventListener('click',resetRace);document.querySelector('#retryBtn').addEventListener('click',resetRace);
document.querySelector('#soundBtn').addEventListener('click',()=>{soundEnabled=!soundEnabled;document.querySelector('#soundBtn').style.opacity=soundEnabled?'.8':'.35';if(!soundEnabled&&engineGain)engineGain.gain.setTargetAtTime(0,audioCtx.currentTime,.05);else if(soundEnabled)initAudio();});
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='Escape'&&state.mode==='running'){state.mode='paused';keys.clear();announce('PAUSED · PRESS GO TO RESUME');return;}if(state.mode==='paused'&&(e.code==='Enter'||e.code==='Space'))state.mode='running';keys.add(e.code);});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('.touch-btn')){const key=b.dataset.key;const down=e=>{e.preventDefault();keys.add(key);b.classList.add('active');if(state.mode==='paused')state.mode='running';};const up=e=>{e.preventDefault();keys.delete(key);b.classList.remove('active');};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);}
function drawMap(){const canvas=document.querySelector('#miniMap'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='rgba(6,14,26,.36)';ctx.fillRect(0,0,w,h);const xs=centers.map(p=>p.x),zs=centers.map(p=>p.z),sx=(w-32)/(Math.max(...xs)-Math.min(...xs)+30),sz=(h-24)/(Math.max(...zs)-Math.min(...zs)+30),scale=Math.min(sx,sz);const point=p=>[w/2+p.x*scale,h/2+p.z*scale];ctx.beginPath();centers.forEach((p,i)=>{const [x,y]=point(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.lineWidth=10;ctx.strokeStyle='#637285';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#caf4ee';ctx.stroke();for(const p of boostGatePositions){const [x,y]=point(p);ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fillStyle='#57efff';ctx.fill();}const [kx,ky]=point(kart.position);ctx.save();ctx.translate(kx,ky);ctx.rotate(-state.yaw);ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(3.5,4);ctx.lineTo(-3.5,4);ctx.closePath();ctx.fillStyle='#ff4d8d';ctx.shadowColor='#ff4d8d';ctx.shadowBlur=8;ctx.fill();ctx.restore();}
let driftWasHeld=false,sparkClock=0,mapClock=0;
function spawnSpark(){
  const s=sparks.find(p=>p.life<=0);if(!s)return;
  const side=Math.random()<.5?-1:1;const pos=kart.localToWorld(new THREE.Vector3(side*(.8+Math.random()*.35),.55,-1.6));
  s.mesh.position.copy(pos);s.mesh.visible=true;s.life=.3+Math.random()*.35;s.velocity.set((Math.random()-.5)*7,1+Math.random()*5,-Math.random()*4);
}
function nearestTrack(){
  let min=Infinity,best=0;
  for(let i=0;i<segments;i++){const dx=kart.position.x-centers[i].x,dz=kart.position.z-centers[i].z,d=dx*dx+dz*dz;if(d<min){min=d;best=i;}}
  return {index:best,distance:Math.sqrt(min),progress:best/segments};
}
function enterBoost(label='BOOST GATE!'){
  state.boostTime=2.15;state.speed=Math.min(48,state.speed+11);state.boosts++;announce(label);beep(760,.18);
}
function finishRace(){
  state.mode='finished';keys.clear();document.querySelector('#countdown').classList.remove('show');setVisibleHUD(false);
  const elapsed=60-state.time;document.querySelector('#finalTime').textContent=`01:${(elapsed%60).toFixed(1).padStart(4,'0')}`;
  document.querySelector('#finalLaps').textContent=String(state.laps).padStart(2,'0');document.querySelector('#bestSpeed').textContent=Math.round(state.bestSpeed*3.6);document.querySelector('#boostCount').textContent=String(state.boosts).padStart(2,'0');
  document.querySelector('#resultMessage').textContent=state.laps>=4?'Incredible pace. You owned the coastline.':state.laps>=2?'Great driving. There is another lap hiding in that perfect racing line.':'Nice run. Chain your drifts and hit every cyan boost strip for a faster time.';
  document.querySelector('#results').classList.remove('hidden');beep(320,.4);
}
function simulate(dt,now){
  if(state.mode==='countdown'){
    const left=state.countdownEnd-now;const n=Math.ceil(left/1000);const c=document.querySelector('#countdown');
    if(left>0){c.textContent=String(n);if(n!==state.counting){state.counting=n;beep(n===1?620:460,.12);}}
    else{c.textContent='GO!';state.mode='running';state.time=60;setTimeout(()=>c.classList.remove('show'),450);beep(880,.2);}
  }
  if(state.mode!=='running')return;
  state.time=Math.max(0,state.time-dt);if(state.time===0){finishRace();return;}
  const throttle=keys.has('KeyW')||keys.has('ArrowUp'),brake=keys.has('KeyS')||keys.has('ArrowDown');
  const left=keys.has('KeyA')||keys.has('ArrowLeft'),right=keys.has('KeyD')||keys.has('ArrowRight');
  const steer=(right?1:0)-(left?1:0),drifting=keys.has('Space')&&Math.abs(state.speed)>6&&Math.abs(steer)>.15;
  const boostFactor=state.boostTime>0?1.32:1;
  if(throttle)state.speed+=27*dt*boostFactor;
  if(brake){if(state.speed>1)state.speed-=38*dt;else state.speed-=16*dt;}
  const drag=throttle?.11:(brake?.7:.52);state.speed*=Math.exp(-drag*dt);
  state.speed=THREE.MathUtils.clamp(state.speed,-13,46);
  const turnGrip=.36+Math.min(Math.abs(state.speed)/30,1)*1.08;
  if(steer!==0)state.yaw+=steer*turnGrip*(drifting?1.3:1)*dt*(state.speed<0?-1:1);
  if(drifting){state.driftCharge=Math.min(1.6,state.driftCharge+dt);state.speed*=Math.exp(-.18*dt);sparkClock+=dt;if(sparkClock>.075){sparkClock=0;spawnSpark();}}
  else if(driftWasHeld&&state.driftCharge>.42){state.boostTime=Math.max(state.boostTime,.95+state.driftCharge*.35);state.speed=Math.min(46,state.speed+state.driftCharge*5);announce(state.driftCharge>1.1?'PERFECT DRIFT!':'DRIFT BOOST!');beep(650+state.driftCharge*100,.17);state.driftCharge=0;}
  else state.driftCharge=Math.max(0,state.driftCharge-dt*1.5);
  driftWasHeld=drifting;
  state.boostTime=Math.max(0,state.boostTime-dt);
  const fwd=new THREE.Vector3(Math.sin(state.yaw),0,Math.cos(state.yaw));kart.position.addScaledVector(fwd,state.speed*dt);
  const track=nearestTrack();state.progress=track.progress;
  if(state.lastProgress>.88&&state.progress<.12&&state.speed>1){state.laps++;document.querySelector('#lap').innerHTML=`${String(state.laps||1).padStart(2,'0')}<span style="color:#8e9bb0"> / ∞</span>`;announce(`LAP ${state.laps} · NICE LINE!`);beep(790,.2);}
  state.lastProgress=state.progress;
  const onRoad=track.distance<roadWidth*.54;if(!onRoad)state.speed*=Math.exp(-1.25*dt);
  const actualSpeed=Math.abs(state.speed);state.bestSpeed=Math.max(state.bestSpeed,actualSpeed);
  for(let i=0;i<boostGatePositions.length;i++){const p=boostGatePositions[i];if(track.distance<7.3&&Math.hypot(kart.position.x-p.x,kart.position.z-p.z)<7.4&&state.gateLap[i]!==state.laps){state.gateLap[i]=state.laps;enterBoost('BOOST GATE · +SPEED');}}
  kart.rotation.y=state.yaw;kart.rotation.z=THREE.MathUtils.damp(kart.rotation.z,-steer*Math.min(actualSpeed/42,1)*.12,5,dt);
  for(const w of wheels){if(w.front)w.group.rotation.y=steer*.34;w.group.rotation.x+=state.speed*dt/.48;}
  kart.userData.flames.forEach(f=>f.visible=state.boostTime>.05);underglow.intensity=state.boostTime>0?4:2;
  if(engineOsc&&soundEnabled){engineOsc.frequency.setTargetAtTime(48+actualSpeed*2.2,audioCtx.currentTime,.05);engineGain.gain.setTargetAtTime(.006+Math.min(actualSpeed/45,.5)*.02,audioCtx.currentTime,.08);}
  document.querySelector('#timer').textContent=state.time.toFixed(1);document.querySelector('#timer').style.color=state.time<10?'#ff668c':'';
  document.querySelector('#speed').textContent=String(Math.round(actualSpeed*3.6));document.querySelector('#progressFill').style.width=`${state.progress*100}%`;
  if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)toast.classList.remove('show');}
}
function updateCamera(dt){
  const speed=Math.abs(state.speed),behind=11+Math.min(speed*.055,2.7),height=5.5+Math.min(speed*.015,1);
  const desired=kart.localToWorld(new THREE.Vector3(0,height,-behind));camera.position.lerp(desired,1-Math.exp(-3.7*dt));
  const ahead=kart.localToWorld(new THREE.Vector3(0,1.15,5+Math.min(speed*.04,2.4)));camera.lookAt(ahead);
}
function animate(now){
  requestAnimationFrame(animate);let dt=Math.min((now-state.prevFrame)/1000,.045);state.prevFrame=now;if(!Number.isFinite(dt)||dt<0)dt=0;
  simulate(dt,now);
  for(const s of sparks){if(s.life>0){s.life-=dt;s.mesh.position.addScaledVector(s.velocity,dt);s.velocity.y-=12*dt;s.mesh.scale.setScalar(Math.max(.05,s.life*2));if(s.life<=0)s.mesh.visible=false;}}
  updateCamera(dt);if(now-mapClock>80){drawMap();mapClock=now;}
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));});
