// The body is 2.46 x 4.96 metres. Include the tyres and bumper clearance.
// Test separating axes of both oriented rectangles, even during turns.
const halfWidth=1.37,halfLength=2.54
let lastImpact=-10,sparks=[],stun=0
function contact(a,b){
 const dx=a.x-b.x,dy=a.y-b.y
 if(dx*dx+dy*dy>34)return null
 const ca=Math.cos(a.angle),sa=Math.sin(a.angle),cb=Math.cos(b.angle),sb=Math.sin(b.angle)
 let least=Infinity,n
 for(const [x,y] of [[ca,sa],[-sa,ca],[cb,sb],[-sb,cb]]){
  const reach=halfWidth*(Math.abs(x*ca+y*sa)+Math.abs(x*cb+y*sb))+
   halfLength*(Math.abs(y*ca-x*sa)+Math.abs(y*cb-x*sb))
  const proj=dx*x+dy*y,overlap=reach-Math.abs(proj)
  if(overlap<=0)return null
  if(overlap<least){least=overlap;let sign=proj<0?-1:1;n={x:x*sign,y:y*sign}}
 }
 return n
}
function obstruction(o){
 for(const group of [cars,traffic,police])for(const other of group){
  if(o===other)continue
  const normal=contact(o,other)
  if(normal)return {other,normal}
 }
 return null
}
// Keep the last safe pose. Small increments prevent a boosted car skipping
// across a vehicle between frames. Try each axis separately for glancing hits.
function drive(o,dx,dy,turn=0){
 let count=Math.max(1,Math.ceil((Math.hypot(dx,dy)+3*Math.abs(turn))/.28))
 let hit=null
 for(let i=0;i<count;i++){
  if(turn){
   let old=o.angle;o.angle+=turn/count
   if(obstruction(o))o.angle=old
  }
  for(let axis of ['x','y']){
   let delta=(axis==='x'?dx:dy)/count
   if(!delta)continue
   let old=o[axis];o[axis]+=delta
   if(o===car&&!pass(o.x,o.y)){o[axis]=old;continue}
   let h=obstruction(o)
   if(!h)continue
   o[axis]=old
   if(!hit||h.other===car)hit=h
   if(axis==='x')dx=0;else dy=0
  }
 }
 if(hit&&(o===car||hit.other===car))impact(o,hit)
 return hit
}
function impact(o,{other,normal}){
 let obstacle=o===car?other:o,sign=o===car?1:-1
 let nx=sign*normal.x,ny=sign*normal.y
 let approach=(obstacle.vx||0)*nx+(obstacle.vy||0)*ny
 let speed=Math.max(0,approach-me.vx*nx-me.vy*ny)
 if(obstacle.cop)damage()
 let inward=Math.min(0,me.vx*nx+me.vy*ny)
 me.vx-=nx*inward;me.vy-=ny*inward
 if(time-lastImpact<.52||speed<1.4)return
 lastImpact=time
 let kick=Math.min(9,speed*.42)
 me.vx+=nx*kick;me.vy+=ny*kick;stun=Math.min(.19,speed*.014)
 if(obstacle.moving)obstacle.wait=.55
 let x=(car.x+obstacle.x)/2,y=(car.y+obstacle.y)/2
 for(let i=0;i<17;i++)sparks.push({x,y,dx:Math.cos(i*2.4)*(3+i*.5),dy:Math.sin(i*2.4)*(3+i*.5),born:time})
 ping(83)
 if(!obstacle.cop){
  let loud=speed>12&&obstacle.moving
  if(loud)alertCity(9+diff*2)
  say(loud?'Crash! Patrol alerted':speed>5?'Crash!':'Bump!',1)
 }
}
function crashFX(){
 sparks=sparks.filter(p=>time-p.born<.38)
 for(let p of sparks){
  let a=time-p.born
  let [x,y]=project(p.x+p.dx*a,p.y+p.dy*a,1+6*a-13*a*a)
  c.fillStyle=a<.14?white:gold;c.fillRect(x,y,4,4)
 }
 if(time-lastImpact<.15){c.strokeStyle='#ff794aa0';c.lineWidth=12;c.strokeRect(0,0,W,H)}
}
function initTraffic(){
 traffic=[];sparks=[];stun=0;lastImpact=-10
 for(let i=0;i<18;i++){
  let h=i%4<2,dir=i%2?1:-1,lane=i%6*40+3*dir
  let o={...spawn(0,0,i+2),moving:true,lane,dir,horiz:h,wait:0,blocked:0,angle:h?Math.PI/2*dir:dir===1?Math.PI:0}
  for(let j=0;j<32;j++){
   let pos=(i*37+7*j)%210-5
   o.x=h?pos:lane;o.y=h?lane:pos
   if(!obstruction(o)&&dist(o,me)>9){traffic.push(o);break}
  }
 }
}
function trafficStep(o,dt){
 let axis=o.horiz?'x':'y',cross=o.horiz?'y':'x'
 o.vx=o.vy=0
 if((o.wait-=dt)>0)return
 if(o[axis]>210||o[axis]<-10){
  let old=o[axis];o[axis]=o.dir>0?-10:210
  if(obstruction(o)){o[axis]=old;return}
 }
 let lateral=clamp(o.lane-o[cross],-5,5),forward=o.dir*(6+o.model)
 o.vx=o.horiz?forward:lateral;o.vy=o.horiz?lateral:forward
 let before=o[axis]
 drive(o,o.vx*dt,o.vy*dt)
 if(Math.abs(o[axis]-before)<.001)o.blocked+=dt
 else o.blocked=0
 if(o.blocked>.65){
  let road=street(o[cross])
  o.lane=road+(o.lane>road?-4.5:4.5)
  o.blocked=0
 }
}
