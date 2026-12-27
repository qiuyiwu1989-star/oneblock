// 云端乐园 · deterministic courses and fixed-step simulation. One unit = one stud.
// No DOM, WebGL, timers or persistence here. The same model drives touch and keyboard play.
;(function(){
'use strict'
const DT=1/90,TAU=Math.PI*2,SPEED=11.6,GRAVITY=35,JUMP=13.2
const names=['彩虹空港','落霞灯塔','星海鲸湾']
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
function random(seed){
 let h=seed>>>0
 return ()=>{
  h=(h+0x6D2B79F5)>>>0
  let v=Math.imul(h^(h>>>15),h|1)
  v^=v+Math.imul(v^(v>>>7),v|61)
  return ((v^(v>>>14))>>>0)/4294967296
 }
}
function course(region={},number=1){
 const index=Number.isSafeInteger(number)?clamp(number,1,99999):1
 const seed=((region.seed>>>0)^Math.imul(index,0x9E3779B1))>>>0,rng=random(seed)
 const theme=(index-1)%3,dir=rng()<.5?1:-1,hard=Math.min(3,index-1)
 const list=[],pickups=[]
 let x=0,y=0,z=0
 // dx uses the mirrored local frame. Heights are multiples of .4, the plate height.
 function pad(kind,dx,gap,w,d,rise=0,offset=0){
  const prior=list.at(-1),i=list.length
  x+=dx*dir;y=+(y+.4*rise).toFixed(1)
  if(prior)z-=gap+(d+prior.d)/2
  const p={i,kind,x,y,z,w,d,motion:0,phase:rng()*TAU}
  if(kind==='ferry')p.motion=2.2+rng()*.7+hard*.14
  list.push(p)
  if(!['start','bridge','goal'].includes(kind)){
   p.gem=pickups.length
   pickups.push({i,x:dir*offset,z:kind==='spring'?1.5:0})
  }
 }
 const gap=()=>2.75+Math.floor(rng()*3)*.25+hard*.12
 const span=()=>Math.floor(rng()*3)+2
 const narrow=hard>=2?1:0
 pad('start',0,0,18,16)
 pad('meadow',0,2,10,9,2)
 pad('meadow',span(),gap(),10-narrow,8,2)
 pad('dock',2,gap(),16,14,0,1)
 pad('bridge',0,0,6,16)
 pad('garden',0,0,16,14,0,4.25)
 pad('ferry',-span(),gap(),10-narrow,9,2)
 pad('spring',-2,gap(),12,12)
 pad('flag',-span(),14,16,14,16)
 pad('crumble',span(),gap(),10-narrow,9,2)
 pad('ferry',span(),gap(),10-narrow,9)
 pad(index>1?'crumble':'meadow',-span(),gap(),10-narrow,9,2,-1)
 pad('goal',-span(),gap(),18,16)
 return {id:seed.toString(36)+'-'+index,seed,index,theme,name:names[theme],list,pickups}
}
function game(level,assist=true,notify=()=>{}){
 const pads=level.list.map(p=>({...p,center:p.x,alive:p.kind!=='bridge',breakIn:-1}))
 const start=pads[0],goal=pads.at(-1)
 const a={x:0,y:0,z:3,yaw:0,vx:0,vy:0,vz:0,pad:0}
 const s={a,pads,level,assist,tick:0,time:0,stars:0,found:[],falls:0,checkpoint:0,record:[],stage:0,
  launched:0,bridge:0,bridgeColor:0,started:false,won:false,walking:false,progress:0}
 let coyote=0,jumpFor=0,launchStart=null
 function stop(){
  a.vx=a.vy=a.vz=0
  s.walking=false
  s.launched=jumpFor=coyote=0
 }
 function reset(fall=false){
  if(s.won)return
  stop()
  const p=pads[s.checkpoint]
  a.x=p.x;a.z=p.z+(p.i===0?3:1.5);a.y=p.y;a.pad=p.i;a.yaw=Math.PI;s.stage=p.i
  for(const k of pads)if(k.kind==='crumble'){k.breakIn=-1;k.alive=true}
  if(fall){s.falls++;notify('fall')}
  else notify('return')
 }
 function build(color=0){
  if(s.bridge||a.pad!==3||s.won)return false
  s.bridgeColor=clamp(color|0,0,2)
  s.bridge=DT
  notify('build')
  return true
 }
 function scan(){
  for(const [n,g] of level.pickups.entries()){
   if(s.found[n])continue
   const p=pads[g.i]
   if(!p.alive||a.y<p.y-.08||a.y>p.y+3.8)continue
   if(Math.hypot(a.x-p.x-g.x,a.z-p.z-g.z)<(assist?2.55:2)){
    s.found[n]=true;s.stars++
    notify('star',p)
   }
  }
  s.progress=clamp((start.z+3-a.z)/(start.z+3-goal.z),0,.99)
  if(a.pad===goal.i&&Math.abs(a.x-goal.x)<4.2&&Math.abs(a.z-goal.z)<3.8){
   stop();s.progress=1;s.won=true;notify('win')
  }
 }
 function land(p){
  a.y=p.y;a.pad=p.i;a.vy=0;s.stage=p.i
  if(p.kind==='crumble'&&p.breakIn<0){p.breakIn=2.1;notify('crack')}
  if(['dock','flag'].includes(p.kind)&&s.checkpoint<p.i){
   s.checkpoint=p.i
   notify('checkpoint')
  }
 }
 function bounce(){
  const p=pads[8],t=(s.launched++-1)*DT/1.34
  if(t>=1){
   a.x=p.x;a.z=p.z+1.3;stop();land(p);scan();return
  }
  a.y=launchStart.y+(p.y-launchStart.y)*t+33*t*(1-t)
  a.x=launchStart.x+(p.x-launchStart.x)*t
  a.z=launchStart.z+(p.z+1.3-launchStart.z)*t
  a.yaw=Math.atan2(p.x-launchStart.x,p.z-launchStart.z)
  scan()
 }
 // Track the moving platform when grounded. Rebuild the fragile tiles for a second attempt.
 function mechanisms(){
  if(s.bridge&&s.bridge<1){
   s.bridge=Math.min(1,s.bridge+DT/.86)
   if(s.bridge===1){pads[4].alive=true;notify('built')}
  }
  for(const p of pads){
   if(p.motion){
    const dx=p.center+p.motion*Math.sin(s.time*1.32+p.phase)-p.x
    p.x+=dx
    if(p.i===a.pad)a.x+=dx
   }
   if(p.breakIn>=0){
    p.breakIn-=DT
    if(p.breakIn<=0){
     p.breakIn=-2;p.alive=false
     if(a.pad===p.i){a.pad=-1;coyote=0}
    }
   }else if(p.breakIn<-1){
    p.breakIn-=DT
    if(p.breakIn<-4.2){p.breakIn=-1;p.alive=true}
   }
  }
 }
 // No jump queue on key repeat. The 140 ms buffer and 110 ms edge grace are shared by both modes.
 function step(input={}){
  if(s.won)return
  let x=input.x||0,z=input.z||0
  const mag=Math.hypot(x,z)
  if(!s.started){
   if(mag<.02&&!input.jump)return
   s.started=true
  }
  s.time=++s.tick*DT
  if(s.tick%9===1&&s.time<=180)s.record.push(Math.round(a.x*20),Math.round(a.y*20),Math.round(a.z*20))
  mechanisms()
  if(s.launched){bounce();return}
  const p=pads[a.pad],prev=a.y
  if(mag>1){x/=mag;z/=mag}
  else if(assist&&mag>.24&&z<-.16&&(!p||a.z<p.z-p.d*.5+2.8)){
   // Thumb input often relaxes just before the ledge. Keep enough speed for a clear jump.
   x/=mag;z/=mag
  }
  const blend=1-Math.exp(-DT*(p?18:9))
  a.vx+=(x*SPEED-a.vx)*blend
  a.vz+=(z*SPEED-a.vz)*blend
  s.walking=!!p&&Math.hypot(a.vx,a.vz)>1
  if(mag>.05){
   const d=Math.atan2(x,z)-a.yaw
   a.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-DT*20))
  }
  if(p)coyote=.11
  else coyote=Math.max(0,coyote-DT)
  jumpFor=input.jump?.14:Math.max(0,jumpFor-DT)
  if(p?.kind==='spring'&&a.z<p.z-.6){
   launchStart={x:a.x,y:a.y,z:a.z}
   stop();s.launched=1;a.pad=-1;notify('spring');bounce();return
  }
  // A dock acts as a workbench until the last tile has snapped into place.
  if(p?.kind==='dock'&&s.bridge<1&&a.z<p.z-p.d/2+1.15&&a.vz<0){
   a.vz=0;a.z=p.z-p.d/2+1.15
  }
  let auto=false
  if(assist&&p&&mag>.23&&a.vz<-3.4&&a.z<p.z-p.d/2+1.32){
   auto=!['dock','bridge','spring','goal'].includes(p.kind)
  }
  if((auto||jumpFor>0)&&coyote>0){
   a.vy=JUMP;a.pad=-1;jumpFor=coyote=0;notify('jump')
  }
  a.x+=a.vx*DT;a.z+=a.vz*DT
  a.vy-=GRAVITY*DT;a.y+=a.vy*DT
  // Feet take a small step over a lip. One-way surfaces allow escaping from beneath a platform.
  a.pad=-1
  if(a.vy<=0){
   for(const k of pads){
    if(!k.alive||prev<k.y-.001||a.y>k.y)continue
    if(Math.abs(k.x-a.x)>k.w*.5+.22||Math.abs(k.z-a.z)>k.d*.5+.22)continue
    land(k);break
   }
  }
  if(a.y<pads[s.checkpoint].y-8||Math.abs(a.x)>45)reset(true)
  else scan()
 }
 // Position the first moving platforms even before the timer starts.
 for(const p of pads)if(p.motion)p.x+=p.motion*Math.sin(p.phase)
 return Object.assign(s,{step,reset,build})
}
function clock(sec){
 const centis=Math.floor(sec*100+.00001)
 return [Math.floor(centis/6000),Math.floor(centis/100)%60,centis%100].map(v=>String(v).padStart(2,'0')).join(':').replace(/:(\d+)$/,'.$1')
}
window.IslandCore={DT,random,course,game,clock}
})()

// Keepsakes are made from catalogue parts, separate from the scenery used for play.
// All three fit one plot and have a flat public path at the front.
;(function(){
'use strict'
function prize(theme){
 const k=[0,1,2].includes(theme)?theme:0,parts=[]
 const B=window.B,designs=Object.values(B.types).filter(v=>LIB.cross[v.id]).sort((a,b)=>b.w*b.l-a.w*a.l)
 function block(family,color,x,z,y,w,d){
  for(const t of designs){
   if(t.family!==family||!B.ids(t.id,color).length)continue
   for(const r of [0,1]){
    const W=r?t.w:t.l,D=r?t.l:t.w
    if(W>w||D>d)continue
    parts.push({id:t.id,color,x,z,y,r})
    if(W<w)block(family,color,x+W,z,y,w-W,D)
    if(D<d)block(family,color,x,z+D,y,w,d-D)
    return
   }
  }
  throw Error('此配色暂缺积木')
 }
 const p=(...a)=>block('Plate',...a),b=(...a)=>block('Brick',...a),t=(...a)=>block('Tile',...a)
 p(71,0,0,0,16,16)
 for(const x of [0,8]){
  p([27,322,322][k],x,0,1,8,8)
  p([27,322,322][k],x,8,1,8,4)
  p([27,322,322][k],x,12,1,8,1)
  t(19,x,13,1,8,2);t(28,x,15,1,8,1)
 }
 if(k===0){
  // A woven basket, open at the front, striped envelope and burner.
  for(let i=0;i<2;i++){
   const x=i?12:1
   p(2,x,2,2,3,2);t(15,x+1,3,3,2,1)
   p(2,x,9,2,3,3)
   for(let j=0;j<3;j++){
    const y=j===1?5:4
    for(let h=3;h<y;h++)p(288,x+j,10, h,1,1)
    t([29,14,4][(i+j)%3],x+j,10,y,1,1)
   }
  }
  p(70,5,4,2,6,6)
  b(484,5,4,3,6,6);p(70,5,4,6,6,6)
  for(const y of [7,10])for(const x of [5,9])for(const z of [4,8])b(70,x,z,y,2,2)
  b(25,7,6,7,2,2);b(14,7,6,10,2,2)
  p(191,5,4,13,6,6);p(4,4,3,14,8,8)
  for(let x=4;x<12;x+=2)b(x===4||x===10?4:15,x,3,15,2,8)
  // Alternating bands lock the vertical stripes together across a stepped octagonal envelope.
  for(let z=3;z<11;z+=2){
   p(191,3,z,18,4,2);p(191,7,z,18,6,2)
   p(25,2,z,22,6,2);p(25,8,z,22,6,2)
  }
  for(let x=3;x<13;x+=2){
   const c=[4,15,25,15,4][(x-3)/2]
   if(x===3||x===11)b(c,x,3,19,2,8)
   else{b(c,x,2,19,2,6);b(c,x,8,19,2,4)}
  }
  for(const z of [2,11])p(25,5,z,22,6,1)
  for(const y of [23,26]){
   for(const x of [2,12])b(4,x,4,y,2,6)
   for(const x of [4,10]){
    const d=y===23?4:6
    b(15,x,2,y,2,d);b(15,x,2+d,y,2,10-d)
   }
   for(const x of [6,8]){
    const d=y===23?6:8
    b(4,x,1,y,2,d);b(4,x,1+d,y,2,12-d)
   }
  }
  p(25,4,3,29,8,8)
  for(const x of [3,12])p(25,x,4,29,1,6)
  b(4,4,3,30,8,8);p(14,5,4,33,6,6)
  t(4,6,5,34,4,4)
 }
 if(k===1){
  p(19,2,1,2,12,10);p(19,3,11,2,10,2)
  for(const x of [0,14])for(const z of [2,7,10])t(15,x,z,2,2,1)
  for(const x of [2,12]){
   b(72,x,3,3,2,4);p(71,x,3,6,2,2)
   b(71,x,8,3,2,2);t(72,x,8,6,2,2)
  }
  p(72,4,2,3,8,8)
  for(let row=0;row<7;row++){
   const y=4+row*3,c=[4,4,15,15,4,4,15][row]
   if(row<2){
    b(c,4,2,y,8,6);b(c,4,8,y,3,2);b(70,7,8,y,2,2);b(c,9,8,y,3,2)
   }else if(row===2||row===5){
    b(c,5,3,y,6,4);b(c,5,7,y,6,2)
   }else if(row===3||row===6){
    b(c,5,3,y,6,5);b(c,5,8,y,2,1);b(1,7,8,y,2,1);b(c,9,8,y,2,1)
   }else for(const x of [5,7,9])b(c,x,3,y,2,6)
  }
  p(72,4,2,25,8,8)
  for(const x of [4,11])t(0,x,2,26,1,8)
  for(const z of [2,9])t(0,5,z,26,6,1)
  for(const y of [26,29]){
   for(const x of [5,10]){
    b(0,x,3,y,1,1);b(0,x,8,y,1,1);b(191,x,4,y,1,4)
   }
   b(14,6,3,y,4,6)
  }
  p(72,4,2,32,8,8);b(4,5,3,33,6,6);p(4,6,4,36,4,4);b(14,7,5,37,2,2)
 }
 if(k===2){
  // Whale with a lifted forked tail, flippers and spray. The foam supports the underside.
  for(const x of [0,14])for(const z of [3,5,11])t(15,x,z,2,2,1)
  for(const x of [2,10])p(212,x,0,2,4,2)
  b(1,6,0,2,4,4);p(1,4,0,3,2,2);p(1,10,0,3,2,2)
  b(1,4,0,4,2,2);b(1,10,0,4,2,2);b(1,6,0,5,4,2)
  p(1,4,0,8,8,2)
  p(15,3,4,2,10,8)
  b(15,3,4,3,10,8)
  for(const x of [1,13]){
   b(212,x,7,2,2,3);p(1,x,7,5,2,3);t(1,x,7,6,2,3)
  }
  p(15,3,4,6,10,8);p(15,3,8,7,10,4);p(1,3,4,7,10,4)
  b(1,3,4,8,10,7)
  for(let i=0;i<10;i++)b([1,29,0,1,1,1,1,0,29,1][i],i+3,11,8,1,1)
  for(let i=0;i<10;i++)p([1,1,15,1,1,1,1,15,1,1][i],i+3,11,11,1,1)
  p(1,3,4,11,10,7);b(1,4,5,12,8,6)
  p(1,5,6,15,6,4);b(322,7,7,16,2,2);b(212,7,7,19,2,2)
  p(322,6,7,22,4,2);p(212,5,7,23,6,2)
  t(322,5,7,24,2,2);t(322,9,7,24,2,2)
 }
 const {history,weak}=B.check(parts)
 if(weak.length)throw Error('奖品有待加固的连接点')
 return {id:'island-v1-'+k,name:['晴空热气球','灯火引航','噗噗星鲸'][k],parts:history,source:'云端乐园'}
}
window.IslandCore.prize=prize
})()
