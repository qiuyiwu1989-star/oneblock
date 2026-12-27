// A 6 x 6 tabletop sliding puzzle. The same board descriptor drives play,
// paper cards and a detachable physical courier, even offline.
;(function(root){
'use strict'
const side=6,count=36,delta=[-6,1,6,-1],arrows='↑→↓←'
const marks='SABC',tones=[14,4,1,27],names=['出发','红站','蓝站','绿站']
const orders=['ABC','ACB','BAC','BCA','CAB','CBA']
const themes=[
 ['潮汐邮局',322,1,15,25,191],['樱花电车',29,320,15,4,25],['松林夜班',378,288,19,70,14],
 ['秋日橘巷',25,70,19,484,14],['雪山速递',71,1,15,322,14],['星际信使',85,1,15,29,191]
]
const x=i=>i%6,z=i=>Math.floor(i/6),cell=i=>'ABCDEF'[x(i)]+(z(i)+1)
const dest=i=>({x:2+x(i)*2,z:3+z(i)*2})
const mix=n=>{n=Math.imul(n^n>>>16,0x7feb352d);n=Math.imul(n^n>>>15,0x846ca68b);return (n^n>>>16)>>>0}
const rng=n=>()=>mix(n=(n+0x9e3779b9)>>>0)/4294967296
function validate(plan){
 const {map,theme}=plan||{}
 if(!Number.isInteger(theme)||!themes[theme])throw Error('请选择一种邮局配色。')
 if(typeof map!=='string'||map.length!==36||/[^.XABCS]/.test(map))throw Error('邮路需要一张完整的 6 × 6 地图。')
 for(const ch of marks)if(map.split(ch).length!==2)throw Error('每个站点只能有一个。')
 return {theme,map}
}
function stops(map){
 const arr=new Int8Array(count*4)
 for(let i=0;i<count;i++){
  for(let d=0;d<4;d++){
   let j=i
   if(map[i]!=='X')for(let k=0;k<side;k++){
    const to=j+delta[d]
    if(to<0||to>=count||Math.abs(x(to)-x(j))>1||map[to]==='X')break
    j=to
   }
   arr[4*i+d]=j
  }
 }
 return arr
}
function graph(t){
 const lengths=Array.from({length:count},()=>new Int8Array(count).fill(-1)),prior=lengths.map(a=>a.slice()),q=new Int8Array(count)
 for(let start=0;start<count;start++){
  let head=0,end=1
  q[0]=start;lengths[start][start]=0
  while(head<end){
   const pos=q[head++]
   for(let d=0;d<4;d++){
    const to=t[4*pos+d]
    if(lengths[start][to]!==-1)continue
    q[end++]=to
    lengths[start][to]=lengths[start][pos]+1
    prior[start][to]=4*pos+d
   }
  }
 }
 function path(a,b){
  if(lengths[a][b]<0)return null
  let code=''
  while(b!==a){
   const n=prior[a][b]&255
   code=String(n%4)+code;b=Math.floor(n/4)
  }
  return code
 }
 return {lengths,path}
}
function routes(plan){
 const {map}=validate(plan),t=stops(map),g=graph(t)
 function solve(route,start=map.indexOf('S')){
  let seq='',p=start
  for(const ch of route){
   const end=map.indexOf(ch),leg=g.path(p,end)
   if(leg===null)return null
   seq+=leg;p=end
  }
  return seq
 }
 const cards=[...orders,...orders.map(s=>s+'S')].map((order,i)=>{
  const trace=solve(order)
  return {i,order,trace,steps:trace?.length??0}
 })
 const unreachable=cards.find(c=>!c.trace)
 const best=unreachable?0:Math.min(...cards.map(s=>s.steps))
 return {cards,t,solve,valid:!unreachable,best}
}
function text(trace){return Array.from(trace,d=>arrows[Number(d)]).join('')}
function verify(plan,card,trace,required=true){
 if(typeof trace!=='string'||trace.length>192||/[^0123]/.test(trace)||!Number.isInteger(card))throw Error('请检查行走记录。')
 const {cards,t,valid}=routes(plan)
 const order=cards[card]?.order
 if(!valid||!order)throw Error('这条路线还没有通过检查。')
 const start=plan.map.indexOf('S'),way=[start]
 let next=0
 for(const d of trace){
  const s=way.at(-1),to=t[s*4+Number(d)]
  if(s===to||next>=order.length)throw Error('行走记录中有无效步骤。')
  if(plan.map[to]===order[next])next++
  way.push(to)
 }
 const done=next===order.length
 if(required&&!done)throw Error('请按顺序停靠全部站点。')
 return {order,way,next,done,pos:way.at(-1),trace}
}
function generate(seed=0,theme=0,skill=1){
 const rand=rng(Number(seed)>>>0),target=[5,9,13][skill]||9
 let best=null,gap=Infinity
 for(let trial=0;trial<52;trial++){
  const a=Array.from({length:count},(_,i)=>i)
  for(let i=count-1;i>0;i--){
   const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]
  }
  const wall=new Set(a.slice(0,4+Math.floor(rand()*6)))
  const row=a.map((_,i)=>wall.has(i)?'X':'.')
  const t=stops(row),{lengths:l}=graph(t)
  const playable=a.filter(i=>!wall.has(i)&&l[i].every((n,j)=>n<0||l[j][i]>=0)&&l[i].filter(n=>n>0).length>=8)
  if(playable.length<4)continue
  for(let r=0;r<48;r++){
   const p=[]
   for(let k=0;k<4;k++){
    const choices=playable.filter(i=>!p.includes(i)&&(!p.length||l[p[0]][i]>0))
    if(!choices.length)break
    p.push(choices[Math.floor(rand()*choices.length)])
   }
   if(p.length<4)continue
   const [s,b,c,d]=p,len=l[s][b]+l[b][c]+l[c][d]
   const score=Math.abs(len-target)*7+(z(s)<3?2:0)+(x(s)>=4?1:0)+Math.max(0,15-l[s].filter(v=>v>0).length)*.25
   if(score>=gap)continue
   const next=row.slice()
   p.forEach((n,k)=>next[n]=marks[k])
   best={theme,map:next.join('')};gap=score
   if(!score)break
  }
  if(!gap)break
 }
 if(!best)best={theme,map:'S....A......'+'............'+'......B....C'}
 return validate(best)
}
function change(plan,key,i){
 const a=validate(plan)
 if(!Number.isInteger(i)||i<0||i>=36)throw Error('请点地图里的格子。')
 const row=a.map.split('')
 if(key==='X'||key==='.'){
  if(marks.includes(row[i]))throw Error('先用站点画笔移动这里的站牌。')
  row[i]=key==='X'&&row[i]!==key?'X':'.'
 }else if(marks.includes(key)&&key.length===1){
  const j=row.indexOf(key)
  row[j]=marks.includes(row[i])?row[i]:'.';row[i]=key
 }else throw Error('请先选一种画笔。')
 return validate({...a,map:row.join('')})
}
// The short code contains 36 obstacle bits, four positions, a palette and
// a card index. Names, invitations and player data are never encoded.
function encode(plan,card=0){
 const {map,theme}=validate(plan)
 if(!Number.isInteger(card)||card<0||card>11)throw Error('请选择第 1 至 12 张任务卡。')
 const bits=Array.from(map,(ch,i)=>ch==='X'?2**i:0).reduce((a,b)=>a+b)
 return ('p'+theme+card.toString(36)+'-'+bits.toString(36).padStart(7,'0')+'-'+Array.from(marks,k=>map.indexOf(k).toString(36)).join('')).toUpperCase()
}
function decode(str){
 const s=String(str).trim().toUpperCase(),e=Error('邮路口令有误，请完整粘贴。')
 const m=s.match(/^P([0-5])([0-9AB])-([A-Z0-9]{7})-([A-Z0-9]{4})$/)
 if(!m)throw e
 const bits=parseInt(m[3],36),row=Array.from({length:36},(_,i)=>Math.floor(bits/2**i)%2?'X':'.')
 for(let i=0;i<4;i++)row[parseInt(m[4][i],36)]=marks[i]
 const card=parseInt(m[2],36),plan=validate({theme:+m[1],map:row.join('')})
 if(encode(plan,card)!==s||!routes(plan).valid)throw e
 return {plan,card}
}
function compile(plan,preview){
 const {theme,map}=validate(plan),B=root.B
 if(!preview&&!routes(plan).valid)throw Error('请先修通十二条邮路。')
 const [name,tint,dark,cream,roof,sun]=themes[theme]
 const {parts,brick:b,plate:p,tile:t,finish}=root.brickwork(B,378)
 // A smooth inset 12 x 12 field. The physical courier is lifted and placed
 // between stops, so moulding clearances and friction do not decide a move.
 for(let i=0;i<count;i++){
  const {x:a,z:j}=dest(i),m=marks.indexOf(map[i])
  if(map[i]==='X'){
   b(dark,a,j,1,2,2);p(tint,a,j,4,2,2)
  }else t(m>=0?tones[m]:(x(i)+z(i))%2?15:19,a,j,1,2,2)
 }
 for(const j of [2,15]){
  b(dark,0,j,1,16,1);t(tint,0,j,4,16,1)
 }
 for(const i of [0,14]){
  b(dark,i,3,1,2,12)
  for(let j=0;j<6;j++){
   if(j===0||j===5)p(tint,i,3+j*2,4,2,2)
   else t(tint,i,3+j*2,4,2,2)
  }
 }
 // A miniature railway terminus with two rows of lit windows. Nothing at the
 // back extends above the board or below the station with a loose connection.
 b(dark,0,0,1,12,2);p(cream,0,0,4,12,2)
 for(let k=0;k<3;k++){
  const a=k*4,top=k===1?2:1
  for(let l=0;l<top;l++){
   const y=5+l*5
   b(cream,a,0,y,4,1)
   for(const u of [0,2])p(cream,a+u,1,y,2,1)
   p(k===1?sun:322,a,1,y+1,4,1)
   p(dark,a,1,y+2,4,1)
   p(tint,a,0,y+3,4,2);p(cream,a,0,y+4,4,2)
  }
  const y=5+5*top
  p(roof,a,0,y,4,2);p(roof,a+1,0,y+1,2,2)
  if(k===1){b(cream,a+1,0,y+2,2,2);p(sun,a+1,0,y+5,2,2)}
 }
 p(dark,12,0,1,4,2)
 p(tint,12,0,2,2,2)
 // The only removable group is physically parked in the north-east dock.
 p(14,14,0,2,2,2);p(15,14,0,3,2,2)
 p(0,14,1,4,2,1);p(15,14,0,4,2,1);t(14,14,0,5,2,2)
 finish()
 const courier=q=>q.x===14&&q.z<2&&q.y>=2
 const pawn=parts.filter(courier),field=parts.filter(q=>!courier(q))
 const review=root.streetReview(parts)
 if(review.checks.length||review.weak)throw Error('棋盘有支撑不足的积木。')
 return {name,parts,field,pawn,source:'滑行邮局',revision:B.revision(parts),steps:B.steps(parts).length,code:encode(plan),plan}
}
function build(plan){return compile(plan,false)}
function recognize(parts){
 const B=root.B
 if(!Array.isArray(parts)||parts.length<70||parts.length>180)return null
 const row=[]
 for(let i=0;i<36;i++){
  const d=dest(i),p=parts.find(q=>q.y===1&&q.x===d.x&&q.z===d.z)
  if(!p)return null
  if(String(p.id)==='3003')row.push('X')
  else if(String(p.id)==='3068b')row.push(marks[tones.indexOf(p.color)]||'.')
  else return null
 }
 try{
  const p=parts.find(q=>q.x===0&&q.z===3&&q.y===4),theme=themes.findIndex(v=>v[1]===p?.color)
  const spec={map:row.join(''),theme},model=build(spec)
  if(model.parts.length===parts.length&&model.parts.every((m,i)=>['id','color','x','z','y','r'].every(k=>m[k]===parts[i][k])))return spec
 }catch{}
 return null
}
// Repair only obstacles. Never move a station without the player's action.
function repair(plan,maxEdits=2){
 const a=validate(plan)
 const candidates=[]
 for(let i=0;i<count;i++)if(!marks.includes(a.map[i]))candidates.push(i)
 const valid=p=>{
  const g=graph(stops(p.map)).lengths
  const cells=Array.from(marks,k=>p.map.indexOf(k))
  return cells.every(i=>cells.every(j=>g[i][j]>0||i===j))
 }
 if(valid(a))return {plan:a,cells:[]}
 for(let depth=1;depth<=Math.min(2,maxEdits);depth++){
  let best=null
  function walk(p,cells,start){
   if(cells.length===depth){
    if(!valid(p))return
    const r=routes(p),score=Math.abs(r.cards[0].steps-8)+Math.abs(r.best-6)*.2
    if(!best||score<best.score)best={plan:p,cells,score}
    return
   }
   for(let i=start;i<candidates.length;i++)walk(change(p,'X',candidates[i]),[...cells,candidates[i]],i+1)
  }
  walk(a,[],0)
  if(best)return best
 }
 return null
}
const api={preview:plan=>compile(plan,true),repair,side,count,marks,tones,names,themes,orders,arrows,text,stops,routes,verify,generate,build,recognize,validate,change,encode,decode,cell,dest}
root.PostRide=api
if(typeof module!=='undefined')module.exports=api
})(typeof window!=='undefined'?window:globalThis)
