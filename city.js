// Sunset City. World units are metres, with north pointing toward negative Y.
const field=$('game'),c=field.getContext('2d'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const gap=40,edge=200,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),point=(x,y)=>({x,y})
const paints=['#ff435f','#38f6cf','#ffc34a','#9c85ff','#f2f3ff']
const stories=[
 ['The missing map','Reach the marina, search the pier and recover the map. Walk or drive into each gold circle.'],
 ['Midnight circuit','Pass all six checkpoints before time runs out. The clock starts when you move. Use Boost on straight roads.'],
 ['Courier run','Pick up a relic. Deliver it to the hotel, then bring the second package across town. Watch for patrols.'],
 ['Lose the tail','Pass three checkpoints, then reach the garage to escape the patrols.'],
 ['The last vault','Recover three code fragments, escape the patrols and open the vault. Read the digits in reverse.']
]
const paths=[
 [[80,160,'Reach the marina'],[40,160,'Search the pier'],[40,120,'Recover the map']],
 [[120,120],[200,120],[200,40],[80,40],[80,80],[120,80]],
 [[120,120,'Pick up the relic'],[160,40,'Deliver to the hotel'],[40,80,'Get the second package'],[0,160,'Deliver to the docks']],
 [[200,160],[200,0],[40,0],[0,80]],
 [[160,120],[200,40],[40,40],[80,200]]
]
let loot=[],W,H,F,camX,camY,active=false,free=false,me,car,cars,traffic,police,keys={},touch={},time,last,stage,heat,life,boost,immune,clock,toast,until,digits,job,angle,remaining
function resize(){
 let d=Math.min(1.5,devicePixelRatio||1)
 W=field.width=innerWidth*d;H=field.height=innerHeight*d
 F=Math.min(W*1.22,H*1.08)
 if(play)draw()
}
function project(x,y,h=0){
 let delta=camY-y, k=F/(46+.54*delta-.842*h)
 return [W/2+(x-camX)*k,H*.54-(.842*delta+.54*h)*k]
}
function poly(points,color){
 c.fillStyle=color;c.beginPath()
 for(let p of points)c.lineTo(...p)
 c.closePath();c.fill()
}
function floor(x,y,w,l,color,h=0){
 poly([[x-w/2,y-l/2],[x+w/2,y-l/2],[x+w/2,y+l/2],[x-w/2,y+l/2]].map(p=>project(...p,h)),color)
}
// Rotated cuboids, with side visibility determined by the camera position.
function cube(x,y,z,w,l,h,top,side,rot=0){
 let co=Math.cos(rot),si=Math.sin(rot)
 let base=[[-w,-l],[w,-l],[w,l],[-w,l]].map(([u,v])=>[x+(u*co-v*si)/2,y+(v*co+u*si)/2])
 let a=base.map(p=>project(...p,z)),b=base.map(p=>project(...p,z+h))
 for(let i=0;i<4;i++){
 let j=(i+1)%4,p=base[i],q=base[j]
 if((q[0]-p[0])*(camY+24.84-p[1])-(q[1]-p[1])*(camX-p[0])<0)
 poly([a[i],a[j],b[j],b[i]],side)
 }
 poly(b,top)
}
function textAt(str,x,y,color,size){
 c.font='900 '+size+'px Arial';c.textAlign='center';c.fillStyle=ink;c.fillText(str,x+1,y+2);c.fillStyle=color;c.fillText(str,x,y)
}
function palm(x,y){
 cube(x,y,0,.5,.5,3.6,'#995a5e','#713c52')
 for(let k=0;k<3;k++)cube(x,y,3.55+k*.1,4,.86,.1,['#3ce0a9','#14967f','#49cf83'][k],'#225561',k*1.05)
}
function building(a,b,i){
 let height=4+(i*73)%8,roof=['#8d86ab','#b67987','#64869e','#b99d9a','#8785ab'][i%5]
 let side=['#48406c','#77415f','#345471'][i%3]
 floor(a+2,b+1,21,22,'#23223b70')
 cube(a,b,0,19,19,height,roof,side)
 for(let j=1;j<height-1;j+=2.4){
 for(let m=-7;m<9;m+=4){
 let col=(i+m+j)%3<1?'#f9bf7d':'#8375a9'
 poly([[a+m,b+9.52,j],[a+m+2,b+9.52,j],[a+m+2,b+9.52,j+1],[a+m,b+9.52,j+1]].map(p=>project(...p)),col)
 }}
 floor(a,b,17.6,17.6,'#36355955',height+.01)
 if(i%4===0){
 floor(a,b,12,8,'#55def0',height+.1);floor(a,b,11,7,'#28a3d6',height+.15)
 for(let u of [-4,0,4])floor(a+u,b+6,2,3,white,height+.1)
 }else{
 cube(a-3,b-3,height,6,5,1.5,'#bab1c3','#665f85')
 for(let u of [2,5])cube(a+u,b+4,height,2,3,1,'#c8c7da','#767190')
 if(i%3===1)cube(a+4,b-4,height,.4,.4,3,mint,'#3d3656')
 }
 palm(a-11,b+9);palm(a+10.8,b-9)
}
function vehicle(o){
 let {x,y,angle:r,color}=o
 let part=(u,v,z,w,l,h,top,side)=>cube(x+u*Math.cos(r)-v*Math.sin(r),y+u*Math.sin(r)+v*Math.cos(r),z,w,l,h,top,side,r)
 part(.25,.28,.01,2.65,5,.02,'#100f23aa',ink)
 for(let s of [-1,1])for(let v of [-1.48,1.48])part(s*1.14,v,.08,.39,1,.61,ink,ink)
 part(0,0,.41,2.46,4.96,.85,color,'#30294a')
 part(0,.12,1.26,2.13,3,.48,'#283754','#151730')
 part(0,.21,1.77,2,1.68,.12,color,color)
 for(let s of [-1,1]){part(s*.76,-2.28,1.28,.71,.26,.07,white,white);part(s*.76,2.32,1.28,.74,.21,.09,'#ff2748','#ff2748')}
 if(o.cop)for(let s of [-1,1])part(s*.45,.12,2,1,.5,.2,s*Math.sin(time*15)>0?'#ff2748':'#44beff',white)
}
function person(x,y,color){
 floor(x+.16,y+.17,1.3,1,'#19152866')
 for(let s of [-1,1])cube(x+s*.26,y,0,.4,.6,.71,ink,ink)
 cube(x,y,.71,1.18,.74,.94,color,'#563975')
 cube(x,y,1.65,.76,.72,.67,'#e6a377','#d38365')
 cube(x,y-.07,2.25,.86,.89,.22,ink,'#41233a')
}
function scene(){
 c.fillStyle='#258aa8';c.fillRect(0,0,W,H)
 let visible=(a,b,pad=15)=>Math.abs(camX-a)<W/F*34+pad&&b>camY-62-pad&&b<camY+26+pad
 for(let j=-10;j<210;j+=10)if(visible(camX,j))floor(100,j+5,221,10.2,'#deac88')
 // Clip roads into short strips so points behind the camera never project.
 for(let a=0;a<=200;a+=40)for(let b=-8;b<208;b+=8){
 if(visible(a,b,12))floor(a,b+4,16,8.15,'#393750')
 if(b>=0&&b<=200&&visible(b,a,12))floor(b+4,a,8.2,16,'#393750')
 }
 for(let a=0;a<=200;a+=40)for(let b=0;b<=200;b+=40){
 if(!visible(a,b,43)||b>camY+36)continue
 floor(a,b,16,16,'#393750')
 for(let j=10;j<32;j+=5){
 if(b<200)floor(a,b+j,.19,2.7,'#f9d993')
 if(a<200)floor(a+j,b,2.7,.19,'#f9d993')
 }
 for(let j=-5;j<=5;j+=2){
 if(a<200)floor(a+8,b+j,1.55,.86,'#d2c6ce')
 if(b<200)floor(a+j,b+8,.86,1.55,'#d2c6ce')
 }
 }
 let queue=[]
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
 let a=i*40+20,b=j*40+20
 if(!visible(a,b,16))continue
 floor(a,b,24,24,'#ab9aaf');floor(a,b,23.5,23.5,'#c5b7bd')
 queue.push([b,()=>building(a,b,i+j*5)])
 }
 for(let o of [...cars,...traffic,...police])if(visible(o.x,o.y,4))queue.push([o.y,()=>vehicle(o)])
 for(let i=0;i<22;i++){
 let a=(i%6)*40+((i%2)?6:-6),b=(i*39+time*1.7)%200
 if(visible(a,b,3))queue.push([b,()=>person(a,b,paints[i%5])])
 }
 if(!car)queue.push([me.y,()=>person(me.x,me.y,gold)])
 queue.sort((a,b)=>a[0]-b[0]).forEach(p=>p[1]())
}
function marker(o,col,label,r){
 let [u,v]=project(o.x,o.y),scale=F/46
 if(!Number.isFinite(u+v)||Math.abs(o.y-camY)>45)return
 c.strokeStyle=col;c.lineWidth=3;c.beginPath();c.ellipse(u,v,r*scale,r*scale*.76,0,0,tau);c.stroke()
 textAt(label,u,v-r*scale-10+4*Math.sin(time*4),col,Math.max(14,scale*.92))
}
function radar(canvas){
 let g=canvas.getContext('2d'),s=canvas.width/240
 g.setTransform(s,0,0,s,0,0);g.fillStyle='#191737';g.fillRect(0,0,240,240)
 g.fillStyle='#625e80'
 for(let i=20;i<=220;i+=40){g.fillRect(i-7,12,14,216);g.fillRect(12,i-7,216,14)}
 function dot(p,r,col){g.fillStyle=col;g.beginPath();g.arc(p.x+20,p.y+20,r,0,tau);g.fill()}
 cars.forEach(o=>dot(o,4,mint));police.forEach(o=>dot(o,6,'#ff446b'))
 if(!free)dot(job,9,gold)
 dot(me,6,white);dot(me,3,'#267dff')
}
function draw(){
 camX=me.x;camY=me.y
 scene()
 crashFX()
 if(!car)for(let o of cars)if(dist(me,o)<34)marker(o,mint,'CAR',3)
 if(free)for(let p of loot)if(dist(me,p)<35){
 cube(p.x,p.y,.6+.28*Math.sin(time*3),1.7,1.7,1.5,gold,'#f08120',time)
 marker(p,gold,'◆',1.9)
 }
 if(!free)drawCheckpoint()
 marker(me,white,'▼',car?2.9:1.46)
 radar($('radar'))
}
const street=v=>Math.round(v/40)*40
function pass(x,y){return x>=-6&&x<=206&&y>=-6&&y<=206&&(Math.abs(x-street(x))<6.4||Math.abs(y-street(y))<6.4)}
function spawn(x,y,i){return {x,y,angle:0,color:paints[i%5],model:i%5}}
function advance(){
 let [x,y,msg]=paths[idx][stage]
 job={x,y,msg:msg||(idx===4?(stage===3?'Open the vault':'Collect digit '+(stage+1)):'Reach checkpoint '+(stage+1))}
 if(idx===3&&stage===3)job.msg='Reach the garage to escape'
}
function launch(sandbox=false){
 loot=[[0,22],[23,40],[80,65],[137,0],[200,54],[176,120],[40,180],[120,15],[200,183],[99,200]].map(([x,y])=>point(x,y))
 free=sandbox;play=active=true;time=until=boost=stage=heat=immune=0
 $('menu').hidden=true
 for(let id of ['game','hud','hint','controls','radar'])$(id).hidden=false
 remaining=false;me={x:120,y:160,vx:0,vy:0};angle=0;car=null;keys={};touch={};police=[]
 life=[7,5,3][diff];clock=[110,80,55][diff]
 cars=[spawn(123,160,0),spawn(40,124,1),spawn(84,40,2),spawn(160,37,3),spawn(202,80,4),spawn(0,156,2),spawn(157,120,1),spawn(77,200,3)]
 initTraffic()
 digits=Array.from({length:3},()=>Math.floor(Math.random()*10))
 if(!free)advance()
 last=performance.now();resize();ping(520)
}
function say(s,d=2){toast=s;until=time+d}
function use(){
 if(!active)return
 if(car){
 car=null;me.vx=me.vy=0
 for(let [u,v] of [[2.6,0],[-2.6,0],[0,3],[0,-3]])if(pass(me.x+u,me.y+v)){me.x+=u;me.y+=v;break}
 ping(310);return
 }
 let nearest=cars.slice().sort((a,b)=>dist(me,a)-dist(me,b))[0]
 if(dist(me,nearest)>5)return say('Walk up to a turquoise car marker')
 car=nearest;me.x=car.x;me.y=car.y;angle=car.angle;until=0;ping(450)
}
function turbo(){
 if(!active||boost>0)return
 boost=6;ping(670)
}
function alertCity(duration){
 heat=Math.max(heat,duration)
 if(police.length)return
 let a=street(me.x),b=street(me.y)
 for(let i=0;i<=diff;i++){
 let x=i===1?a:a+(a>=120?-40:40),y=i===0?b:b+(b>=120?-40:40)
 let patrol={...spawn(x,y,4),cop:true}
 for(let offset of [0,5,-5,10,-10,15,-15]){
  patrol.x=x+offset
  if(pass(patrol.x,y)&&!obstruction(patrol)){police.push(patrol);break}
 }
 }
}
function chase(o,dt){
 // Use intersections when the target is on another street.
 let x=street(o.x),y=street(o.y),a=street(me.x),b=street(me.y)
 if(!o.next||dist(o,o.next)<.6){
 if(Math.abs(o.x-me.x)<6&&Math.abs(o.x-x)<6.5)o.next=point(x,me.y)
 else if(Math.abs(o.y-me.y)<6&&Math.abs(o.y-y)<6.5)o.next=point(me.x,y)
 else if(Math.abs(o.x-x)>.65||Math.abs(o.y-y)>.65)o.next=point(x,y)
 else if(a!==x)o.next=point(x+40*Math.sign(a-x),y)
 else if(b!==y)o.next=point(x,y+40*Math.sign(b-y))
 else o.next=point(me.x,me.y)
 }
 let d=dist(o,o.next)||1,u=(o.next.x-o.x)/d,v=(o.next.y-o.y)/d,s=Math.min(d,dt*[9,12,15][diff])
 let delta=Math.atan2(u,-v)-o.angle
 o.vx=u*s/dt;o.vy=v*s/dt
 if(drive(o,u*s,v*s,clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-6*dt,6*dt)))o.next=null
}
function damage(){
 if(immune>0)return
 immune=2.7;life--;ping(140);say('Patrol hit · Keep moving!')
 if(!life){
 active=false
 modal('Caught','Try a different route and use Boost to get clear.','Retry',()=>launch(free),true)
 }
}
// Render and test the same ground circle. A small tolerance covers
// the painted rim and the distance travelled between physics steps.
const ringRadius=6.55
function reachedCheckpoint(){
 if(!car)return dist(me,job)<=ringRadius+.8
 const dx=job.x-car.x,dy=job.y-car.y
 const co=Math.cos(car.angle),si=Math.sin(car.angle)
 const across=Math.abs(dx*co+dy*si),along=Math.abs(dy*co-dx*si)
 return Math.hypot(Math.max(0,across-halfWidth),Math.max(0,along-halfLength))<=ringRadius+.35
}
function drawCheckpoint(){
 if(Math.abs(job.y-camY)>48)return
 c.beginPath()
 for(let i=0;i<64;i++){
  let a=i*tau/64
  c.lineTo(...project(job.x+ringRadius*Math.cos(a),job.y+ringRadius*Math.sin(a)))
 }
 c.closePath();c.fillStyle='#ffce4a30';c.fill()
 c.strokeStyle=gold;c.lineWidth=4;c.stroke()
 const [u,v]=project(job.x,job.y)
 textAt('◆',u,v+5+3*Math.sin(time*4),gold,Math.max(18,F/32))
}
function mission(){
 if(free||!active)return
 if(idx===1&&clock<=0){active=false;modal('Time’s up','Use Boost on straight roads and turn at the crossings.','Retry race',()=>launch(),true);return}
 if(!reachedCheckpoint())return
 until=0
 if(idx===2&&(stage===0||stage===2))alertCity(11)
 if(idx===3&&stage===0)alertCity(26+diff*4)
 if(idx===4&&stage<3){say('Fragment '+(stage+1)+' · '+digits[stage],3);alertCity(7+diff*2)}
 stage++;ping(840)
 if(stage<paths[idx].length){advance();return}
 active=false
 if(idx===4)vault()
 else win()
}
function vault(){
 let answer=digits.slice().reverse().join(''),input=''
 modal('Sunset vault','Enter the three digits in reverse order.<br>Fragments · '+digits.join(' · ')+'<br><b id=entry>_ _ _</b>','Restart mission',()=>launch(),true)
 let wrap=$('box').children[2]
 for(let d of [...new Set(digits)].sort()){
 let b=document.createElement('button');b.textContent=d
 b.onclick=()=>{
 input+=d
 if(!answer.startsWith(input)){input='';$('entry').textContent='Try again';ping(160);return}
 $('entry').textContent=input
 if(input===answer){$('box').close();win()}
 }
 wrap.insertBefore(b,wrap.firstChild)
 }
}
function win(){
 unlocked=Math.max(unlocked,idx+1);try{localStorage.bayCleared=unlocked}catch{}
 ping(990)
 modal(idx===4?'Treasure recovered!':'Mission complete',names[idx]+' · '+Math.ceil(time)+' seconds<br>'+(idx===4?'The city is yours to explore.':'Next · '+names[idx+1]),idx===4?'Free roam':'Next mission',()=>{if(idx===4)launch(true);else{idx++;brief()}},true)
}
function input(k){return keys[k]||Object.values(touch).includes(k)?1:0}
function tick(dt){
 time+=dt;immune-=dt;boost=Math.max(0,boost-dt)
 if(car||input('w')||input('a')||input('s')||input('d'))remaining=true
 if(remaining&&idx===1&&!free)clock-=dt
 let u=input('d')-input('a'),v=input('s')-input('w'),len=Math.hypot(u,v)||1
 let speed=(car?[22,24,26,25,23][car.model]:7)*(boost>4.6?1.55:1)
 stun-=dt
 let acc=stun>0&&car?0:1-Math.exp(-dt*(car?8:17))
 me.vx+=(speed*u/len-me.vx)*acc;me.vy+=(speed*v/len-me.vy)*acc
 if(car){
 let delta=u||v?Math.atan2(u,-v)-car.angle:0
 let turn=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*14)
 drive(car,me.vx*dt,me.vy*dt,turn)
 me.x=car.x;me.y=car.y
 }else{
 let x=me.x+me.vx*dt,y=me.y+me.vy*dt
 if(pass(x,me.y))me.x=x;else me.vx=0
 if(pass(me.x,y))me.y=y;else me.vy=0
 }
 if((keys.shift||input('boost'))&&!boost)turbo()
 if(heat>0){heat-=dt;if(heat<=0){police=[];heat=0;say('Patrols lost')}}
 for(let o of traffic)trafficStep(o,dt)
 for(let o of police){chase(o,dt);if(!car&&dist(me,o)<3)damage()}
 if(free)loot=loot.filter(p=>{
 if(dist(me,p)>3)return true
 say(loot.length===1?'All ten treasures found!':'Treasure collected!',2)
 ping(940);return false
 })
 if(active)mission()
}
function hud(){
 $('level').textContent=free?'◆ '+(10-loot.length)+'/10':('0'+(idx+1)+' / 05')
 $('score').textContent=heat>0?'★ '+Math.ceil(heat)+'s':!free&&idx===1?Math.ceil(clock)+'s':car?Math.round(Math.hypot(me.vx,me.vy)*3.6)+' km/h':'On foot'
 $('hearts').textContent='♥'.repeat(life)
 $('boost').textContent=boost>0?Math.ceil(boost)+'s':car?'Boost':'Sprint'
 $('dig').textContent=car?'Exit car':'Enter car'
 let msg=free?'Find 10 gold treasures along the streets':job.msg
 if(!free){
 let dx=job.x-me.x,dy=job.y-me.y
 let direction=['E','SE','S','SW','W','NW','N','NE'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
 msg+=' · '+Math.ceil(Math.max(0,dist(me,job)-ringRadius))+' m '+direction

 if(idx===4&&stage>0)msg+=' · '+digits.slice(0,Math.min(stage,3)).join(' ')
 }
 $('hint').textContent=time<until?toast:msg
}
function reset(){keys={};touch={}}
function resume(){reset();active=true;last=performance.now()}
function pause(){
 if(!active)return
 active=false;reset();modal('Paused',free?'Free roam':stories[idx][1],'Resume',resume,true)
}
function mapView(){
 if(!active)return
 active=false;reset()
 modal('Sunset City','<canvas width="480" height="480" id="chart"></canvas>White · You &nbsp; Green · Cars<br>Gold · Objective &nbsp; Red · Patrols<br>'+(free?'Free roam':job.msg),'Return',resume,true);radar($('chart'))
}
function brief(){modal(names[idx],stories[idx][1]+'<br><br>Move with WASD, arrows or the pad. Press E or tap Enter car. Follow gold markers. Green dots are parked cars.','Start mission',()=>launch(),true)}
$('help').onclick=()=>modal('City guide','Walk or drive with WASD, arrows or the direction pad. Press E to enter or exit a nearby parked car. Use Shift to sprint or boost. M opens the map. P pauses.<br><br>Touch the gold circle on foot or in a car. Traffic collisions can trigger a chase. Avoid patrols until the star timer expires.','Got it',()=>{})
$('roam').onclick=()=>launch(true);$('start').onclick=brief
$('dig').onclick=use;$('map').onclick=mapView;$('boost').onclick=turbo;$('pause').onclick=pause
for(let b of $('pad').children){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touch[e.pointerId]='wasd'[+b.dataset.dir]}
 b.onpointermove=e=>{
 if(!b.hasPointerCapture(e.pointerId))return
 let d=document.elementFromPoint(e.clientX,e.clientY)?.dataset.dir
 if(d!==undefined)touch[e.pointerId]='wasd'[+d]
 }
 b.onlostpointercapture=e=>delete touch[e.pointerId]
}
const alias={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
window.onkeydown=e=>{
 if(!active)return
 let k=e.key.toLowerCase();k=alias[k]||k
 if(!['w','a','s','d','shift','e','m','p','escape'].includes(k))return
 e.preventDefault();if(e.repeat)return
 keys[k]=true
 if(k==='e')use();if(k==='m')mapView();if(k==='escape'||k==='p')pause()
}
window.onkeyup=e=>{let k=e.key.toLowerCase();keys[alias[k]||k]=false}
window.onblur=pause;window.onresize=resize
function frame(now){
 if(active){
 let dt=clamp((now-last)/1000,0,.24);last=now
 while(active&&dt>0){let slice=Math.min(dt,.033);tick(slice);dt-=slice}
 hud();draw()
 }
 requestAnimationFrame(frame)
}
choose(1);sound();resize();menu();requestAnimationFrame(frame)
