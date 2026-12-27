// One design brief connects independent, deterministic builders. This module
// runs in the browser and in the local writer. No geometry crosses that API.
;(function(root){
'use strict'
const styles=['海湾','樱花','森野','金秋','雪原','星夜']
const order=[6,4,2,0,1,3,5,7],roles=['center','right','left','east','west','harbor','hill','pier']
const main=[2,0,1],edge=[4,3,5,6,7],priority=[0,2,1,...edge],blank='留白',custom='自选作品'
const words={name:12,opening:52,first:62,second:62,third:62}
const categories=[
 ['玩起来','摩天轮','旋转木马','海盗船','滑行邮局','可入住的家'],
 ['街角小店','花店','书店','咖啡馆','面包房','照相馆','花圃'],
 ['风景','灯塔','鸟居','蘑菇屋','风车','冰堡','弦月台'],
 ['环游世界','飞机','火箭','天文台','星际列车','江南石桥','茶楼','伞坊'],
 ['街坊','剧院','鲸歌邮局','飞船旅店','小熊书铺','小猫相馆','小兔旅店']
]
const kinds=categories.flatMap(g=>g.slice(1))
const maps=[
 ['摩天轮','可入住的家','花店','旋转木马','鸟居','飞机','灯塔','海盗船'],
 ['江南石桥','茶楼','伞坊','书店','鸟居','花圃','可入住的家','照相馆'],
 ['蘑菇屋','小兔旅店','小熊书铺','可入住的家','花圃','小猫相馆','滑行邮局','旋转木马'],
 ['风车','咖啡馆','面包房','滑行邮局','可入住的家','花圃','飞机','剧院'],
 ['冰堡','灯塔','可入住的家','旋转木马','照相馆','小兔旅店','咖啡馆','滑行邮局'],
 ['火箭','星际列车','天文台','弦月台','滑行邮局','飞机','可入住的家','摩天轮']
]
const stories=[
 ['风铃湾','生日会还没开始，谁先吹灭了蜡烛？','花篮里躺着一片小船帆。上面绣着一行字，去最高处等风。','我在空中听见一阵铃声。海面上，那艘少了一片帆的船正赶回来。','是我吹的！我想让你再许一次愿。去年我在海上，错过了你的生日。'],
 ['花雨廊','下过雨，屋檐下挂着一把不会湿的伞。','我撑开伞，里面藏着一幅春天的画，画里有条河。','我从画里捞出一片花瓣，水面露出倒着的字。','我举起一面镜子。字是奶奶写的，等我回家一起给这幅画上色。'],
 ['松针邮径','小动物们的信箱里，为什么都有一颗橡子？','我把它搁在窗台上，第二天早晨，橡子向着东边挪了一寸。','我跟着滚动的橡子走进林子，树根旁有只发条小松鼠。','我们把橡子装回它的口袋。它活过来啦，原来是春天寄来的闹钟。'],
 ['面包风巷','天刚亮，所有钟表都停在了同一分钟。','我听见窗外有翅膀扑腾的声音，沿街落下一串金色的谷粒。','我捡起最后一粒，发现那是一根小小的时针。','钟里的小鸟叼走了时针。它想让刚出炉的面包多香一会儿。'],
 ['雪绒回音','雪地里有两行脚印，却只有一个人在散步。','我在一行脚印里捡到一只玻璃纽扣，像一颗冻住的小水珠。','我把纽扣对着光，看见一只透明的小手向我挥动。','我把它缝在雪人身上。原来他怕我独自回家会冷，一路都在替我挡风。'],
 ['流星渡口','末班车上有一只写着明天日期的纸箱。','我听见箱子里有潮汐声。箱底一枚车票印着两个月亮。','我拿票对准夜空，第二个月亮居然眨了一下眼。','那是一艘来接它的船！箱子里睡着一片迷路的小海，明天它就能回家。']
]
const examples=['在海边过生日，想要摩天轮、花店和能住的房子，给朋友留两块地。','江南春雨，石桥边有茶楼和伞坊，只建四座。','森林里的动物小镇，兔子开旅店，小熊卖书，帮我留三块空地。','让面包的香气沿着秋天的风车飘到咖啡馆，1800 件以内。','冬天的冰堡、亮灯的家和灯塔。只要三座。','去星空送信，火箭旁有列车和天文台，再放一架飞机。']
const aliases=[
 /摩天轮|大转轮/,/旋转木马|木马|转马/,/海盗船|摆船/,/滑行邮局|邮路|棋盘|解谜|桌游/,/能住|能进|住房|住宅|居住|小屋|房子|人家|可入住|回家|别墅|洋房|我[的们]+家|亮灯的家/,
 /花店|花铺|花房/,/书店|书屋|图书馆|书局/,/咖啡|咖啡馆/,/面包|甜品|糕点|烘焙|蛋糕店/,/照相馆|摄影馆|相馆/,/花圃|花盆|盆花|盆栽|雏菊|向日葵/,
 /灯塔/,/鸟居|山门/,/蘑菇|菇屋/,/风车/,/冰堡|冰雪城堡|雪堡/,/弦月|月台|月亮/,
 /飞机|飞行器|双翼机|水上机/,/火箭|发射港|发射台/,/天文台|观星/,/列车|火车|车站/,/石桥|拱桥|小桥/,/茶楼|茶馆|茶室/,/伞坊|伞铺/,
 /剧院|剧场/,/鲸|(?<!滑行)邮局/,/飞船旅店|飞艇|飞船|旅馆/,/小熊|熊店|熊猫店/,/小猫|橘猫|猫咪/,/小兔|兔子|兔店/
]
function wordsOf(s,n){
 if(typeof s!=='string'||/(https?:|file:|blob:|data:|(?:street|token|session|receipt)=|[a-f0-9]{40,})/i.test(s))throw Error('请使用不含链接的短句。')
 const line=Array.from(s.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f<>&"'\x60\\\u200b\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,n).join('')
 if(/(https?:|file:|blob:|data:|(?:street|token|session|receipt)=|[a-f0-9]{40,})/i.test(line))throw Error('请勿在文字里加入链接或凭证。')
 if(!line)throw Error('请补全街名、开场和三封信。')
 return line
}
function validate(v){
 if(!styles.includes(v?.style))throw Error('不支持这种街景。')
 const plan={style:v.style}
 for(let i=0;i<8;i++){
  const k=roles[i],kind=v[k]
  if(!kinds.includes(kind)&&!(i>=3&&kind===blank)&&kind!==custom)throw Error('请从造城图鉴选择作品。')
  plan[k]=kind
 }
 for(const [k,n] of Object.entries(words))plan[k]=wordsOf(v[k],n)
 return plan
}
function preset(i){
 const [name,opening,first,second,third]=stories[i]
 return validate({style:styles[i],name,opening,first,second,third,...Object.fromEntries(roles.map((k,j)=>[k,j>=6?blank:maps[i][j]]))})
}
const initial=preset(0)
function number(x){
 if(!x)return 0
 const t=x.replace(/^([\d.]+)([千万])$/,(_,n,u)=>String((+n)*(u==='万'?10000:1000))).replace(/两/g,'二').replace(/〇/g,'零')
 if(/^\d+(?:\.\d+)?$/.test(t))return Number(t)
 let sum=0,h=0
 for(const c of t){
  const n=/\d/.test(c)?+c:'零一二三四五六七八九'.indexOf(c)
  if(n>=0)h=10*h+n
  else if(c==='万'){sum=(sum+h||1)*10000;h=0}
  else{sum+=(h||1)*({十:10,百:100,千:1000}[c]||0);h=0}
 }
 return sum+h
}
function parse(wish){
 const s=String(wish).normalize('NFKC').replace(/\s/g,'').replace(/(\d)[,，](?=\d{3}(?:\D|$))/g,'$1').slice(0,220)
 const style=[/海湾|海边|海滩|海岸|海港|海岛|大海|海滨|夏天/,/樱花|江南|水乡|春天|春雨|古镇/,/森[林野]|山中|松林|动物/,/金秋|秋天|秋季|秋日|枫叶|丰收/,/冬天|冬日|雪|冰堡|冬季/,/星夜|星海|星际|宇宙|太空|星空|外太空/].findIndex(r=>r.test(s))
 const found=[],ban=[],caps={},positions={}
 for(const [i,r] of aliases.entries()){
  const m=s.match(r);if(!m)continue
  if(kinds[i]==='鲸歌邮局'&&m[0]==='邮局'&&s.slice(m.index-2,m.index)==='滑行')continue
  if(kinds[i]==='照相馆'&&/小猫.{0,2}$/.test(s.slice(0,m.index)))continue
  const phrase=s.slice(0,m.index).split(/[。！？,；;!]|但是|不过|改成|换成|再加/).pop()
  if(/(?:不要|别建|别放|去掉|取消|不想要|不需要|不建|不用|不想建|不要建|不放)[^。！？,；;!]{0,32}$/.test(phrase))ban.push(kinds[i])
  else{
   found.push({kind:kinds[i],at:m.index})
   const before=phrase.match(/(正中|中央|中心|街心|中间|左边?|右边?|左侧|右侧)(?:放|建|是|要|安排|想要|来|有)?(?:一[个座间家栋])?$/)
   const after=s.slice(m.index+m[0].length).match(/^(?:放在|放到|设在|在)(正中|中央|中心|街心|中间|左边?|右边?|左侧|右侧)/)
   const site=(before||after)?.[1]
   if(site)positions[kinds[i]]=site.includes('左')?2:site.includes('右')?1:0
  }
 }
 const asked=found.sort((a,b)=>a.at-b.at).map(v=>v.kind)
 const p=s.match(/([\d零〇一二两三四五六七八九十百千万]+(?:\.\d+)?[千万]?)(?:件(?!作品|模[块组]|套装|设计)|颗|粒|块积木|块砖)/)
 const y=s.match(/([\d零〇一二两三四五六七八九十百千万]+(?:\.\d+)?[千万]?)(?:元|块钱|人民币)/)||s.match(/(?:¥|预算(?:限制|不超[过]?|在|为)?)([\d零〇一二两三四五六七八九十百千万]+(?:\.\d+)?[千万]?)(?![.\d零〇一二两三四五六七八九十百千万件颗粒块座栋])/)
 if(p){
  caps.pieces=number(p[1])
  if(!Number.isInteger(caps.pieces)||caps.pieces<=0||caps.pieces>20000)throw Error('件数请填写 1 到 20000 之间的整数。')
 }
 if(y){
  caps.fen=Math.round(number(y[1])*100)
  if(!caps.fen||caps.fen>9999999||/\.\d{3}/.test(y[1]))throw Error('请填写有效的正数预算，最多两位小数。')
 }
 const a=s.match(/(?:留|空|保留|预留)(?:下|出|着)?([0-9零一二两三四五六七八九十]+)(?:个空位|块(?!积木|砖)|片|个位置|个地块)/)
 const b=s.match(/(?:建|盖|搭|做|要|规划|安排|放|总共|一共|仅有)([0-9零一二两三四五六七八九十]+)(?:栋|幢|座|个模[块组]|间|件作品)/)
 const count=a?8-number(a[1]):b?number(b[1]):/填满|建满|全部占满/.test(s)?8:null
 return {asked,ban,caps,style,positions,count}
}
// Pin direct requests in the grammar *and* after generation. A model can't
// put a made-up type in a slot, unlock a saved model or override a hard cap.
function constraints(wish,old=initial,locks=[]){
 const prior=validate(old),intent=parse(wish),exact={},notes=[]
 const pin=Array.isArray(locks)?[...new Set(locks.filter(i=>Number.isInteger(i)&&i>=0&&i<8))]:[]
 for(const i of pin)exact[roles[i]]=prior[roles[i]]
 for(const i of pin){
  const kind=prior[roles[i]]
  if(intent.ban.includes(kind)||intent.positions[kind]!=null&&intent.positions[kind]!==i)notes.push(kind+' 已锁定，仍在原位')
 }
 if(intent.style!==-1)exact.style=styles[intent.style]
 const free=priority.filter(i=>!pin.includes(i))
 const built=pin.filter(i=>prior[roles[i]]!==blank).length
 const wanted=intent.asked.filter(n=>!Object.values(exact).includes(n))
 const room=intent.count??Math.max(6,built+wanted.length)
 let filled=Math.max(free.filter(i=>i<3).length,Math.min(room-built,free.length))
 if(intent.count!=null&&filled+built!==room)notes.push('受锁定和三封信影响，保留 '+(filled+built)+' 个作品位')
 const active=free.slice(0,filled)
 for(const i of free.slice(filled))exact[roles[i]]=blank
 for(const v of wanted){
  const i=intent.positions[v]
  if(i==null)continue
  if(!exact[roles[i]])exact[roles[i]]=v
  else notes.push(v+' 指定的位置已被占用')
 }
 for(const v of wanted){
  if(Object.values(exact).includes(v))continue
  const i=active.find(n=>!exact[roles[n]])
  if(i==null)notes.push('没有位置放'+v)
  else exact[roles[i]]=v
 }
 return {...intent,exact,notes,active}
}
function clean(line){
 const parts=line.replace(/^(?:第一封信|第二封信|第三封信|信件[一二三]|左边|中间|右边)[：:]/,'').match(/[^。！？!?]*[。！？!?]|[^。！？!?]+$/g)||[]
 const use=[]
 for(const p of parts){if(use.includes(p))break;use.push(p)}
 if(use.length>1&&!/[。！？!?]$/.test(use.at(-1)))use.pop()
 return use.join('')||line
}
function propose(wish,old=initial,locks=[],model=null){
 const c=constraints(wish,old,locks),raw=model?validate(model):null
 const style=c.style>=0?c.style:raw?styles.indexOf(raw.style):/火箭|天文|列车/.test(wish)?5:/茶楼|伞坊|石桥/.test(wish)?1:/菇屋|小熊|兔子/.test(wish)?2:styles.indexOf(old.style)
 const d=raw?{...raw}:preset(style)
 const chosen=new Set([...Object.values(c.exact),...c.ban])
 for(const i of c.active){
  const key=roles[i]
  if(c.exact[key])continue
  const first=raw?.[key]
  const v=[first,maps[style][i],...maps[style],...kinds].find(x=>kinds.includes(x)&&!chosen.has(x))
  d[key]=v;chosen.add(v)
 }
 for(const k of Object.keys(words))d[k]=clean(d[k])
 return {plan:validate(Object.assign(d,c.exact)),...c}
}
const sets={'江南石桥':['rain',1],'茶楼':['rain',0],'伞坊':['rain',2],'火箭':['starport',2],'天文台':['starport',0],'星际列车':['starport',1],
 '小熊书铺':['friends',0],'小猫相馆':['friends',1],'小兔旅店':['friends',2],'剧院':['tide',1],'鲸歌邮局':['tide',2],'飞船旅店':['tide',0]}
const cache=new Map()
const shopKinds=categories[1].slice(1,-1),rides=kinds.slice(0,3),scenery=categories[2].slice(1)
function build(kind,style,seed=0,trim=0){
 const k=Math.abs(Number(seed)|0),h=k+style
 if(kind===blank)return null
 if(!kinds.includes(kind)||!styles[style])throw Error('请重新选择一款模型。')
 if(Object.hasOwn(sets,kind)){
  const [id,i]=sets[kind]
  if(!cache.has(id))cache.set(id,root.StreetSeries.curated(id).works)
  return cache.get(id)[i]
 }
 if(rides.includes(kind))return root.StreetParkRides.build({ride:rides.indexOf(kind),color:h%4})
 if(kind==='飞机')return root.StreetSkyPlane.build({body:trim?0:h%3,wing:trim?0:k%3,tail:trim?0:k%2,color:h%6})
 if(kind==='滑行邮局')return root.PostRide.build(root.PostRide.generate(k,style,k%3))
 if(kind==='可入住的家'){
  const D=root.HomeDesign
  return D.make(D.draft(trim?trim%4:k%4,(h+2)%6,(k+1)%6,(k+3+(trim%2))%6))
 }
 if(scenery.includes(kind))return root.StreetLandmarks.build(scenery.indexOf(kind),(k+trim)%6)
 if(kind==='花圃'){
  const C=root.StreetGardenCore
  return C.kit(C.presets[(h+trim)%C.presets.length])
 }
 const t=shopKinds.indexOf(kind),accent=[4,320,288,25,322,85][(h+t)%6]
 if(trim>=2&&t<=2){
  const form=[1,2,0][t]
  return {name:['风铃花店','海风书店','微光咖啡馆'][t]+' · 小铺',parts:root.StreetArchitect.build({seed:k,style,form,levels:1,roof:k%3,accent:h%6})}
 }
 return root.StreetFacadeBricks.build({floors:trim?1:2+(k%4===3?1:0),columns:[2,3+k%2,3],windows:['rect','arch','arch'],door:['center','left','right'][k%3],
  roof:['gable','attic','flat'][k%3],wall:[19,29,378,19,15,71][style],trim:15,top:accent,sign:['flower','books','cafe','bakery','photo'][t],scene:trim?'none':'tree',awning:accent})
}
function work(raw){
 if(!raw)return null
 const {B}=root
 if(!raw.parts||raw.parts.length<2||raw.parts.length>2500)throw Error('请放入有主体的 16 × 16 作品。')
 const doc=B.pack(0,0,raw.parts),parts=doc.parts,steps=doc.steps.length
 return {name:wordsOf(raw.name,24),parts,revision:doc.revision,steps,source:'小砌造城',ranges:raw.ranges||[parts],cost:50*parts.length+20*steps+500}
}
function pack(plan,tiles){
 const style=styles.indexOf(plan.style)
 const seed=root.StreetSeries.world({name:plan.name,style,works:main.map(i=>tiles[i]),arc:[plan.opening,plan.first,plan.second,plan.third]})
 seed.lots=tiles.map((w,i)=>({name:w?.name||'留给街坊 '+(i+1),key:String(i),parts:w?.parts||root.Shops.blank()}))
 const works=order.map(i=>tiles[i]).filter(Boolean)
 const quote=root.StreetSeries.quote({works})
 return {seed,works,quote}
}
const limits=(v={})=>({pieces:Number.isInteger(v.pieces)&&v.pieces>0?Math.min(v.pieces,20000):0,fen:Number.isInteger(v.fen)&&v.fen>0?Math.min(v.fen,9999999):0})
const price=n=>Math.round((1300+n)*10/9)
function within(q,c){
 return (!c.pieces||q.part_count<=c.pieces)&&(!c.fen||q.total_cents<=c.fen)
}
// Exhaustive for these finite alternatives. Optimise lexicographically for
// minimum overshoot, then number and severity of edits. Leave the three
// story sites occupied. Only optional side lots may be cleared.
function solve(rows,caps){
 const lowP=[0],lowC=[0]
 for(let i=7;i>=0;i--){
  lowP.unshift(lowP[0]+Math.min(...rows[i].map(t=>t.parts)))
  lowC.unshift(lowC[0]+Math.min(...rows[i].map(t=>t.cost)))
 }
 const diff=(p,c)=>(caps.pieces?Math.max(0,p-caps.pieces)/caps.pieces:0)+(caps.fen?Math.max(0,price(c)-caps.fen)/caps.fen:0)
 let best=null,examined=0
 const chosen=[]
 function visit(i,p,c,loss){
  if(best){
   const floor=diff(p+lowP[i],c+lowC[i])
   if(floor>best.over||floor===best.over&&loss>=best.loss)return
  }
  if(i===8){best={items:chosen.slice(),over:diff(p,c),loss,p,c};return}
  for(const t of rows[i]){
   examined++
   chosen.push(t);visit(i+1,p+t.parts,c+t.cost,loss+t.loss);chosen.pop()
  }
 }
 visit(0,0,0,0)
 return {...best,examined}
}
function compile(input,opts={}){
 const plan=validate(input),style=styles.indexOf(plan.style),caps=limits(opts.caps)
 const rows=[],initialSeeds=[0,0,0,1,1,3,0,0]
 const variants=roles.map((k,i)=>Math.abs((opts.variants?.[i]??initialSeeds[i])|0))
 const locked=Array.from(new Set((opts.locks||[]).filter(n=>Number.isInteger(n)&&roles[n])))
 function item(w,kind,loss=0){return {work:w,kind,parts:w?.parts.length||0,cost:w?.cost||0,loss}}
 for(let i=0;i<8;i++){
  const kind=plan[roles[i]]
  const data=opts.fixed&&Object.hasOwn(opts.fixed,i)?opts.fixed[i]:build(kind,style,variants[i])
  if(!data&&kind!==blank||data&&kind===blank)throw Error('锁定的图纸与当前地块不一致。')
  rows.push([item(work(data),kind)])
 }
 const initial=solve(rows,caps)
 let pick=initial
 if(initial.over&&opts.optimize!==false){
  for(let i=0;i<8;i++){
   const k=plan[roles[i]]
   if(locked.includes(i)||k===blank||k===custom)continue
   const choices=rows[i],seen=new Set([choices[0].work.revision])
   const extra=k==='可入住的家'?4:scenery.includes(k)||k==='花圃'?5:shopKinds.includes(k)?2:k==='飞机'?1:0
   for(let trim=1;trim<=extra;trim++){
    const w=work(build(k,style,variants[i],trim))
    if(seen.has(w.revision))continue
    seen.add(w.revision)
    choices.push(item(w,k,(i<3?6:2)+(trim===2&&shopKinds.includes(k)?3:1)))
   }
   if(i>=3&&!opts.keep?.includes(k)){
    // Newly proposed, unnamed side lots can use a lighter builder. Never
    // silently exchange a player's model, a real lock or a named request.
    if(opts.suggest)for(const small of ['花圃','滑行邮局']){
     if(Object.values(plan).includes(small)||opts.ban?.includes(small))continue
     const w=work(build(small,style,variants[i]))
     if(w.parts.length<choices[0].parts)choices.push({...item(w,small,41+7-i),replacement:true})
    }
    if(opts.prune)choices.push(item(null,blank,100+7-i))
   }
  }
  pick=solve(rows,caps)
 }
 const tiles=pick.items.map(t=>t.work),changes=[]
 for(const [i,t] of pick.items.entries()){
  plan[roles[i]]=t.kind
  if(t.loss)changes.push({i,name:rows[i][0].kind,saved:rows[i][0].parts-t.parts,removed:!t.work,replacement:t.replacement?t.kind:null})
 }
 const keep=Array.isArray(opts.keep)?kinds.filter(n=>opts.keep.includes(n)):[]
 const bundle=pack(plan,tiles)
 if(bundle.quote.part_count!==pick.p||bundle.quote.total_cents!==price(pick.c))throw Error('合计与材料篮不符，请重新核算。')
 return {...bundle,plan,tiles,keep,variants,caps,locks:locked,changes,examined:pick.examined,before:{part_count:initial.p,total_cents:price(initial.c)},fits:within(bundle.quote,caps)}
}
function snapshot(result){
 return {format:'city-studio/1',file:root.StreetAlbumCore.encode(root.B,result.seed),plan:result.plan,variants:result.variants,locks:result.locks,caps:result.caps,keep:result.keep,groups:result.tiles.map(w=>w?.ranges.map(g=>g.length)||[])}
}
function restore(v){
 if(v?.format!=='city-studio/1'||!Array.isArray(v.locks))throw Error('不支持这份草稿。')
 const {lots}=root.StreetAlbumCore.decode(root.B,v.file)
 return compile(v.plan,{fixed:lots.map((l,i)=>{
  if(l.parts.length<2)return null
  // Restore actual group boundaries from the captured lengths, never invent geometry.
  const lengths=v.groups?.[i]
  if(!Array.isArray(lengths)||!lengths.every(n=>Number.isInteger(n)&&n>0)||lengths.reduce((a,b)=>a+b,0)!==l.parts.length)return l
  let at=0
  return {...l,ranges:lengths.map(n=>l.parts.slice(at,at+=n))}
 }),keep:v.keep,optimize:false,caps:v.caps,locks:v.locks,variants:v.variants})
}
const C={wordsOf,styles,kinds,categories,roles,custom,blank,order,main,edge,words,examples,initial,validate,preset,parse,constraints,propose,build,work,within,limits,compile,snapshot,restore}
root.StreetCity=C
if(typeof module!=='undefined')module.exports=C
})(globalThis)
