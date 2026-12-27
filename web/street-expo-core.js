// Shared rules for a street's daily exhibition. No simulation of other people's votes.
;(function(){
'use strict'
const P=typeof module==='object'&&module.exports?require('./street-social-core.js'):window.StreetPost
const insist=(ok,message,code='INVALID',status=400)=>{
 if(!ok)throw Object.assign(Error(message),{code,status})
}
function dayKey(d=new Date()){
 const pad=n=>String(n).padStart(2,'0')
 return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
}
function empty(){return {schema:1,day:'',version:0,items:[],retired:[],previous:null}}
const topics=['把风留下来','云上的家','小小旅行家','带一束光来','花开的地方','两种颜色的梦','一扇通往明天的门']
function theme(day){
 const serial=Math.floor(Date.parse(day+'T00:00:00Z')/86400000)
 return topics[serial%topics.length]
}
function collection(B){
 const result=[]
 function make(id,name,note,base,build){
  const parts=[{id:'91405',color:base,x:0,y:0,z:0,r:0}]
  const put=(id,c,x,z,y,r=0)=>parts.push({id,color:c,x,y,z,r})
  build(put)
  const clean=P.snapshot(B,parts)
  insist(B.check(clean).weak.length===0,'馆藏模型需要复核。')
  result.push({id,name,note,parts:clean,from:'馆藏',revision:B.revision(clean),votes:[],rank:0})
 }
 // Original shelf-size models. A daily opening always has three playable exhibits.
 make('balloon','云朵旅行家','在云和云之间，留下一条彩色航线。',322,p=>{
  for(const [x,z] of [[0,6],[2,11],[10,3],[9,12]]){
   p('3020',15,x,z,1);p('3068b',15,x+1,z,2)
  }
  for(const z of [6,8])p('3001',70,6,z,1)
  p('3031',19,6,6,4)
  for(const z of [6,9])p('3010',72,6,z,5)
  p('3031',14,6,6,8);p('3032',4,5,6,9);p('3958',4,5,5,10)
  p('3036',14,4,5,11);p('41539',15,4,4,12)
  for(let i=0;i<4;i++)p('3007',[4,15,14,4][i],4+i*2,4,13,1)
  for(let i=0;i<4;i++){
   p('3001',4,3,4+i*2,16);p('3001',4,9,4+i*2,16)
  }
  p('3007',14,7,4,16,1)
  for(let n=0;n<2;n++)for(let i=0;i<5;i++){
   const c=[4,15,14,15,4][i]
   p('2456',c,3+i*2,3+4*n,19+3*n,1);p('3001',c,3+i*2,9-6*n,19+3*n,1)
  }
  for(let i=0;i<4;i++)p('3007',[4,15,14,4][i],4+i*2,4,25,1)
  p('3958',4,5,5,28);p('3031',14,6,6,29);p('3068b',4,7,7,30)
 })
 make('theatre','星海剧院','金色台阶通往一场午夜首映。',72,p=>{
  // Three masses of different heights, with a setback crown and a striped marquee.
  for(const x of [2,8])p('3958',71,x,5,1)
  for(let i=0;i<4;i++)p('87079',71,4*i,13,1)
  // Tie the three masses together across the entire rear wall. Swap directions
  // every brick course and carry the gold mullions across the boundaries too.
  for(const y of [2,8])for(const z of [5,7])for(const x of [2,8])p('2456',1,x,z,y)
  for(const y of [5,11])for(let x=2;x<14;x+=2)p('3001',1,x,5,y,1)
  for(const x of [2,10]){
   for(const h of [2,5,8,11]){
    p('3004',191,x===2?2:13,9,h,1);p('3003',h===5||h===8?322:1,x+1,9,h)
    if(h===8)p('3004',191,x===2?5:10,9,h,1)
    else p('3003',191,x===2?5:9,9,h)
   }
   p('3032',191,x,5,14,1);p('3031',1,x,6,15);p('3068b',191,x+1,7,16)
  }
  for(let i=0;i<9;i++){
   const y=2+3*i
   if(i>=4)for(const d of [0,2])p('3001',1,6+(i%2?d:0),5+(i%2?0:d),y,i%2)
   if(i===2||i===6)p('3001',i===2?0:191,6,9,y)
   else{
    if(i>=4)for(const x of [6,9])p('3004',191,x,9,y,1)
    p('3003',i<2?0:i===8?14:322,7,9,y)
   }
  }
  p('3032',191,6,5,29,1);p('3031',1,6,6,30)
  p('3003',191,7,7,31);p('3022',14,7,7,34);p('3068b',15,7,7,35)
  p('3020',320,6,11,1);p('87079',4,6,11,2)
  for(const x of [0,14])for(const z of [6,10]){
   p('3003',288,x,z,1);p('3068b',2,x,z,4)
  }
 })
 make('garden','樱花茶亭','转过石桥，刚好够两个人喝一壶春天。',378,p=>{
  for(const x of [3,9])p('3958',19,x,4,1)
  for(const x of [4,12])for(const z of [4,8]){
   for(const y of [2,5,8])p('3003',320,x,z,y)
   p('3001',70,x===4?4:10,z,11)
  }
  for(const x of [6,10])p('3003',70,x,4,2)
  for(const z of [4,8]){
   p('2456',70,3,z,14);p('2456',70,9,z,14)
  }
  for(const x of [3,7,11])p('3035',288,x,3,17,1)
  for(const z of [4,6,8]){
   p('3001',288,z===6?10:4,z,18);p('2456',288,z===6?4:8,z,18)
  }
  p('3035',288,5,5,21)
  p('3034',320,5,6,22);p('4162',70,5,6,23);p('4162',70,5,7,23)
  for(const x of [4,12])for(const z of [3,10])p('3069b',191,x,z,18)
  p('3003',70,8,6,2);p('3068b',19,8,6,5)
  for(const x of [5,8,11])p('3068b',71,x,12,1)
  for(let i=0;i<3;i++)p('3003',70,1,11,1+3*i)
  p('3020',29,0,11,10);p('3031',29,0,10,11)
  p('3001',29,0,10,12);p('3003',15,0,12,12);p('3003',29,2,12,12)
  p('3068b',29,1,11,15)
 })
 return result
}
// Account for equivalent quarter-turns of square parts and alternative assembly order.
function fingerprint(B,parts){
 const arr=parts.map(p=>({...p,r:B.types[p.id].l===B.types[p.id].w?0:p.r}))
 arr.sort((a,b)=>a.y-b.y||a.z-b.z||a.x-b.x)
 return JSON.stringify(arr.map(p=>[p.id,p.color,p.x,p.y,p.z,p.r]))
}
function champion(items){
 let winner=null
 for(const item of items){
  if(!item.votes.length)continue
  if(!winner||item.votes.length>winner.votes.length||
    item.votes.length===winner.votes.length&&item.rank<winner.rank)winner=item
 }
 return winner
}
function createGallery(B){
 const opening=collection(B)
 function dispatch({state,day,me,lots,action,payload:p,commit,nonce,signature}){
  insist(state?.schema===1,'展览存档版本不兼容。','EXPO_VERSION',409)
  insist(P.object(p),'缺少展览参数。')
  function save(changes){
   const next={...state,...changes,version:state.version+1}
   commit(next);state=next
  }
  const digest=parts=>signature(fingerprint(B,parts))
  if(state.day!==day){
   const prior=champion(state.items)
   const consecutive=Date.parse(day)-Date.parse(state.day)===86400000
   const previous=prior&&consecutive?{id:'previous',day:state.day,name:prior.name,from:prior.from,note:prior.note,
    revision:prior.revision,parts:prior.parts,tally:prior.votes.length}:null
   const items=opening.map(g=>({...g,signature:digest(g.parts)}))
   save({day,previous,items,retired:[]})
  }
  const stamp=()=>day+'/'+state.version
  function overview(extra={}){
   const winner=champion(state.items)
   const exhibits=state.items.map(c=>({id:c.id,name:c.name,from:c.from,note:c.note,size:c.parts.length,
    revision:c.revision,tally:c.votes.length,voted:c.votes.includes(me.id),mine:c.owner===me.id,
    star:c===winner,original:!!c.owner}))
   if(state.previous){
    const {parts,...meta}=state.previous
    exhibits.push({...meta,size:parts.length,archive:true})
   }
   return {day,theme:theme(day),stamp:stamp(),exhibits,...extra}
  }
  function find(id){
   const item=state.items.find(g=>g.id===id)
   insist(item,'这件作品已经离开展台，请刷新。','NO_EXHIBIT',404)
   return item
  }
  if(action==='status')return p.stamp===stamp()?{stamp:stamp()}:overview()
  insist(p.day===day,'新一天的展览已经开场，请刷新后再试。','EXPO_DAY',409)
  if(action==='fetch'){
   insist(Array.isArray(p.ids)&&p.ids.length>0&&p.ids.length<=3,'请选择 1 至 3 个展台。')
   return {day,models:[...new Set(p.ids)].map(id=>{
    const item=id==='previous'&&state.previous?state.previous:find(id)
    return {id,parts:item.parts,revision:item.revision}
   })}
  }
  if(action==='vote'){
   const item=find(p.id)
   if(item.votes.includes(me.id))return overview({id:item.id,again:true})
   insist(item.votes.length<256,'这个展台的票箱已满。')
   const update={...item,votes:[...item.votes,me.id],rank:state.version+1}
   save({items:state.items.map(c=>c===item?update:c)})
   return overview({id:item.id})
  }
  if(action==='withdraw'){
   const item=find(p.id)
   insist(item.owner===me.id,'只有送展人可以撤展。','NOT_EXHIBITOR',403)
   // Re-posting cannot reset the vote count or give the same piece a second ballot.
   save({items:state.items.filter(c=>c!==item),retired:[...state.retired,item.signature]})
   return overview()
  }
  if(action==='publish'){
   const note=P.words(p.note,44)
   let name,parts
   if(p.kind==='lot'){
    insist(typeof p.key==='string'&&/^[0-7]$/.test(p.key),'地块编号无效。')
    const l=lots.find(item=>item.key===p.key)
    insist(l&&l.version===p.version&&B.revision(l.parts)===p.revision,'原作已有更新，请重新选一版。','LOT_CHANGED',409)
    name=P.words(l.name,32,true);parts=P.snapshot(B,l.parts)
   }else{
    insist(p.kind==='work','请选择街景或作品架图纸。')
    name=P.words(p.name,32,true)
    insist(!/[&"'\\]/.test(name),'请检查作品名称的特殊符号。')
    parts=P.snapshot(B,p.parts)
   }
   const sig=digest(parts)
   const same=state.items.find(item=>item.signature===sig)
   if(same)return overview({id:same.id,again:true})
   insist(!state.retired.includes(sig),'这份图纸今天已经撤展，请明天再来。','RETIRED',409)
   insist(state.items.filter(item=>item.owner===me.id).length<3,'每人同时可展出 3 件作品。','EXPO_LIMIT',409)
   insist(state.items.length<27&&state.retired.length<96,'今天的展位已满，请等明天开新展。','EXPO_FULL',409)
   const id=nonce()
   const entry={id,signature:sig,name,parts,note,from:me.name,owner:me.id,revision:B.revision(parts),votes:[],rank:0}
   save({items:[entry,...state.items]})
   return overview({id})
  }
  insist(false,'未知展览操作。')
 }
 return {opening,dispatch}
}
const tools={createGallery,dayKey,empty,theme,fingerprint}
if(typeof module==='object'&&module.exports)module.exports=tools
else window.StreetExhibits=tools
})()
