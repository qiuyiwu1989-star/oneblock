// 游乐园. Build the physical model first. The ride keeps references to
// its actual bricks, with a small set of display supports omitted in motion.
;(function(root){
'use strict'
const white=15,red=4,blue=1,green=2,lime=27,sky=322,orange=25,yellow=14,
 sand=19,gold=191,pink=29,purple=85,wood=70,stone=71,slate=72,black=0
const rides=['星糖摩天轮','铃兰旋转木马','飞浪海盗船']
const stories=[
 '搭上星星口味的糖果舱，等街灯缩成一串萤火，再看看今天的天空是什么味道。',
 '花铃响了，四匹小马的马蹄轮流离开地面。下一次回到起点时，试着和朋友交换坐骑。',
 '从浪尖荡向灯塔，守着船头的金色宝箱。每一次荡到高处，都能看见水湾另一边。'
]
const colors=[
 {name:'草莓汽水',main:red,trim:pink,accent:sky},
 {name:'薄荷海盐',main:sky,trim:lime,accent:blue},
 {name:'柠檬奶油',main:orange,trim:yellow,accent:green},
 {name:'星空葡萄',main:purple,trim:sky,accent:pink}
]
function normalize(v){
 const pick=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length?n:0
 return {ride:pick(v?.ride,rides),color:pick(v?.color,colors)}
}
// Avoid rare part / colour combinations in the primary element catalogue.
const rare={
 2:[3007,3008,6636,26603,41539],4:[41539],14:[3036,3958],
 25:[2456,3007,3031,3032,3034,3035,3036,3460,3958,4162,26603],
 27:[2456,3008,3032,3034,3035,3036,3460,3958,4162,26603,41539,63864],
 29:[2456,3002,3007,3031,3034,3035,3036,3460,3622,3623,3666,3958,4162,6636,26603,41539,63864,87079],
 85:[2431,2456,3002,3008,3009,3031,3032,3034,3035,3622,3795,3958,4162,6636,26603,41539,63864,3070,3068],
 191:[2456,3009,3031,3032,3034,3035,3036,3622,3958,4162,26603,41539,63864],
 322:[2456,3035,3036,3622,3958,4162,26603,41539]
}
function workspace(config){
 const B=root.B
 const k=root.brickwork({types:B.types,footprint:B.footprint,check:B.check,
  ids:(id,c)=>rare[c]?.includes(parseInt(id,10))?[]:B.ids(id,c)},slate)
 const stays=[],motion=[],seats=[]
 function collect(fn){
  const start=k.parts.length
  fn()
  return k.parts.slice(start)
 }
 function seat(x,y,z,yaw,fn){
  seats.push({x,y,z,yaw,parts:collect(fn)})
 }
 return {...k,p:k.plate,b:k.brick,t:k.tile,c:colors[config.color],config,seats,seat,stays,motion,
  support:fn=>stays.push(...collect(fn)),move:fn=>motion.push(...collect(fn))}
}
function promenade({strip,t,c}){
 t(sand,0,13,1,16,2)
 strip([c.main,c.main,c.main,c.main,white,white,gold,gold,gold,gold,white,white,c.main,c.main,c.main,c.main],0,15,1,1,'Tile')
}



// The six gondolas have a full 2 × 2 opening and a six-plate clear height.
// The short stepped beams behind them are the mounting brackets in the kit.
function ferris(k){
 const {p,b,t,c,parts,seat,move,support}=k
 promenade(k)
 p(stone,0,0,1,16,8);p(c.accent,0,8,1,16,4);p(white,0,12,1,16)
 // Rear frame
 for(const d of [0,1]){
  const leg=(x,z,y,w,h,col,fn=b)=>fn(col,d?16-x-w:x,z,y,w,h)
  leg(0,0,2,6,3,slate,p)
  leg(1,0,3,4,3,c.main)
  leg(1,0,6,4,3,white,p)
  for(let i=0;i<5;i++){
   const x=1+Math.min(i,3),y=7+4*i
   leg(x,0,y,4,2,i%2?white:c.accent)
   
   leg(x,0,y+3,4,2,i===2?gold:c.accent,p)
  }
 }
 p(slate,5,0,27,6,2);b(white,6,0,28,4,2)
 support(()=>p(gold,6,0,31,4,8))
 p(c.main,6,0,32,4,2);t(white,6,0,33,4,2)
 // Loading steps, then the physical foot of the wheel.
 p(white,4,7,2,8,6)
 p(sand,4,7,3,8,5);t(white,4,12,3,8)
 p(c.main,5,7,4,6,4);t(gold,4,11,4,8)
 t(white,5,7,5,6,4)
 support(()=>{
  b(slate,5,3,2,6,3);b(c.accent,5,3,5,6,3)
  p(white,5,3,8,6,3)
 })
 // Two ticket kiosks.
 for(const x of [0,12]){
  p(slate,x,7,2,4,6);p(white,x,9,3,4,4)
  b(c.main,x,9,4,4,3)
  b(white,x,9,7,4,2);p(gold,x,11,7,4,2)
  for(const dx of [0,3])p(white,x+dx,11,8,1,2)
  p(c.trim,x,9,10,4,3);t(c.main,x,9,11,4,2)
  t(white,x,11,11,4)
 }
 move(()=>wheel(k))
 const paint=[c.main,c.accent,gold,c.main,c.accent,gold]
 for(const [i,[x,y]] of gondolas.entries()){
  const hue=paint[i]
  seat(x,y,9,0,()=>{
   p(white,x-2,6,y-3,4,4)
   p(hue,x-2,7,y-2,4,4)
   p(hue,x-2,7,y-1,4)
   p(hue,x-2,10,y-1,4)
   for(const dx of [-2,1])p(hue,x+dx,8,y-1,1,2)
   t(white,x-1,8,y-1,2,2)
   b(hue,x-2,7,y,4)
   t(gold,x-2,10,y,4)
   for(const dx of [-2,1]){
    b(hue,x+dx,8,y,1,2)
    b(white,x+dx,8,y+3,1,2)
    p(white,x+dx,8,y+6,1,2)
   }
   t(white,x-1,7,y+3,2)
   p(white,x-2,8,y+7,4,2)
   p(hue,x-2,8,y+8,4,2)
   t(hue,x-1,8,y+9,2,2)
  })
 }
 return {x:8,y:32,z:4.5}
}
const gondolas=[[8,15],[14,23],[14,41],[8,49],[2,41],[2,23]]
function wheel({p,b,t,c}){
 const band=(col,x,y,w,fn=p)=>{
  if(w===3){
   fn(col,x,3,y,w,2);fn(col,x,5,y,w,1)
  }else fn(col,x,3,y,w,3)
 }
 const pair=(col,x,y,w,fn=p)=>{
  band(col,x,y,w,fn);band(col,16-x-w,y,w,fn)
 }
 // Lower arc
 band(c.main,4,9,8)
 pair(white,4,10,2,b)
 for(const [x,y] of gondolas){
  p(white,x-2,3,y-5,4,4)
  p(sand,x-2,3,y-4,4,6)
 }
 band(gold,6,12,4)
 band(white,2,13,12)
 pair(white,2,14,4,b)
 pair(c.main,1,17,5)
 pair(white,4,18,2)
 pair(c.accent,4,19,2)
 pair(white,0,20,4);pair(white,4,20,2)
 pair(c.accent,0,21,6)
 pair(white,0,22,3)
 pair(white,4,22,3)
 pair(gold,0,23,2)
 pair(c.accent,5,23,2,b)
 for(let y=14;y<=23;y+=3)band(y===17?gold:white,7,y,2,b)
 // Vertical sides
 for(const y of [24,28,32]){
  pair(white,0,y,2,b)
  if(y!==32)pair(y===28?gold:c.main,0,y+3,2)
 }
 pair(white,0,35,3)
 // The centre rosette projects toward the promenade.
 for(const y of [26,36])band(c.main,5,y,6)
 p(white,6,3,27,4,4)
 p(white,6,3,28,4,6)
 for(const y of [29,30,33,34]){
  if(y===29||y===34)p(white,6,3,y,4,4)
  else p(c.main,5,3,y,6,4)
  for(const x of [6,9])p(c.main,x,7,y,1,2)
  p(gold,7,7,y,2,2)
 }
 for(const x of [5,10])p(gold,x,3,31,1,6)
 p(gold,6,8,31,4)
 p(gold,5,3,32,6,6)
 p(c.main,6,3,35,4,6)
 // Upper spokes and rim
 pair(c.accent,5,37,2,b)
 pair(white,4,40,3)
 pair(c.accent,0,38,4);pair(white,0,39,4)
 pair(c.main,0,40,4)
 pair(c.main,1,41,5)
 pair(white,1,42,5)
 pair(white,2,43,4,b)
 for(let y=37;y<=40;y+=3)band(white,7,y,2,b)
 band(gold,6,43,4)
 band(gold,6,46,4)
 pair(c.main,2,46,4)
 band(c.main,3,47,10)
 band(white,4,48,8,b)
 band(c.main,5,51,6)
 band(gold,6,52,4,t)
}



// Local +Z is the outer edge of the carousel. Turn every platform,
// pony and roof motif around the same stud boundary at (8,7).
function turn(k,side){
 const point=(x,z)=>[[x,z],[z+1,15-x],[16-x,14-z],[15-z,x-1]][side]
 const rotate=fn=>(c,x,z,y,w=1,d=1)=>{
  const [a,b]=point(x,z),[u,v]=point(x+w,z+d)
  fn(c,Math.min(a,u),Math.min(b,v),y,Math.abs(a-u),Math.abs(b-v))
 }
 return {p:rotate(k.p),b:rotate(k.b),t:rotate(k.t),point}
}
function merry(k){
 const {p,b,t,c,move,seat}=k
 promenade(k)
 p(stone,0,0,1,16,8);p(white,0,8,1,16,4);p(white,0,12,1,16)
 for(const x of [0,14]){t(sand,x,0,2,2,12);t(white,x,12,2,2)}
 p(slate,2,1,2,12,12)
 p(c.main,4,1,3,8,12);p(c.main,2,3,3,2,8);p(c.main,12,3,3,2,8)
 t(white,2,0,2,12)
 for(const x of [2,12])for(const z of [1,11])t(gold,x,z,3,2,2)
 move(()=>{
  // Broad lower plates tie the four drum sectors together.
  for(const x of [4,8])p(white,x,1,4,4,12)
  for(const x of [2,12])p(white,x,3,4,2,8)
  for(const x of [4,8])p(sand,x,1,5,4,12)
  for(const x of [2,12])p(sand,x,3,5,2,8)
  p(white,4,3,6,8,8)
  for(let i=0;i<4;i++){
   const s=turn(k,i)
   s.p(c.main,4,11,6,8,2)
   s.p(gold,5,10,7,6,2)
   s.t(c.trim,4,12,7,8)
   s.t(white,4,10,7,1,2)
   s.t(sand,7,10,8,2,2)
   s.t(white,5,9,7,2)
   s.p(c.accent,7,9,7,2)
   for(let y=8;y<26;y+=3)s.b(y===8||y===23?c.main:gold,7,9,y,2)
  }
  // Mirrored centre drum and four fluted rails.
  p(c.main,6,5,7,4,4)
  for(let i=0;i<4;i++){
   const s=turn(k,i)
   s.b(white,6,7,8,2,2)
   s.p(c.main,6,7,11,2,2)
  }
  p(white,6,5,12,4,4)
  for(let i=0;i<4;i++){
   const s=turn(k,i)
   for(let y=13;y<25;y+=3)s.b(y===13||y===22?c.main:sky,6,7,y,2,2)
  }
  p(c.main,6,5,25,4,4)
  roof(k)
 })
 for(let i=0;i<4;i++){
  const q=turn(k,i),[x,z]=q.point(8,11)
  seat(x,16,z,i*Math.PI/2,()=>pony(q,i%2?wood:white,i%2?sand:wood,[c.main,c.accent,c.trim,c.main][i]))
 }
 return {x:8,y:4,z:7}
}
function pony({b,p,t},coat,mane,blanket){
 // Pair of black shoes, contrast hoofs, saddle and a stepped muzzle.
 for(const x of [5,9]){
  p(black,x,10,8,2,2)
  b(coat,x,10,9,2,2)
 }
 p(coat,5,10,12,6,2)
 p(coat,5,10,13,6,2)
 p(mane,5,10,14,2,2)
 t(mane,4,10,15,2,2)
 p(blanket,7,10,14,2,2)
 t(blanket,7,10,15,2,2)
 b(coat,9,10,14,2,2)
 p(mane,9,10,17,2,2)
 p(coat,9,10,18,2,2)
 p(coat,9,10,19,3,2)
 p(gold,9,10,20,3,2)
 t(coat,11,10,21,1,2)
 p(mane,9,10,21,1,2);p(black,10,10,21,1,2)
 p(coat,9,10,22,2,2);t(mane,9,10,23,1,2)
}
function roof(k){
 const {p,b,t,c}=k
 // Corbelled radial beams carry the striped tent without extra rods.
 p(white,5,4,26,6,6);p(white,4,3,27,8,8)
 for(const x of [2,8])for(const z of [3,7])p(white,x,z,28,6,4)
 for(const x of [4,8])for(const z of [1,7])p(sand,x,z,29,4,6)
 for(const x of [2,12])p(sand,x,3,29,2,8)
 for(let i=0;i<4;i++){
  const s=turn(k,i)
  s.p(gold,4,11,30,8,2)
  s.b(c.main,4,11,31,2,2);s.b(white,6,11,31,4,2);s.b(c.main,10,11,31,2,2)
  for(const x of [4,10])s.t(c.main,x,12,34,2)
  s.t(white,6,12,34,4)
 }
 p(white,4,3,30,8,8)
 for(const x of [4,8])b(white,x,3,31,4,8)
 for(let i=0;i<4;i++){
  const s=turn(k,i)
  s.b(c.main,5,10,34,2,2);s.b(white,7,10,34,2,2);s.b(c.main,9,10,34,2,2)
  for(const x of [5,9])s.t(c.main,x,11,37,2)
  s.t(white,7,11,37,2)
 }
 b(white,5,4,34,6,6)
 for(let i=0;i<4;i++){
  const s=turn(k,i)
  s.b(c.main,6,9,37,1,2);s.b(white,7,9,37,2,2);s.b(c.main,9,9,37,1,2)
  s.t(gold,6,10,40,4)
 }
 b(white,6,5,37,4,4)
 p(c.main,6,5,40,4,4)
 p(white,6,5,41,4,4)
 p(gold,6,5,42,4,4)
 b(gold,7,6,43,2,2)
 p(c.main,7,6,46,3,2)
 p(c.main,7,6,47,4,2);p(c.main,7,6,48,4,2)
 p(gold,7,6,49,2,2);t(c.main,9,6,49,2,2)
 t(gold,7,6,50,2,2)
}



// The ship swings in front of a fixed A-frame. The upper crossbeam and
// the display plinth make a rigid, bottom-up assembly in the physical kit.
function ship(k){
 const {p,b,t,c,seat,move,support}=k
 promenade(k)
 p(blue,0,0,1,16,8);p(sky,0,8,1,16,4);p(sky,0,12,1,16)
 // Timber towers set well behind the moving hull.
 for(const d of [0,1]){
  const leg=(x,z,y,w,h,col,fn=b)=>fn(col,d?16-x-w:x,z,y,w,h)
  leg(0,0,2,6,4,slate,p);leg(0,0,3,6,4,wood,p)
  for(let i=0;i<8;i++){
   const y=4+i*4,x=Math.min(4,Math.floor(i*.65))
   leg(x,0,y,4,2,wood)
   leg(x,2,y,4,1,i%3?c.main:white)
   leg(x,0,y+3,4,3,i%2?black:gold,p)
  }
 }
 p(white,4,0,36,8,3)
 p(c.main,5,0,37,6,3)
 p(gold,6,0,38,4,3)
 support(()=>{
  b(blue,5,4,2,6,4);p(sky,5,4,5,6,4)
  b(sky,5,4,6,6,4);p(white,5,4,9,6,4)
  p(wood,6,0,39,4,6)
 })
 // Breakers, curved sandbars and a pair of lights at the harbour mouth.
 for(let i=0;i<4;i++){
  const x=i*4
  t(i%2?sky:white,x,9,2,4)
  p(i%2?blue:sky,x,10,2,4,2)
  p(i%2?sky:white,x,10,3,4,2)
  t(i%2?white:sky,x,12,2,4)
 }
 for(const x of [2,6,10])t(white,x,10,4,2,2)
 for(const x of [0,14]){
  p(wood,x,10,4,2,2);b(wood,x,10,5,2,2)
  p(black,x,10,8,2,2);b(gold,x,10,9,2,2);t(c.main,x,10,12,2,2)
 }
 for(const x of [0,12])t(sky,x,4,2,4,2)
 for(const x of [0,4,8,12])t(white,x,8,2,4)
 move(()=>{
  hull(k)
  sail(k)
 })
 // Even the empty seats have their own surfaces for pointer picking.
 for(const [i,x] of [5,8,2,11].entries()){
  seat(x+1.5,19,8,0,()=>{
   t(i%2?c.main:c.accent,x,7,18,3,2)
   b(wood,x,6,18,3)
   t(sand,x,6,21,3)
   p(c.main,x,9,18,3)
   t(white,x,9,19,3)
  })
 }
 return {x:8,y:39,z:5}
}
function hull({p,b,t,c,strip}){
 p(black,4,4,10,8,4)
 p(wood,3,4,11,10,4)
 p(wood,2,4,12,12,4)
 p(wood,2,4,13,12,6)
 p(gold,1,4,14,14,6)
 p(wood,1,4,15,14,4)
 strip([wood,black,black,wood,wood,black,black,black,black,wood,wood,black,black,wood],1,8,15,2,'Plate')
 p(wood,0,4,16,16,6)
 p(sand,0,4,17,16,6)
 for(const x of [0,14]){
  b(wood,x,4,18,2,6)
  p(c.main,x,4,21,2,6)
  p(gold,x,4,22,2,6)
  t(wood,x,4,23,2,2);t(wood,x,8,23,2,2)
  p(black,x,6,23,2,2);b(gold,x,6,24,2,2)
  p(black,x,6,27,2,2);t(c.main,x,6,28,2,2)
 }
}
function sail({p,b,t,c,strip}){
 // Raked side stays and a broad wooden centre mast behind the seats.
 for(const x of [2,11])b(black,x,4,18,3,2)
 b(wood,6,4,18,4,2)
 for(const x of [3,10])b(wood,x,4,21,3,2)
 b(wood,6,4,21,4,2)
 p(wood,2,4,24,12,2)
 p(gold,2,4,25,12,2)
 // A smiling pennant with two eyes, a tooth gap and a coloured headband.
 function row(y,list,brick=false){
  strip(list.flatMap(([c,n])=>Array(n).fill(c)),2,4,y,2,brick?'Brick':'Plate')
 }
 row(26,[[c.main,3],[white,2],[c.main,2],[white,2],[c.main,3]])
 row(27,[[c.main,3],[white,2],[c.main,2],[white,2],[c.main,3]])
 row(28,[[c.main,2],[white,3],[black,2],[white,3],[c.main,2]])
 row(29,[[c.main,2],[white,8],[c.main,2]])
 row(30,[[c.main,2],[white,1],[black,2],[white,2],[black,2],[white,1],[c.main,2]],true)
 row(33,[[c.main,2],[white,8],[c.main,2]])
 row(34,[[c.main,2],[white,8],[c.main,2]])
 row(35,[[c.main,2],[c.trim,8],[c.main,2]])
 row(36,[[c.main,3],[c.trim,6],[c.main,3]])
 p(wood,2,4,37,12,2)
 p(gold,2,4,38,12,2)
 for(const x of [2,10])t(wood,x,4,39,4,2)
 b(wood,7,4,40,2,2)
 p(c.main,7,4,43,3,2)
 p(c.main,7,4,44,4,2)
 p(c.main,7,4,45,5,2)
 p(c.main,7,4,46,4,2)
 t(gold,7,4,47,2,2);t(c.main,9,4,47,2,2)
}



// Animation adapter. Coordinates remain in stud / plate / stud units
// until this boundary. The renderer only needs to supply a phase and
// place any guest (feet at the origin) below one of the seat anchors.
function mount(work){
 const T=root.THREE,A=root.StreetArt
 const {parts,config,pivot,seats:spec,motion,stays}=work
 const group=new T.Group(),carrier=new T.Group()
 const point=v=>new T.Vector3(v.x-8,v.y*.4,v.z-8)
 const centre=point(pivot),ride=config.ride
 const slots=[],seats=[],ids=new WeakMap(),owned=[],pistons=[]
 const omit=new Set([...motion,...stays,...spec.flatMap(s=>s.parts)])
 function kit(target,list,from){
  if(!list.length)return
  const model=A.kit(list,true)
  if(from)model.position.copy(from).negate()
  target.add(model)
 }
 kit(group,parts.filter(p=>!omit.has(p)))
 group.add(carrier);carrier.position.copy(centre)
 if(ride===1)carrier.position.y+=.23
 kit(carrier,motion,centre)
 // Empty cabins and saddles should be clickable even through the opening.
 const hitBox=new T.BoxGeometry(1.6,2,1.5),hitMat=new T.MeshBasicMaterial()
 owned.push(hitBox,hitMat)
 for(const [i,s] of spec.entries()){
  const mount=new T.Group(),anchor=new T.Group(),at=point(s)
  slots.push(mount);seats.push(anchor)
  carrier.add(mount)
  mount.position.copy(at).sub(centre)
  if(ride===0)mount.position.z+=3.06
  kit(mount,s.parts,at)
  mount.add(anchor)
  const target=new T.Mesh(hitBox,hitMat)
  target.visible=false;target.position.y=1
  mount.add(target)
  ids.set(mount,i)
  anchor.rotation.y=s.yaw
 }
 // Game-only hubs take the place of static display couplings.
 if(ride===0){
  const geo=new T.CylinderGeometry(1,1,6,16)
  const mat=new T.MeshPhongMaterial({color:0xf3b638})
  const axle=new T.Mesh(geo,mat)
  axle.rotation.x=Math.PI/2;axle.position.z=-.5
  carrier.add(axle)
  const shaft=new T.CylinderGeometry(.37,.37,3.28,12)
  for(const slot of slots){
   const hinge=new T.Mesh(shaft,mat)
   hinge.rotation.x=Math.PI/2;hinge.position.set(0,-.95,-4.48)
   slot.add(hinge)
  }
  owned.push(geo,mat,shaft)
 }
 if(ride===1){
  const geo=new T.CylinderGeometry(.23,.23,1,12)
  const mat=new T.MeshPhongMaterial({color:0xe39f25})
  for(const slot of slots){
   const rod=new T.Mesh(geo,mat)
   slot.add(rod);pistons.push(rod)
  }
  owned.push(geo,mat)
 }
 if(ride===2){
  const geo=new T.CylinderGeometry(1.15,1.15,4.6,20)
  const mat=new T.MeshPhongMaterial({color:0xf3b638})
  const axle=new T.Mesh(geo,mat)
  axle.rotation.x=Math.PI/2;axle.position.set(0,.2,-1)
  carrier.add(axle)
  owned.push(geo,mat)
 }
 let gone=false
 function tick(angle){
  if(gone||!Number.isFinite(angle))return
  if(ride===1){
   carrier.rotation.y=angle
   slots.forEach((m,i)=>{
    const rise=.57*(1-Math.cos(2*angle+i*Math.PI))
    m.position.y=spec[i].y*.4-centre.y+rise
    pistons[i].position.y=-2.2-rise*.5
    pistons[i].scale.y=1.2+rise
   })
  }else{
   carrier.rotation.z=angle
   if(!ride)for(const m of slots)m.rotation.z=-angle
  }
 }
 function pick(raycaster){
  if(gone||!raycaster)return -1
  group.updateWorldMatrix(true,true)
  const ray=raycaster instanceof T.Ray?new T.Raycaster(raycaster.origin,raycaster.direction):raycaster
  const hit=ray.intersectObject(group,true)[0]
  for(let o=hit?.object;o&&o!==group;o=o.parent)if(ids.has(o))return ids.get(o)
  return -1
 }
 function dispose(){
  if(gone)return
  gone=true
  for(const anchor of seats)anchor.clear()
  A.dispose(group)
  for(const item of owned)item.dispose()
 }
 tick(0)
 return {group,seats,tick,pick,dispose}
}



function build(input){
 const config=normalize(input),k=workspace(config)
 const pivot=[ferris,merry,ship][config.ride](k)
 const parts=k.finish()
 const {motion,seats,stays}=k
 for(const group of [motion,stays,...seats.map(s=>s.parts)])group.sort((a,b)=>a.y-b.y)
 return {name:rides[config.ride]+' · '+k.c.name,story:stories[config.ride],config,parts,pivot,seats,motion,stays}
}
root.StreetParkRides={rides,colors,normalize,build,mount}
})(window)
