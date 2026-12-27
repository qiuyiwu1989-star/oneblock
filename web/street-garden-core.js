// A plot holds a compact seed. The street, the flower album and the kit
// instruction sheet all derive the same connected model from these traits.
;(function(root){
'use strict'
const flowers=['向日葵','郁金香','雏菊','星星花','山茶','铃兰']
const inks={'向阳黄':[14,191],'桃粉':[29,4],'樱桃红':[4,320],'晴空蓝':[322,1],'雪白':[15,19],'紫藤':[85,29],'金橙':[25,4],'薄荷':[378,288],'极夜蓝':[1,85],'春绿':[27,2]}
const hearts={'巧克力':70,'花蜜黄':191,'牛奶白':15,'橘子色':25,'桃红':4,'深紫':85}
const pots={'赤陶':484,'奶油':19,'草莓':320,'海盐':322,'湖绿':378,'月白':15}
const greens={'青柠':[27,2],'松林':[2,288],'鼠尾草':[378,288]}
const heights=['矮','中','高']
const enums={flower:flowers,petal:Object.keys(inks),heart:Object.keys(hearts),pot:Object.keys(pots),leaf:Object.keys(greens),height:heights}
const traits=Object.entries(enums)
const stock=[[0,0,0,0,0,1],[1,2,1,5,1,2],[2,4,1,3,2,0],[3,3,2,1,1,1],[4,1,1,2,2,0],[5,5,2,4,0,1]]
const presets=stock.map(row=>Object.fromEntries(row.map((n,i)=>[traits[i][0],traits[i][1][n]])))
function seed(a){
 const out={}
 for(const [k,table] of traits){
  if(!table.includes(a?.[k]))throw Error('这粒种子缺少'+k+'属性。')
  out[k]=a[k]
 }
 return out
}
function validate(a){return seed(a)}
// Explicit botanical choices take precedence over suggestions from a model.
// Strip pot, leaf and centre phrases before interpreting any remaining hue.
function wish(base,text){
 const result=seed(base)
 const matchers={
  pot:[[/白/,'月白'],[/乳|米|奶|香草/,'奶油'],[/蓝|海盐/,'海盐'],[/红|粉|草莓/,'草莓'],[/棕|陶|橘|橙/,'赤陶'],[/青|绿/,'湖绿']],
  heart:[[/白/,'牛奶白'],[/金|黄/,'花蜜黄'],[/橘|橙/,'橘子色'],[/紫/,'深紫'],[/红|桃/,'桃红'],[/巧克力|深|棕|黑|褐/,'巧克力']],
  leaf:[[/深|墨|松/,'松林'],[/浅|柠|嫩/,'青柠'],[/鼠尾|灰|薄荷/,'鼠尾草']],
  petal:[[/桃|粉/,'桃粉'],[/金橙|橙|橘/,'金橙'],[/薄荷|浅绿/,'薄荷'],[/黄|金色/,'向阳黄'],[/雪白|白色|白花/,'雪白'],[/红/,'樱桃红'],[/深蓝|极夜/,'极夜蓝'],[/蓝/,'晴空蓝'],[/紫/,'紫藤'],[/绿色/,'春绿']]
 }
 function match(k,t){const hit=matchers[k].find(([re])=>re.test(t));if(hit)result[k]=hit[1]}
 for(let clause of String(text).split(/[ 。、，,；;！!]/)){
  if(!clause||/不要|不想|排除|不用|去掉/.test(clause))continue
  for(const f of flowers)if(clause.includes(f))result.flower=f
  if(/矮|低一点|短一点/.test(clause))result.height='矮'
  if(/高大|高一|高高|高杆|长高|更高/.test(clause))result.height='高'
  if(/中等|中高/.test(clause))result.height='中'
  const hue='(?:薄荷绿?|黄金|海盐蓝?|奶油|鼠尾草|金橙|草莓|巧克力|青柠|松林|赤陶|极夜蓝?|[玫樱浅深亮天嫩乳桃湖月粉墨雪]?[青绿橙橘桃米褐蓝红黄白紫灰棕黑粉])色?'
  for(const [k,part] of [['pot','花盆|小盆|陶盆|盆子'],['heart','花心|花芯|花蕊'],['leaf','叶子|叶片|叶色']]){
   clause=clause.replace(new RegExp('('+hue+')的?小?(?:'+part+')|(?:'+part+')(?:想要|换|改|做|变|用|是|为|成|要|选){0,3}('+hue+')','g'),(m,a,b)=>{match(k,a||b);return ''})
  }
  match('petal',clause)
 }
 return seed(result)
}
function name(a){return a.petal+a.flower}
function code(a){return traits.map(([k,list])=>list.indexOf(a[k])).join('')}
function decode(s){
 if(!/^[0-9]{6}$/.test(s))throw Error('请输入六位花种编号。')
 return seed(Object.fromEntries(traits.map(([k,v],i)=>[k,v[+s[i]]])))
}
function random(s){
 let a=(s|0)^0x765432
 return n=>{a^=a<<13;a^=a>>>17;a^=a<<5;return (a>>>0)%n}
}
function breed(a,b,turn){
 const next=random(turn),genes=traits.map(([k])=>next(2)?a[k]:b[k])
 const pick=next(traits.length),other=(pick+next(traits.length-1)+1)%traits.length
 genes[pick]=a[traits[pick][0]];genes[other]=b[traits[other][0]]
 const choices=traits.map((v,i)=>i).filter(i=>i!==pick&&i!==other)
 const mutation=choices[next(choices.length)],list=traits[mutation][1]
 genes[mutation]=list[(list.indexOf(genes[mutation])+next(list.length-1)+1)%list.length]
 return seed(Object.fromEntries(traits.map(([k],i)=>[k,genes[i]])))
}
// Read rows from stem to tip. Each letter is two studs wide. Dots
// intentionally leave gaps between petals. The front corolla projects
// a second two studs beyond the central disc, supported by cross plates.
const profiles=[
 ['ss','aaaa','aaaaa','aahhaa','aahhhaa','ashhhsa','aahhhaa','sahhas','aaaaa','aaaa','aa','aa'],
 ['ss','ssss','aaaaa','aassaa','aassaa','asaasa','asaasa','a.aa.a','a.aa.a','..aa..'],
 ['aa','aaaa','aaaaa','ahhha','aahhhaa','aahhhaa','ahhha','aaaaa','aaaa','aa','aa'],
 ['ss','aaaa','aaaaaa','aaaaa','aahhaa','aahhhaa','aaaaaa','aaaaa','aaa','aa','aa'],
 ['ss','ssss','aaaaa','aassaa','aasasaa','aahhhsa','asahasa','asaasa','asasa','aaaa','aa'],
 ['ss','aaaa','aaaaaa','aaaaaaa','aahhhaa','aahhhaa','ahhha','asssa','aaaa','aaa','aa']
]
function kit(raw,stage=2){
 const def=seed(raw),{brick:b,plate:p,tile:t,parts,finish}=root.brickwork(root.B,19)
 const [petal,shade]=inks[def.petal],[leaf,dark]=greens[def.leaf]
 const pot=pots[def.pot],heart=hearts[def.heart],band=pot===15?19:15
 const id=flowers.indexOf(def.flower)
 t(71,0,14,1,16,2);t(15,0,13,1,16)
 p(378,1,1,1,14,12)
 p(288,2,2,2,12,10)
 p(71,3,3,3,10,8)
 for(const side of [2,12]){
  t(19,side,11,3,2);t(19,side,2,3,2)
  for(const z of [4,7])p(27,side===2?2:13,z,3,1,2)
  p(15,side===2?2:13,7,4)
 }
 const base=parts.length
 p(pot,4,4,4,8,6)
 p(pot,4,4,5,8,6,true)
 for(const x of [4,6,8,10])b(pot,x,4,6,2,6)
 p(band,4,4,9,8,6)
 p(pot,3,4,10,10,6)
 p(pot,3,3,11,10,8,true)
 p(70,4,4,12,8,6)
 for(const x of [4,10])t(28,x,4,13,2,2)
 for(const x of [4,10])p(dark,x,8,13,2,2)
 const sprout=13
 if(!stage){
  b(dark,7,6,13,2,2);p(leaf,6,6,16,4,2)
  t(leaf,6,6,17,2,2);p(leaf,8,6,17,2,2)
  return {name:'萌芽',parts:finish(),base,sprout,def}
 }
 let y=13
 b(dark,7,5,y,2,4);y+=3
 const extra=heights.indexOf(def.height)
 for(let j=0;j<extra;j++){b(dark,7,5,y,2,4);y+=3}
 // Staggered foliage. A 2×4 cantilever reaches two studs and the next
 // layer continues it. No disconnected tip, even before the flower opens.
 for(const side of [0,1]){
  const z=side?5:7,back=side?7:5
  const pos=(start,w)=>side?16-start-w:start
  p(dark,pos(5,4),z,y,4,2);p(dark,7,back,y,2,2);y++
  p(leaf,pos(3,4),z,y,4,2);p(dark,7,5,y,2,4);y++
  p(leaf,pos(2,4),z,y,4,2);p(dark,7,5,y,2,4);y++
  p(leaf,pos(2,2),z,y,2,2);t(leaf,pos(4,2),z,y,2,2)
  p(dark,7,5,y,2,4);y++
  t(leaf,pos(2,2),z,y,2,2)
  b(dark,7,5,y,2,4);y+=3
 }
 const bud=y
 for(const z of [5,7])p(dark,6,z,y,4,2)
 y++
 const profile=stage===1?['aa','aa']:profiles[id]
 const colors={a:petal,s:shade,h:heart,A:petal}
 function pixels(row,z,y){
  const start=8-row.length,irow=row.toLowerCase()
  for(let i=0,j;i<irow.length;i=j){
   j=i+1
   while(j<irow.length&&irow[j]===irow[i])j++
   if(irow[i]!=='.'){
    // Long runs divide symmetrically at their broadest point.
    const c=colors[irow[i]],w=2*(j-i),x=start+2*i
    if(w===14){b(c,x,z,y,4,2);b(c,x+4,z,y,6,2);b(c,x+10,z,y,4,2)}
    else if(w===12){b(c,x,z,y,6,2);b(c,x+6,z,y,6,2)}
    else if(w===8){b(c,x,z,y,4,2);b(c,x+4,z,y,4,2)}
    else b(c,x,z,y,w,2)
   }
  }
 }
 // Use 2×4 bridges to carry the flared front rim, then interlock
 // it with the heart. Narrow seams in front never carry the whole head.
 profile.forEach((row,i)=>{
  const width=row.length*2,from=8-row.length
  const project=stage===2&&i===2
  const back=row.replace(/[ahs]/g,'a')
  if(i===0){
   b(stage===1?leaf:shade,6,5,y,4,4)
  }else{
   if(!row.includes('.')&&width===12&&i>3){
    for(const x of [2,6,10])b(shade,x,5,y,4,2)
   }else pixels(back,5,y)
   if(project){
    for(const j of [0,1])p(petal,from,7,y+j,width,2)
    for(const x of [6,8])p(petal,x,7,y+2,2,4)
    for(const x of [from,10])p(petal,x,7,y+2,(width-4)/2,2)
   }else pixels(row,7,y)
   if(i===3){
    for(const x of [4,8])p(petal,x,9,y,4,2)
    p(petal,4,9,y+1,8,2)
    p(petal,4,9,y+2,8,2)
   }
   if(i===4||i===5||i===6){
    const w=id===1?4:id===4?6:id===5?4:i===5?8:6
    const c=id===1?petal:id===4?shade:id===5?i===6?petal:heart:heart
    if(i===5&&id===4){b(c,5,9,y,2,2);b(heart,7,9,y,2,2);b(c,9,9,y,2,2)}
    else b(c,8-w/2,9,y,w,2)
   }
   if(i===7)p(petal,6,9,y,4,2)
   if(id===1&&i===7){p(shade,6,9,y+1,4,2);p(heart,6,9,y+2,4,2)}
  }
  y+=3
 })
 return {name:name(def),source:'街角花圃',parts:finish(),base,sprout,bud,def}
}
const grow=120000
function state(){return {version:0,beds:Array(8).fill(null)}}
const millis=(f,now)=>Math.max(0,f.time+grow-Math.min(2,f.water.length+(f.bees?1:0))*grow/2-now)
function stage(f,now){
 const left=millis(f,now)
 return left===0?2:left<=grow/2?1:0
}
function cards(id){
 const deck=Array.from({length:12},(_,i)=>i%6),next=random(id*89)
 for(let i=11;i>0;i--){const j=next(i+1);[deck[i],deck[j]]=[deck[j],deck[i]]}
 return deck
}
function solved(id,trail){
 if(!Array.isArray(trail)||trail.length<12||trail.length>1024||trail.length%2)return false
 const seen=new Set(),deck=cards(id)
 for(let j=0;j<trail.length;j+=2){
  const a=trail[j],b=trail[j+1]
  if(a===b||![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<12&&!seen.has(i)))return false
  if(deck[a]===deck[b]){seen.add(a);seen.add(b)}
 }
 return seen.size===12
}
function action(s,me,request,now=Date.now(),local=false){
 const {act,k,id}=request
 function need(v,msg){if(!v)throw Error(msg)}
 if(act==='list')return s
 need(Number.isInteger(k)&&k>=0&&k<s.beds.length,'先选一块花圃。')
 const current=s.beds[k],bed=current&&{...current},next={version:s.version+1,beds:s.beds.slice()}
 need((bed?.id??0)===id,'花圃刚有变化，重新看看吧。')
 if(act==='plant'){
  need(!bed,'这里已经种了花。')
  need(local||s.beds.filter(f=>f?.owner===me.id).length<3,'一条共建街上每人三盆，给其他街坊留些空位吧。')
  next.beds[k]={id:next.version,time:now,owner:me.id,by:me.name,seed:seed(request.seed),water:[],bees:false}
 }else{
  need(bed,'这里还是空的。')
  if(act==='dig'){
   need(bed.owner===me.id,'只有种花人可以移走花。')
   next.beds[k]=null
  }else{
   need(stage(bed,now)<2,'花已经开了，来收种子吧。')
   if(act==='water'){
    need(!bed.water.includes(me.id),'你已经浇过这盆花了。')
    bed.water=bed.water.concat(me.id)
   }else if(act==='bees'){
    need(!bed.bees&&solved(bed.id,request.moves),'请重新为蜜蜂找到全部花对。')
    bed.bees=true
   }else throw Error('未知的花圃动作。')
   next.beds[k]=bed
  }
 }
 return next
}
function view(s,me,now=Date.now()){
 return {now,version:s.version,beds:s.beds.map(f=>f?{id:f.id,time:f.time,by:f.by,seed:f.seed,bees:f.bees,mine:f.owner===me.id,watered:f.water.includes(me.id),water:f.water.map(()=>1)}:null)}
}
const core={wish,enums,traits,flowers,inks,greens,pots,hearts,heights,presets,seed,validate,name,code,decode,breed,kit,grow,state,stage,millis,cards,solved,action,view}
root.StreetGardenCore=core
if(typeof module!=='undefined')module.exports=core
})(typeof window==='undefined'?globalThis:window)
