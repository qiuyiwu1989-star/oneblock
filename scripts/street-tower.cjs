'use strict'
const fs=require('node:fs'),path=require('node:path')
const T=require('../web/street-tower-core.js')
function createTower({data,B,atomic,fail,digest}){
 const cache=new WeakMap(),hub=T.create(B)
 function start(saved,room){
  if(!/^[a-f0-9]{16}$/.test(saved.roomId))fail('无效的高塔地址。',409,'TOWER_STORAGE')
  const dir=path.join(data,'towers',saved.roomId)
  const filename=i=>path.join(dir,String(i)+'.json')
  const state=T.empty()
  try{
   const files=fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>/^[1-9]\d*\.json$/.test(f)):[]
   // Existing towers are append-only. Refuse gaps or a mismatched schema
   // instead of regenerating over an unreadable archive.
   for(let i=1;i<=files.length;i++){
    const {schema,tower}=JSON.parse(fs.readFileSync(filename(i),'utf8'))
    if(schema!==1||tower?.id!==i||!Array.isArray(tower.floors)||tower.floors.length>T.goal||
      (i<files.length&&tower.floors.length!==T.goal))throw Error()
    for(const f of tower.floors){
     if(typeof f.actor!=='string'||typeof f.author!=='string'||typeof f.request!=='string')throw Error()
     f.design=hub.validate(f.design)
    }
    state.towers[i-1]=tower
   }
  }catch{fail('高塔存档有缺失或版本不兼容。请检查主机文件。',503,'TOWER_STORAGE')}
  const value={state,presence:new Map(),commit(next,tower){
   fs.mkdirSync(dir,{recursive:true,mode:0o700})
   atomic(filename(tower.id),{schema:next.schema,tower})
   value.state=next
   return true
  }}
  cache.set(room,value)
  return value
 }
 return function tower({b,who,saved,room}){
  const p=b.payload
  if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.profile!=='string'||!/^[a-f0-9]{48}$/.test(p.profile))
   fail('请重新打开接力高塔。')
  const {profile,editing=false,...payload}=p
  if(typeof editing!=='boolean')fail('请检查操作状态。')
  const me={name:who.name,id:digest('tower/'+saved.roomId+'/'+profile)}
  const ctx=cache.get(room)||start(saved,room),now=Date.now()
  if(b.action==='leave'){
   if(ctx.presence.get(who.id)?.id===payload.id)ctx.presence.delete(who.id)
   return {left:true}
  }
  const out=hub.dispatch({...ctx,action:b.action,payload,me,sign:digest})
  if(!out.id)return out
  const peers=new Map([...room.users.values()].map(({player})=>[player.id,player]))
  ctx.presence.set(who.id,{id:out.id,at:now,editing})
  out.guests=[]
  for(const [id,slot] of ctx.presence){
   if(!peers.has(id)||now-slot.at>10500){ctx.presence.delete(id);continue}
   if(id!==who.id&&slot.id===out.id)out.guests.push({name:peers.get(id).name,editing:slot.editing})
  }
  return out
 }
}
module.exports={createTower}
