(() => {
  const canvas = document.getElementById('raceCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const roster = [
    { name: 'L. VARGAS', team: 'NOVA', color: '#62b8ee', accent: '#e5f7ff', pace: 206 },
    { name: 'M. CHEN', team: 'ORBIT', color: '#e8d15e', accent: '#fff3a0', pace: 201 },
    { name: 'J. KIM', team: 'FALCON', color: '#a97bec', accent: '#e8d5ff', pace: 214 },
    { name: 'A. MORGAN', team: 'AZURE', color: '#ed7054', accent: '#ffe2b7', pace: 202, player: true },
    { name: 'S. REED', team: 'VOLT', color: '#d957a7', accent: '#ffc0e4', pace: 210 },
    { name: 'T. OKAFOR', team: 'APEX', color: '#52cf9a', accent: '#c4ffe4', pace: 198 },
    { name: 'P. SILVA', team: 'NORTH', color: '#e8f0f3', accent: '#adb8c2', pace: 205 },
    { name: 'R. BLAKE', team: 'EMBER', color: '#ed9b49', accent: '#ffe0ac', pace: 195 }
  ];
  const trackAnchors = [
    [-570,-95],[-544,-270],[-427,-365],[-220,-382],[5,-365],[245,-354],[440,-292],[545,-166],[552,-8],[498,123],[401,221],[280,260],[235,323],[300,383],[274,457],[155,483],[53,425],[-31,337],[-144,296],[-292,314],[-423,282],[-516,191],[-566,82]
  ];
  const path = [], segmentLengths = [], cumulative = [0];
  const samplesPerSegment = 50;
  function catmull(p0,p1,p2,p3,t){const t2=t*t,t3=t2*t;return {x:.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),y:.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)}}
  for(let i=0;i<trackAnchors.length;i++) for(let j=0;j<samplesPerSegment;j++){const t=j/samplesPerSegment;path.push(catmull(trackAnchors[(i-1+trackAnchors.length)%trackAnchors.length],trackAnchors[i],trackAnchors[(i+1)%trackAnchors.length],trackAnchors[(i+2)%trackAnchors.length],t));}
  for(let i=0;i<path.length;i++){const a=path[i],b=path[(i+1)%path.length],d=Math.hypot(b.x-a.x,b.y-a.y);segmentLengths.push(d);if(i<path.length-1)cumulative.push(cumulative[i]+d)}
  const lapLength=cumulative[cumulative.length-1]+segmentLengths[segmentLengths.length-1];
  function sampleAt(distance){distance=((distance%lapLength)+lapLength)%lapLength;let lo=0,hi=cumulative.length-1;while(lo<hi){const mid=(lo+hi+1)>>1;if(cumulative[mid]<=distance)lo=mid;else hi=mid-1}const i=lo,t=(distance-cumulative[i])/(segmentLengths[i]||1),a=path[i],b=path[(i+1)%path.length];return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(b.y-a.y,b.x-a.x)}}
  const player={...roster[3],distance:lapLength*.12,lane:0,speed:0,lap:0,lapTime:0,lastLap:0,bestLap:0, sparks:[]};
  roster[3]=player;
  roster.forEach((car,i)=>{if(!car.player){const gridOffset=i<3?[90,60,30][i]:[-30,-60,-90,-120][i-4];car.distance=player.distance+gridOffset;car.lane=[-19,18,-9,24,-24,8,-14][i%7];car.speed=car.pace;car.variation=Math.random()*20;car.sparks=[];}});
  let started=false,paused=false,finished=false,lastStamp=0,raceTime=0,weather=0,muted=true,keys={},touching=false,touchDir=0,canvasW=0,canvasH=0,dpr=1,screenScale=.6,leaderTime=0;
  const rain=[];let sparkClock=0;
  function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);canvasW=r.width;canvasH=r.height;screenScale=Math.min(.68,(canvasW-44)/1390,(canvasH-70)/920);screenScale=Math.max(.31,screenScale);rain.length=0;for(let i=0;i<150;i++)rain.push({x:Math.random()*canvasW,y:Math.random()*canvasH,len:7+Math.random()*14,speed:220+Math.random()*360,alpha:.08+Math.random()*.22});}
  window.addEventListener('resize',resize);new ResizeObserver(resize).observe(canvas);resize();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function worldToScreen(x,y){const p=sampleAt(player.distance);return {x:(x-p.x)*screenScale+canvasW/2,y:(y-p.y)*screenScale+canvasH/2+13}}
  function pathStroke(width,color){ctx.beginPath();for(let i=0;i<path.length;i++){const p=path[i],s=worldToScreen(p.x,p.y);if(i===0)ctx.moveTo(s.x,s.y);else ctx.lineTo(s.x,s.y)}ctx.closePath();ctx.lineWidth=width*screenScale;ctx.strokeStyle=color;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke()}
  function drawBackground(){const sky=ctx.createLinearGradient(0,0,0,canvasH);sky.addColorStop(0,'#2e3942');sky.addColorStop(.4,'#586060');sky.addColorStop(.64,'#3b4b42');sky.addColorStop(1,'#24362f');ctx.fillStyle=sky;ctx.fillRect(0,0,canvasW,canvasH);
    // Sunset glow and distant city silhouettes
    const glow=ctx.createRadialGradient(canvasW*.72,canvasH*.22,4,canvasW*.72,canvasH*.22,canvasW*.55);glow.addColorStop(0,'#ffb46936');glow.addColorStop(.45,'#e9905130');glow.addColorStop(1,'#e9905100');ctx.fillStyle=glow;ctx.fillRect(0,0,canvasW,canvasH);
    ctx.fillStyle='#19242c6b';for(let i=0;i<28;i++){let x=((i*89+27)%canvasW),y=canvasH*.24+((i*37)%85);ctx.fillRect(x,y,18+(i*7)%29,20+(i*11)%48)}
    // grass texture, transformed with camera
    const center=sampleAt(player.distance);ctx.save();ctx.translate(canvasW/2-center.x*screenScale,canvasH/2+13-center.y*screenScale);ctx.scale(screenScale,screenScale);ctx.globalAlpha=.16;for(let i=0;i<95;i++){let x=((i*167)%1680)-840,y=((i*283)%1180)-590;ctx.fillStyle=i%3?'#a1b37a':'#d7c494';ctx.fillRect(x,y,16+(i%5)*3,1.4)}ctx.restore();
    // Outer runoff, racing asphalt and edge paint
    pathStroke(152,'#35413c');pathStroke(137,'#d7d1b4');pathStroke(126,'#cb624b');pathStroke(119,'#33383b');pathStroke(108,'#444a4a');pathStroke(96,'#373d40');
    pathStroke(2,'#b8b2a1a0');
    // broken center / racing guide line
    ctx.save();ctx.setLineDash([12*screenScale,16*screenScale]);pathStroke(1.7,'#c6c5b47a');ctx.restore();
    // start/finish stripe
    const start=sampleAt(0);ctx.save();ctx.translate(...Object.values(worldToScreen(start.x,start.y)));ctx.rotate(start.angle);const stripeW=122*screenScale,stripeH=11*screenScale;for(let i=0;i<12;i++){ctx.fillStyle=i%2?'#f4f1e7':'#292e31';ctx.fillRect(-stripeW/2+i*stripeW/12,-stripeH/2,stripeW/12,stripeH)}ctx.restore();
    drawTrackFurniture();}
  function drawTrackFurniture(){const cam=sampleAt(player.distance);ctx.save();ctx.translate(canvasW/2-cam.x*screenScale,canvasH/2+13-cam.y*screenScale);ctx.scale(screenScale,screenScale);
    // Distant grandstands and floodlight posts
    for(let i=0;i<20;i++){const d=(i/20)*lapLength,pt=sampleAt(d),n={x:-Math.sin(pt.angle),y:Math.cos(pt.angle)},side=i%2?1:-1;const x=pt.x+n.x*112*side,y=pt.y+n.y*112*side;if(Math.hypot(x-cam.x,y-cam.y)>1050)continue;ctx.save();ctx.translate(x,y);ctx.rotate(pt.angle);ctx.fillStyle='#586065';ctx.fillRect(-29,-9,58,18);ctx.fillStyle=i%3?'#ad7770':'#b9a16a';for(let j=0;j<7;j++)ctx.fillRect(-25+j*8,-7,4,5);ctx.fillStyle='#e2d6ad';ctx.fillRect(-1,-33,2,24);ctx.fillStyle='#ffe2a2';ctx.shadowColor='#ffe2a2';ctx.shadowBlur=15;ctx.beginPath();ctx.arc(0,-34,3,0,Math.PI*2);ctx.fill();ctx.restore()}
    // trackside blocks / palms as course dressing
    for(let i=0;i<38;i++){const d=(i*lapLength/38+80)%lapLength,pt=sampleAt(d),n={x:-Math.sin(pt.angle),y:Math.cos(pt.angle)},side=(i%2?1:-1),off=128+(i%4)*19,x=pt.x+n.x*off*side,y=pt.y+n.y*off*side;if(Math.hypot(x-cam.x,y-cam.y)>950)continue;ctx.save();ctx.translate(x,y);if(i%3===0){ctx.fillStyle='#c39759';ctx.fillRect(-7,-2,14,4);ctx.strokeStyle='#e7bb72';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(0,-23);ctx.stroke();ctx.fillStyle='#ffe1a0';ctx.beginPath();ctx.arc(0,-25,2,0,7);ctx.fill()}else{ctx.fillStyle='#29352e';ctx.beginPath();ctx.arc(0,0,10+(i%4),0,7);ctx.fill();ctx.fillStyle='#687253';ctx.beginPath();ctx.arc(-3,-3,6,0,7);ctx.fill()}ctx.restore()}
    ctx.restore()}
  function drawCar(car,isPlayer=false){const pos=sampleAt(car.distance);const n={x:-Math.sin(pos.angle),y:Math.cos(pos.angle)},x=pos.x+n.x*car.lane,y=pos.y+n.y*car.lane,s=worldToScreen(x,y);if(s.x< -80||s.x>canvasW+80||s.y< -80||s.y>canvasH+80)return;const sc=screenScale;ctx.save();ctx.translate(s.x,s.y);ctx.rotate(pos.angle);const L=(isPlayer?52:47)*sc,W=(isPlayer?26:23)*sc;
    // drop shadow
    ctx.fillStyle='#11191ca8';ctx.beginPath();ctx.ellipse(2*sc,5*sc,L*.63,W*.7,0,0,Math.PI*2);ctx.fill();
    // tires
    ctx.fillStyle='#15191c';for(const [wx,wy] of [[-L*.28,-W*.58],[-L*.28,W*.58],[L*.25,-W*.58],[L*.25,W*.58]]){ctx.beginPath();ctx.roundRect(wx-5*sc,wy-3*sc,10*sc,6*sc,2*sc);ctx.fill();ctx.fillStyle='#596068';ctx.fillRect(wx-4*sc,wy-2.2*sc,7*sc,1.1*sc);ctx.fillStyle='#15191c'}
    // front wing and nose
    ctx.fillStyle=car.color;ctx.beginPath();ctx.moveTo(L*.49,-W*.8);ctx.lineTo(L*.56,-W*.72);ctx.lineTo(L*.55,W*.72);ctx.lineTo(L*.49,W*.8);ctx.closePath();ctx.fill();ctx.fillRect(L*.45,-W*.85,L*.1,W*1.7);
    // body silhouette
    const body=ctx.createLinearGradient(0,-W/2,0,W/2);body.addColorStop(0,car.accent);body.addColorStop(.24,car.color);body.addColorStop(.73,car.color);body.addColorStop(1,'#252b30');ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(-L*.43,-W*.44);ctx.lineTo(-L*.2,-W*.54);ctx.lineTo(L*.24,-W*.4);ctx.lineTo(L*.39,-W*.18);ctx.lineTo(L*.48,0);ctx.lineTo(L*.39,W*.18);ctx.lineTo(L*.24,W*.4);ctx.lineTo(-L*.2,W*.54);ctx.lineTo(-L*.43,W*.44);ctx.closePath();ctx.fill();
    // rear wing
    ctx.fillStyle='#222930';ctx.fillRect(-L*.52,-W*.74,L*.13,W*1.48);ctx.fillStyle=car.color;ctx.fillRect(-L*.5,-W*.86,L*.11,W*1.72);ctx.fillStyle='#f0eee3';ctx.fillRect(-L*.47,-W*.91,L*.06,W*1.82);
    // sidepod and central stripe
    ctx.fillStyle='#20272d';ctx.fillRect(-L*.16,-W*.23,L*.38,W*.46);ctx.fillStyle=car.accent;ctx.globalAlpha=.86;ctx.fillRect(-L*.08,-W*.045,L*.52,W*.09);ctx.globalAlpha=1;
    // cockpit, driver and halo
    ctx.fillStyle='#161c22';ctx.beginPath();ctx.ellipse(L*.13,0,L*.18,W*.25,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=isPlayer?'#efc477':'#d7c8a9';ctx.beginPath();ctx.ellipse(L*.15,0,L*.095,W*.155,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=isPlayer?'#202f39':'#23313a';ctx.beginPath();ctx.ellipse(L*.17,-W*.02,L*.1,W*.08,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c4ccd0';ctx.lineWidth=1.5*sc;ctx.beginPath();ctx.arc(L*.12,0,W*.31,-Math.PI*.78,Math.PI*.78);ctx.stroke();
    // headlights and number panel
    ctx.fillStyle='#f7f1cf';ctx.shadowColor='#fff2bd';ctx.shadowBlur=8*sc;ctx.fillRect(L*.49,-W*.48,2*sc,3*sc);ctx.fillRect(L*.49,W*.28,2*sc,3*sc);ctx.shadowBlur=0;ctx.fillStyle='#ffffffd9';ctx.font=`bold ${7*sc}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(car.player?'27':String(roster.indexOf(car)+1),-L*.18,0);
    if(isPlayer){ctx.fillStyle='#ff5a37';ctx.shadowColor='#ff642e';ctx.shadowBlur=10*sc;ctx.fillRect(-L*.54,-W*.18,2*sc,W*.36);ctx.shadowBlur=0}
    ctx.restore();}
  function drawSparks(dt){for(const car of [player,...roster.filter(c=>!c.player)]){for(let i=car.sparks.length-1;i>=0;i--){const p=car.sparks[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;if(p.life<=0){car.sparks.splice(i,1);continue}const s=worldToScreen(p.x,p.y);ctx.globalAlpha=clamp(p.life/.35,0,1);ctx.fillStyle=p.color;ctx.shadowColor='#ffb348';ctx.shadowBlur=6;ctx.beginPath();ctx.arc(s.x,s.y,p.size*screenScale,0,7);ctx.fill()}}ctx.globalAlpha=1;ctx.shadowBlur=0}
  function makeSparks(car,count=8){const p=sampleAt(car.distance),n={x:-Math.sin(p.angle),y:Math.cos(p.angle)};for(let i=0;i<count;i++)car.sparks.push({x:p.x+n.x*car.lane,y:p.y+n.y*car.lane,vx:(Math.random()-.5)*140-n.x*car.lane*.1,vy:(Math.random()-.5)*120,color:Math.random()>.35?'#ffd36a':'#ff7545',size:1+Math.random()*2,life:.2+Math.random()*.25})}
  function drawRain(dt){ctx.save();ctx.strokeStyle='#c9dce2';ctx.lineWidth=.8;for(const r of rain){r.x-=90*dt;r.y+=r.speed*dt;if(r.y>canvasH+20){r.y=-20;r.x=Math.random()*canvasW}if(r.x< -20)r.x=canvasW+10;ctx.globalAlpha=r.alpha*(.72+weather*.6);ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(r.x-3,r.y+r.len);ctx.stroke()}ctx.globalAlpha=1;ctx.restore();}
  function paint(dt){ctx.clearRect(0,0,canvasW,canvasH);drawBackground();const cars=roster.filter(c=>!c.player).sort((a,b)=>a.distance-b.distance);cars.forEach(c=>drawCar(c));drawCar(player,true);drawSparks(dt);drawRain(dt);}
  const fmt=(sec)=>{if(!sec)return '—:—.---';const m=Math.floor(sec/60),s=(sec%60).toFixed(3).padStart(6,'0');return `${m}:${s}`};
  function updateStandings(){const sorted=[...roster].sort((a,b)=>b.distance-a.distance);const rank=sorted.indexOf(player)+1;$('positionNum').textContent=`P${rank}`;const list=$('standings');list.innerHTML='';sorted.slice(0,6).forEach((car,i)=>{const li=document.createElement('li');if(car.player)li.className='active';const gap=car===sorted[0]?'LEAD':`${((sorted[0].distance-car.distance)/Math.max(1,player.speed)).toFixed(1)}s`;li.innerHTML=`<span class="rank">${String(i+1).padStart(2,'0')}</span><span class="driver-mini"><i class="team-color" style="background:${car.color}"></i><span>${car.name}<small>${car.team} GP</small></span></span><span class="gap-time">${gap}</span>`;list.appendChild(li)});$('leaderGap').textContent=rank===1?'LEADER':`+${Math.max(0,(sorted[0].distance-player.distance)/Math.max(1,player.speed)).toFixed(3)}`}
  let uiTick=0;
  function update(dt){if(!started||paused||finished)return;raceTime+=dt;player.lapTime+=dt;const throttle=keys.ArrowUp||keys.KeyW||keys.Space||touching,brake=keys.ArrowDown||keys.KeyS,steer=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0)||touchDir;
    player.speed=clamp(player.speed+(throttle?190: -53)*dt-(brake?260*dt:0),0,305);const corner=sampleAt(player.distance),turnFactor=clamp(player.speed/180,.35,1.5);player.lane=clamp(player.lane+steer*112*turnFactor*dt,-89,89);player.lane*=Math.pow(.985,dt*60);const off=Math.max(0,Math.abs(player.lane)-42);if(off>0)player.speed=Math.max(70,player.speed-off*1.5*dt);player.distance+=player.speed*dt*(off?0.76:1);if(player.lane>54||player.lane< -54){sparkClock+=dt;if(sparkClock>.13){sparkClock=0;makeSparks(player,3)}}
    roster.filter(c=>!c.player).forEach(c=>{const ahead=(c.distance-player.distance+lapLength*1.5)%lapLength;let pace=c.pace+Math.sin(raceTime*.4+c.variation)*12;if(ahead<88&&ahead>0)pace*=.91;if(ahead>lapLength-80)pace*=.88;c.speed+=(pace-c.speed)*dt*.6;c.distance+=c.speed*dt;if(c.lane>43||c.lane< -43){if(Math.random()<dt*1.1)makeSparks(c,2)}});
    while(player.distance>=lapLength*(player.lap+1)){player.lap++;player.lastLap=player.lapTime;if(!player.bestLap||player.lastLap<player.bestLap)player.bestLap=player.lastLap;player.lapTime=0;if(player.lap>=5){finished=true;paused=true;$('pauseOverlay').classList.remove('hidden');$('pauseOverlay').querySelector('span').textContent='CHEQUERED FLAG';$('pauseOverlay').querySelector('small').textContent=`Race complete · ${$('positionNum').textContent} · Press R to race again`}}
    while(player.distance<lapLength*player.lap)player.lap++;
    uiTick+=dt;if(uiTick>.12){uiTick=0;$('speed').textContent=String(Math.round(player.speed*1.52)).padStart(3,'0');const gear=player.speed<4?'N':String(Math.min(8,Math.max(1,Math.floor(player.speed/39)+1)));$('gear').textContent=gear;const rpm=player.speed<4?0:Math.round((player.speed%39)/39*8000+2200);$('rpmValue').textContent=rpm.toLocaleString();$('rpmBar').style.width=`${clamp((rpm-1000)/8500*100,0,100)}%`;$('lapCurrent').textContent=String(Math.min(5,player.lap+1)).padStart(2,'0');const pct=(player.distance%lapLength)/lapLength*100;$('lapProgress').style.width=`${pct}%`;$('lapPercent').textContent=`${Math.floor(pct)}%`;$('lastLap').textContent=fmt(player.lastLap);$('bestLap').textContent=fmt(player.bestLap);$('clock').textContent=`${String(20+Math.floor(raceTime/3600)).padStart(2,'0')}:${String(14+Math.floor(raceTime/60)%60).padStart(2,'0')}:${String(Math.floor(raceTime)%60).padStart(2,'0')}`;weather=(Math.sin(raceTime*.12)+1)*.5;updateStandings()}}
  function frame(t){const dt=Math.min(.04,(t-lastStamp)/1000||0);lastStamp=t;update(dt);paint(dt);requestAnimationFrame(frame)}requestAnimationFrame(frame);
  function togglePause(){if(!started)return;paused=!paused;$('pauseOverlay').classList.toggle('hidden',!paused)}
  $('startButton').addEventListener('click',()=>{if(finished){location.reload();return}started=true;paused=false;$('startOverlay').classList.add('hidden')});
  $('pauseOverlay').addEventListener('click',()=>{if(!finished)togglePause()});$('soundButton').addEventListener('click',e=>{muted=!muted;e.currentTarget.classList.toggle('sound-on',!muted);e.currentTarget.textContent=muted?'♫':'♪'});
  window.addEventListener('keydown',e=>{const k=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();if(k==='Space'&&!e.repeat){togglePause();return}if(k==='KeyR'&&finished)location.reload();keys[k]=true;if(!started&&['ArrowUp','KeyW'].includes(k))$('startButton').focus()});window.addEventListener('keyup',e=>{keys[e.code]=false});window.addEventListener('blur',()=>{keys={}});
  canvas.addEventListener('pointerdown',e=>{touching=true;const r=canvas.getBoundingClientRect();touchDir=e.clientX<r.left+r.width*.35?-1:e.clientX>r.right-r.width*.65?1:0;if(!started){started=true;$('startOverlay').classList.add('hidden')}});canvas.addEventListener('pointermove',e=>{if(!touching)return;const r=canvas.getBoundingClientRect();touchDir=e.clientX<r.left+r.width*.35?-1:e.clientX>r.right-r.width*.65?1:0});window.addEventListener('pointerup',()=>{touching=false;touchDir=0});
  updateStandings();
})();
