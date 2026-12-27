'use strict'
const fs=require('node:fs'),path=require('node:path')
const P=require('../web/street-social-core.js')
const R=require('../web/street-relay-core.js')
function createRelay({data,B,atomic,fail,digest,random}){
 const cache=new WeakMap(),bench=R.createBench(B)
 function joinStreet(room,saved){
  if(!/^[a-f0-9]{16}$/.test(saved.roomId))fail('拼搭室地址无效。',409,'TABLE_VERSION')
  const dir=path.join(data,'relay',saved.roomId)
  const filename=id=>{
   if(!P.isId(id))fail('拼搭桌编号无效。')
   return path.join(dir,id+'.json')
  }
  const state=R.empty()
  if(fs.existsSync(dir)){
   for(const file of fs.readdirSync(dir)){
    if(!/^[a-f0-9]{24}\.json$/.test(file))continue
    const {schema,table}=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'))
    if(schema!==state.schema||table?.id!==file.slice(0,-5))fail('拼搭存档版本不兼容。',409,'TABLE_VERSION')
    state.rounds.push(table)
   }
   state.rounds.sort((a,b)=>b.updated-a.updated)
  }
  const desk={state,seats:new Map(),commit(next,{next:table,evicted}){
   fs.mkdirSync(dir,{recursive:true,mode:0o700})
   atomic(filename(table.id),{schema:next.schema,table})
   desk.state=next
   for(const id of evicted)fs.rmSync(filename(id),{force:true})
  }}
  cache.set(room,desk)
  return desk
 }
 return function relay({b,who,saved,room}){
  if(!P.object(b.payload)||typeof b.payload.profile!=='string'||!/^[0-9a-f]{48}$/.test(b.payload.profile))
   fail('请从当前浏览器重新打开合力拼搭。')
  const {profile,focus,holding,...payload}=b.payload
  const desk=cache.get(room)||joinStreet(room,saved)
  const seats=desk.seats,now=Date.now(),me={id:digest('relay/'+saved.roomId+'/'+profile).slice(0,24),name:who.name}
  const users=new Map([...room.users.values()].map(({player})=>[player.id,player]))
  for(const [id,slot] of seats)if(!users.has(id)||now-slot.at>7500)seats.delete(id)
  if(b.action==='leave'){
   if(seats.get(who.id)?.table===payload.id)seats.delete(who.id)
   return {ok:true}
  }
  const result=bench.dispatch({state:desk.state,me,lots:saved.lots,action:b.action,payload,commit:desk.commit,nonce:()=>random(12),now})
  if(b.action==='list'){
   for(const item of result.tables)item.online=[...seats.values()].filter(s=>s.table===item.id).length
   return result
  }
  const table=desk.state.rounds.find(t=>t.id===result.id)
  const has=i=>table.targets.includes(i)
  const others=[...seats].filter(([id,slot])=>id!==who.id&&slot.table===table.id)
  const busy=new Set(others.map(([,u])=>u.focus))
  const next=has(focus)?focus:table.targets.find(i=>!busy.has(i))??table.targets[0]??null
  // Hints are ephemeral, never a hard lock. A disconnected player cannot block a step.
  seats.set(who.id,{table:table.id,at:now,focus:next,holding:focus===next&&holding===true})
  result.suggest=next
  result.guests=others.map(([key,slot])=>{
   const peer=users.get(key)
   return {name:peer.name,shirt:peer.avatar.shirt,focus:has(slot.focus)?slot.focus:null,holding:slot.holding}
  })
  return result
 }
}
module.exports={createRelay}
