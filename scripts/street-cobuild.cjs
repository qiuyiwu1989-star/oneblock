'use strict'
// One small, atomic file per table. The source lot is read only when opening
// a table. Edits never call the street lot / checkout writers.
const fs=require('node:fs'),path=require('node:path')
const C=require('../web/street-cobuild-core.js')
function createCobuild({B,data,atomic,fail,digest}){
 const rules=C.create(B),cache=new WeakMap()
 function start(room,saved){
  if(!/^[a-f0-9]{16}$/.test(saved.roomId))fail('错误的同搭地址。',409,'CB_STORAGE')
  const dir=path.join(data,'cobuild',saved.roomId),filename=i=>path.join(dir,i+'.json')
  const state=rules.empty()
  try{
   fs.mkdirSync(dir,{recursive:true,mode:0o700})
   const files=fs.readdirSync(dir).filter(f=>/^[1-9]\d*\.json$/.test(f))
   if(files.length>C.limit)throw Error()
   if(!files.length)atomic(filename(1),{schema:1,desk:state.desks[0]})
   for(let id=1;id<=files.length;id++){
    const {schema,desk}=JSON.parse(fs.readFileSync(filename(id),'utf8'))
    if(schema!==1||desk?.id!==id)throw Error()
    state.desks[id-1]=rules.restore(desk,id)
   }
  }catch{fail('同搭台存档缺失、版本不兼容或主机无法保存。请检查主机文件。',503,'CB_STORAGE')}
  const ctx={state,presence:new Map(),commit(next,desk){
   atomic(filename(desk.id),{schema:1,desk})
   ctx.state=next
   return true
  }}
  cache.set(room,ctx)
  return ctx
 }
 return function cobuild({b,who,saved,room}){
  const p=b.payload
  if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.profile!=='string'||!/^[a-f0-9]{48}$/.test(p.profile))
   fail('请重新打开同搭台。')
  const {profile,cursor=null,ping=false,...payload}=p
  if(cursor!==null&&(!C.point(cursor)||Object.keys(cursor).length!==3)||typeof ping!=='boolean'||ping&&!cursor)
   fail('请选择一格积木。')
  const me={name:who.name,id:digest('cobuild/'+saved.roomId+'/'+profile)}
  const ctx=cache.get(room)||start(room,saved),peers=ctx.presence,now=Date.now()
  if(b.action==='leave'){
   if(peers.get(who.id)?.id===payload.id)peers.delete(who.id)
   return {left:true}
  }
  const result=rules.dispatch({...ctx,lots:saved.lots,action:b.action,payload,me,sign:digest})
  const active=new Map([...room.users.values()].map(({player})=>[player.id,player]))
  for(const [k,v] of peers)if(!active.has(k)||now-v.at>5800)peers.delete(k)
  if(!result.id){
   if(result.list)for(const desk of result.list)desk.people=[...peers.values()].filter(v=>v.id===desk.id).length
   return result
  }
  const prior=peers.get(who.id)
  const finger=b.action==='open'?null:cursor&&C.coord(cursor)
  const pulse=ping?now+3200:prior?.id===result.id&&prior?.finger&&finger&&
   finger.x===prior.finger.x&&finger.z===prior.finger.z&&finger.y===prior.finger.y?prior.pulse:0
  const used=new Set([...peers.values()].map(v=>v.tint))
  let tint=prior?.tint??0
  if(!prior)while(used.has(tint)&&tint<23)tint++
  peers.set(who.id,{id:result.id,at:now,tint,finger,pulse})
  result.guests=[]
  for(const [id,spot] of peers)if(id!==who.id&&spot.id===result.id&&active.has(id)){
   result.guests.push({name:active.get(id).name,tint:spot.tint,cursor:spot.finger,ping:spot.pulse>now})
  }
  return result
 }
}
module.exports={createCobuild}
