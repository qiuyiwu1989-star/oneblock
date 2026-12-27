// An authored corpus of street silhouettes. Each observation is a row of six
// houses, west to east. Tuple = building family / stories / roof profile.
// A conditional categorical model learns context counts, then we sample rows
// using a coordinate seed. Only co-design recommendations use personal taste.
;(()=>{
'use strict'
const limit=1e9,legal=(x,z)=>[x,z].every(n=>Number.isInteger(n)&&Math.abs(n)<=limit)
const styles=['海湾','樱花','森野','金秋','雪原','星夜'],forms=['咖啡店','花房','书屋','灯塔','旅舍'],roofs=['双坡顶','穹顶','露台'],accents=['海蓝','朱红','叶绿','蜜黄','雪白','酒红']
const hues=['#277eb7','#bc5f7c','#308261','#b66d25','#52799e','#6856ac']
const blocks=[
 ['蓝鲸','潮汐','海盐','风帆','霞湾','帆影','玻璃海','珊瑚'],
 ['樱雨','粉霞','小春','花见','绯云','桃溪','落樱','春雪'],
 ['青苔','蕨叶','森鹿','松木','雾谷','翠鸟','风铃','树梢'],
 ['南瓜','暖橙','琥珀','红枫','柿子','麦穗','杏叶','蜜糖'],
 ['雪松','冰河','银铃','雾凇','霜花','白熊','雪兔','冬青'],
 ['星眠','弦月','星尘','星河','蓝调','极光','彗星','夜航']]
const streets=['海岸','花径','小镇','坡道','大街','长廊','港','里','渡','巷','岛','山谷','桥','集市']
const fronts=['信风','弥生','晚风','白帆','花间','雨后','云上','初见','松露','静海','石桥','星火','听雨','露珠','拂晓','灯语','未眠','暖阳','大熊','晴川']
const shop=[['咖啡','面包坊','甜品屋','茶室'],['花店','草木铺','花圃','花舍'],['书店','图书室','书屋','书局'],['灯塔','观景台','瞭望塔','高塔'],['旅舍','小筑','别院','山庄']]
const example=[
 ['410 212 332 012 121 422','122 020 222 321 410 032','311 122 020 230 412 110'],
 ['121 021 230 110 421 321','211 420 121 022 330 111','410 331 011 221 121 020'],
 ['110 420 210 020 330 120','421 120 020 230 410 320','110 320 220 420 010 210'],
 ['010 212 321 220 020 430','410 220 021 120 332 020','212 120 430 021 220 012'],
 ['410 220 430 010 330 420','320 110 420 220 030 410','210 430 330 010 120 220'],
 ['211 332 022 131 431 022','412 031 221 331 122 011','331 121 412 031 231 422']
]
function mix(n){n=Math.imul(n^n>>>16,0x7feb352d);n=Math.imul(n^n>>>15,0x846ca68b);return (n^n>>>16)>>>0}
function rng(n){return ()=>mix(n=(n+0x9e3779b9)>>>0)/4294967296}
const rpick=(r,a)=>a[Math.floor(r()*a.length)]
const obs=example.flatMap((rows,style)=>rows.flatMap(row=>{
 const s=row.split(' ');return s.map((word,index)=>({style,index,prev:s[index-1]||'',word}))
}))
function draw(r,weights){
 let f=r()*weights.reduce((a,b)=>a+b,0)
 for(let i=0;i<weights.length;i++)if((f-=weights[i])<0)return i
 return weights.length-1
}
// Predict the next discrete token from prior buildings, location and theme.
function token(r,style,index,prev,form){
 let out=''
 for(let j=0;j<3;j++){
  if(!j&&form!=null){out+=form;continue}
  const w=j?[.8,.8,.8]:[1,1,1,1,1]
  for(const t of obs){
   const matches=t.style===style
   const context=(matches?1.5:.03)*(t.index===index?3:1)*(prev&&prev[0]===t.prev[0]?2:1)
   const a=Number(t.word[j])-(j===1?1:0)
   w[a]+=context*(t.word.startsWith(out)?1:.08)
  }
  if(!j&&prev)w[+prev[0]]*=.12
  out+=draw(r,w)+(j===1?1:0)
 }
 return out
}
function parse(t){
 if(typeof t!=='string'||!/^[-+]?\d{1,10},[-+]?\d{1,10}$/.test(t))return null
 const [x,z]=t.split(',').map(Number)
 return legal(x,z)?{x,z}:null
}
 // A small region of the address space stores the parent's design traits.
 // The full world can reconstruct the result just from x,z. No source photo,
 // model or user identifier travels to another street with this address.
 function traits(x,z){
  const n=z-700000
  if(x<100000||x>999999999||n<0||n>=32400||n%100!==mix(x)%100)return null
  const v=Math.floor(n/100)
  return {style:Math.floor(v/54),levels:1+Math.floor(v/18)%3,roof:Math.floor(v/6)%3,accent:v%6}
 }
 function branches(parts){
  const {max}=B.check(parts),scores=Array(6).fill(0),tones=Array(6).fill(0)
  const hue={1:0,322:0,212:4,4:1,29:1,320:1,2:2,378:2,288:2,27:2,25:3,14:3,191:3,484:3,70:3,19:3,15:4,71:4,72:4,85:5,0:5}
  const rib={1:0,322:0,212:0,4:1,29:1,320:5,2:2,27:2,378:2,288:2,25:3,14:3,191:3,484:3,70:5,19:4,15:4,71:4,72:4,0:5,85:5}
  const widths=[]
  for(const p of parts){
   if(!p.y)continue
   const [w,d]=B.footprint(p),height=B.types[p.id].plates
   const amount=(w+d)*height*(p.z>=8?1.4:1)*(p.y>max*.66?1.55:1)
   if(hue[p.color]!=null)scores[hue[p.color]]+=amount*([15,19,0,71,72,70].includes(p.color)?.24:1)
   if(rib[p.color]!=null)tones[rib[p.color]]+=amount*([15,19,71,72].includes(p.color)?.35:1)
   for(let j=p.y;j<p.y+height;j++){
    const v=widths[j]||[16,0]
    widths[j]=[Math.min(v[0],p.x),Math.max(v[1],p.x+w)]
   }
  }
  const span=widths.map(v=>v[1]-v[0]).filter(Number.isFinite)
  const profile=span.slice(-9),end=profile.at(-1),widest=Math.max(...profile)
  const roof=end>=widest*.8?2:end<5?0:1
  const levels=max>41?3:max>24?2:1
  const style=scores.indexOf(Math.max(...scores)),accent=tones.indexOf(Math.max(...tones))
  const seed=parseInt(B.revision(parts),16)
  return [style,(style+1+seed%2)%6,(style+3+seed%3)%6].map((s,i)=>{
   const x=100000+mix(seed+i*7283)%999900000
   const code=s*54+(levels-1)*18+roof*6+accent
   return region(x,700000+100*code+mix(x)%100)
  })
 }
function region(x,z){
 if(!legal(x,z))throw Error('坐标超出可探索范围')
 const home=!x&&!z,seed=mix(mix(x+314159)^(mix(z-12789)+8103)),r=rng(seed)
 // Give each of the first crossings a different horizon.
 const motif=traits(x,z)
 const style=motif?.style??({'0,0':0,'1,0':1,'-1,0':2,'0,-1':4,'0,1':5,'1,-1':3,'-1,1':0})[x+','+z]??Math.floor(r()*6)
 const name=home?'我的第一条街':rpick(r,blocks[style])+rpick(r,streets)
 const dream=['想让水手下船后，有地方喝一杯热可可。','想把第一朵花，留给下一个到站的人。','想让晚归的人，推开门就能借到书。','想在天黑之前，给迷路的船一束光。','想留一间小屋，给远方赶来的朋友。']
 const quest=home?2:[0,1,4,2,0,3][style]
 return {x,z,motif,id:x+','+z,seed,style,name,home,quest,dream:dream[quest],title:styles[style],hue:hues[style]}
}
function nameFor(r,form){return rpick(r,fronts)+rpick(r,shop[form])}
function generate(at){
 if(at.home)throw Error('起点从已有存档读取')
 const r=rng(at.seed),builds=[],plan=[]
 let prev='',best=-1e8
 // Search several plausible streets for an interesting rhythm and skyline.
 // Front two shops host the errand. Two open sites survive every search.
 const order=[6,4,2,0,1,3]
 for(let i=0;i<14;i++){
  const row=[]
  prev=''
  for(const [index,k] of order.entries()){
   prev=token(r,at.style,index,prev,k<2?k:null);row.push(prev)
  }
  const forms=new Set(row.map(t=>t[0])),heights=new Set(row.map(t=>t[1]))
  const score=forms.size*1.7+heights.size*.75-Math.abs(row.filter(t=>t[0]==='3').length-1)*1.5+new Set(row.map(t=>t[2])).size*.25+r()*2
  if(score>best){best=score;order.forEach((key,j)=>plan[key]=row[j])}
 }
 for(let k=0;k<8;k++){
  const key=String(k),cx=(k%2?1:-1)*Math.ceil(k/2)*16
  if(!plan[k]){builds.push({key,cx,version:1,name:k===5?'共创空地':'自由空地',parts:Shops.blank()});continue}
  const [form,levels,roof]=[...plan[k]].map(Number)
  const spec={seed:mix(at.seed^mix(k+31)),form,levels,roof,style:at.style,accent:r()<.62?at.style:Math.floor(r()*6)}
  if(at.motif){
   if(k===0)Object.assign(spec,at.motif)
   else if(k===1||k===4)spec.accent=at.motif.accent
  }
  let name=nameFor(r,form)
  if(builds.some(l=>l.name===name))name=at.name+shop[form][0]
  const parts=StreetArchitect.build(spec)
  B.check(parts)
  builds.push({key,cx,version:1,name,parts})
 }
 return builds
}
// Simple editable controls for constrained text. A sentence is never sent out.
const vocab={
 form:[/咖啡|茶|面包|甜品|饮料|餐|小店|铺|烘焙|可可|cafe|coffee/i,/花店|花房|种花|花园|植物|花舍|花铺|温室|flor/i,/书|阅读|图书|读|book/i,/灯塔|高塔|塔楼|瞭望|钟楼|观景|照亮|发光|信标|塔|tower/i,/旅|别墅|家|别院|公寓|小屋|住宿|酒店|房子|house|villa/i],
 style:[/海边|海岛|蔚蓝|蓝白|海湾|海洋|海岸|滨海|海风|ocean/i,/春日|樱|桃|粉|pink/i,/森林|森系|森林|松林|树屋|苔|森野|林间|forest/i,/秋|橙|枫|南瓜|黄昏|autumn/i,/雪|冬|冰川|冰原|北极|snow/i,/星|夜|紫|月亮|宇宙|太空|银河|space/i],
 levels:[/一层|1层|一楼|单层|矮|低层/,/二层|2层|两层|双层/,/三层|3层|高层/],
 roof:[/坡|尖顶|三角/,/穹|圆顶/,/露台|天台|平顶|平台/],
 accent:[/海蓝|蓝色|蓝顶|蓝窗|蓝门/,/朱红|红色|红顶|红窗|红门/,/叶绿|绿色|绿顶|绿门|绿窗/,/黄色|蜜黄|金色|金黄|黄顶/,/白色|雪白|白顶|白窗/,/酒红色?|深红色?/]
}
function parseWish(wish){
 const locked={}
 for(const [k,values] of Object.entries(vocab)){
  const hits=values.map(rx=>String(wish).replace(/\s/g,'').match(rx))
  let best=-1
  hits.forEach((h,i)=>{if(h&&(best<0||h[0].length>hits[best][0].length))best=i})
  if(best>=0)locked[k]=best+(k==='levels'?1:0)
 }
 return locked
}
const fields={form:5,style:6,accent:6,levels:3,roof:3}
function features(spec){return Object.entries(fields).flatMap(([k,n])=>Array.from({length:n},(_,j)=>Number(spec[k]===j+(k==='levels'?1:0))))}
// Pairwise logistic preference learner, trained only after an explicit build.
function learn(weights,chosen,slate){
 const win=features(chosen),w=win.map((_,i)=>Number.isFinite(weights?.[i])?.94*weights[i]:0)
 for(const spec of slate)if(spec!==chosen){
  const delta=features(spec).map((v,i)=>win[i]-v),margin=delta.reduce((s,d,i)=>s+d*w[i],0)
  delta.forEach((d,i)=>w[i]+=.5*d/(1+Math.exp(margin)))
 }
 return w
}
function ideas(at,wish,turn,weights=[]){
 const lock=parseWish(wish)
 let seed=mix(at.seed+turn*101)
 for(const char of wish)seed=mix(seed^char.codePointAt(0))
 const r=rng(seed),pool=[],chosen=[]
 for(let i=0;i<64;i++){
  const style=lock.style??(r()<.7?at.style:Math.floor(r()*6))
  const [form,levels,roof]=[...token(r,style,i%6,'',lock.form??(r()<.52?at.quest:null))].map(Number)
  const spec={form,levels,roof,style,accent:Math.floor(r()*6),...lock,seed:Math.floor(r()*4294967296)}
  const vec=features(spec)
  const score=r()*1.15+vec.reduce((a,v,j)=>a+(Number.isFinite(weights?.[j])?weights[j]:0)*v,0)+(style===at.style?.35:0)+(spec.form===at.quest?.52:0)
  pool.push({spec,vec,score})
 }
 while(chosen.length<3&&pool.length){
  const value=c=>c.score+chosen.reduce((a,v)=>a+v.vec.reduce((s,b,j)=>s+Math.abs(b-c.vec[j]),0)*.23,0)
  const win=pool.reduce((a,b)=>value(a)>value(b)?a:b)
  pool.splice(pool.indexOf(win),1)
  const parts=StreetArchitect.build(win.spec)
  B.check(parts)
  const version=B.revision(parts)
  if(chosen.some(c=>c.version===version))continue
  let name=nameFor(r,win.spec.form)
  for(let i=0;i<3&&chosen.some(c=>c.name===name);i++)name=nameFor(r,win.spec.form)
  chosen.push({...win,name,parts,version})
 }
 return chosen
}
window.StreetWorld={branches,region,generate,parse,legal,styles,forms,roofs,accents,hues,ideas,learn,parseWish}
})()
