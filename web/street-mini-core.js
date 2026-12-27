// One stud horizontally and one plate vertically. Space above the studs is
// measured from the nominal top face; the decorative peg is not a platform.
;(function(root){
'use strict'
const H=4,R=.312,dt=1/90
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const key=(x,z,y)=>y*256+(z<<4)+x
const xyz=k=>({x:(k&15)+.5,z:((k>>4)&15)+.5,y:k>>8})
function geometry(parts,inhabit=false){
 const R=inhabit?.84:.312,H=inhabit?8:4
 const B=root.B,{max}=B.check(parts),height=max+10,N=256*(height+H+1)
 const solid=new Uint8Array(N),open=new Uint8Array(N),high=new Uint8Array(256)
 for(const p of parts)B.cells(p,(x,z)=>{
  const n=16*z+x,stop=p.y+B.types[p.id].plates
  for(let y=p.y;y<stop;y++)solid[n+y*256]=1
  high[n]=Math.max(high[n],stop)
 })
 let spawn=null,best=Infinity
 for(let z=0;z<16;z++)for(let x=0;x<16;x++)for(let y=1;y<=height;y++){
  const k=key(x,z,y)
  if(!free(x+.5,z+.5,y))continue
  open[k]=1
  if(!solid[k-256]||high[k%256]!==y)continue
  const d=2*Math.abs(x-7.5)+(15-z)*3+(y-1)*.7
  if(d<best){best=d;spawn=k}
 }
 const prev=new Int32Array(N),queue=new Int32Array(N)
 function search(from,to=-1){
  prev.fill(-1)
  if(!open[from])return 0
  let l=0,r=1
  prev[from]=from;queue[0]=from
  while(l<r){
   const k=queue[l++]
   if(k===to)break
   // Prefer walking at the same level to flying above the building.
   for(let j=0;j<6;j++){
    if(j===0&&(k&15)===0||j===1&&(k&15)===15||j===2&&(k&240)===0||j===3&&(k&240)===240)continue
    const v=k+(j===0?-1:j===1?1:j===2?-16:j===3?16:j===4?-256:256)
    if(prev[v]===-1&&open[v]){prev[v]=k;queue[r++]=v}
   }
  }
  return r
 }
 const count=search(spawn)
 const surfaces=[]
 for(let i=0;i<count;i++){
  const k=queue[i]
  if(solid[k-256])surfaces.push(k)
 }

 // Choose one high point and two other scenic locations. Even enclosed
 // cavities and unsupported decorations are never used as destinations.
 const rev=B.revision(parts)
 let seed=parseInt(rev,16)
 const landmarks=[],origin=xyz(spawn)
 for(let j=0;j<3;j++){
  let score=-Infinity,target
  for(const k of surfaces){
   const p=xyz(k)
   const dist=Math.min(...[origin,...landmarks].map(v=>Math.hypot(p.x-v.x,p.z-v.z,(p.y-v.y)*.33)))
   if(dist<3)continue
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const n=dist+(j===0?p.y*12:j===1?Math.min(14,p.y)*.35:0)+(seed/4294967296)*3
   if(n>score){score=n;target=k}
  }
  if(target!==undefined)landmarks.push(xyz(target))
 }
 // At least the highest block of every one of the 256 columns connects
 // through the sky. The chosen three therefore always exist.
 landmarks.reverse()
 function closest(p){
  const x=clamp(Math.floor(p.x),0,15),z=clamp(Math.floor(p.z),0,15)
  let best=Infinity,at=-1
  for(let y=1;y<=height;y++){
   const k=key(x,z,y)
   // Indoor starts can be in a different connected component from the rooftop.
   // Membership is decided by the path search from the player, never from spawn.
   if(!open[k]||Math.abs(y-p.y)>=best)continue
   at=k;best=Math.abs(y-p.y)
  }
  return at
 }
 function path(p,q){
  const a=closest(p),b=closest(q)
  if(a<0||b<0||Math.abs((b>>8)-q.y)>.9)return []
  search(a,b)
  if(prev[b]===-1)return []
  const out=[xyz(b)]
  for(let n=b;n!==a;){n=prev[n];out.push(xyz(n))}
  return out.reverse()
 }
 function free(x,z,y){
  if(x<R||z<R||x>16-R||z>16-R||y<1||y>height)return false
  const lo=Math.floor(y+1e-7),hi=Math.ceil(y+H-1e-7)
  for(let a=Math.floor(x-R+1e-7);a<=Math.floor(x+R-1e-7);a++)
   for(let b=Math.floor(z-R+1e-7);b<=Math.floor(z+R-1e-7);b++)
    for(let h=lo;h<hi;h++)if(solid[key(a,b,h)])return false
  return true
 }
 return {rev,height,max,inhabit,open,solid,origin,landmarks,path,free,surfaces:surfaces.map(xyz)}
}
function simulation(g,at=g.origin){
 const state={...at,yaw:0,grounded:true,walk:false,flying:false,held:0,mask:0,time:0,vy:0}
 let route=[],remain=0
 const range=(p,q)=>Math.hypot(p.x-q.x,(p.y-q.y)*.4,p.z-q.z)
 function go(goal){
  route=g.path(state,goal)
  // Avoid cutting through either side of a vertical edge while recentering.
  if(route.length&&Math.abs(route[0].y-state.y)>1e-6){
   const v=route[0]
   if(g.free(v.x,v.z,state.y))route.unshift({...v,y:state.y})
   else route.unshift({x:state.x,z:state.z,y:v.y})
  }
  return !!route.length
 }
 function step({dx=0,dz=0,rise=false,drop=false}){
  const s=state,w=Math.hypot(dx,dz),step=dt*4.7
  s.time+=dt
  if(w>.01||rise||drop)route=[]
  let moved=false
  const face=(x,z)=>{if(Math.hypot(x,z)>.001){s.yaw=Math.atan2(x,z);moved=true}}
  if(route.length){
   const q=route[0],d=range(q,s),k=d<=step?1:step/d
   const x=s.x+(q.x-s.x)*k,y=s.y+(q.y-s.y)*k,z=s.z+(q.z-s.z)*k
   if(g.free(x,z,y)){
    face(x-s.x,z-s.z);Object.assign(s,{x,z,y,vy:0,held:0})
    if(k===1)route.shift()
   }else route=[]
  }else{
   if(rise){
    if(!s.held&&s.grounded)s.vy=23
    s.held+=dt
    if(s.held>.16)s.vy=Math.min(21,s.vy+115*dt)
   }else s.held=0
   if(drop)s.vy=Math.min(s.vy,-19)
   s.vy=Math.max(-29,s.vy-59*dt)
   const y=s.y+s.vy*dt
   if(g.free(s.x,s.z,y))s.y=y
   else{
    const stop=s.vy>0?Math.ceil(s.y-1e-7):Math.floor(s.y+1e-7)
    if(g.free(s.x,s.z,stop))s.y=stop
    s.vy=0
   }
   if(w>.01){
    const speed=step/Math.max(1,w)
    for(const axis of ['x','z']){
     const d=(axis==='x'?dx:dz)*speed
     if(Math.abs(d)<1e-7)continue
     const x=axis==='x'?s.x+d:s.x,z=axis==='z'?s.z+d:s.z
     if(g.free(x,z,s.y))s[axis]+=d
     else if(s.grounded&&g.free(x,z,s.y+1)&&g.free(s.x,s.z,s.y+1)){s.y++;s[axis]+=d}
     else continue
     moved=true
    }
    face(dx,dz)
   }
  }
  s.grounded=!g.free(s.x,s.z,s.y-.002);s.flying=!s.grounded;s.walk=moved
  for(const [i,p] of g.landmarks.entries())if(range(s,p)<.84)s.mask|=1<<i
 }
 function advance(seconds,intent={}){
  remain+=clamp(seconds,0,.16)
  while(remain>=dt){step(intent);remain-=dt}
  return state
 }
 return {state,advance,go,range,cancel:()=>{route=[]},get route(){return route}}
}
const api={geometry,simulation,xyz,H,R,dt}
root.MiniWorld=api
if(typeof module!=='undefined')module.exports=api
})(typeof window==='undefined'?globalThis:window)
