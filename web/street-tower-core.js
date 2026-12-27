// Shared floor compiler. The LAN host accepts a recipe, never a submitted
// parts list, price, contribution record or client-side structural report.
;(function(root){
'use strict'
const goal=8,width=8,height=5,level=12
const facades=['长窗','格窗','凸窗','灯廊']
const schemes=[
 ['海港',1,15,322,14],['樱桃',320,19,29,15],['雨林',288,15,378,14],
 ['月光',85,15,212,191],['夕照',484,19,25,15],['薄荷',322,15,2,14],
 ['玛瑙',72,19,1,4],['春芽',2,15,27,25]
]
const art=[
 ['一盏灯','00111100','00133100','00133100','00133100','01111110','下一层，给旅人一片星空。'],
 ['北极星','00033000','00333300','13333331','00333300','03000030','让夜空下的小船出发吧。'],
 ['风帆','00010000','00113000','01113300','33333333','02222220','下一站，去看看花。'],
 ['花铺','00300300','03133130','00333300','02200220','00022000','画一扇通往山里的门。'],
 ['山居','00010000','00131000','01333130','01313110','01313110','山顶收到谁的来信？'],
 ['来信','11111111','13000031','10300301','10033001','11111111','请在回信里画一颗心。'],
 ['暖心','03300330','33333333','33333333','03333330','00033000','画一位猫邻居吧。'],
 ['猫耳','03000030','03333330','31033013','33311333','03333330','给夜归的猫留一盏灯吧。']
]
const titles=['朝露','云帆','落星','潮音','风铃','花火','青屿','雪光','暖灯','麦田','白鹭','新芽']
const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o)
const need=(yes,msg,code='TOWER_INPUT',status=400)=>{if(!yes)throw Object.assign(Error(msg),{code,status})}
const own=(o,keys)=>need(object(o)&&Object.keys(o).every(k=>keys.includes(k)),'高塔请求含有无法识别的字段。')
const idValid=n=>Number.isSafeInteger(n)&&n>0
const label=n=>titles[(n-1)%titles.length]+'塔 · '+String(n).padStart(2,'0')
const empty=()=>({schema:1,towers:[{id:1,floors:[]}]})
function words(s,max,required=false){
 need(typeof s==='string'&&s.length<=max*2,'请检查楼层名字与留言长度。')
 const value=s.normalize('NFC').trim()
 need((!required||value.length)&&Array.from(value).length<=max,'请给这一层起个简短的名字。')
 need(!/[\x00-\x1f\x7f-\x9f<>\u200b\u202a-\u202e\u2066-\u2069\ufeff]/.test(value)&&
  !/(?:https?:|file:|blob:|data:|javascript:|(?:street|token|session)=|[a-f0-9]{32})/i.test(value),
  '公开文字请勿包含链接、凭据或特殊控制符。')
 return value
}
function preset(i=0,scheme=i,window=i%facades.length){
 const p=art[i%art.length]
 return {name:p[0],pattern:p.slice(1,6).join(''),note:p[6],window,colors:schemes[scheme%schemes.length].slice(1)}
}
// The first suggestion changes with the tower. If a player picked one of
// the ready-made prompts, a fitting starting point awaits the next player.
function suggest(tower){
 const n=tower.floors.length,prior=tower.floors.at(-1)?.design
 const seed=[0,2,1,2,0,3,4,1,0,3,7,5][(tower.id-1)%titles.length]
 const request=art.findIndex(a=>a[6]===prior?.note)
 let motif=request<0?n+seed:request+1
 if(prior&&request<0&&preset(motif).pattern===prior.pattern)motif++
 return preset(motif,(n+tower.id-1)%schemes.length,(n+seed)%facades.length)
}
function create(B){
 function validate(o){
  own(o,['name','note','window','colors','pattern'])
  const {window,colors,pattern}=o
  need(Number.isInteger(window)&&window>=0&&window<facades.length,'请选择一种窗型。')
  need(Array.isArray(colors)&&colors.length===4&&colors.every(c=>B.swatches.includes(c)),'请检查楼层的四种颜色。')
  need(typeof pattern==='string'&&/^[0-3]{40}$/.test(pattern),'图案需要 8 × 5 个色格。')
  return {name:words(o.name,12,true),pattern,note:words(o.note,36),window,colors:colors.slice()}
 }
 const shapes=new Map(),solutions=new Map()
 for(const [id,t] of Object.entries(B.types))for(const color of B.swatches){
  if(!B.ids(id,color).length||id==='91405')continue
  for(const r of t.l===t.w?[0]:[0,1]){
   const [w,d]=B.footprint({id,r})
   const k=[t.family,color,w,d].join()
   if(!shapes.has(k))shapes.set(k,{id,r})
  }
 }
 function split(family,color,w,d){
  const k=[family,color,w,d].join()
  if(solutions.has(k))return solutions.get(k)
  const single=shapes.get(k)
  let best=single?[{...single,x:0,z:0}]:null
  if(!best)for(const zCut of [false,true]){
   const n=zCut?d:w
   for(let cut=Math.ceil(n/2);cut<n;cut++){
    const a=split(family,color,zCut?w:cut,zCut?cut:d),b=split(family,color,zCut?w:n-cut,zCut?n-cut:d)
    if(best&&a.length+b.length>=best.length)continue
    best=[...a,...b.map(p=>({...p,x:p.x+(zCut?0:cut),z:p.z+(zCut?cut:0)}))]
   }
  }
  need(best,'没有找到这种可拼配色。')
  solutions.set(k,best);return best
 }
 function tools(base){
  const parts=[]
  const place=family=>(color,x,z,y,w,d)=>{
   for(const item of split(family,color,w,d))parts.push({id:item.id,color,x:x+item.x,y:base+y,z:z+item.z,r:item.r})
  }
  return {parts,b:place('Brick'),p:place('Plate'),t:place('Tile')}
 }
 // Eight by five user pixels become a 2-stud-deep load-bearing 8 × 10
 // plate panel. A two-dimensional guillotine partition chooses whole
 // bricks across colour runs before splitting into available plates.
 function mural(k,design){
  const grid=Array.from({length:10},(_,y)=>Array.from({length:8},(_,x)=>
    design.colors[+design.pattern[(4-(y>>1))*8+x]]))
  const memo=new Map()
  function find(x,y,w,h){
   const id=x+y*10+w*100+h*1000
   if(memo.has(id))return memo.get(id)
   const c=grid[y][x]
   let best=null
   if(h===1||h===3){
    let flat=true
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(grid[j][i]!==c)flat=false
    if(flat&&shapes.has([h===3?'Brick':'Plate',c,w,2].join())){
     best={cost:100+(w===1?9:0),x,y,w,h,c}
    }
   }
   if(!best){
    const choose=(a,b)=>{
     const cost=a.cost+b.cost
     if(!best||cost<best.cost)best={cost,a,b}
    }
    for(let i=1;i<w;i++)choose(find(x,y,i,h),find(x+i,y,w-i,h))
    for(let j=1;j<h;j++)choose(find(x,y,w,j),find(x,y+j,w,h-j))
   }
   need(best,'找不到可用的拼图积木。')
   memo.set(id,best);return best
  }
  function place(v){
   if(v.a){place(v.a);place(v.b)}
   else (v.h===3?k.b:k.p)(v.c,v.x+4,10,1+v.y,v.w,2)
  }
  place(find(0,0,8,10))
 }
 // Every floor is built on the same 104-stud footprint. The ceiling
 // runs perpendicular to the floor and spans the hollow central well.
 function slab({p},ceiling=false){
  if(ceiling){
   for(let x=2;x<14;x+=2)p(19,x,3,11,2,3)
   for(const x of [2,12]){
    p(19,x,6,11,2,3);p(19,x,9,11,2,2)
   }
   for(let x=4;x<=10;x+=2)p(19,x,6,11,2,6)
  }else{
   p(15,2,3,0,8,4);p(15,10,3,0,4,4)
   for(const x of [2,12])p(15,x,7,0,2,4)
   for(const x of [4,8])p(15,x,7,0,4,4)
   p(15,4,11,0,8,1)
  }
 }
 function ring({b,p},design){
  const {colors:[wall,rim,glass,light],window}=design
  for(let row=0;row<3;row++){
   const y=1+row*3
   const post=window===3&&row===1?light:window===0?rim:wall
   for(const x of [2,12]){
    b(post,x,3,y,2,2)
    if(window===1){
     b(wall,x,9,y,2,1)
     b(row===0?rim:glass,x,10,y,2,1)
    }else b(post,x,9,y,2,2)
   }
   for(const x of [2,12]){
    if(window===2){
     const u=x===2?1:13
     b(row===0?rim:glass,u,5,y,2,4)
     b(wall,x===2?3:12,5,y,1,4)
    }else if(window===1){
     for(let j=0;j<4;j++)b((row+j)%2?rim:glass,x,5+j,y,2,1)
    }else if(window===3){
     for(let j=0;j<4;j++)b(j===1||j===2?row===1?light:glass:wall,x,5+j,y,2,1)
    }else b(row===0?wall:glass,x,5,y,2,4)
   }
   // Rear window and a tie directly behind the public mosaic.
   if(row===0)b(wall,4,3,y,8,2)
   else{
    b(rim,4,3,y,1,2);b(rim,11,3,y,1,2)
    b(glass,5,3,y,2,2);b(glass,9,3,y,2,2);b(window===3?light:rim,7,3,y,2,2)
   }
   b(wall,4,9,y,8,1)
  }
  p(rim,2,3,10,6,2);p(rim,8,3,10,6,2)
  for(const x of [2,12]){
   p(rim,x,5,10,2,4);p(rim,x,10,10,2,1)
  }
  p(rim,2,9,10,6,1);p(rim,8,9,10,6,1)
 }
 function lobby(){
  const k=tools(0),{b,p,t}=k
  k.parts.push({id:'91405',color:378,x:0,y:0,z:0,r:0})
  t(71,0,13,1,16,2);t(19,0,15,1,16,1)
  ring(k,{window:3,colors:[72,19,322,191]})
  for(let n=0;n<3;n++){
   const y=n*3+1
   for(const x of [4,10])b(n?19:70,x,10,y,2,2)
   b(n===2?191:1,6,10,y,4,1)
   for(const x of [6,8])b(n===0?70:n===1?322:191,x,11,y,2,1)
  }
  p(320,4,10,10,8,2)
  for(const x of [4,8])t(15,x,12,1,4,1)
  for(const x of [0,14]){
   b(70,x,10,1,2,2);p(19,x,10,4,2,2)
   b(288,x,10,5,2,2);b(2,x,10,8,2,2);t(27,x,10,11,2,2)
  }
  slab(k,true)
  return k.parts
 }
 function floor(design,index){
  const k=tools(level*index)
  slab(k);ring(k,design);mural(k,design);slab(k,true)
  return k.parts
 }
 function crown(rows){
  const k=tools((rows.length+1)*level),{b,p,t}=k
  const done=rows.length===goal
  slab(k)
  for(const x of [2,12])t(72,x,6,1,2,2)
  t(19,7,10,1,1,2)
  // One glazed roof lantern per contribution. The eighth lights the crown.
  for(let i=0;i<goal;i++){
   const x=2+(i%4)*3,z=i<4?9:3
   const c=rows[i]?.colors[3]??71
   p(72,x,z,1,2,2)
   if(rows[i])b(c,x,z,2,2,2)
   t(rows[i]?c:19,x,z,rows[i]?5:2,2,2)
  }
  b(done?191:1,5,5,1,6,2);b(done?191:1,5,7,1,6,2)
  for(const x of [5,10])b(done?19:72,x,5,4,1,4)
  for(const z of [5,7])b(done?14:322,6,z,4,4,2)
  p(done?191:1,5,5,7,6,4)
  for(const z of [5,7])b(done?14:1,6,z,8,4,2)
  t(done?191:322,7,6,11,2,2)
  return k.parts
 }
 const cache=new Map()
 function prepared(o){
  const k=JSON.stringify([o.pattern,o.window,o.colors])
  if(!cache.has(k)){
   if(cache.size>=96)cache.delete(cache.keys().next().value)
   cache.set(k,floor(o,0))
  }
  return cache.get(k)
 }
 function build(recipes){
  need(Array.isArray(recipes)&&recipes.length<=goal,'高塔最多八层作品。')
  const rows=recipes.map(validate)
  const ranges=[lobby(),...rows.map((o,i)=>prepared(o).map(p=>({...p,y:p.y+level*(i+1)}))),crown(rows)]
  const starts=ranges.map((ps,i)=>{ps.sort((a,b)=>a.y-b.y);return level*i})
  const parts=ranges.flat(),check=B.check(parts)
  need(!check.weak.length&&check.max<=120&&parts.length<=2500,'当前图纸需要再检查。','TOWER_LAYOUT',422)
  return {parts,ranges,starts,revision:B.revision(parts),check}
 }
 function dispatch({state,action,payload:p={},me,commit,sign=s=>s}){
  need(state?.schema===1&&Array.isArray(state.towers)&&state.towers.length&&state.towers.at(-1)?.id===state.towers.length,
   '这条街的高塔存档暂时无法读取。','TOWER_STORAGE',503)
  need(object(p)&&typeof me?.id==='string'&&me.id,'请先加入这条街。')
  const towers=state.towers,last=towers.at(-1)
  const lookup=id=>{
   const tower=idValid(id)&&towers[id-1]
   need(tower&&tower.id===id,'这里还没有这座高塔。','TOWER_MISSING',404)
   return tower
  }
  function stats(tower){
   const {id,floors}=tower
   const authors=new Set(floors.map(f=>f.author))
   return {id,name:label(id),version:floors.length,full:floors.length===goal,people:authors.size,
    mine:floors.filter(f=>f.author===me.id).length,
    relays:floors.filter((f,i)=>i&&f.author!==floors[i-1].author).length}
  }
  function view(tower,extra={}){
   return {...stats(tower),latest:state.towers.length,
    floors:tower.floors.map((f,i)=>({
     design:validate(f.design),actor:f.actor,mine:f.author===me.id,
     relay:i>0&&f.author!==tower.floors[i-1].author
    })),...extra}
  }
  function save(t){
   const next={schema:1,towers:[...state.towers.slice(0,t.id-1),t]}
   let ok=false
   try{ok=commit(next,t)===true}catch{}
   need(ok,'未能保存这一层。请检查存储空间并重试。','TOWER_STORAGE',503)
   state=next
  }
  if(action==='history'){
   own(p,['before'])
   need(p.before===undefined||idValid(p.before),'名录页码无效。')
   const end=p.before===undefined?towers.length:p.before-1
   need(Number.isSafeInteger(end)&&end>=0&&end<=towers.length,'请重新打开高塔名录。')
   return {latest:last.id,older:end>6,list:towers.slice(Math.max(0,end-6),end).reverse().map(t=>({
    ...stats(t),marks:t.floors.map(f=>f.design.colors[3])
   }))}
  }
  if(action==='watch'){
   own(p,['id','version','latest','pending'])
   const tower=p.id===undefined?last:lookup(p.id)
   if(p.pending!==undefined){
    need(typeof p.pending==='string'&&/^[a-f0-9]{24}$/.test(p.pending),'待确认图纸无效。')
    const request=sign(me.id+'/'+p.pending)
    const index=tower.floors.findIndex(f=>f.author===me.id&&f.request===request)
    if(index>=0)return view(tower,{accepted:index+1,again:true})
   }
   if(p.id===tower.id&&p.version===tower.floors.length&&p.latest===last.id)return {same:true,id:tower.id}
   return view(tower)
  }
  if(action==='next'){
   own(p,['id'])
   const t=lookup(p.id)
   need(t.floors.length===goal,'这一座还有位置，先完成它吧。','TOWER_ACTIVE',409)
   if(t!==last)return view(last,{again:true})
   const next={id:last.id+1,floors:[]}
   save(next)
   return view(next)
  }
  need(action==='stack','不支持这项高塔操作。')
  own(p,['id','seen','requestId','design'])
  const tower=lookup(p.id)
  need(typeof p.requestId==='string'&&/^[a-f0-9]{24}$/.test(p.requestId),'请重新确认这一层。')
  need(Number.isInteger(p.seen)&&p.seen>=0&&p.seen<=tower.floors.length,'楼层版本异常，请刷新。')
  const design=validate(p.design)
  const request=sign(me.id+'/'+p.requestId)
  const idx=tower.floors.findIndex(f=>f.request===request&&f.author===me.id)
  if(idx>=0){
   need(JSON.stringify(design)===JSON.stringify(tower.floors[idx].design),'同一请求已经提交过另一幅设计。','TOWER_REPLAY',409)
   return view(tower,{again:true,accepted:idx+1})
  }
  need(tower===last&&tower.floors.length<goal,'这一座已经封顶。设计还在，可以带到下一座。','TOWER_FULL',409)
  const entry={actor:words(me.name,20,true),author:me.id,request,design}
  const next={id:last.id,floors:[...last.floors,entry]}
  // Never silently revise an earlier floor. When two builders publish at
  // once the second recipe is compiled and checked at the next free socket.
  const built=build(next.floors.map(f=>f.design))
  save(next)
  return view(next,{accepted:next.floors.length,moved:tower.floors.length-p.seen,revision:built.revision})
 }
 return {validate,build,dispatch}
}
const api={create,goal,level,width,height,schemes,facades,art,preset,suggest,empty,label}
if(typeof module==='object'&&module.exports)module.exports=api
else root.StreetTowerCore=api
})(typeof window==='undefined'?globalThis:window)
