// A single physical hull, rendered in the dock and at sea. X points towards the bow.
// Plate Y=3 separates the shoreline from a boat that holds together on its own.
;(function(){
'use strict'
const B=window.B,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),tau=2*Math.PI
const boats=[
 {name:'信风快艇',tip:'提速快，适合长航段',speed:25,turn:1.37,weight:1.35},
 {name:'琥珀游艇',tip:'船身宽，转向平稳',speed:19,turn:1.18,weight:.93},
 {name:'双体帆船',tip:'转弯灵活，适合绕岛',speed:21,turn:1.74,weight:1.6}
]
const paints=[
 {name:'橘子汽水',hull:25,rim:320,cloth:15,ink:4,trim:14},
 {name:'蓝色港湾',hull:1,rim:0,cloth:15,ink:1,trim:191},
 {name:'樱花微风',hull:29,rim:320,cloth:29,ink:320,trim:15},
 {name:'翡翠潮汐',hull:2,rim:288,cloth:15,ink:288,trim:14},
 {name:'葡萄星夜',hull:85,rim:0,cloth:85,ink:14,trim:15},
 {name:'黄金海岸',hull:14,rim:70,cloth:1,ink:15,trim:191}
]
const stencils=[
 ['红心','01100110','11111111','11111111','11111111','01111110','00111100','00011000','00000000'],
 ['破浪','00001100','00011110','00110000','00101000','01100100','11001000','01101001','00111110'],
 ['船锚','00011000','00100100','00011000','01111110','00011000','10011001','11011011','01111110'],
 ['灯塔','01011010','00111100','00011000','00111100','00100100','00111100','00100100','01111110'],
 ['鲸尾','11000011','11100111','11111111','01111110','00011000','00011000','00111100','01111110'],
 ['风车','00100000','00110001','00110011','00011110','01111000','11001100','10001100','00000100'],
 ['樱花','00111100','00111100','11111111','11100111','11100111','01111110','01100110','00100100']
].map(([name,...rows])=>({name,bits:rows.join('')}))
function normalize(input={}){
 const index=(i,max)=>Number.isInteger(i)&&i>=0&&i<max?i:0
 const hull=index(input?.hull,boats.length),paint=index(input?.paint,paints.length)
 const colors=paints[paint]
 const ink=B.swatches.includes(input?.ink)&&input.ink!==colors.cloth?input.ink:colors.ink
 const bits=typeof input?.bits==='string'&&/^[01]{64}$/.test(input.bits)?input.bits:stencils[0].bits
 return {hull,paint,bits,ink}
}
function build(settings){
 const config=normalize(settings),{hull,bits,ink}=config
 const c=paints[config.paint],{plate:p,brick:b,tile:t,strip,parts,finish}=brickwork(B,322)
 // The removable vessel touches exactly four square pads. Its other contact cells are tiled.
 for(const x of [0,8]){
  p(322,x,0,1,8,8);p(322,x,8,1,8,4);p(322,x,12,1,8)
  t(19,x,13,1,8,2);t(28,x,15,1,8)
 }
 for(const z of [4,6]){
  for(const x of [4,10])p(1,x,z,2,2,2)
  t(322,6,z,2,4,2)
  t(212,0,z,2,4,2);t(212,12,z,2,4,2)
 }
 for(const z of [0,2,8,10]){
  const colors=z===0||z===8?[1,1,322,322,322,15,15,322,322,212,212,322,322,322,1,1]:[322,15,15,212,212,322,322,322,1,1,322,322,322,15,15,322]
  strip(colors,0,z,2,2,'Tile')
 }
 t(1,0,12,2,6);t(15,6,12,2,4);t(1,10,12,2,6)
 const first=parts.length
 for(const z of [4,6])p(c.rim,4,z,3,8,2)
 p(c.hull,3,4,4,4,4);p(c.hull,7,4,4,6,4)
 let deck
 if(hull===0){
  for(const z of [4,6])for(const x of [2,6,10])b(c.hull,x,z,5,4,2)
  for(const x of [2,4,6,8,10,12]){
   const narrow=x===12
   p(15,x,narrow?4:3,8,2,narrow?4:6)
  }
  for(const z of [3,5,7]){
   p(c.hull,1,z,9,6,2);p(c.hull,7,z,9,5,2)
  }
  p(c.hull,12,4,9,3,4)
  deck=10
 }else if(hull===1){
  for(const z of [4,6]){
   p(c.hull,2,z,5,6,2);p(c.hull,8,z,5,6,2)
  }
  for(let x=2;x<14;x+=2)b(c.hull,x,3,6,2,6)
  for(const z of [3,5,7]){
   p(c.trim,1,z,9,4,2);p(c.trim,5,z,9,6,2);p(c.trim,11,z,9,4,2)
   p(15,1,z,10,6,2);p(15,7,z,10,8,2)
  }
  deck=11
 }else{
  p(c.trim,2,4,5,6,4);p(c.trim,8,4,5,6,4)
  for(const z of [3,7]){
   b(c.hull,2,z,6,6,2);b(c.hull,8,z,6,6,2)
  }
  for(let x=2;x<14;x+=2)p(15,x,3,9,2,6)
  for(const z of [3,7]){
   p(c.hull,1,z,10,4,2);p(c.hull,5,z,10,6,2);p(c.hull,11,z,10,4,2)
   p(c.trim,0,z,11,6,2);p(c.trim,6,z,11,4,2);p(c.trim,10,z,11,6,2)
   t(c.hull,0,z,12,2,2);t(c.hull,14,z,12,2,2)
  }
  p(19,2,5,10,6,2);p(19,8,5,10,6,2)
  deck=11
 }
 // Side rails, paired lamps and a tiller. Leave the stern open for the on-screen sailor.
 if(hull<2){
  for(const z of [3,8]){
   p(c.rim,1,z,deck,6);p(c.rim,7,z,deck,hull===0?5:8)
   t(15,4,z,deck+1,6)
   b(c.hull,1,z,deck+1,2);t(c.trim,1,z,deck+4,2)
   p(c.trim,10,z,deck+1,2);t(15,10,z,deck+2,2)
  }
  p(19,1,4,deck,6,4);p(19,7,4,deck,8,4)
 }else{
  for(const z of [3,8]){
   p(c.rim,2,z,12,6);p(c.rim,8,z,12,6)
   t(15,5,z,13,6)
  }
 }
 const y=deck+(hull===2?0:1)
 if(hull===1){
  for(const z of [4,7]){
   b(c.hull,1,z,y,2);p(15,1,z,y+3,2);b(212,1,z,y+4,2)
  }
  p(c.rim,1,4,y+7,2,4)
  t(15,1,4,y+8,2,4)
 }
 if(hull<2){
  for(const z of [4,7]){
   b(c.rim,12,z,y,2);p(c.trim,12,z,y+3,2);t(15,12,z,y+4,2)
  }
 }else{
  for(const z of [3,7]){
   b(c.rim,12,z===3?4:7,y+1,2);t(c.trim,12,z===3?4:7,y+4,2)
  }
 }
 p(c.rim,5,5,y,1,2);b(70,5,5,y+1,1,2);t(c.trim,5,5,y+4,1,2)
 // A mast and two progressively wider cross members support the 8 × 8 woven motif.
 b(70,7,5,y,2,2);b(70,7,5,y+3,2,2)
 p(70,6,5,y+6,4,2);p(15,4,5,y+7,8,2)
 for(let row=0;row<8;row++){
  const run=Array.from(bits.slice(8*row,8*row+8),v=>v==='1'?ink:c.cloth)
  strip(run,4,5,y+8+(7-row)*3,2,'Brick',!!(row%2))
 }
 p(c.rim,4,5,y+32,8,2)
 b(70,7,5,y+33,2,2)
 p(c.trim,7,5,y+36,4,2);t(c.hull,7,5,y+37,4,2)
 const vessel=parts.slice(first).sort((a,b)=>a.y-b.y)
 finish()
 const check=KitCheck.run(parts,[0,3])
 if(!check.ok||check.weak||check.warnings.length||check.sections[1].contacts!==16)throw Error('船体连接点有待复核')
 return {parts,vessel,check,config,deck:y,name:boats[hull].name+' · '+c.name,source:'造船出海'}
}
function random(seed){
 let n=seed>>>0
 return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
const angle=v=>Math.atan2(Math.sin(v),Math.cos(v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
function bay(where={}){
 const seed=((where.seed>>>0)^0x5ad532)>>>0,rng=random(seed)
 const names=['云帆船坞','琥珀灯塔','白鲸礁','南风磨坊','樱花邮局']
 const stories=[
  '新帆升起来了，去海上找发光的信瓶吧。',
  '守塔人等到了远航女儿的平安信。今晚，灯塔会为归航的船多亮一会儿。',
  '这是一张鲸群的迁徙图。观测员在地图右下角画了一条新出生的小鲸。',
  '磨坊收到了一份海盐面包配方。第一炉会留给码头上最早出发的水手。',
  '最后一封信寄回了春天的种子。邮差把它们种在了樱花树下。'
 ]
 const ports=[[0,64,27,0,23],[-67,-126,25,-48,-94],[107,-92,26,73,-80],[135,83,28,99,65],[-137,66,28,-105,47]]
  .map(([x,z,r,a,b],i)=>{
   const dx=i?Math.round(rng()*12)-6:0,dz=i?Math.round(rng()*12)-6:0
   return {x:x+dx,z:z+dz,r,i,name:names[i],story:stories[i],pier:{x:a+dx,z:b+dz,port:i,name:names[i]}}
  })
 const outliers=[[-192,-53,19],[46,-207,23],[207,3,16],[14,182,18],[-201,139,14]].map(([x,z,r])=>({x,z,r}))
 const steps=[]
 for(const [i,[x,z]] of [[0,-29],[12,-106],[106,-18],[18,6]].entries()){
  steps.push({x:x+(i?rng()*10-5:0),z:z+(i?rng()*10-5:0),bottle:true,port:i+1,name:'漂流信瓶'},ports[i+1].pier)
 }
 steps.push(ports[0].pier)
 return {ports,steps,obstacles:[...ports,...outliers],outliers,seed,radius:248}
}
const DT=1/60
function voyage(map,config,prior=0,emit=()=>{}){
 const params=boats[normalize(config).hull]
 const count=Number.isInteger(prior)?clamp(prior,0,9):0
 const ship={x:0,z:7,heading:0,speed:0,turn:0,roll:0}
 const s={ship,map,progress:count,waypoint:null,auto:false,anchored:true,time:0,travelled:0,touch:0,
  get target(){return s.waypoint||map.steps[s.progress]||map.steps.at(-1)},
  get distance(){return distance(ship,s.target)},
  get direction(){return angle(bearing(ship,s.target)-ship.heading)}}
 function anchor(v=true){
  s.auto=false;s.anchored=v
  if(v){ship.speed=0;ship.turn=0}
 }
 function reset(){
  anchor();s.waypoint=null
  Object.assign(ship,{x:0,z:7,heading:0,roll:0})
 }
 function visit(index){
  const next=map.ports[index]?.pier
  s.waypoint=next&&next!==map.steps[s.progress]?next:null
  s.auto=true;s.anchored=false
 }
 function guide(){
  if(s.auto){anchor();return}
  s.auto=true;s.anchored=false
 }
 // Steer to a near tangent of any intervening island. Slow for tight turns and dock arrivals.
 function pilot(){
  let aim=bearing(ship,s.target),near=s.distance
  for(const o of map.obstacles){
   const r=o.r+11,d=distance(ship,o),phi=bearing(ship,o),delta=angle(aim-phi)
   if(d>=near||Math.cos(delta)<=0||Math.abs(Math.sin(delta))*d>r)continue
   aim=phi+(delta<0?-1:1)*Math.asin(Math.min(1,r/d))
   near=d
  }
  const diff=angle(aim-ship.heading)
  const throttle=clamp(Math.cos(diff)*1.32,0,1)*clamp(s.distance/14,.65,1)
  return {steer:clamp(diff*2.4,-1,1),throttle}
 }
 function step(input={}){
  const a=ship
  s.time+=DT
  let steer=clamp(input.steer||0,-1,1),throttle=clamp(input.throttle||0,-1,1)
  if(Math.abs(steer)>.03||Math.abs(throttle)>.03){s.auto=false;s.anchored=false}
  if(s.anchored){a.roll*=.92;return}
  if(s.auto)({steer,throttle}=pilot())
  const desired=throttle*params.speed*(throttle<0?.45:1)
  a.speed+=(desired-a.speed)*(1-Math.exp(-DT*params.weight*(throttle===0?1.4:1.7)))
  const gentle=1-.32*Math.min(1,Math.abs(a.speed)/params.speed)
  a.turn+=(steer*params.turn*gentle-a.turn)*(1-Math.exp(-8*DT))
  a.heading=angle(a.heading+a.turn*DT)
  a.roll+=(a.turn*a.speed*.005-a.roll)*(1-Math.exp(-5*DT))
  const old={x:a.x,z:a.z}
  a.x+=Math.sin(a.heading)*a.speed*DT
  a.z-=Math.cos(a.heading)*a.speed*DT
  let contact=false
  for(const o of map.obstacles){
   const r=o.r+7,d=distance(a,o)
   if(d>=r)continue
   const u=d>1e-5?(a.x-o.x)/d:1,v=d>1e-5?(a.z-o.z)/d:0
   a.x=o.x+r*u;a.z=o.z+r*v
   contact=true
  }
  const len=Math.hypot(a.x,a.z)
  if(len>map.radius){
   a.x*=map.radius/len;a.z*=map.radius/len;contact=true
  }
  if(contact){
   a.speed*=.75
   if(s.time>s.touch){emit('reef');s.touch=s.time+3}
  }
  s.travelled+=distance(a,old)
  const target=s.target
  if(s.distance>(target.bottle?9:12))return
  if(s.waypoint){
   s.waypoint=null;anchor();emit('visit',map.ports[target.port]);return
  }
  if(s.progress>=map.steps.length){
   if(s.auto){anchor();emit('home')}
   return
  }
  s.progress++
  if(!target.bottle)anchor()
  emit(target.bottle?'bottle':target.port?'letter':'finish',map.ports[target.port])
 }
 return Object.assign(s,{anchor,reset,guide,visit,step})
}
window.SailCore={normalize,build,stencils,boats,paints,bay,random,voyage,distance,bearing,DT,angle}
})()
