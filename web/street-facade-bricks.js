// Brick compiler for a recollected street corner. Coordinates are stud, stud,
// plate, with the shop on +Z and the rear left open like a doll's house.
;(function(root){
'use strict'
const black=0,blue=1,green=2,red=4,yellow=14,white=15,sand=19,orange=25,
 pink=29,wood=70,stone=71,slate=72,purple=85,gold=191,forest=288,wine=320,sky=322,sage=378
const colors=Object.freeze([white,sand,stone,slate,black,wood,red,orange,yellow,gold,blue,sky,green,wine,purple,pink,forest,sage])
const initial=Object.freeze({floors:2,columns:Object.freeze([3,3,3]),windows:Object.freeze(['rect','arch','rect']),
 door:'center',roof:'gable',wall:sand,trim:white,top:red,sign:'cafe',scene:'tree',awning:red})
const signs=['none','cafe','books','flower','photo','bakery']
const names=['窗边人家','街角咖啡馆','转角书店','小巷花房','老照相馆','晨光面包房']
const notes=[
 '黄昏时分，窗里亮起了灯。沿着门前的石板路，走回曾经熟悉的那个家。',
 '新煮好的咖啡放在窗边。走过门口时记得看一眼，老位子还为你留着。',
 '新书刚刚上架，店主给每一册都夹了一张画着这条小街的书签。',
 '橱窗里新开了一簇花。店主最喜欢把今天的第一束花送给过路的老朋友。',
 '相机摆好了，橱窗里还留着上一次合影的颜色。今天也来照一张吧。',
 '一炉甜点刚刚出炉。穿过条纹遮阳篷下的门，柜台上还留着一份热面包。'
]
function normalize(input={}){
 const v=input&&typeof input==='object'?input:{}
 const choice=(key,list)=>list.includes(v[key])?v[key]:initial[key]
 const level=(value,i)=>Array.isArray(value)?value[i]:value
 const number=n=>typeof n==='number'||typeof n==='string'&&n.trim()!==''?Number(n):NaN
 const color=key=>colors.includes(number(v[key]))?number(v[key]):initial[key]
 const integer=(n,lo,hi,d)=>Number.isFinite(number(n))?Math.min(hi,Math.max(lo,Math.round(number(n)))):d
 return {floors:integer(v.floors,1,3,initial.floors),
  columns:initial.columns.map((n,i)=>integer(level(v.columns,i),2,4,n)),
  windows:initial.windows.map((n,i)=>['rect','arch'].includes(level(v.windows,i))?level(v.windows,i):n),
  door:choice('door',['left','center','right']),roof:choice('roof',['flat','gable','attic']),
  wall:color('wall'),trim:color('trim'),top:color('top'),sign:choice('sign',signs),
  scene:choice('scene',['none','tree','bench','mail']),awning:color('awning')}
}

// Stable palette filter derived from data/colors/evidence.csv. No inventory
// lookup is needed to rebuild a photograph. Omit 1×1 pieces and shapes
// recorded in fewer than 50 sets of the selected colour.
const uncommon={
 2:[3007,3008,6636,26603,41539],
 4:[41539],
 14:[3036,3958],
 25:[2456,3007,3031,3032,3034,3035,3036,3460,3958,4162,26603],
 29:[2456,3002,3007,3031,3034,3035,3036,3460,3622,3623,3666,3958,4162,6636,26603,41539,63864,87079],
 85:[2431,2456,3002,3008,3009,3031,3032,3034,3035,3622,3795,3958,4162,6636,26603,41539,63864,3070,3068],
 191:[2456,3009,3031,3032,3034,3035,3036,3622,3958,4162,26603,41539,63864],
 288:[2456,3003,3009,3032,3034,3035,3036,3460,3622,3795,3958,6636,41539,87079],
 320:[2456,3002,3007,3008,3031,3032,3034,3035,3036,3622,3958,26603,41539],
 322:[2456,3035,3036,3622,3958,4162,26603,41539],
 378:[2456,3001,3002,3003,3008,3009,3031,3032,3034,3036,3460,3622,3795,3958,6636,41539,63864,87079,3068]
}

function workspace(config){
 const B=root.B
 const palette={footprint:B.footprint,types:B.types,check:B.check,ids:(id,c)=>{
  const shape=B.types[id]
  return shape.w*shape.l<2||uncommon[c]?.includes(parseInt(id,10))?[]:B.ids(id,c)
 }}
 const k=root.brickwork(palette,slate)
 const {brick:b,plate:p,tile:t}=k
 const band=(values,x,z,y,d=2,kind='Plate',flip=false)=>k.strip(values,x,z,y,d,kind,flip)
 return {b,p,t,band,finish:k.finish,c:config}
}
// The ground storey has N shop windows plus one working doorway. Each
// aperture is specified as [left edge, width]. Right-hand plans reflect
// the openings only, keeping all dimensions and colour choices independent.
function layout(c,j){
 const n=c.columns[j],arch=c.windows[j]==='arch'
 if(j>0){
  const above={2:[[2,4],[10,4]],3:[[2,2],[7,2],[12,2]],4:[[1,2],[5,2],[9,2],[13,2]]}
  return {arch,windows:above[n]}
 }
 const base={2:[[1,4],[6,4],[11,4]],3:[[1,3],[5,3],[9,2],[12,3]],4:[[1,2],[4,2],[7,2],[10,2],[13,2]]}
 if(c.door==='center'&&n===3)base[3]=[[1,4],[6,3],[10,2],[13,2]]
 const a=base[n],door=a.splice(c.door==='center'?Math.floor(n/2):0,1)[0]
 if(door[1]===4){door[0]++;door[1]=2}
 if(c.door==='right'){
  for(const slot of [door,...a])slot[0]=16-slot[0]-slot[1]
  a.reverse()
 }
 return {windows:a,door,arch}
}
function street({p,t}){
 p(sand,0,0,1,16,8)
 p(stone,0,8,1,16,4)
 p(stone,0,12,1,16)
 t(stone,0,13,1,16,2)
 t(slate,0,15,1,16)
}
function floorPlate({p,c},cut){
 const edge=uncommon[c.wall]?.includes(3034)?white:c.wall
 for(const z of [1,8]){
  p(white,0,z,cut,16)
  p(z===8?edge:white,0,z===8?7:1,cut+1,16,2)
 }
 for(let x=0;x<16;x+=2)p(edge,x,1,cut+2,2,8)
}




function walls(k,h,j){
 const {p,b,t,c:{wall,trim}}=k
 for(const x of [0,15]){
  // The side walls are deliberately one stud thick. With four shop windows
  // the outermost door can be as close as one stud to the boundary.
  b(wall,x,1,h,1,6)
  p(white,x,1,h+3,1,8)
  for(const y of [h+4,h+8]){
   b(wall,x,1,y,1,2)
   b(j?sky:black,x,3,y,1,2)
   b(wall,x,5,y,1,2)
  }
  p(trim,x,1,h+7,1,6)
  p(white,x,5,h+11,1,2)
  b(wall,x,3,h+12,1,4)
  p(white,x,3,h+15,1,6)
  p(white,x,3,h+16,1,4)
  t(white,x,3,h+17,1,4)
  // The stepped opening is a fully supported lintel across the cutaway.
  for(let w=2;w<=6;w++)p(white,x?16-w:0,1,h+9+w,w,w===2?4:2)
 }
 p(white,0,1,h+16,4,2);p(white,4,1,h+16,8,2);p(white,12,1,h+16,4,2)
 for(const [x,w] of [[0,6],[6,4],[10,6]])p(j?wall:white,x,7,h+16,w,2)
 // Four pairs of two studs per beam. The smooth tiles leave exactly
 // sixteen working pins and no piece crosses a lift plane.
 for(const z of [1,8]){
  p(white,0,z,h+17,2);p(white,6,z,h+17,4);p(white,14,z,h+17,2)
  t(white,2,z,h+17,4);t(white,10,z,h+17,4)
  t(white,0,z===1?2:7,h+17,16)
 }
}

// Solid miniature objects, visible from outside without occupying the aisle.
function windowGoods({b,p,t,c},x,w,y,index){
 const right=x+w-2
 const offset=w===3?index%2:0
 const u=x+offset
 const shelf=(color,level=0)=>p(color,x,9,y+level,w,2)
 const pair=(shade,level)=>t(shade,u,9,y+level,2,2)
 switch(c.sign){
  case 'bakery':
   shelf(wood)
   if(index%2===0){
    p(gold,u,9,y+1,2,2);pair(sand,2)
    if(w===4){p(orange,right,9,y+1,2,2);p(gold,right,9,y+2,2,2);t(sand,right,9,y+3,2,2)}
   }else{
    p(white,u,9,y+1,2,2);p(pink,u,9,y+2,2,2);p(white,u,9,y+3,2,2);pair(red,4)
    if(w===4){p(sand,right,9,y+1,2,2);t(gold,right,9,y+2,2,2)}
   }
   break
  case 'flower':
   shelf(wood);shelf(wood,1);shelf(green,2)
   pair(index%2?pink:red,3)
   if(w===4){p(green,right,9,y+3,2,2);t(index%2?white:yellow,right,9,y+4,2,2)}
   break
  case 'cafe':
   shelf(white);b(index%2?sand:white,u,9,y+1,2,2);pair(wood,4)
   if(w===4){p(gold,right,9,y+1,2,2);t(sand,right,9,y+2,2,2)}
   break
  case 'books':
   shelf(wood)
   for(let n=0;n<w;n++)b([wine,blue,gold,green][(n+index)%4],x+n,9,y+1,1,2)
   t(wood,x,9,y+4,w,2)
   break
  case 'photo':
   shelf(black)
   for(let n=0;n<w;n++)b(n===Math.floor(w/2)?sky:black,x+n,9,y+1,1,2)
   shelf(slate,4)
   pair(white,5)
   break
 }
}
function shop(k,h,{windows,door:[a,width],arch}){
 const {b,p,t,band,c}=k
 const retail=c.sign!=='none'
 const frame=c.trim,glass=frame===black||frame===slate?sky:black
 const d=a+width
 t(white,a,7,h,width,2)
 const wings=[[0,a],[d,16-d]]
 for(const [x,w] of wings){
  b(retail?frame:c.wall,x,7,h,w,2)
  p(frame,x,7,h+7,w,2)
 }
 const lower=Array(16).fill(frame),upper=Array(16).fill(frame)
 const crown=Array(16).fill(frame)
 for(const [i,[x,w]] of windows.entries()){
  for(let j=0;j<w;j++){
   lower[x+j]=glass
   const corner=arch&&(j===0||j===w-1)
   upper[x+j]=corner&&w>2?frame:retail&&w>=3&&j===1?gold:glass
   crown[x+j]=arch?(corner&&w>2?frame:white):glass
  }
  // Build a projecting sill using strips running back into the wall.
  for(let j=x;j<x+w;j++)p(wood,j,7,h+3,1,3)
  windowGoods(k,x,w,h+4,i)
 }
 for(let x=1;x<15;x++){
  if(x>=a&&x<d||windows.some(([u,w])=>x>=u&&x<u+w))continue
  p(frame,x,7,h+3,1,2)
 }
 for(const [x,w] of wings){
  band(lower.slice(x,x+w),x,7,h+4,2,'Brick')
  band(lower.slice(x,x+w),x,7,h+8)
  band(upper.slice(x,x+w),x,7,h+9)
  if(!arch)band(crown.slice(x,x+w),x,7,h+10)
  else if(w>1){const q=x?x+1:x;band(crown.slice(q,q+w-1),q,7,h+10)}
 }
 // The door is open all the way through. An arched shop also has two
 // projecting shoulder stones under the lintel.
 if(arch){
  for(const x of [a-1,d-1])p(white,x,7,h+10,2,2)
 }
 p(white,0,7,h+11,16,2)
 if(c.sign==='bakery'||c.sign==='flower')awning(k,h)
 else if(retail)marquee(k,h)
 else{
  p(c.wall,0,7,h+12,16,2)
  p(c.wall,0,7,h+13,16,2)
  p(c.wall,0,7,h+14,16,2)
  p(white,1,7,h+15,14,2)
 }
 scene(k,doorPlan(a,d))
}
function doorPlan(a,d){
 return {left:a>=5,right:d<=11}
}
function awning({p,t,c},h){
 // Each stripe is bonded to the lintel and steps back at the top lip.
 for(let x=0;x<16;x+=2){
  p(wood,x,7,h+12,2,3)
  p(white,x,7,h+13,2,4)
 }
 p(white,0,7,h+14,16);p(white,1,7,h+15,14,2)
 const contrast=c.awning===white?c.trim===white?sand:c.trim:white
 const step=c.awning===pink||contrast===pink||c.sign==='flower'?2:1
 for(let x=0;x<16;x+=step){
  const col=(x/step)%2?contrast:c.awning
  p(col,x,8,h+14,step,4)
  p(col,x,9,h+15,step,4)
  p(col,x,9,h+16,step,3)
  t(col,x,9,h+17,step,2)
 }
}


// A dark pane set between two shutters. The arched head has raised spring
// blocks at each side, a narrower pane and a projecting stone at the crown.
function facade(k,h,j,{windows,arch}){
 const {b,p,t,band,c:{wall,trim,awning,sign}}=k
 const glass=trim===black||trim===slate?sky:black
 p(wall,0,7,h,16,2)
 const panels=Array(16).fill(wall)
 const head=Array(16).fill(wall)
 const bases=Array(16).fill(wall)
 for(const [i,[x,w]] of windows.entries()){
  for(const u of [x-1,x+w])panels[u]=trim
  for(let u=x;u<x+w;u++){
   const sash=sign==='books'&&w===4&&u===x+(i===0?1:2)
   panels[u]=sash?white:glass
   head[u]=sash||arch&&w>2&&(u===x||u===x+w-1)?white:glass
   bases[u]=null
   p(white,u,7,h+1,1,3)
  }
  if(sign==='books'||sign==='photo'){
   p(white,x,9,h+2,w,2);t(white,x,9,h+3,w,2)
  }else{
   p(wood,x,9,h+2,w,2)
   p(green,x,9,h+3,w,2)
   const flowers=sign==='flower'?[pink,red,yellow][i%3]:j===2?gold:awning===white?red:awning
   for(let u=x;u<x+w;u+=2)t(flowers,u,9,h+4,2,2)
  }
 }
 for(let x=0;x<16;){
  if(bases[x]===null){x++;continue}
  let stop=x+1
  while(stop<16&&bases[stop]!==null)stop++
  p(wall,x,7,h+1,stop-x,2)
  x=stop
 }
 p(wall,0,7,h+2,16,2)
 for(const [x,w] of [[1,4],[5,6],[11,4]])p(wall,x,7,h+3,w,2)
 band(panels,0,7,h+4,2,'Brick')
 const mullions=panels.slice()
 for(const [x,w] of windows)mullions.fill(white,x,x+w)
 band(mullions,0,7,h+7)
 band(panels,0,7,h+8,2,'Brick')
 if(arch){
  const shoulders=Array(16).fill(false)
  for(const [x,w] of windows){
   shoulders[x-1]=shoulders[x+w]=true
   head[x-1]=head[x+w]=white
  }
  for(let u=0;u<16;u++)if(shoulders[u])p(white,u,7,h+11,1,3)
  else p(head[u],u,7,h+11,1,2)
  band(head,0,7,h+12)
  for(let u=0;u<16;u++){
   const center=windows.some(([x,w])=>u>=x+(w-2)/2&&u<x+(w+2)/2)
   if(center)p(white,u,7,h+13,1,3)
   else p(wall,u,7,h+13,1,2)
  }
 }else{
  band(panels,0,7,h+11)
  for(let u=0;u<16;u++){
   const frame=windows.some(([x,w])=>u>=x&&u<x+w)
   if(frame)p(white,u,7,h+12,1,3)
   else p(wall,u,7,h+12,1,2)
  }
  p(wall,0,7,h+13,16,2)
 }
 p(wall,0,7,h+14,16,2)
 for(const [x,w] of [[1,4],[5,6],[11,4]])p(wall,x,7,h+15,w,2)
}


function rooftop(k,y){
 const {p,c:{roof,top}}=k
 // Tie all eight joists together at the centre line before changing profile.
 p(white,0,1,y,4,8);p(white,4,1,y,8,8);p(white,12,1,y,4,8)
 if(roof==='flat')return terrace(k,y)
 for(let x=0;x<16;x+=2)p(slate,x,0,y+1,2,10)
 p(top,0,0,y+2,16,10)
 if(roof==='gable')pitch(k,y)
 else attic(k,y)
}
function pitch({b,p,t,c:{top,wall}},y){
 for(const n of [3,4])p(top,0,1,y+n,16,8)
 for(const n of [5,6])p(top,0,2,y+n,16,6)
 p(top,0,3,y+7,16,4)
 // Two stacks, each bonded across the courses on both sloping faces.
 for(const x of [1,13]){
  b(wall,x,3,y+8,2,4)
  p(white,x,3,y+11,2,4)
  p(wine,x,4,y+12,2,2);t(wood,x,4,y+13,2,2)
 }
 for(const [x,w] of [[0,1],[3,10],[15,1]]){
  p(top,x,3,y+8,w,4);p(top,x,4,y+9,w,2)
  t(top,x,4,y+10,w,2)
 }
}
function terrace({b,p,t,c:{top,wall,trim}},y){
 p(top,0,1,y+1,16,8)
 for(const z of [1,7]){
  b(top,0,z,y+2,16,2)
  p(top,0,z,y+5,16,2)
  t(top,0,z,y+6,16,2)
 }
 for(const x of [0,14]){
  b(top,x,3,y+2,2,4);p(top,x,3,y+5,2,4)
  t(top,x,3,y+6,2,4)
 }
 p(trim,5,3,y+2,6,4)
 b(wall,5,3,y+3,6,4)
 p(white,5,3,y+6,6,4)
 for(const x of [5,8])t(sky,x,3,y+7,3,4)
}
function attic({b,p,t,band,c:{top}},y){
 const pane=top===black?sky:black
 for(const z of [1,7])b(top,0,z,y+3,16,2)
 for(const x of [0,14])b(top,x,3,y+3,2,4)
 b(white,2,3,y+3,12,4)
 p(white,0,1,y+6,4,8);p(white,4,1,y+6,8,8);p(white,12,1,y+6,4,8)
 b(top,0,2,y+7,16,4);b(top,0,6,y+7,16)
 b(top,0,7,y+7,2,2);b(top,14,7,y+7,2,2);b(top,6,7,y+7,4,2)
 for(const x of [2,10]){
  band([white,pane,pane,white],x,7,y+7,2,'Brick')
  p(white,x,5,y+10,4,4)
  band([white,pane,pane,white],x,7,y+11,2,'Brick')
  p(white,x,7,y+14,4,2)
  p(top,x,7,y+15,4,2)
  p(top,x+1,7,y+16,2,2);t(top,x+1,7,y+17,2,2)
 }
 for(const [x,w] of [[0,2],[6,4],[14,2]])p(top,x,5,y+10,w,4)
 p(top,0,2,y+10,16,3)
 b(top,0,3,y+11,16,4);p(top,0,3,y+14,16,4)
 p(top,0,4,y+15,16,2);b(top,0,4,y+16,16,2)
 t(top,0,4,y+19,16,2)
}


function scene(k,{left,right}){
 const {p,b,t,c}=k
 const used=new Set()
 function reserve(x,w){
  for(let n=x;n<x+w;n++)used.add(n)
 }
 function pot(x,tall){
  reserve(x,2)
  p(wood,x,11,2,2,2)
  p(wood,x,11,3,2,2)
  p(sand,x,11,4,2,2)
  if(tall){
   if(c.sign!=='bakery'){
    b(wood,x,11,5,2,2)
    const a=x>8?x-1:x
    p(green,a,11,8,3,2);p(green,x>8?a-1:a,11,9,4,2)
    b(forest,x>8?a-1:a,11,10,4,2)
    p(green,a,11,13,3,2);t(c.sign==='flower'?pink:green,x,11,14,2,2)
    return
   }
   p(green,x,11,5,2,2)
   const a=x>8?x-1:x
   p(green,a,11,6,3,2);p(green,a,11,7,3,2)
   p(white,a,11,8,3,2)
   t(white,x,11,9,2,2)
  }else{
   p(green,x,11,5,2,2)
   p(green,x===0?0:x-1,11,6,3,2)
   t(x===0?pink:red,x,11,7,2,2)
  }
 }
 if(c.scene==='tree'){
  if(left)pot(0,!right)
  if(right){
   pot(14,true)
   reserve(11,2);b(wood,11,11,2,2,2)
   p(green,11,11,5,2,2);t(red,11,11,6,2,2)
  }
 }else if(c.scene==='mail'){
  const x=left?1:13
  reserve(x,2)
  p(slate,x,11,2,2,2);b(black,x,11,3,2,2)
  p(red,x,11,6,2,2);b(red,x,11,7,2,2)
  p(black,x,11,10,2,2);p(white,x,11,11,2,2)
  p(red,x===1?0:13,11,12,3,2);t(red,x,11,13,2,2)
  if(left&&right)pot(14,false)
 }else if(c.scene==='bench'){
  const x=left?0:11
  reserve(x,5)
  for(const u of [x,x+3])p(black,u,11,2,2,2)
  p(wood,x,11,3,5,2);p(wood,x,11,4,5);t(sand,x,12,4,5)
  p(wood,x,11,5,5);t(wood,x,11,6,5)
  if(left&&right)pot(14,false)
 }
 t(stone,0,9,2,16,2)
 for(let x=0;x<16;){
  if(used.has(x)){x++;continue}
  let end=x+1
  while(end<16&&!used.has(end))end++
  t(stone,x,11,2,end-x,2)
  x=end
 }
}
function stool({p,b,t},x,z,h,color){
 b(wood,x,z,h,2,2);p(white,x,z,h+3,2,2);t(color,x,z,h+4,2,2)
}
function counter({p,b},x,z,h){
 b(wood,x,z,h,4,2);p(sand,x,z,h+3,4,2)
 p(white,x,z,h+4,4,2)
}
function books({b,p,t},x,z,h){
 for(let j=0;j<2;j++){
  p(wood,x,z,h+4*j,4,2)
  for(let n=0;n<4;n++)b([wine,blue,gold,green][(n+j)%4],x+n,z,h+1+4*j,1,2)
 }
 t(wood,x,z,h+8,4,2)
}
function plant({b,p,t},x,z,h){
 b(wood,x+1,z,h,2,2);p(sand,x+1,z,h+3,2,2)
 p(green,x,z,h+4,4,2);p(green,x,z,h+5,4,2)
 t(pink,x,z,h+6,2,2);b(green,x+2,z,h+6,2,2);t(red,x+2,z,h+9,2,2)
}
// Rear elevations have their own colour, shadow and furniture. Both
// arrangements keep the selected door line clear across the entire room.
function furnish(k,h,j,{door}){
 const {p,b,t,band,c:{trim,awning,sign}}=k
 if(j===1){
  p(wood,2,1,h,4,6)
  b(awning,2,1,h+1,4,4);p(awning,2,1,h+4,4,4)
  t(white,2,4,h+5,4)
  b(white,2,5,h+1,4,2);t(white,2,5,h+4,4,2)
  b(wood,6,4,h,2,2);p(white,6,4,h+3,2,2)
  b(gold,6,4,h+4,2,2);t(sand,6,4,h+7,2,2)
  counter(k,10,4,h)
  t(sky,10,4,h+5,2,2)
  b(trim,12,4,h+5,2,2);t(gold,12,4,h+8,2,2)
  stool(k,11,1,h,trim)
  return
 }
 if(j===2){
  books(k,2,4,h)
  stool(k,3,1,h,trim)
  // A tiny sunset canvas with a footrest and pots of paint.
  b(wood,11,4,h,2,2);p(wood,10,4,h+3,4,2)
  p(green,10,4,h+4,4,2);p(forest,10,4,h+5,4,2)
  b(sky,10,4,h+6,2,2);b(gold,12,4,h+6,2,2)
  p(sky,10,4,h+9,4,2);t(wood,10,4,h+10,4,2)
  p(wood,10,1,h,4,2);b(red,10,1,h+1,2,2);b(blue,12,1,h+1,2,2)
  t(white,10,1,h+4,4,2)
  return
 }
 const a=door[0]<6?6:2,r=door[0]>8?6:10
 counter(k,a,2,h)
 if(sign==='books'){
  t(white,a,2,h+5,2,2)
  p(blue,a+2,2,h+5,2,2);t(red,a+2,2,h+6,2,2)
  books(k,r,4,h);stool(k,r+1,1,h,trim)
 }else if(sign==='bakery'){
  p(pink,a,2,h+5,2,2);p(white,a,2,h+6,2,2);t(red,a,2,h+7,2,2)
  p(gold,a+2,2,h+5,2,2);t(sand,a+2,2,h+6,2,2)
  b(white,r,3,h,4,2);p(slate,r,3,h+3,4,2)
  band([black,orange,gold,black],r,3,h+4,2,'Brick')
  p(slate,r,3,h+7,4,2);p(white,r,3,h+8,4,2)
  t(gold,r,3,h+9,2,2);t(sand,r+2,3,h+9,2,2)
 }else if(sign==='flower'){
  p(green,a,2,h+5,2,2);t(pink,a,2,h+6,2,2)
  b(sky,a+2,2,h+5,2,2);t(yellow,a+2,2,h+8,2,2)
  plant(k,r,4,h)
  p(wood,r+1,1,h,2,2);b(green,r+1,1,h+1,2,2);t(white,r+1,1,h+4,2,2)
 }else if(sign==='photo'){
  t(black,a,2,h+5,2,2);t(white,a+2,2,h+5,2,2)
  b(black,r+1,4,h,2,2);p(slate,r,4,h+3,4,2)
  band([black,sky,sky,black],r,4,h+4,2,'Brick')
  p(black,r,4,h+7,4,2);t(white,r,4,h+8,2,2)
  stool(k,r+1,1,h,awning)
 }else{
  b(white,a,2,h+5,2,2);t(wood,a,2,h+8,2,2);t(sand,a+2,2,h+5,2,2)
  if(sign==='none')plant(k,r,4,h)
  else{
   counter(k,r,4,h)
   b(black,r,4,h+5,2,2);b(slate,r+2,4,h+5,2,2)
   p(slate,r,4,h+8,4,2);t(white,r+2,4,h+9,2,2)
  }
  stool(k,r+1,1,h,trim)
 }
}


// A short cantilever and a relief sign. The open book, coffee cup and
// camera are courses of bricks that survive a plain parts-list export.
function marquee({p,t,band,c},h){
 const bar=c.sign==='books'?c.trim:c.awning
 const page=bar===white?sand:white
 const binding=c.awning===page?wine:c.awning
 const rows={
  books:[[bar,bar,page,binding,binding,page,bar,bar],
   [page,page,page,binding,binding,page,page,page],
   [page,page,page,bar,bar,page,page,page]],
  photo:[[black,black,black,sky,sky,black,black,black],
   [black,black,sky,white,white,sky,black,black],
   [black,black,black,sky,sky,black,white,white]],
  cafe:[[bar,bar,page,page,page,page,bar,bar],
   [bar,page,page,page,page,page,page,page],
   [bar,page,wood,wood,wood,page,bar,page]]
 }[c.sign]
 for(let x=0;x<16;x+=2)p(bar,x,7,h+12,2,3)
 p(bar,0,9,h+13,16,2)
 for(let j=0;j<3;j++){
  const bg=[bar,bar,bar,bar]
  band([...bg,...rows[j],...bg],0,9,h+14+j)
 }
 t(bar,0,9,h+17,16,2)
 p(bar,0,7,h+13,16,2);p(bar,0,7,h+14,16,2);p(bar,1,7,h+15,14,2)
}



function build(input){
 const config=normalize(input)
 const k=workspace(config)
 const index=signs.indexOf(config.sign)
 street(k)
 const cuts=[0]
 for(let j=0;j<config.floors;j++){
  const h=2+21*j
  if(j)floorPlate(k,h-3)
  const plan=layout(config,j)
  walls(k,h,j)
  if(j)facade(k,h,j,plan)
  else shop(k,h,plan)
  furnish(k,h,j,plan)
  cuts.push(h+18)
 }
 const y=cuts[cuts.length-1]
 floorPlate(k,y)
 rooftop(k,y+3)
 const parts=k.finish()
 const ranges=cuts.map((v,i)=>parts.filter(p=>p.y>=v&&(i+1===cuts.length||p.y<cuts[i+1])))
 return {config,name:names[index],story:notes[index],parts,ranges}
}
root.StreetFacadeBricks={colors,initial,normalize,build}
})(window)

