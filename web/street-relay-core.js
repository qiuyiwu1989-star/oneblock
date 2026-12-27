// One verified blueprint per table. A row is one real instruction step: all
// independent placements in that step can be accepted in any order.
;(function(){
'use strict'
const P=typeof module==='object'&&module.exports?require('./street-social-core.js'):window.StreetPost
function need(ok,msg,code='INVALID',status=400){
 if(!ok)throw Object.assign(Error(msg),{code,status})
}
const empty=()=>({schema:1,rounds:[]})
function kits(B){
 const models={}
 function make(key,name,base,build){
  const parts=[{id:'91405',color:base,x:0,y:0,z:0,r:0}]
  build((id,color,x,z,y,r=0)=>parts.push({id,color,x,y,z,r}))
  const clean=P.snapshot(B,parts)
  need(B.check(clean).weak.length===0,'小套装需要复核。')
  models[key]={key,name,parts:clean,revision:B.revision(clean)}
 }
 make('parcel','莓红礼盒',212,p=>{
  for(let i=0;i<3;i++)p('2456',i===1?15:4,5+2*i,5,1,1)
  for(let i=0;i<3;i++)p('2456',i===1?15:4,5,5+2*i,4)
  p('3958',4,5,5,7)
  p('3068b',14,6,7,8);p('3068b',14,8,7,8)
  p('3068b',15,7,5,8);p('3068b',15,7,9,8)
 })
 make('duck','湖心小鸭',322,p=>{
  for(const [x,z] of [[0,6],[11,12]])p('2431',15,x,z,1)
  for(const z of [6,8])p('3007',14,4,z,1)
  for(const x of [4,10])p('3068b',191,x,7,4)
  for(const x of [6,8])p('3001',14,x,6,4,1)
  p('3001',14,6,7,7);p('3001',25,6,9,7)
  p('3001',14,6,7,10)
  p('3005',0,6,9,10);p('3004',14,7,9,10);p('3005',0,9,9,10)
  p('87079',14,6,8,13)
 })
 make('friend','夜班小助手',71,p=>{
  for(const x of [4,8])p('3001',72,x,6,1)
  for(const x of [4,8])p('3001',0,x,8,1)
  for(const z of [6,8])p('2456',322,5,z,4)
  for(const x of [3,11])p('3003',14,x,7,4)
  p('2456',322,5,6,7)
  for(const x of [5,9])p('3003',322,x,8,7)
  p('3003',4,7,8,7)
  for(const z of [6,8])p('3034',15,4,z,10)
  p('3007',15,4,6,11)
  for(const x of [4,11])p('3004',15,x,8,11,1)
  for(const x of [5,9])p('3003',0,x,8,11)
  p('3003',322,7,8,11)
  p('3035',15,4,6,14)
  p('3022',322,7,7,15);p('3003',4,7,7,16);p('3068b',14,7,7,19)
 })
 return models
}
function choices(B,p,i){
 const t=B.types[p.id]
 const options=Object.values(B.types).filter(u=>u.id!=='91405'&&u.id!==p.id&&u.family===t.family&&B.ids(u.id,p.color).length)
  .sort((a,b)=>Math.abs(a.l-t.l)+Math.abs(a.w-t.w)-Math.abs(b.l-t.l)-Math.abs(b.w-t.w))
 const colors=B.swatches.filter(c=>c!==p.color&&B.ids(p.id,c).length)
 const near=options[(i+p.x)%Math.min(3,options.length)]
 const tokens=[{id:p.id,color:p.color},{id:p.id,color:colors[(i*17+p.z)%colors.length]},
  near?{id:near.id,color:p.color}:{id:p.id,color:colors[(i*17+p.z+1)%colors.length]}]
 // A deterministic shuffle keeps the choices stable across retries and re-joins.
 const k=(i*13+p.x*7+p.z+p.y)%3
 if(i%2)[tokens[1],tokens[2]]=[tokens[2],tokens[1]]
 return tokens.slice(k).concat(tokens.slice(0,k))
}
function totals(table,me){
 const actors=table.people.map(u=>({name:u.name,me:u.id===me.id,count:0}))
 let count=0,last=-1,chain=0,best=0
 for(const event of table.events){
  count+=event.cells.length
  actors[event.actor].count+=event.cells.length
  chain=last!==event.actor?chain+1:1
  last=event.actor;best=Math.max(best,chain)
 }
 return {actors,count,chain,best}
}
function createBench(B){
 const boxes=kits(B)
 function dispatch({state,me,lots,action,payload:p,commit,nonce,now=Date.now()}){
  need(state?.schema===1,'拼搭存档版本不兼容。','TABLE_VERSION',409)
  need(P.object(p),'缺少拼搭参数。')
  function save(next){
   const rounds=[next,...state.rounds.filter(q=>q.id!==next.id)]
   const done=rounds.filter(q=>q.complete).slice(8).map(q=>q.id)
   const value={...state,rounds:rounds.filter(q=>!done.includes(q.id))}
   commit(value,{next,evicted:done});state=value
  }
  function summary(t){
   const {id,name,revision,complete,updated,host,kit}=t
   return {id,name,revision,complete,updated,kit,from:host.name,mine:host.id===me.id,total:t.parts.length-1,
    stage:t.stage,steps:t.rows.length,cursor:t.events.length,...totals(t,me)}
  }
  function progress(t,{model=false,...extra}={}){
   const cursor=!model&&Number.isInteger(p.cursor)&&p.cursor>=0&&p.cursor<=t.events.length?p.cursor:0
   const events=t.events.slice(cursor).map(({cells,actor})=>({cells,actor}))
   const result={...summary(t),events,fromCursor:cursor,targets:t.targets,...extra}
   if(model)result.model={parts:t.parts,base:t.base}
   return result
  }
  if(action==='list')return {tables:state.rounds.map(summary)}
  if(action==='start'){
   need(P.isId(p.requestId),'开桌编号无效。')
   const seen=state.rounds.find(t=>t.host.id===me.id&&t.requestId===p.requestId)
   if(seen)return progress(seen,{model:true,again:true})
   let parts,name,kit
   if(p.kind==='mini'){
    need(typeof p.kit==='string'&&Object.hasOwn(boxes,p.kit),'请重新选择小套装。')
    kit=p.kit;parts=boxes[kit].parts;name=boxes[kit].name
   }else if(p.kind==='lot'){
    need(typeof p.key==='string'&&/^[0-7]$/.test(p.key),'地块编号无效。')
    const l=lots.find(item=>item.key===p.key)
    need(l&&l.version===p.version&&B.revision(l.parts)===p.revision,'地块有新版本，请重新选取。','LOT_CHANGED',409)
    name=P.words(l.name,32,true);parts=P.snapshot(B,l.parts)
   }else{
    need(p.kind==='work','请选择作品图纸。')
    name=P.words(p.name,32,true)
    need(!/[&"'\\]/.test(name),'请检查作品名称的特殊符号。')
    parts=P.snapshot(B,p.parts)
   }
   const revision=B.revision(parts)
   const existing=state.rounds.find(t=>!t.complete&&t.revision===revision&&JSON.stringify(t.parts)===JSON.stringify(parts))
   if(existing)return progress(existing,{model:true,again:true})
   need(state.rounds.filter(t=>!t.complete).length<12,'这条街的 12 张拼搭桌都有进行中的作品，先一起完成一桌吧。','TABLE_LIMIT',409)
   const [floor,...rows]=B.pack(0,0,parts).steps
   need(floor.length===1&&parts[floor[0]].id==='91405'&&rows.length>0,'底板或图纸无效。')
   const t={id:nonce(),requestId:p.requestId,name,kit,parts,revision,host:me,people:[],events:[],
    updated:now,stage:0,complete:false,base:floor[0],rows,targets:rows[0]}
   save(t);return progress(t,{model:true})
  }
  const table=state.rounds.find(t=>t.id===p.id)
  need(table,'这张桌子已经收好，或在另一条街。','NO_TABLE',404)
  if(action==='join')return progress(table,{model:true})
  if(action==='status'){
   if(table.events.length===p.cursor)return {id:table.id,cursor:p.cursor,unchanged:true}
   return progress(table)
  }
  need(action==='place','未知拼搭操作。')
  const {cells,brick,requestId}=p
  need(P.isId(requestId)&&Array.isArray(cells)&&cells.length>=1&&cells.length<=12&&P.object(brick),'请选择零件和位置。')
  need(new Set(cells).size===cells.length&&cells.every(i=>Number.isInteger(i)&&i>=0&&i<table.parts.length&&i!==table.base),'位置无效。')
  let actor=table.people.findIndex(person=>person.id===me.id)
  const asked=JSON.stringify([p.stage,cells,brick.id,brick.color,brick.r])
  const earlier=table.events.find(e=>e.actor===actor&&e.requestId===requestId)
  if(earlier){
   need(asked===earlier.asked,'这次拼搭的目标有变化，请重新选择。','MOVE_MISMATCH',409)
   return progress(table,{again:true})
  }
  // Validate parts against the authoritative slots, never trust client coordinates.
  need(cells.every(i=>{
   const p=table.parts[i]
   return p.id===brick.id&&p.color===brick.color&&p.r===brick.r
  }),'再看看目标的颜色、尺寸和朝向。','WRONG_BRICK',422)
  need(Number.isInteger(p.stage)&&p.stage>=0&&p.stage<table.rows.length&&cells.every(i=>table.rows[p.stage].includes(i)),'只能拼正在进行的这一步。','WRONG_STEP',409)
  need(p.stage<=table.stage,'需要先完成下方的积木。','WRONG_STEP',409)
  // Two friends may pick different cells in the same step without serializing their UI.
  // If they race for the same cell, the first one wins and the second receives the update.
  const accepted=cells.filter(i=>table.targets.includes(i))
  if(!accepted.length)return progress(table,{taken:true})
  const people=table.people.slice()
  if(actor<0){
   need(people.length<128,'参与这件作品的邮号已达上限。')
   actor=people.length;people.push(me)
  }
  let stage=table.stage,targets=table.targets.filter(i=>!accepted.includes(i))
  if(!targets.length){stage++;targets=table.rows[stage]||[]}
  const events=[...table.events,{actor,requestId,asked,cells:accepted}]
  const next={...table,people,stage,events,targets,complete:stage===table.rows.length,updated:now}
  save(next)
  return progress(next,{accepted})
 }
 return {boxes,dispatch}
}
const tools={createBench,choices,empty}
if(typeof module==='object'&&module.exports)module.exports=tools
else window.StreetRelayRules=tools
})()
