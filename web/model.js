// A position uses the upper-left cell of the footprint, with Y counted from the bottom in plate units.
(function(){
const {std,e,cross}=window.LIB, types=Object.fromEntries(std.map(p=>[p.id,p]))
const colors={4:'红',25:'橙',14:'黄',191:'亮橙黄',19:'沙色',70:'红棕',27:'青柠绿',2:'绿',288:'深绿',378:'沙绿',322:'天蓝',212:'浅蓝',1:'蓝',15:'白',71:'浅蓝灰',72:'深蓝灰',0:'黑',320:'深红',484:'深橙',28:'深沙',29:'樱花粉',85:'深紫'}
const swatches=[4,25,14,19,70,27,2,288,322,1,212,378,15,71,72,0,191,320,484,28,29,85]
const names={Brick:'砖块',Plate:'薄板',Tile:'光面板',Baseplate:'底板'}
const ids=(id,c)=>e.parts[cross[id]]?.[c]||[]
function footprint(p){const t=types[p.id];return p.r?[t.w,t.l]:[t.l,t.w]}
function cells(p,fn){
 const [w,l]=footprint(p)
 for(let z=p.z;z<p.z+l;z++)for(let x=p.x;x<p.x+w;x++)fn(x,z)
}
function error(s){throw new Error(s)}
function check(parts){
 if(!Array.isArray(parts)||!parts.length||parts.length>2500)error('模组需包含 1 至 2500 件')
 const last=Array(256).fill(null),weak=[],history=[...parts].sort((a,b)=>a.y-b.y)
 let max=0
 for(let n=0;n<history.length;n++){
  const p=history[n],t=types[p.id]
  if(!t||!cross[p.id]||typeof p.id!=='string'||!swatches.includes(p.color)||!ids(p.id,p.color).length)error('该零件与颜色尚无可用的元素编号')
  if(![p.x,p.y,p.z,p.r].every(Number.isInteger)||![0,1].includes(p.r))error('无效坐标或朝向')
  const [w,l]=footprint(p)
  if(p.x<0||p.z<0||p.x+w>16||p.z+l>16||p.y<0||p.y+t.plates>120)error('超出 16 × 16 地块或 120 板层高度')
  if(n===0&&(p.id!=='91405'||p.y!==0))error('需要一块 16 × 16 的起始板')
  let contact=0
  cells(p,(x,z)=>{
    const b=last[z*16+x]
    if(b&&b.top>p.y)error('此处已有零件')
    if(b&&b.top===p.y&&types[b.part.id].family!=='Tile')contact++
    last[z*16+x]={part:p,top:p.y+t.plates}
  })
  if(n&&!contact)error('下方需要至少一个可连接的凸点')
  if(n&&contact*2<w*l)weak.push(p)
  max=Math.max(max,p.y+t.plates)
 }
 return {weak,max,last,history}
}
function hash(x,z){
 let h=(Math.imul(x,0x9e3779b1)^Math.imul(z,0x85ebca6b))>>>0
 h=Math.imul(h^h>>>16,0x7feb352d); h=Math.imul(h^h>>>15,0x846ca68b)
 return (h^h>>>16)>>>0
}
function location(x,z){
 const h=hash(x,z),kind=h%4,roof=[4,1,25,288,320,322][(h>>>4)%6]
 const name=[['松林小屋','蓝顶别院','橘子旅舍','青杉木屋','红杉小筑','晴空小屋'][(h>>>4)%6], '潮汐灯塔','林间营地','海湾瞭望台'][kind]
 return {x,z,h,kind,name,roof}
}
function generate(X,Z){
 const {h,kind,roof}=location(X,Z)
 const P=[]
 function put(id,color,x,z,y,r=0){
  const p={id:String(id),color,x,y,z,r}
  if(!ids(id,color).length)error('缺少配色 '+id+' / '+color)
  P.push(p)
 }
 const meadow=(h&512)?27:2
 put(91405,322,0,0,0)
 // A stepped shoreline. Leave the southeast corner open for water.
 for(let x of [0,8])put(41539,meadow,x,0,1)
 put(3035,meadow,0,8,1);put(3032,meadow,8,8,1)
 put(3020,meadow,2,12,1);put(3020,meadow,6,12,1)
 put(3022,meadow,10,12,1);put('3023b',meadow,0,12,1)
 put('3023b',meadow,14,8,1)
 function pine(x,z,b,high,leaf){
  for(let j=0;j<high;j++)put(3003,70,x+1,z+1,b+j*3)
  let y=b+high*3
  put(3031,2,x,z,y);put(3001,leaf,x,z+1,y+1)
  put(3020,leaf,x+1,z,y+4,1);put(3003,leaf,x+1,z+1,y+5)
  put(3022,meadow===2?2:378,x+1,z+1,y+8)
 }
 function home(){
  const wall=(h&128)?19:15,door=70,glass=(h&1024)?14:212
  for(let j=0;j<4;j++){
   const b=2+j*3
   const accent=j===0?19:wall
   // Alternate the corner overlaps between courses.
   if(!(j%2)){
    put(3001,accent,4,3,b);put(3001,accent,8,3,b)
    put(3004,accent,4,5,b,1);put(3004,accent,11,5,b,1)
    put(3005,accent,4,7,b);put(3005,accent,11,7,b)
   }else{
    for(let x of [4,11]){
     put(3004,accent,x,3,b,1); put(3004,j===1?glass:accent,x,5,b,1); put(3004,accent,x,7,b,1)
    }
    put(3010,accent,5,3,b);put(3004,accent,9,3,b)
   }
   if(j%2===0){put(3005,accent,4,8,b);put(3005,accent,11,8,b)}
   for(let x of [5,9])put(3004,j===1||j===2?glass:accent,x,8,b)
   put(3004,j===3?wall:door,7,8,b)
  }
  // Roof spans depth and steps inward by one stud on each side.
  const base=14
  for(let k=0;k<5;k++){
   const x=3+k,b=base+k*2
   if(!k){put(3035,roof,3,2,b,1);put(3035,roof,7,2,b,1);put(3034,roof,11,2,b,1)}
   if(k===1){put(3035,roof,4,2,b,1);put(3035,roof,8,2,b,1)}
   if(k===2)put(3036,roof,5,2,b,1)
   if(k===3)put(3035,roof,6,2,b,1)
   if(k===4)put(3034,roof,7,2,b,1)
   if(k<4)for(let t=x+1;t<12-k;t+=2)put(3034,roof,t,2,b+1,1)
  }
  put(3003,72,7,3,23);put(3022,71,7,3,26)
  for(let z=9;z<14;z++)put('3069b',z%2?19:28,7,z,2)
 }
 function tower(beacon){
  const base=beacon?15:19
  for(let i=0;i<6;i++){
   let y=2+i*3,c=i%3===1?roof:base
   if(i%2)for(let x of [6,8])put(3001,c,x,4,y,1)
   else for(let z of [4,6])put(3001,c,6,z,y)
  }
  put(3958,72,5,3,20)
  for(let x of [6,9])for(let z of [4,7])put(3005,70,x,z,21)
  if(beacon){put(3003,14,7,5,21);put(3003,14,7,5,24)}
  else for(let x of [6,9])for(let z of [4,7])put(3005,70,x,z,24)
  if(beacon)for(let x of [6,9])for(let z of [4,7])put(3005,70,x,z,24)
  put(3958,roof,5,3,27);put(3031,roof===288?2:roof,6,4,28);put(3003,roof,7,5,29)
  put(3022,15,7,5,32)
  for(let z=8;z<14;z++)put('3069b',19,7,z,2)
 }
 if(!kind)home()
 if(kind===1||kind===3)tower(kind===1)
 if(kind===2){
  pine(5,1,2,4,288);pine(9,1,2,2,2)
  put(3031,71,6,7,2);put(3003,25,7,8,3);put(3022,14,7,8,6)
  for(let x of [4,11])put(3010,70,x,6,2,1)
 }
 pine(0,0,2,2+(kind?(h>>>7)%2:0),288)
 pine(12,8,2,1,288)
 if(kind!==2)pine(12,0,2,2,2)
 // A low shore, wildflowers and ripples.
 for(let [i,x,z] of [[0,2,7],[1,4,10],[2,10,11],[3,1,10],[4,5,12]]){
  put(3024,27,x,z,2);put(3024,[14,4,15,25,14][(i+(h>>>9))%5],x,z,3)
 }
 for(let [x,z,c] of [[1,5,27],[2,9,27],[10,10,27],[4,11,27],[1,11,378]])put(3024,c,x,z,2)
 for(let [x,z,c] of [[0,14,212],[3,15,1],[8,14,212],[12,14,212],[14,12,1],[14,15,15]])put('3069b',c,x,z,1)
 for(let [x,z] of [[6,15],[15,10],[2,13],[11,14]])if(x!==2)put('3070b',15,x,z,1)
 check(P)
 return P.sort((a,b)=>a.y-b.y)
}
function steps(parts){
 const layers=[]
 for(let p of check(parts).history){
  const last=layers.at(-1)
  if(!last||last.y!==p.y||last.items.length>=12)layers.push({y:p.y,items:[p]})
  else last.items.push(p)
 }
 return layers
}
function bom(parts){
 const d=new Map()
 for(const {id,color} of parts){
   const key=id+'_'+color,el=ids(id,color)[0]
   if(!d.has(key))d.set(key,{id,color,rb_part:cross[id],element_id:el,design_id:e.designs?.[el]||null,qty:0})
   d.get(key).qty++
 }
 return [...d.values()].sort((a,b)=>b.qty-a.qty||a.id.localeCompare(b.id)||a.color-b.color)
}
function revision(parts){let v=2166136261;for(let c of JSON.stringify(parts.map(p=>[p.id,p.color,p.x,p.y,p.z,p.r])))v=Math.imul(v^c.charCodeAt(0),16777619);return (v>>>0).toString(16).padStart(8,'0')}
function pack(x,z,parts){
 const {weak}=check(parts)
 return {format:'brick-world/v1',module_id:x+'_'+z,revision:revision(parts),state:'DRAFT',units:'x,z = stud (8 mm), y = plate (3.2 mm), r = quarter turns, id = LDraw, color = Rebrickable',name:location(x,z).name,review_overhang_count:weak.length,parts,bom:bom(parts),steps:steps(parts).map(l=>l.items.map(p=>parts.indexOf(p)))}
}
function ldr(x,z,parts){
 let lines=['0 Brick World '+x+'_'+z+' / '+revision(parts),'0 Name: island.ldr','0 Author: Brick World']
 for(let l of steps(parts)){
   for(let p of l.items){
    const [w,d]=footprint(p)
    lines.push([1,p.color,(p.x+w/2-8)*20,-(p.y+types[p.id].plates)*8,(p.z+d/2-8)*20,p.r?'0 0 -1 0 1 0 1 0 0':'1 0 0 0 1 0 0 0 1',p.id+'.dat'].join(' '))
   }
   lines.push('0 STEP')
 }
 return lines.join('\r\n')+'\r\n'
}
window.B={types,swatches,names,colors,ids,footprint,cells,check,generate,location,steps,bom,revision,pack,ldr}
})()
