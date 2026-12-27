// Position is in districts horizontally, scene units vertically. A local camera
// origin is essential at ±10^9. All input uses an identical, bounded sub-step.
;(function(root){
'use strict'
const D=144,L=1e9,TAU=Math.PI*2
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),edge=n=>clamp(n,-L,L)
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a)),mix=(a,b,k)=>a+(b-a)*k
const distance=(p,q)=>D*Math.hypot(p.x-q.x,p.z-q.z)
const bearing=(p,q)=>Math.atan2(q.x-p.x,p.z-q.z)
const nearest=p=>({x:Math.round(p.x)||0,z:Math.round(p.z)||0})
function routes(o){
 const list=[]
 for(const [x,z] of [[1,-2],[-2,-1],[2,1],[-1,2],[0,-3],[3,0],[0,3],[-3,0],[-2,-2],[2,2],[-2,2],[2,-2]]){
  if(Math.abs(o.x+x)<=L&&Math.abs(o.z+z)<=L)list.push({x:o.x+x,z:o.z+z})
 }
 return list
}
function floor(x,z){
 const r=D*Math.max(Math.abs(x-Math.round(x)),Math.abs(z-Math.round(z)))
 const a=clamp((60-r)/34,0,1)
 return 9+28*a*a*(3-2*a)
}
function course(o,target,bend=1){
 const span=distance(o,target)
 if(!span||span>D*6||[o.x,o.z,target.x,target.z].some(v=>!Number.isInteger(v)||Math.abs(v)>L))throw Error('请选择六格内的另一座岛')
 const ux=(target.x-o.x)*D/span,uz=(target.z-o.z)*D/span
 const offset=clamp(span*.123,13,49)*bend
 const p=(d,s)=>({x:edge(o.x+(ux*d-uz*s)/D),z:edge(o.z+(uz*d+ux*s)/D)})
 let start=p(-62,0)
 // At a corner launch inwards. The route stays on the safe side of the edge.
 const runway=distance(o,start)<38?0:-62
 if(!runway)start={x:o.x,z:o.z}
 const m=Math.max(4,Math.round((span-runway)/51)),gates=[]
 for(let i=1;i<=m;i++){
  let f=i/m,s=-offset*Math.sin(f*TAU)*Math.sin(f*Math.PI),d=mix(runway,span-6,f)
  const g=p(d,s)
  g.y=Math.max(floor(g.x,g.z)+4,31+11*Math.sin(f*TAU*1.5-.8))
  gates.push(g)
 }
 for(let i=0;i<m;i++)gates[i].yaw=bearing(gates[i-1]||start,gates[i+1]||gates[i])
 return {target,start:{...start,y:40,yaw:bearing(start,gates[0])},gates}
}
function create(route){
 return {...route.start,speed:0,roll:0,pitch:0,t:0,index:0,route,ended:false,boundary:0,active:false,auto:false,manual:0,boost:0,travel:0,combo:0,perfect:0}
}
function approach(p,g){
 const dx=D*(g.x-p.x),dz=D*(g.z-p.z),dy=g.y-p.y,rad=Math.hypot(dx,dz)
 return {angle:turn(Math.atan2(dx,-dz)-p.yaw),climb:Math.atan2(dy,rad),dist:rad,delta:dy}
}
function step(p,dt,keys){
 const g=p.route.gates[p.index],a=approach(p,g),auto=p.auto
 const aim=auto?clamp(a.angle*3.25,-1.9,1.9):1.54*clamp(keys.x||0,-1,1)
 const boost=keys.boost&&!auto
 const pitch=auto?clamp(a.climb*1.28,-.68,.68):clamp(keys.y||0,-1,1)*.62
 const ease=1-Math.exp(-6*dt)
 p.t+=dt
 // A near, missed gate can be directly behind or overhead. Allow turns in
 // place under guidance and reduce horizontal speed to catch up vertically.
 p.speed=mix(p.speed,auto?23*Math.max(0,Math.cos(a.angle))*clamp((a.dist+1)/(1.5*Math.abs(a.delta)+.4),.07,1):boost?43:22,ease)
 p.boost=mix(p.boost,boost?1:0,ease)
 p.roll=mix(p.roll,aim*.44,ease)
 p.pitch=mix(p.pitch,pitch,ease)
 p.yaw=turn(p.yaw+aim*dt)
 if(auto&&Math.abs(a.angle)>1.1)p.speed=Math.min(p.speed,Math.max(0,16*Math.cos(a.angle)))
 const speed=p.speed*Math.cos(p.pitch)
 const dx=Math.sin(p.yaw)*speed*dt/D,dz=-Math.cos(p.yaw)*speed*dt/D
 const ox=p.x,oz=p.z,oy=p.y
 const x=p.x+dx,z=p.z+dz
 p.x=edge(x);p.z=edge(z)
 if(p.x!==x||p.z!==z){
  p.boundary=2
  if(!auto)p.yaw=turn(Math.atan2(-p.x,p.z))
 }
 p.boundary=Math.max(0,p.boundary-dt)
 const rise=auto?clamp(a.delta*2.7,-16,16):Math.sin(p.pitch)*p.speed
 p.y=clamp(p.y+rise*dt,floor(p.x,p.z),107)
 p.travel+=speed*dt
 if(!auto)p.manual+=dt
 // Sweep the segment across the disc. Getting close from the side or
 // flying alongside the rim cannot collect it. The guide can recover
 // directly overhead, including the tangent case.
 const nx=Math.sin(g.yaw),nz=-Math.cos(g.yaw)
 const prev=(ox-g.x)*nx+(oz-g.z)*nz,now=(p.x-g.x)*nx+(p.z-g.z)*nz
 const through=now!==prev&&prev*now<=0
 const f=through?prev/(prev-now):1
 const hit=Math.hypot((mix(ox,p.x,f)-g.x)*D,(mix(oz,p.z,f)-g.z)*D,mix(oy,p.y,f)-g.y)
 if(through&&hit<9.6||auto&&hit<.38){
  if(hit<3)p.perfect++
  p.index++
  if(p.index===p.route.gates.length){p.ended=true;p.active=false;p.speed=0;p.roll=p.pitch=0}
 }
}
function advance(p,dt,keys={}){
 if(!p.active||p.ended||!Number.isFinite(dt))return
 const span=clamp(dt,0,.25),n=Math.ceil(span*60)
 for(let i=0;i<n&&!p.ended;i++)step(p,span/n,keys)
}
// Infinite sightseeing uses the same world as the ring routes. One steering
// beacon at a time keeps cost constant and never pre-populates save files.
function cruise(p){
 const base=nearest(p)
 const seen=(p.history||[]).slice(-16)
 const seed=(Math.imul(base.x,7741)^Math.imul(base.z,15137)^Math.imul(p.legs||0,449))>>>0
 const aim=p.yaw+Math.sin(seed%127)*.83
 const rank=a=>Math.abs(turn(bearing(p,a)-aim))+(seen.includes(a.x+','+a.z)?4:0)
 const t=routes(base).sort((a,b)=>rank(a)-rank(b))[0]
 const g={...t,y:43+(seed%11),yaw:bearing(p,t)}
 const start={x:p.x,z:p.z,y:p.y,yaw:p.yaw}
 return {...create({start,target:t,gates:[g]}),cruise:true,from:base,
  speed:Math.max(15,p.speed),history:[...seen,base.x+','+base.z],legs:(p.legs||0)+1,
  t:p.cruise?p.t:0,travel:p.cruise?p.travel:0,roll:p.roll,pitch:p.pitch,active:true,auto:true}
}
function pose(p,color){
 const {x,z,y,yaw,pitch,roll}=p
 return {x,z,y,yaw,pitch,roll,speed:p.active?p.speed:0,color}
}
// Give each visited island the actual dominant façade and uppermost colours
// of the 8 public plots. No building plans are sent to the flight client.
function record(d){
 return {name:d.name,row:[4,2,0,1,3,6,5,7].map(i=>{
  const l=d.lots[i];if(!l?.height)return null
  const m=new Map()
  for(const [h,c] of l.cells)if(h>=l.height*.7)m.set(c,(m.get(c)||0)+h)
  return [clamp(Math.round(l.height/11),1,5),l.color,[...m].sort((a,b)=>b[1]-a[1])[0]?.[0]??l.color]
 })}
}
const api={D,edge,turn,distance,bearing,nearest,routes,cruise,course,create,approach,advance,pose,record,floor}
root.SkyRoute=api
if(typeof module!=='undefined')module.exports=api
})(globalThis)
