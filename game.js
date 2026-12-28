import * as THREE from 'three';

const $ = (q) => document.querySelector(q);
const canvas = $('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9cae8c);
scene.fog = new THREE.FogExp2(0x879879, 0.0095);
const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 380);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const hemi = new THREE.HemisphereLight(0xd8e7c7, 0x3d3321, 2.05); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6bb, 3.2); sun.position.set(-11, 19, 9); sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536); sun.shadow.camera.left = -13; sun.shadow.camera.right = 13; sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -8; sun.shadow.bias = -0.00035; sun.shadow.normalBias = 0.025; scene.add(sun);
const fill = new THREE.DirectionalLight(0xa6c8a9, 1.1); fill.position.set(8, 7, -13); scene.add(fill);
const lanes = [-2.28, 0, 2.28];
const mats = {};
const standard = (color, roughness = .8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
mats.skin = standard(0x9d6946, .76); mats.skinLight = standard(0xb77b52, .72); mats.dark = standard(0x17201c, .9);
mats.shirt = standard(0xc38342, .78); mats.vest = standard(0x35473a, .86); mats.trim = standard(0xc7a45e, .62);
mats.pants = standard(0x34413b, .84); mats.boot = standard(0x241d17, .9); mats.hair = standard(0x211d18, .86);
mats.eye = standard(0xe8dfc7, .35); mats.iris = standard(0x382c22, .35); mats.metal = standard(0xb58a45, .34, { metalness: .48 });
mats.wood = standard(0x79502c, .94); mats.woodEdge = standard(0x493520, .93); mats.rock = standard(0x686b55, .96);
mats.leaf = [0x526848,0x405b43,0x718051,0x304b3d].map(c=>standard(c,.98));
function mesh(geo, mat, parent, pos, scale, cast = true) { const m = new THREE.Mesh(geo, mat); if(pos)m.position.set(...pos); if(scale)m.scale.set(...scale); m.castShadow=cast; m.receiveShadow=true; parent.add(m); return m; }
function box(parent, mat, pos, size, cast=true) { return mesh(new THREE.BoxGeometry(...size), mat, parent, pos, null, cast); }
function capsule(parent, mat, radius, length, pos) { return mesh(new THREE.CapsuleGeometry(radius,length,5,9),mat,parent,pos); }
function makeTexture(base, accents, seed=3) { const c=document.createElement('canvas'); c.width=512;c.height=512;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,512,512);let r=seed;const rand=()=>((r=(r*1664525+1013904223)>>>0)>>>8)/16777216;for(let i=0;i<3200;i++){g.globalAlpha=.025+rand()*.1;g.fillStyle=accents[Math.floor(rand()*accents.length)];const x=rand()*512,y=rand()*512,s=1+rand()*12;g.fillRect(x,y,s,s*.35)}g.globalAlpha=1;return new THREE.CanvasTexture(c); }
const asphalt = new THREE.MeshStandardMaterial({ map:makeTexture('#403d32',['#252a24','#77705b','#171c19','#a08f6b'],12), roughness:.98 });
const earth = new THREE.MeshStandardMaterial({ map:makeTexture('#4d553a',['#243c2b','#798052','#332c1d','#a18c58'],31), roughness:1 });
const stone = new THREE.MeshStandardMaterial({ map:makeTexture('#685e49',['#302f27','#95886b','#3e4237'],9), roughness:.95 });

// The forest floor and a long, textured temple causeway.
mesh(new THREE.PlaneGeometry(150,760),earth,scene,[0,-.17,-310],null,false).rotation.x=-Math.PI/2;
mesh(new THREE.PlaneGeometry(8.7,760),asphalt,scene,[0,-.025,-310],null,false).rotation.x=-Math.PI/2;
const shoulderMat=standard(0x5d5037,.98);
for(const x of [-4.47,4.47]) mesh(new THREE.BoxGeometry(.3,.18,760),shoulderMat,[0,0,0]&&scene,[x,.04,-310],null,false);
// Broken flagstones make the road read as an ancient temple path.
for(let i=0;i<120;i++){const z=-i*6-1;for(let side of [-1,1]){const p=mesh(new THREE.BoxGeometry(.44,.07,2.8),i%3?stone:mats.woodEdge,scene,[side*4.12,.025,z],[1,1,1],false);p.rotation.y=(i%2?.035:-.035);}}
const laneDashMat=new THREE.MeshStandardMaterial({color:0xd9c38b,roughness:.8,transparent:true,opacity:.38});
const dashes=[];for(let i=0;i<38;i++)for(const x of [-1.14,1.14]){const d=mesh(new THREE.BoxGeometry(.035,.012,2.1),laneDashMat,scene,[x,.018,-i*8-2],null,false);dashes.push(d);}
// Temple remains frame the vanishing point; repeated carved stone posts add scale.
const temple=new THREE.Group();scene.add(temple);
for(const side of [-1,1]){for(let i=0;i<5;i++){const z=-34-i*20;const x=side*(6.1+(i%2)*.5);const pillar=box(temple,stone,[x,2.25,z],[.68,4.5,.72]);box(temple,mats.trim,[x,4.6,z],[.94,.18,.96]);box(temple,stone,[x,1.1,z],[.92,.26,.95]);}}
// Dense modular jungle: canopy clumps, trunks, buttress roots, vines and ferns.
function makeTree(x,z,seed){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);let r=seed*109+11;const rand=()=>((r=(r*1664525+1013904223)>>>0)>>>8)/16777216;
 const trunk=mesh(new THREE.CylinderGeometry(.17,.34,4.4,8),mats.woodEdge,g,[0,2.2,0],[1,1,1]);trunk.rotation.z=(rand()-.5)*.16;
 for(let k=0;k<4;k++){const root=mesh(new THREE.ConeGeometry(.27,1.8,5),mats.woodEdge,g,[(rand()-.5)*.6,.62,(rand()-.5)*.7]);root.rotation.z=(k-1.5)*.34;}
 for(let j=0;j<7;j++){const h=3+rand()*3.4;const crown=mesh(new THREE.IcosahedronGeometry(.95+rand()*.72,1),mats.leaf[Math.floor(rand()*mats.leaf.length)],g,[(rand()-.5)*2.5,h,(rand()-.5)*2.5],[1.3,.8,1.1]);crown.rotation.set(rand(),rand(),rand());}
 for(let j=0;j<3;j++){const vine=mesh(new THREE.CylinderGeometry(.025,.04,2.1+rand()*2,5),mats.leaf[1],g,[(rand()-.5)*2,4.3+rand()*1.7,(rand()-.5)*2]);vine.rotation.z=(rand()-.5)*.25;}
 for(let j=0;j<5;j++){const fern=mesh(new THREE.ConeGeometry(.42,.85,5),mats.leaf[(j+1)%4],g,[(rand()-.5)*1.5,.42,(rand()-.5)*1.6]);fern.rotation.z=(rand()-.5)*.6;}
 return g;}
const trees=[];for(let i=0;i<27;i++){for(const s of [-1,1])trees.push(makeTree(s*(6.1+Math.random()*12),-i*9-12, i*7+(s>0?3:0)));}

// Explorer rig: articulated anatomy, detailed face, layered field clothes and pack.
const player=new THREE.Group();scene.add(player);player.position.set(0,0,0);
const body=new THREE.Group();player.add(body);
const hips=mesh(new THREE.CapsuleGeometry(.23,.18,5,10),mats.pants,body,[0,1.02,0]);
mesh(new THREE.CapsuleGeometry(.285,.43,6,12),mats.shirt,body,[0,1.38,0]);
mesh(new THREE.BoxGeometry(.58,.42,.3),mats.vest,body,[0,1.4,-.01]);
for(const x of [-.17,.17]){const strap=mesh(new THREE.BoxGeometry(.075,.56,.34),mats.trim,body,[x,1.43,-.105]);strap.rotation.z=x*.38;}
mesh(new THREE.BoxGeometry(.27,.12,.19),mats.trim,body,[0,1.21,-.19]);
for(const x of [-.11,.11]){mesh(new THREE.BoxGeometry(.035,.09,.015),mats.metal,body,[x,1.39,-.184]);mesh(new THREE.BoxGeometry(.17,.1,.035),mats.vest,body,[x*2,1.52,-.17]);}
// compact expedition pack sits behind the shoulders, readable in the chase view
mesh(new THREE.BoxGeometry(.42,.53,.2),standard(0x413b2b,.93),body,[0,1.47,.22]);mesh(new THREE.BoxGeometry(.3,.12,.22),mats.trim,body,[0,1.24,.22]);
const head=new THREE.Group();body.add(head);head.position.set(0,1.84,-.015);
mesh(new THREE.SphereGeometry(.215,20,16),mats.skin,head,[0,0,0]);
mesh(new THREE.SphereGeometry(.216,16,12),mats.hair,head,[0,.115,.025],[1.02,.58,1.05]);
mesh(new THREE.SphereGeometry(.125,16,10),mats.hair,head,[0,.17,-.075],[1.02,.52,.78]);
for(const x of [-1,1]){mesh(new THREE.SphereGeometry(.045,10,8),mats.skinLight,head,[x*.213,-.005,0]);mesh(new THREE.SphereGeometry(.024,10,8),mats.eye,head,[x*.083,.018,-.192]);mesh(new THREE.SphereGeometry(.012,8,6),mats.iris,head,[x*.083,.018,-.211]);const brow=mesh(new THREE.BoxGeometry(.078,.018,.02),mats.hair,head,[x*.083,.062,-.197]);brow.rotation.z=x*.08;}
mesh(new THREE.ConeGeometry(.055,.13,8),mats.skinLight,head,[0,-.025,-.223],[.75,1,1]);
mesh(new THREE.BoxGeometry(.095,.012,.018),standard(0x533527,.9),head,[0,-.095,-.194]);
// Articulated arm and leg pivots animate on every frame; no canned still pose.
function makeLimb(mat,r,len){const pivot=new THREE.Group();const upper=capsule(pivot,mat,r,len*.62,[0,-len*.31,0]);return{pivot,upper};}
const legs=[],arms=[];
for(const s of [-1,1]){const leg=makeLimb(mats.pants,.105,.76);leg.pivot.position.set(s*.14,.96,0);body.add(leg.pivot);const shin=new THREE.Group();shin.position.y=-.44;leg.pivot.add(shin);capsule(shin,mats.pants,.083,.32,[0,-.2,0]);const boot=mesh(new THREE.BoxGeometry(.18,.14,.34),mats.boot,shin,[0,-.42,-.075]);boot.rotation.x=.06;legs.push({pivot:leg.pivot,shin});
 const arm=makeLimb(mats.shirt,.085,.57);arm.pivot.position.set(s*.34,1.58,-.005);body.add(arm.pivot);const fore=new THREE.Group();fore.position.y=-.32;arm.pivot.add(fore);capsule(fore,mats.skinLight,.068,.25,[0,-.18,-.012]);mesh(new THREE.SphereGeometry(.075,10,8),mats.skin,fore,[0,-.34,-.012]);arms.push({pivot:arm.pivot,fore});}

// Chaser is on the trail behind the runner (toward the camera), looming through dust.
const monster=new THREE.Group();scene.add(monster);monster.position.set(-1.3,0,4.4);monster.rotation.y=Math.PI;
const monsterMat=standard(0x293329,.92);const boneMat=standard(0x897951,.78);const eyeGlow=standard(0xff7b32,.38,{emissive:0xa9320c,emissiveIntensity:2});
mesh(new THREE.CapsuleGeometry(.48,.65,6,10),monsterMat,monster,[0,1.17,0],[1.08,1,.76]);
mesh(new THREE.SphereGeometry(.47,16,12),monsterMat,monster,[0,2.05,-.03],[1,.93,.8]);
mesh(new THREE.BoxGeometry(.44,.18,.39),boneMat,monster,[0,1.55,-.4]);
for(const s of [-1,1]){mesh(new THREE.SphereGeometry(.105,12,10),eyeGlow,monster,[s*.2,2.12,-.39]);const horn=mesh(new THREE.ConeGeometry(.16,.54,6),boneMat,monster,[s*.32,2.53,.03]);horn.rotation.z=s*.28;
 const arm=mesh(new THREE.CapsuleGeometry(.16,.75,4,8),monsterMat,monster,[s*.62,1.15,-.03]);arm.rotation.z=s*.36;mesh(new THREE.ConeGeometry(.18,.46,5),boneMat,monster,[s*.74,.56,-.1],[.65,1,1]);}
for(let i=0;i<3;i++){const spine=mesh(new THREE.ConeGeometry(.14,.43,5),boneMat,monster,[0,1.8+i*.25,.45]);spine.rotation.x=Math.PI/2;}
const dust=[];const dustMat=new THREE.MeshBasicMaterial({color:0xd9bc83,transparent:true,opacity:.25,depthWrite:false});
for(let i=0;i<10;i++){const d=mesh(new THREE.SphereGeometry(.16+Math.random()*.2,8,6),dustMat,monster,[(Math.random()-.5)*1.7,.15+Math.random()*.3,.8+Math.random()*1.8],null,false);dust.push(d);}

const state={running:false,over:false,lane:1,targetLane:1,coins:0,distance:0,speed:14,elapsed:0,jump:0,slide:0,spawn:0,coinSpawn:0,objects:[],clock:new THREE.Clock(),sound:true,combo:0};
let audio=null;let feedbackTimer;
function sound(freq=440,duration=.11,type='sine',volume=.045){if(!state.sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}catch{}}
function announce(text){const f=$('#feedback');f.textContent=text;f.classList.add('show');clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>f.classList.remove('show'),900);}

function obstacle(kind,lane,z){const g=new THREE.Group();g.position.set(lanes[lane],0,z);scene.add(g);let collisionHeight=kind==='barrier'?.88:kind==='vine'?.95:1.55;let required=kind==='vine'?'slide':'jump';
 if(kind==='barrier'){for(let i=0;i<3;i++){const log=mesh(new THREE.CylinderGeometry(.11,.11,1.9,9),i===1?mats.wood:mats.woodEdge,g,[0,.28+i*.27,0]);log.rotation.z=Math.PI/2;const knot=mesh(new THREE.SphereGeometry(.11,8,7),mats.wood,g,[.85,.28+i*.27,0],[1,.7,.7]);}for(const x of [-.8,.8]){box(g,mats.woodEdge,[x,.42,0],[.15,.84,.2]);}}
 else if(kind==='rock'){const rock=mesh(new THREE.DodecahedronGeometry(.66,1),mats.rock,g,[0,.54,0],[1.12,.9,.95]);rock.rotation.set(.2,.35,.1);const chip=mesh(new THREE.DodecahedronGeometry(.28,0),stone,g,[.53,.22,.18],[1,.7,1]);}
 else if(kind==='vine'){for(const x of [-.72,-.35,0,.37,.73]){const v=mesh(new THREE.CylinderGeometry(.035,.045,.85+(Math.abs(x)<.2?.18:0),6),mats.leaf[1],g,[x,1.12,0]);v.rotation.z=(Math.random()-.5)*.16;const leaf=mesh(new THREE.ConeGeometry(.12,.25,5),mats.leaf[2],g,[x-.08,.68,0]);leaf.rotation.z=Math.PI/2;}for(const x of [-.95,.95]){const post=mesh(new THREE.CylinderGeometry(.1,.14,2,7),mats.woodEdge,g,[x,1,0]);box(g,mats.wood,[0,1.64,0],[2.12,.16,.17]);}}
 else if(kind==='gap'){required='jump';collisionHeight=1.2;const hole=mesh(new THREE.BoxGeometry(2.14,.08,4.8),standard(0x101815,.5,{emissive:0x07100d,emissiveIntensity:.3}),g,[0,.03,0],null,false);for(const x of [-1.03,1.03]){box(g,mats.woodEdge,[x,.11,0],[.12,.16,5.2]);for(let k=-1;k<=1;k++){const broken=box(g,mats.wood,[x*.55,.12,k*1.6],[.64,.1,.18]);broken.rotation.y=(k%2?-.12:.12);}}}
 const targetBox=mesh(new THREE.BoxGeometry(1.7,collisionHeight,1.45),new THREE.MeshBasicMaterial({visible:false}),g,[0,collisionHeight/2,0],null,false);g.userData={kind,lane,required,collisionHeight,hit:false};state.objects.push(g);return g;}
function coin(lane,z,index=0){const g=new THREE.Group();g.position.set(lanes[lane],.88,z);scene.add(g);const ring=mesh(new THREE.TorusGeometry(.29,.075,10,22),mats.metal,g,[0,0,0],null,false);ring.material=ring.material.clone();ring.material.emissive=new THREE.Color(0x76511c);ring.material.emissiveIntensity=.33;
 const inner=mesh(new THREE.SphereGeometry(.085,10,8),standard(0xf4d17c,.32,{emissive:0xb27520,emissiveIntensity:.65}),g,[0,0,0],null,false);g.userData={coin:true,baseY:.88,index};state.objects.push(g);return g;}
function spawnFormation(){const difficulty=Math.min(1.5,state.distance/900);const kindRoll=Math.random();const kind=kindRoll<.29?'barrier':kindRoll<.53?'rock':kindRoll<.76?'vine':'gap';const lane=Math.floor(Math.random()*3);obstacle(kind,lane,-58);if(Math.random()<.48){let second=(lane+1+Math.floor(Math.random()*2))%3;const k2=Math.random()<.48?'rock':(Math.random()<.5?'barrier':'vine');obstacle(k2,second,-58-(Math.random()*1.8));}state.spawn=Math.max(.82,1.37-difficulty*.28);}
function spawnCoins(){const z=-58;for(let lane=0;lane<3;lane++){const count=Math.random()<.27?4:6;for(let i=0;i<count;i++)coin(lane,z-i*2.15,lane*9+i);}state.coinSpawn=3.0+Math.random()*.65;}
function removeObject(obj){scene.remove(obj);obj.traverse?.(o=>{if(o.geometry&&o.geometry!==undefined){/* shared geometry deliberately retained */}});const at=state.objects.indexOf(obj);if(at>=0)state.objects.splice(at,1);}
function jump(){if(!state.running||state.over)return;if(state.slide>0)return;if(state.jump<=0){state.jump=.83;sound(570,.09,'triangle',.035);announce('JUMP');}}
function slide(){if(!state.running||state.over)return;if(state.jump>0)return;state.slide=.74;sound(195,.1,'sawtooth',.022);announce('SLIDE');}
function move(dir){if(!state.running||state.over)return;const next=THREE.MathUtils.clamp(state.targetLane+dir,0,2);if(next!==state.targetLane){state.targetLane=next;sound(280,.045,'triangle',.014);}}
function clearRun(){for(const obj of [...state.objects])removeObject(obj);state.objects.length=0;state.coins=0;state.distance=0;state.speed=14;state.elapsed=0;state.spawn=.75;state.coinSpawn=.35;state.jump=0;state.slide=0;state.combo=0;state.lane=1;state.targetLane=1;player.position.set(0,0,0);body.position.y=0;body.scale.set(1,1,1);monster.position.set(-1.3,0,4.4);}
function startRun(){clearRun();state.over=false;state.running=true;$('#welcome').hidden=true;$('#gameover').hidden=true;$('#state-label').textContent='CHASE ACTIVE';state.clock.start();if(audio?.state==='suspended')audio.resume();sound(520,.15,'sine',.035);}
function endRun(reason='CAUGHT'){if(!state.running)return;state.running=false;state.over=true;$('#state-label').textContent='RUN ENDED';$('#final-distance').textContent=`${Math.floor(state.distance)} m`;
 $('#final-coins').textContent=String(state.coins);$('#gameover').hidden=false;$('#gameover .eyebrow').innerHTML=`<span></span> ${reason==='CAUGHT'?'THE JUNGLE CLAIMS ANOTHER':'LOST IN THE TEMPLE'}`;sound(105,.42,'sawtooth',.06);
 const best=Math.max(Number(localStorage.getItem('relic-best')||0),Math.floor(state.distance));localStorage.setItem('relic-best',String(best));$('#best').textContent=String(best).padStart(3,'0');}
function collect(obj){state.coins++;state.combo++;sound(680+Math.min(state.combo,8)*55,.085,'sine',.034);if(state.combo===5)announce('RELIC STREAK ×5');removeObject(obj);}
function hitObstacle(obj){const safe=obj.userData.required==='jump'?state.jump>.22:state.slide>.19;if(safe){obj.userData.hit=true;state.combo=0;sound(350,.065,'triangle',.018);return;}endRun(obj.userData.kind==='gap'?'THE BRIDGE GAVE WAY':'CAUGHT');}

function resize(){const w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<.65?57:54;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize,{passive:true});resize();
function doAction(action){if(action==='left')move(-1);else if(action==='right')move(1);else if(action==='jump')jump();else if(action==='slide')slide();}
document.querySelectorAll('[data-action]').forEach(button=>{const action=button.dataset.action;button.addEventListener('pointerdown',e=>{e.preventDefault();button.classList.add('pressed');doAction(action);},{passive:false});for(const ev of ['pointerup','pointercancel','pointerleave'])button.addEventListener(ev,()=>button.classList.remove('pressed'));});
$('#start-button').addEventListener('click',startRun);$('#restart-button').addEventListener('click',startRun);
$('#sound-toggle').addEventListener('click',()=>{state.sound=!state.sound;$('#sound-icon').textContent=state.sound?'♪':'×';if(state.sound)sound(440,.07);});
window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','arrowdown',' ','a','d','w','s'].includes(key))e.preventDefault();if(!state.running&&(key==='enter'||key===' ')){if(state.over)startRun();return;}if(key==='arrowleft'||key==='a')move(-1);if(key==='arrowright'||key==='d')move(1);if(key==='arrowup'||key==='w'||key===' ')jump();if(key==='arrowdown'||key==='s')slide();});
let touchStart=null;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')touchStart=[e.clientX,e.clientY];});canvas.addEventListener('pointerup',e=>{if(!touchStart)return;const dx=e.clientX-touchStart[0],dy=e.clientY-touchStart[1];touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))<28)return;if(Math.abs(dx)>Math.abs(dy))move(dx<0?-1:1);else if(dy<0)jump();else slide();});
$('#best').textContent=String(localStorage.getItem('relic-best')||'0').padStart(3,'0');

function animate(dt,t){
 const active=state.running;const phase=t*(active?state.speed*.68:2.2);const swing=Math.sin(phase);
 player.position.x=THREE.MathUtils.damp(player.position.x,lanes[state.targetLane],active?10:4,dt);state.lane=state.targetLane;
 if(active){state.elapsed+=dt;state.distance+=state.speed*dt*.36;state.speed=Math.min(23,14+state.distance*.012);state.spawn-=dt;state.coinSpawn-=dt;if(state.spawn<=0)spawnFormation();if(state.coinSpawn<=0)spawnCoins();}
 if(state.jump>0){state.jump=Math.max(0,state.jump-dt);const p=1-state.jump/.83;body.position.y=Math.sin(Math.PI*p)*1.13;if(state.jump===0)body.position.y=0;}else if(!active)body.position.y=Math.sin(t*2)*.025;
 if(state.slide>0)state.slide=Math.max(0,state.slide-dt);
 const crouch=state.slide>0?THREE.MathUtils.mapLinear(state.slide,0,.74,.62,1):1;
 body.scale.y=THREE.MathUtils.damp(body.scale.y,crouch,16,dt);
 const run=active?1:0.1;legs.forEach((limb,i)=>{const s=i===0?-1:1;limb.pivot.rotation.x=s*swing*.72*run;limb.shin.rotation.x=Math.max(0,-s*swing)*.85*run;});
 arms.forEach((limb,i)=>{const s=i===0?-1:1;limb.pivot.rotation.x=-s*swing*.58*run;limb.pivot.rotation.z=s*.07;limb.fore.rotation.x=Math.max(0,s*swing)*.45*run;});
 body.rotation.z=active?Math.sin(phase*.5)*.025:0;head.rotation.x=active?Math.sin(phase)*.025:0;
 const cameraX=player.position.x*.18;camera.position.x=THREE.MathUtils.damp(camera.position.x,cameraX,.9,dt);
 camera.position.y=THREE.MathUtils.damp(camera.position.y,3.55+(active?Math.sin(phase*2)*.035:0),1.8,dt);camera.position.z=THREE.MathUtils.damp(camera.position.z,7.65,1.4,dt);
 camera.lookAt(player.position.x*.09,1.38,-4.4);
 const speed=active?state.speed:0;for(const d of dashes){if(active){d.position.z+=speed*dt;if(d.position.z>14)d.position.z-=304;}}
 for(const tree of trees){if(active){tree.position.z+=speed*dt;if(tree.position.z>18)tree.position.z-=243;}}
 if(active){monster.position.x=THREE.MathUtils.damp(monster.position.x,player.position.x*.37+Math.sin(t*1.3)*.65,1.7,dt);monster.position.z=4.2+Math.sin(t*3.1)*.12;monster.position.y=Math.abs(Math.sin(phase*.9))*.12;monster.rotation.z=Math.sin(t*1.5)*.035;
  for(const d of dust){d.position.x=Math.sin(t*1.7+d.position.z)*.9;d.position.y=.12+Math.abs(Math.sin(t*3+d.position.x))*.4;d.material.opacity=.13+Math.abs(Math.sin(t*2+d.position.x))*.18;}
  for(const obj of [...state.objects]){obj.position.z+=speed*dt;if(obj.userData.coin){obj.rotation.y+=dt*2.2;obj.rotation.z=Math.sin(t*2+obj.userData.index)*.08;obj.position.y=obj.userData.baseY+Math.sin(t*4+obj.userData.index)*.1;if(obj.position.z>-.7&&obj.position.z<.7&&Math.abs(player.position.x-obj.position.x)<.8&&Math.abs(body.position.y)<.8&&state.slide===0)collect(obj);else if(obj.position.z>7)removeObject(obj);}
   else if(!obj.userData.hit&&obj.position.z>-.85&&obj.position.z<.8&&Math.abs(player.position.x-obj.position.x)<.98){hitObstacle(obj);}
   else if(obj.position.z>10)removeObject(obj);
  }
  $('#distance').textContent=String(Math.floor(state.distance)).padStart(3,'0');$('#coins').textContent=String(state.coins);$('#speed-text').textContent=`PACE ${Math.max(1,Math.floor((state.speed-12)/3)+1)}`;
  if(Math.floor(state.distance)>0&&Math.floor(state.distance)%180===0&&Math.floor(state.distance)!==state.lastMilestone){state.lastMilestone=Math.floor(state.distance);announce('THE GUARDIAN IS CLOSING IN');}
 }
}
function render(){requestAnimationFrame(render);const dt=Math.min(state.clock.getDelta(),.045);const t=state.clock.elapsedTime;animate(dt,t);renderer.render(scene,camera);}
window.__relicDebug={state,action:doAction,start:startRun,obstacle,lanes};
render();
