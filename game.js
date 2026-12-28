import * as THREE from 'three';

const $=(s)=>document.querySelector(s);
const ui={
  money:$('#money'), clock:$('#clock'), weather:$('#weather-label'),
  missionTitle:$('#mission-title'), missionKicker:$('#mission-kicker'), missionCopy:$('#mission-copy'),
  missionCount:$('#mission-count'), missionProgress:$('#mission-progress'), missionDistance:$('#mission-distance'),
  missionReward:$('#mission-reward'), speed:$('#speed'), toast:$('#toast'), interaction:$('#interaction-hint'),
  vehicleControls:$('#vehicle-controls'), locationName:$('#location-name'), locationSub:$('#location-sub'),
  speedometer:$('#speedometer')
};

const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
$('#game-canvas').appendChild(renderer.domElement);

const scene=new THREE.Scene();scene.background=new THREE.Color('#a9c3bb');
scene.fog=new THREE.Fog('#a9c3bb',70,260);
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,600);
const clock=new THREE.Clock();

const hemi=new THREE.HemisphereLight('#dce8dc','#7b7565',2.15);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff1cf',3.15);sun.position.set(-45,70,30);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-120;sun.shadow.camera.right=120;sun.shadow.camera.top=120;sun.shadow.camera.bottom=-120;scene.add(sun);

const save=JSON.parse(localStorage.getItem('game10-save')||'{}');
const progress={money:Number.isFinite(save.money)?save.money:320,completed:save.completed||0,passengers:save.passengers||0};
const mat=(c,rough=0.75)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:.02});
const M={road:mat('#424849'),roadLine:mat('#cdbf8d'),building:mat('#b9ad91'),buildingDark:mat('#686e67'),shop:mat('#b66d50'),glass:mat('#66808a',.25),green:mat('#557447'),trunk:mat('#71543b'),skin:mat('#9e714f'),hair:mat('#292722'),pants:mat('#354044'),yellow:mat('#efb92f'),black:mat('#222929'),white:mat('#ebe9dc'),red:mat('#a84e43')};

const rand=(()=>{let s=91721;return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}})();
const group=new THREE.Group();scene.add(group);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(360,360),mat('#71856e'));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

for(let v=-150;v<=150;v+=50){
  const roadH=new THREE.Mesh(new THREE.BoxGeometry(300,.08,18),M.road);roadH.position.set(0,.04,v);roadH.receiveShadow=true;scene.add(roadH);
  const roadV=new THREE.Mesh(new THREE.BoxGeometry(18,.09,300),M.road);roadV.position.set(v,.045,0);roadV.receiveShadow=true;scene.add(roadV);
  for(let x=-140;x<=140;x+=10){const line=new THREE.Mesh(new THREE.BoxGeometry(4,.025,.12),M.roadLine);line.position.set(x,.1,v);scene.add(line)}
  for(let z=-140;z<=140;z+=10){const line=new THREE.Mesh(new THREE.BoxGeometry(.12,.025,4),M.roadLine);line.position.set(v,.101,z);scene.add(line)}
}

function facadeTexture(){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');x.fillStyle='#b9ad91';x.fillRect(0,0,128,128);x.fillStyle='#9d9277';for(let y=20;y<128;y+=32)for(let xx=12;xx<128;xx+=34){x.fillRect(xx,y,18,22);x.fillStyle='#6f7d77';x.fillRect(xx+3,y+3,12,16);x.fillStyle='#9d9277'}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.5,2);return t}
const facadeMat=new THREE.MeshStandardMaterial({map:facadeTexture(),roughness:.78});
for(let gx=-150;gx<=150;gx+=50)for(let gz=-150;gz<=150;gz+=50){
  if(gx===0&&gz===0)continue;
  for(const side of [[1,0],[0,1],[-1,0],[0,-1]]){
    const x=gx+side[0]*31,z=gz+side[1]*31;if(Math.abs(x)>145||Math.abs(z)>145)continue;
    const w=18+rand()*10,h=10+rand()*24,d=18+rand()*10;
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),side[0]?facadeMat:M.building);b.position.set(x,h/2,z);b.castShadow=true;b.receiveShadow=true;scene.add(b);
  }
}

function addBox(parent,w,h,d,material,x=0,y=h/2,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function addSphere(parent,x,y,z,r,material){const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}

const character=new THREE.Group();scene.add(character);
addBox(character,.9,1.25,.42,M.white,0,1.15,0);addSphere(character,0,2.05,0,.27,M.skin);addSphere(character,0,2.2,-.04,.29,M.hair);
const limbs=[];for(const s of [-1,1]){const leg=addBox(character,.18,.85,.18,M.pants,s*.23,.45,0);limbs.push({mesh:leg,phase:s})}
character.position.set(-12,0,20);

function makeAuto(){const g=new THREE.Group();addBox(g,2.15,1.25,3.15,M.yellow,0,1.25,0);addBox(g,2.1,1.05,1.8,M.black,0,2.1,.2);addBox(g,2.2,.12,3.35,M.black,0,.55,0);const canopy=addBox(g,2.35,.18,2.25,M.yellow,0,2.75,.15);canopy.castShadow=true;const wheels=[];for(const sx of [-1,1])for(const sz of [-1,1]){if(sz===-1&&sx===0)continue;const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.28,12),M.black);w.rotation.z=Math.PI/2;w.position.set(sx*1.05,.55,sz*1.15);g.add(w);wheels.push(w)}const driver=new THREE.Group();addSphere(driver,0,1.9,.25,.2,M.skin);const body=addBox(driver,.45,.75,.35,M.white,0,1.35,.25);driver.position.set(.48,0,-.55);g.add(driver);g.userData={wheels,driver};g.position.set(-4,0,8);g.rotation.y=.2;scene.add(g);return g}
const auto=makeAuto();

const traffic=[];
for(let i=0;i<18;i++){const horizontal=i%2===0;const g=new THREE.Group();addBox(g,horizontal?3.4:1.8,horizontal?1.1:1.1,horizontal?1.8:3.4,i%3===0?M.red:i%3===1?M.white:M.buildingDark,0,.75,0);g.position.set(horizontal?(Math.floor(rand()*7)-3)*50:-9+(i%2)*18,horizontal?.02:0,horizontal?-9+(i%2)*18:(Math.floor(rand()*7)-3)*50);g.rotation.y=horizontal?Math.PI/2:0;scene.add(g);traffic.push({mesh:g,speed:3+rand()*4,dir:rand()>.5?1:-1,horizontal})}

const pedestrians=[];const npcShirts=[mat('#b85f45'),mat('#557885'),mat('#8b6d48'),mat('#a0a98b'),mat('#d4d0bd')];
for(let i=0;i<18;i++){const g=new THREE.Group();const x=(Math.floor(rand()*7)-3)*50+(rand()>.5?10:-10),z=(Math.floor(rand()*7)-3)*50+(rand()-.5)*28;g.position.set(x,0,z);const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.17,.42,3,7),npcShirts[i%npcShirts.length]);torso.position.y=.94;g.add(torso);addSphere(g,0,1.48,0,.14,M.skin);addSphere(g,0,1.57,-.025,.15,M.hair);const legs=[];for(const s of [-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.37,3,6),M.pants);l.position.set(s*.1,.36,0);g.add(l);legs.push(l)}scene.add(g);pedestrians.push({mesh:g,legs,phase:rand()*6.28,dir:rand()>.5?1:-1})}

const lampGlobes=[];
for(let v=-100;v<=100;v+=50)for(const s of [-21,21]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,5,8),M.buildingDark);pole.position.set(v,2.5,s);pole.castShadow=true;scene.add(pole);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),mat('#ffe6a4',.3));bulb.material.emissive=new THREE.Color('#f4c96d');bulb.material.emissiveIntensity=.12;bulb.position.set(v,5.05,s);scene.add(bulb);lampGlobes.push(bulb)}

const keys={};let joystick={x:0,y:0},throttle=0,braking=false,speed=0,driving=false,jumpVelocity=0,cameraYaw=Math.PI,cameraPitch=.15,cameraDistance=8,clockHours=8.5,weather='CLEAR SKY',missionPulse=0,missionStage='pickup',passengers=progress.passengers;
const passengerPos=new THREE.Vector3(-96,0,-38),destinationPos=new THREE.Vector3(94,0,88);

const missionMarker=new THREE.Group();const markerRing=new THREE.Mesh(new THREE.RingGeometry(1.2,1.45,24),mat('#f2bd4c'));markerRing.rotation.x=-Math.PI/2;missionMarker.add(markerRing);const markerPin=new THREE.Mesh(new THREE.ConeGeometry(.38,.9,8),mat('#f2bd4c'));markerPin.position.y=2.1;missionMarker.add(markerPin);scene.add(missionMarker);
const destinationMarker=missionMarker.clone();destinationMarker.children.forEach((m,i)=>m.material=mat(i?'#8cdbad':'#8cdbad'));scene.add(destinationMarker);
missionMarker.position.copy(passengerPos);destinationMarker.position.copy(destinationPos);destinationMarker.visible=false;

function saveProgress(){localStorage.setItem('game10-save',JSON.stringify(progress));ui.money.textContent=progress.money}
function announce(text){ui.toast.textContent=text;ui.toast.classList.add('show');clearTimeout(announce.timer);announce.timer=setTimeout(()=>ui.toast.classList.remove('show'),2800)}
function beep(freq=.5,d=.08){try{const ctx=new AudioContext(),o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=freq;g.gain.setValueAtTime(.05,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+d);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+d)}catch(e){}}

function getActor(){return driving?auto:character}
const flatDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function beginRide(){driving=true;character.visible=false;auto.userData.driver.visible=false;auto.position.y=0;ui.interaction.textContent='YOU ARE DRIVING • EXIT TO WALK';ui.vehicleControls.classList.add('active');announce('AUTO-RICKSHAW READY');beep(380,.12)}
function endRide(){driving=false;character.visible=true;speed=0;const side=new THREE.Vector3(Math.cos(auto.rotation.y),0,-Math.sin(auto.rotation.y));character.position.copy(auto.position).addScaledVector(side,3);character.position.y=0;ui.interaction.textContent='WALK TO YOUR AUTO-RICKSHAW  E';ui.vehicleControls.classList.remove('active');announce('ON FOOT')}
function pickupPassenger(){missionStage='dropoff';passengers++;progress.passengers++;saveProgress();destinationMarker.visible=true;missionMarker.visible=false;announce('PASSENGER ON BOARD • DRIVE TO THE GOLD DISTRICT');beep(620,.16)}
function completeTrip(){missionStage='pickup';progress.completed++;progress.money+=180;passengers=0;saveProgress();destinationMarker.visible=false;missionMarker.visible=true;announce('TRIP COMPLETE • +₹180');beep(760,.22);const spots=[new THREE.Vector3(-96,0,-38),new THREE.Vector3(-46,0,92),new THREE.Vector3(96,0,-88)];passengerPos.copy(spots[(progress.completed)%spots.length]);missionMarker.position.copy(passengerPos)}

function updateHud(){const target=missionStage==='pickup'?passengerPos:destinationPos;const dist=Math.round(flatDistance(getActor().position,target));ui.missionDistance.textContent=`${dist} M • ${missionStage==='pickup'?'PICKUP':'DROP-OFF'}`;ui.missionCount.textContent=`${progress.completed} / 3`;ui.missionProgress.style.width=`${Math.min(100,progress.completed/3*100)}%`;ui.locationName.textContent=Math.abs(getActor().position.x)<50&&Math.abs(getActor().position.z)<50?'FORT DISTRICT':'INDIAN CITY';ui.locationSub.textContent=driving?'ON THE ROAD':'CITY CENTRE'}

function updatePlayer(dt){if(driving){let acc=throttle; if(keys.KeyW||keys.ArrowUp)acc=1;if(keys.KeyS||keys.ArrowDown)acc=-1;if(braking||keys.Space)acc=0;let steer=joystick.x;if(keys.KeyA||keys.ArrowLeft)steer=-1;if(keys.KeyD||keys.ArrowRight)steer=1;if(keys.KeyA||keys.KeyD)steer=keys.KeyA?-1:1;speed+=acc*8.6*dt;if(Math.abs(acc)<.01)speed*=Math.max(0,1-dt*.9);if(braking||keys.Space)speed*=Math.max(0,1-dt*5);speed=THREE.MathUtils.clamp(speed,-5,15);auto.rotation.y+=steer*dt*(.35+Math.min(Math.abs(speed)/9,1.5))*(speed>=0?1:-1);const dir=new THREE.Vector3(Math.sin(auto.rotation.y),0,Math.cos(auto.rotation.y));auto.position.addScaledVector(dir,speed*dt);auto.position.x=THREE.MathUtils.clamp(auto.position.x,-165,165);auto.position.z=THREE.MathUtils.clamp(auto.position.z,-165,165);ui.speed.textContent=String(Math.round(Math.abs(speed)*3.6)).padStart(2,'0');auto.userData.wheels.forEach(w=>w.rotation.x+=speed*dt*2.2)}else{let ix=joystick.x,iy=-joystick.y;if(keys.KeyA||keys.ArrowLeft)ix=-1;if(keys.KeyD||keys.ArrowRight)ix=1;if(keys.KeyW||keys.ArrowUp)iy=1;if(keys.KeyS||keys.ArrowDown)iy=-1;const forward=new THREE.Vector3(Math.sin(cameraYaw),0,Math.cos(cameraYaw)),right=new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));const v=forward.multiplyScalar(iy).add(right.multiplyScalar(ix));if(v.lengthSq()>1)v.normalize();if(v.lengthSq()>.01){character.position.addScaledVector(v,dt*(keys.ShiftLeft?7.2:4.4));character.rotation.y=Math.atan2(v.x,v.z);limbs.forEach(l=>l.mesh.rotation.x=Math.sin(performance.now()*.012+l.phase)*.65)}else limbs.forEach(l=>l.mesh.rotation.x*=.82);if(jumpVelocity||character.position.y>0){character.position.y+=jumpVelocity*dt;jumpVelocity-=17*dt;if(character.position.y<0){character.position.y=0;jumpVelocity=0}}character.position.x=THREE.MathUtils.clamp(character.position.x,-165,165);character.position.z=THREE.MathUtils.clamp(character.position.z,-165,165)}
const actor=getActor();const desired=new THREE.Vector3(actor.position.x-Math.sin(cameraYaw)*cameraDistance,actor.position.y+3.0+cameraPitch*3,actor.position.z-Math.cos(cameraYaw)*cameraDistance);camera.position.lerp(desired,1-Math.exp(-dt*4.2));camera.lookAt(actor.position.x,actor.position.y+1.15,actor.position.z);if(!driving&&flatDistance(character.position,auto.position)<4.3&&keys.KeyE)beginRide();if(driving&&keys.KeyE)endRide();const target=missionStage==='pickup'?passengerPos:destinationPos;if(flatDistance(actor.position,target)<4.2){if(missionStage==='pickup')pickupPassenger();else completeTrip()}missionPulse+=dt;missionMarker.children[1].position.y=2.1+Math.sin(missionPulse*2.3)*.22;destinationMarker.children[1].position.y=2.1+Math.sin(missionPulse*2.3)*.22;updateHud()}

function updateTraffic(dt){for(const t of traffic){const m=t.mesh;const travel=t.speed*dt*t.dir;if(t.horizontal){m.position.x+=travel;if(m.position.x>160)m.position.x=-160;if(m.position.x< -160)m.position.x=160}else{m.position.z+=travel;if(m.position.z>160)m.position.z=-160;if(m.position.z< -160)m.position.z=160}}}
function updatePedestrians(dt){for(const p of pedestrians){p.phase+=dt*4;p.mesh.position.x+=Math.cos(p.phase*.23)*dt*.18*p.dir;p.mesh.position.z+=Math.sin(p.phase*.23)*dt*.18*p.dir;p.legs[0].rotation.x=Math.sin(p.phase)*.35;p.legs[1].rotation.x=-Math.sin(p.phase)*.35}}
function updateClock(dt){clockHours=(clockHours+dt*.012)%24;const h=Math.floor(clockHours),m=Math.floor((clockHours-h)*60);ui.clock.textContent=`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;const night=clockHours<5.5||clockHours>19.2;const t=night?1:clockHours<7?1-(clockHours-5.5)/1.5:clockHours>17?Math.min(1,(clockHours-17)/2.2):0;scene.background.copy(new THREE.Color('#a9c3bb')).lerp(new THREE.Color('#15202c'),t);scene.fog.color.copy(scene.background);hemi.intensity=2.15*(1-t)+.65*t;sun.intensity=3.15*(1-t)+.12*t;lampGlobes.forEach(o=>o.material.emissiveIntensity=.12+t*2.2)}

const mapCanvas=$('#minimap'),mapCtx=mapCanvas.getContext('2d');
function drawMap(){const c=mapCtx,w=160,h=160,actor=getActor();c.clearRect(0,0,w,h);c.fillStyle='#27352f';c.fillRect(0,0,w,h);const scale=1.08,px=x=>80+(x-actor.position.x)*scale,py=z=>80+(z-actor.position.z)*scale;c.fillStyle='#59645a';for(let v=-150;v<=150;v+=50){c.fillRect(px(v)-4.8,0,9.6,160);c.fillRect(0,py(v)-4.8,160,9.6)}c.fillStyle='#8c8a70';c.globalAlpha=.35;for(let x=-150;x<150;x+=50)for(let z=-150;z<150;z+=50)c.fillRect(px(x+25)-12,py(z+25)-10,24,20);c.globalAlpha=1;const target=missionStage==='pickup'?passengerPos:destinationPos;c.beginPath();c.arc(px(target.x),py(target.z),5,0,Math.PI*2);c.fillStyle=missionStage==='pickup'?'#f2bd4c':'#8cdbad';c.fill();c.save();c.translate(80,80);c.rotate(-actor.rotation.y);c.beginPath();c.moveTo(0,-8);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fillStyle='#fff1ce';c.fill();c.restore();c.strokeStyle='#ffffff30';c.lineWidth=2;c.strokeRect(1,1,158,158)}

window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&flatDistance(character.position,auto.position)<4.3&&!driving)beginRide();if(e.code==='KeyE'&&driving)endRide();if(e.code==='Space'&&character.position.y===0&&!driving)jumpVelocity=7.2});
window.addEventListener('keyup',e=>keys[e.code]=false);

const joy=$('#joystick'),knob=$('#joy-knob');function moveJoy(e){const r=joy.getBoundingClientRect(),p=e.touches?.[0]||e,t=Math.max(r.width,r.height)*.28;const dx=p.clientX-(r.left+r.width/2),dy=p.clientY-(r.top+r.height/2),l=Math.hypot(dx,dy),f=l>t?t/l:1;joystick={x:dx*f/t,y:dy*f/t};knob.style.transform=`translate(${joystick.x*22}px,${joystick.y*22}px)`}joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);moveJoy(e)});joy.addEventListener('pointermove',e=>{if(joy.hasPointerCapture(e.pointerId))moveJoy(e)});joy.addEventListener('pointerup',()=>{joystick={x:0,y:0};knob.style.transform=''});
$('#enter-btn').addEventListener('pointerdown',()=>{if(driving)endRide();else if(flatDistance(character.position,auto.position)<8)beginRide();else announce('GET CLOSER TO THE AUTO-RICKSHAW')});$('#exit-btn').addEventListener('pointerdown',()=>{if(driving)endRide()});$('#jump-btn').addEventListener('pointerdown',()=>{if(character.position.y===0&&!driving)jumpVelocity=7.2});
function hold(id,set,on='pointerdown',off='pointerup'){const el=$(id);el.addEventListener(on,e=>{e.prevent?.();set(true)});el.addEventListener(off,()=>set(false));el.addEventListener('pointerleave',()=>set(false))}hold('#gas-btn',v=>throttle=v?1:0,'pointerdown','pointerup');hold('#reverse-btn',v=>throttle=v?-1:0,'pointerdown','pointerup');hold('#brake-btn',v=>braking=v,'pointerdown','pointerup');

$('#weather-btn').addEventListener('click',()=>{weather=weather==='CLEAR SKY'?'RAINY':'CLEAR SKY';ui.weather.textContent=weather;$('#rain-layer').classList.toggle('rain',weather==='RAINY');announce(weather==='RAINY'?'RAIN STARTED':'CLEAR WEATHER')});
$('#sound-btn').addEventListener('click',()=>announce('SOUND ON'));
$('#start-btn').addEventListener('click',()=>{$('#start-screen').classList.add('hidden');announce('WELCOME TO MUMBAI • YOUR AUTO IS NEARBY');beep(520,.1)});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))});

function applyWeather(){ui.weather.textContent=weather;ui.money.textContent=progress.money}
function render(){requestAnimationFrame(render);const dt=Math.min(clock.getDelta(),.04);updatePlayer(dt);updateTraffic(dt);updatePedestrians(dt);updateClock(dt);drawMap();missionMarker.visible=missionStage==='pickup';destinationMarker.visible=missionStage==='dropoff';renderer.render(scene,camera)}
applyWeather();saveProgress();render();
