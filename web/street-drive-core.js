// 造车试驾. The printable car parks sideways in a 16×16 pit. For the game
// rotate the very same parts to face -Z; no axle or rotating wheel is implied.
;(function(root){
'use strict'
const {B}=root
const chassis=[
 {name:'流星 GT',role:'极速',note:'低顶竞速，长直线更快',speed:52,thrust:21,turn:1.75,grip:8.9},
 {name:'山雀 RS',role:'灵巧',note:'短车窗、行车灯，过弯灵敏',speed:48,thrust:25,turn:2.12,grip:10.9},
 {name:'蜜柚旅行车',role:'稳定',note:'双色长顶，转向更平顺',speed:46,thrust:24,turn:1.91,grip:13.4}
]
const paints=[
 {name:'樱桃汽水',body:4,trim:320,ink:15,glass:212,hub:71},
 {name:'薄荷雪顶',body:378,trim:288,ink:15,glass:322,hub:19},
 {name:'橘子日落',body:25,trim:0,ink:191,glass:212,hub:71},
 {name:'海盐蓝',body:1,trim:0,ink:322,glass:212,hub:15},
 {name:'桃子牛奶',body:29,trim:320,ink:15,glass:212,hub:15},
 {name:'晴空黄',body:14,trim:25,ink:0,glass:322,hub:71},
 {name:'星云紫',body:85,trim:0,ink:27,glass:322,hub:191},
 {name:'黑曜白',body:15,trim:72,ink:4,glass:322,hub:4}
]
const fronts=['双星灯','全幅灯','雾灯组'],tails=['高尾翼','鸭尾','行李箱']
const patterns=[
 {name:'双线',bits:'011001100110'},
 {name:'棋格',bits:'101001011010'},
 {name:'爱心',bits:'100111110110'},
 {name:'闪电',bits:'001111110100'},
 {name:'留白',bits:'000000000000'}
]
function normalize(v={}){
 const choose=(a,list)=>Number.isInteger(a)&&a>=0&&a<list.length?a:0
 const style=choose(v?.style,chassis),paint=choose(v?.paint,paints)
 const front=choose(v?.front,fronts),tail=choose(v?.tail,tails)
 const bits=typeof v?.bits==='string'&&/^[01]{12}$/.test(v.bits)?v.bits:patterns[0].bits
 return {style,paint,front,tail,bits}
}
const read=read=>normalize(read('drive-garage',{})?.config)
const deck=3
function build(input){
 const config=normalize(input),{style,paint,front,tail,bits}=config
 const {plate:p,brick:b,tile:t,strip,parts,finish}=root.brickwork(B,72)
 const {body,trim,ink,glass,hub}=paints[paint]
 const white=15,red=4,black=0,light=71,dark=72,gold=191
 const name=chassis[style].name+' · '+paints[paint].name
 // The checkered pit has four discrete 2×2 contact pads. The street-facing
 // three rows are the flush walkway required by the modular shop standard.
 p(dark,0,0,1,16,12);p(dark,0,12,1,16)
 t(19,0,13,1,16,2);t(28,0,15,1,16)
 for(const z of [0,10])strip([body,body,white,white,body,body,white,white,body,body,white,white,body,body,white,white],0,z,2,2,'Tile')
 for(const z of [2,4,6,8]){
  t(dark,0,z,2,3,2)
  for(const x of [3,10]){
   if(z===2||z===8)p(black,x,z,2,2,2)
   else t(dark,x,z,2,2,2)
  }
  t(dark,5,z,2,5,2)
  t(dark,12,z,2,2,2)
  t((z%4)?black:white,14,z,2,1,2);t((z%4)?white:black,15,z,2,1,2)
 }
 t(dark,0,12,2,16)
 const first=parts.length
 // Car local X=4..11, Z=0..12, Y starts at zero. Stepped tire sculptures
 // double as the mount. Each 4×4 cross plate spans two studs inboard.
 for(const z of [1,8]){
  for(const x of [4,10]){
   p(black,x,z+1,0,2,2);p(black,x,z,1,2,4)
   p(black,x===4?4:8,z,2,4,4)
   const outer=x===4?4:11
   b(black,outer,z,3);b(hub,outer,z+1,3,1,2);b(black,outer,z+3,3)
   p(black,x,z,6,2,4)
  }
 }
 p(dark,5,0,3,6,2);p(dark,5,2,3,6,6);p(dark,5,8,3,6,3);p(dark,5,11,3,6,2)
 for(const y of [4,5]){
  const c=y===4?trim:body
  for(const z of [1,8])p(c,5,z,y,6,4)
  for(const x of [4,10])p(c,x,5,y,2,3)
  p(c,6,5,y,4,3)
 }
 for(const z of [1,8]){
  p(body,6,z,6,4,4)
  p(body,4,z,7,8,4)
 }
 p(style===2?white:ink,4,5,6,8,3)
 p(body,4,5,7,8,3)
 for(const [i,c] of [[4,dark],[5,trim],[6,body],[7,body]]){
  const lamps=[
   [white,white,black,black,white,white],
   [white,glass,white,white,glass,white],
   [gold,white,black,black,white,gold]
  ][front]
  strip(i===6?lamps:i===5?[c,black,black,black,black,c]:Array(6).fill(c),5,0,i,1,'Plate')
  strip(i===6?[red,red,white,white,red,red]:i===5?[black,black,light,light,black,black]:i===4?[light,black,c,c,black,light]:Array(6).fill(c),5,12,i,1,'Plate')
 }
 // Bonnet, exposed fenders, mirrors and a segmented windscreen.
 for(const x of [4,11]){
  p(body,x,1,8,1,3);p(black,x===4?3:11,4,8,2,2);t(body,x,6,8,1,3);p(trim,x,9,8,1,3)
  t(body,x===4?3:12,4,9,1,2)
 }
 const wind=style===0?5:4,end=style===2?11:10
 for(const x of [5,10])t(body,x,0,8,1,wind)
 for(let z=0;z<wind;z++){
  const row=Math.min(2,Math.max(0,z-1))
  strip(Array.from(bits.slice(row*4,row*4+4),c=>c==='1'?ink:body),6,z,8,1,'Tile')
 }
 p(style===2?white:trim,5,wind,8,6,end-wind)
 const post=style===2?white:body
 for(const x of [5,10])b(post,x,wind,9)
 for(let i=0;i<3;i++){
  const glint=glass===212?white:212
  strip(i===0?[glass,glass,glass,glass]:i===1?[glass,glass,glint,glass]:[glass,glint,glass,glass],6,wind,9+i,1,'Plate')
 }
 for(let z=wind+1;z<end-1;z++){
  const side=z===7&&style!==0?trim:glass
  strip([side,dark,dark,dark,dark,side],5,z,9)
 }
 strip([post,glass,glass,glass,glass,post],5,end-1,9)
 if(style===0){
  t(trim,5,wind,12,6);t(trim,5,end-1,12,6)
  p(body,5,wind+1,12,6,3)
 }else{
  p(post,5,wind,12,6,end-wind)
  p(post,5,wind+1,13,6,end-wind-2)
  if(style===1){
   strip([trim,gold,white,white,gold,trim],5,wind,13,1,'Plate')
   t(trim,5,end-1,13,6)
  }else{
   t(white,5,wind,13,6);t(white,5,end-1,13,6)
  }
 }
 const y=style===0?13:14,f=wind+1
 const coat=style===2?white:body,dye=style===2&&body!==white?body:ink
 for(const x of [5,10])p(coat,x,f,y,1,end-wind-2)
 for(let z=0;z<3;z++)strip(Array.from(bits.slice(z*4,z*4+4),c=>c==='1'?dye:coat),6,z+f,y,1,'Tile')
 if(style===1)t(coat,6,f+3,y,4)
 if(style===2){
  t(post,6,f+3,y,4);t(body,6,f+4,y,4)
 }
 // Each rear option shares the same two-stud-deep mount.
 if(end===10)t(body,5,10,8,6)
 if(tail===0){
  p(body,5,11,8,6,2)
  for(const x of [5,9])b(trim,x,11,9,2,2)
  for(const x of [4,8])p(trim,x,11,12,4,2)
  t(ink,4,11,13,8);p(body,4,12,13,8)
 }else if(tail===1){
  t(body,5,11,8,6);p(trim,5,12,8,6);t(ink,5,12,9,6)
 }else{
  p(trim,5,11,8,6,2)
  b(70,6,11,9,4,2);t(19,6,11,12,4,2)
  for(const x of [5,10])b(ink,x,11,9,1,2)
 }
 // Rotate into the pit. The vehicle array remains a literal subset of the BOM.
 for(let i=first;i<parts.length;i++){
  const q=parts[i],[,d]=B.footprint(q)
  ;[q.x,q.z]=[14-q.z-d,q.x-2];q.r^=1;q.y+=deck
 }
 const vehicle=parts.slice(first).sort((a,b)=>a.y-b.y)
 finish()
 const check=KitCheck.run(parts,[0,deck])
 if(!check.ok||check.weak||check.warnings.length||check.sections[1].contacts!==16)throw Error('车身连接需要复核 '+JSON.stringify([check.errors,check.checks,check.sections[1]]))
 return {name,parts,vehicle,config,deck,check,source:'造车试驾'}
}
function figure(input){
 const kit=input?.vehicle?input:build(input)
 const parts=kit.vehicle.map(p=>({...p,y:p.y-deck,x:p.z+2,z:15-p.x-B.footprint(p)[0],r:p.r^1}))
 return {name:kit.name,parts}
}

const {cos,sin,atan2,hypot,PI}=Math,TAU=PI*2,DT=1/120,HZ=12
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const arc=a=>atan2(sin(a),cos(a))
const tracks=[
 {name:'橘湾乐园',title:'海岸 · 入门',plain:'沿着摩天轮和椰林的长弯驶过白沙滩。',width:11.9,
  controls:[[0,0],[0,-96],[48,-146],[152,-151],[246,-105],[274,-22],[247,48],[172,80],[127,148],[46,161],[0,94]]},
 {name:'枫糖山谷',title:'山地 · 进阶',plain:'穿过风车溪谷，提前松开油门切进连续弯道。',width:11.2,
  controls:[[0,0],[0,-106],[59,-146],[112,-113],[175,-83],[253,-141],[305,-100],[311,-35],[239,18],[277,121],[195,157],[113,92],[61,159],[-12,122]]},
 {name:'星潮港',title:'夜城 · 挑战',plain:'追着霓虹灯驶入港口，漂移穿过双发卡弯。',width:10.7,
  controls:[[0,0],[0,-94],[63,-128],[130,-84],[179,-143],[264,-132],[296,-49],[257,-2],[173,-42],[121,0],[162,52],[264,36],[307,90],[268,163],[163,141],[94,92],[20,156],[-42,112],[-12,57]]}
]
// Uniform periodic cubic B-spline, resampled at equal arc intervals. The
// renderer, lateral dynamics, timing gates and minimap use the same road frame.
function course(which=0){
 const id=Number.isInteger(which)&&tracks[which]?which:0,info=tracks[id],c=info.controls
 const path=[],n=c.length
 let length=0
 for(let j=0;j<=n*100;j++){
  const i=Math.floor(j/100),u=j%100/100,k=u*u
  const weights=[(1-u)**3,4-6*k+3*k*u,1+3*u+3*k-3*k*u,k*u]
  let x=0,z=0
  for(let l=0;l<4;l++){
   const a=c[(i+l+n-1)%n],w=weights[l]*1.38/6
   x+=a[0]*w;z+=a[1]*w
  }
  if(j)length+=hypot(path[j-1].x-x,path[j-1].z-z)
  path.push({x,z,s:length})
 }
 const size=Math.ceil(length),unit=length/size,road=[]
 let j=1
 function heights(s){
  const a=s/length*TAU
  return id===0?2.7*sin(2*a-.5)+1.8*cos(3*a):id===1?8.7*sin(a)+5.6*cos(3*a)-2.8*sin(4*a):4*sin(2*a)+3.6*cos(3*a)
 }
 for(let i=0;i<size;i++){
  const s=i*unit
  while(path[j].s<s)j++
  const a=path[j-1],b=path[j],u=(s-a.s)/(b.s-a.s)
  road.push({s,x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,y:heights(s)})
 }
 function frame(i){return road[(i+size)%size]}
 for(let i=0;i<size;i++){
  const a=frame(i-2),b=frame(i+2),p=road[i]
  p.heading=atan2(b.x-a.x,a.z-b.z)
  p.pitch=Math.atan((b.y-a.y)/(4*unit))
 }
 for(let i=0;i<size;i++){
  const p=road[i]
  p.k=arc(frame(i+3).heading-frame(i-3).heading)/(6*unit)
  p.bank=clamp(-p.k*3.2,-.13,.13)
 }
 function at(s,lateral=0){
  const q=(s%length+length)%length/unit,i=Math.floor(q),v=q-i,a=frame(i),b=frame(i+1)
  const heading=a.heading+arc(b.heading-a.heading)*v,bank=a.bank+(b.bank-a.bank)*v
  return {x:a.x+(b.x-a.x)*v+cos(heading)*lateral,z:a.z+(b.z-a.z)*v+sin(heading)*lateral,
   y:a.y+(b.y-a.y)*v+Math.tan(bank)*lateral,heading,pitch:a.pitch+(b.pitch-a.pitch)*v,k:a.k+(b.k-a.k)*v,bank}
 }
 const pads=[.067,.265,.43,.635,.819,.931].map((q,i)=>({s:length*q,d:[0,-4.25,4.25,0,4.25,-4.25][i]}))
 const splits=[.25,.5,.75,1].map(q=>length*q)
 const targets=[length/52+1,length/47+.85,length/42+1.35].map(Math.ceil)
 return {id,name:info.name,length,at,road,pads,splits,targets,width:info.width}
}
function sample(record,t){
 if(!record||!record.frames?.length||t<0||t>record.time)return
 const f=record.frames,i=Math.min(f.length-1,Math.floor(t*HZ))
 const v=clamp(i===f.length-2?(t-i/HZ)/Math.max(.000001,record.time-i/HZ):t*HZ-i,0,1)
 const a=f[i],b=f[i+1]||a
 return {s:(a[0]+(b[0]-a[0])*v)*.1,d:(a[1]+(b[1]-a[1])*v)*.01,h:(a[2]+(b[2]-a[2])*v)*.001}
}
function validRecord(value,map){
 const v=value
 if(!v||v.track!==map.id||!Number.isFinite(v.time)||v.time<map.length/100||v.time>3600)return
 if(!Array.isArray(v.splits)||v.splits.length!==4||!v.splits.every((a,i)=>Number.isFinite(a)&&a>0&&a<=v.time&&(!i||v.splits[i-1]<a)))return
 const record={track:map.id,time:v.time,config:normalize(v.config),splits:v.splits}
 if(Array.isArray(v.frames)&&v.frames.length>1&&v.frames.length<=3602&&v.frames.every((a,i)=>
  Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger)&&a[0]>=0&&a[0]<=map.length*10+1&&(!i||a[0]>=v.frames[i-1][0])&&Math.abs(a[1])<1300&&Math.abs(a[2])<2200))record.frames=v.frames
 return record
}
// Tangent and normal coordinates retain momentum through a turn. The car
// body turns before the tire contact velocity does. Counter-steer, drift,
// elevation, banking and rolling resistance all change the resulting line.
function race(map,input,emit=()=>{}){
 const config=normalize(input),model=chassis[config.style]
 const a={s:0,d:0,h:0,slip:0,v:0,steer:0,boost:0,drift:0,drifting:false,bumps:0,hit:0,braking:false,drifts:0,pads:0}
 const visited=new Set(),frames=[[0,0,0]],splits=[]
 let elapsed=0,done=false,ticks=0
 function capture(){
  if(frames.length<3602)frames.push([Math.round(a.s*10),Math.round(a.d*100)||0,Math.round(a.h*1000)||0])
 }
 function recover(){
  if(done)return
  a.h=a.slip=a.d=a.steer=a.drift=a.boost=0;a.drifting=false;a.v=Math.min(12,a.v)
  // Re-center at exactly the same progress. Never award a new gate.
  emit('reset')
 }
 function step(keys={}){
  if(done)return
  const turn=clamp(Number(keys.turn)||0,-1,1),brake=!!keys.brake
  const gas=brake?0:clamp(Number(keys.gas)||0,0,1)
  const u=map.at(a.s,a.d)
  const oldV=a.v,oldS=a.s
  const drift=!!keys.drift&&a.v>14&&!brake&&a.hit<.15
  a.braking=brake
  a.steer+=(turn-a.steer)*(1-Math.exp(-DT*10.8))
  a.hit=Math.max(0,a.hit-DT);a.boost=Math.max(0,a.boost-DT)
  if(drift&&Math.abs(a.steer)>.23){
   a.drift=clamp(a.drift+DT*(.48+Math.abs(a.steer)*.58),0,1)
  }else if(a.drifting&&!drift){
   if(a.drift>=.36&&!brake){
    a.boost=Math.max(a.boost,.55+.85*a.drift)
    a.drifts++;emit('drift',a.drift)
   }
   a.drift=0
  }
  a.drifting=drift
  const fast=a.boost>0&&!brake,max=model.speed*(fast?1.28:1)
  const engine=fast?34:gas*model.thrust
  const turf=Math.abs(a.d)>map.width-2.96
  const loss=2.55+.00095*a.v*a.v*(1+1.55*Math.abs(a.steer))+(drift?8.3:0)+(turf?22*clamp(a.v/29,0,1):0)+sin(u.pitch)*13
  a.v=oldV>max?Math.max(max,oldV-DT*(brake?52:12)):clamp(oldV+DT*(engine-loss-(brake?45:0)),0,max)
  if(a.v<.001)a.v=0
  const ratio=clamp(a.v/22,0,1),sensitivity=1-.19*clamp(a.v/52,0,1)
  const yaw=a.steer*model.turn*ratio*sensitivity*(drift?1.31:1)
  const ds=a.v*cos(a.slip)*DT/clamp(1-u.k*a.d,.61,1.39)
  const newS=Math.min(map.length,a.s+ds),next=map.at(newS)
  const bend=arc(next.heading-u.heading)
  const correct=drift?.98:1.83
  a.h=clamp(a.h+yaw*DT-bend*(drift?.91:.67)-a.h*correct*DT,-1.08,1.08)
  a.slip=clamp((a.slip-bend)+(a.h-a.slip)*(1-Math.exp(-DT*(drift?3.48:model.grip))),-1.14,1.14)
  a.d+=(a.v*sin(a.slip)-sin(u.bank)*2.18*ratio)*DT
  a.s=newS
  const limit=map.width-2.28-1.1*Math.abs(sin(a.h))
  if(Math.abs(a.d)>limit){
   const side=Math.sign(a.d)
   a.d=limit*side
   if(a.hit<=0){
    a.bumps++;a.v*=.68;a.hit=.76;a.boost=a.drift=0
    emit('hit')
   }
   a.h=-side*.21;a.slip=-side*.26
  }
  for(const pad of map.pads){
   if(visited.has(pad)||Math.abs(pad.s-a.s)>4.6||Math.abs(pad.d-a.d)>3.48)continue
   visited.add(pad);a.pads++;a.boost=1.2;emit('pad',a.pads)
  }
  ticks++
  elapsed=ticks*DT
  if(ticks%10===0)capture()
  const gate=map.splits[splits.length]
  if(a.s>=gate){
   const excess=(oldS+ds-gate)/Math.max(.000001,ds)
   const time=elapsed-DT*clamp(excess,0,1)
   splits.push(time)
   if(splits.length===map.splits.length){
    elapsed=time;done=true
    if(ticks%10)capture()
    emit('finish')
   }else emit('split',splits.length)
  }
 }
 function record(){
  if(!done)return
  return {time:elapsed,track:map.id,config,splits:[...splits],frames:frames.length<3602?frames:[]}
 }
 return {a,map,config,step,recover,record,visited,splits,get time(){return elapsed},get done(){return done}}
}
root.DriveCore={build,figure,read,normalize,paints,fronts,tails,patterns,chassis,tracks,course,race,sample,validRecord,DT}
})(window)
