'use strict'
const fs=require('node:fs'),path=require('node:path')
const E=require('../web/street-expo-core.js')
const P=require('../web/street-social-core.js')
function createExpo({data,B,atomic,fail,digest,random}){
 const caches=new WeakMap(),gallery=E.createGallery(B)
 function setup(room,saved){
  if(!/^[a-f0-9]{16}$/.test(saved.roomId))fail('无效的展览地址。',409,'EXPO_VERSION')
  const dir=path.join(data,'exhibitions'),file=path.join(dir,saved.roomId+'.json')
  const cache={crowd:new Map(),state:fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):E.empty(),
   commit(state){
    fs.mkdirSync(dir,{recursive:true,mode:0o700})
    atomic(file,state)
    cache.state=state
   }}
  caches.set(room,cache)
  return cache
 }
 return function expo({b,who,saved,room}){
  if(!P.object(b.payload)||typeof b.payload.profile!=='string'||!/^[a-f0-9]{48}$/.test(b.payload.profile))
   fail('请从当前浏览器重新打开展馆。')
  const {profile,pose,...payload}=b.payload
  const me={id:digest('expo/'+saved.roomId+'/'+profile).slice(0,24),name:who.name}
  const cache=caches.get(room)||setup(room,saved),crowd=cache.crowd,now=Date.now()
  if(b.action==='leave'){crowd.delete(who.id);return {ok:true}}
  const users=new Map([...room.users.values()].map(({player})=>[player.id,player]))
  for(const [id,guest] of crowd)if(!users.has(id)||now-guest.time>9000)crowd.delete(id)
  if(pose!==undefined){
   if(!P.object(pose)||![pose.x,pose.z,pose.yaw].every(Number.isFinite)||Math.abs(pose.x)>18||
    Math.abs(pose.z)>14||!Number.isInteger(pose.wing)||pose.wing<0||pose.wing>9)fail('展馆位置无效。')
   crowd.set(who.id,{x:pose.x,z:pose.z,yaw:pose.yaw%(Math.PI*2),wing:pose.wing,time:now})
  }
  const result=gallery.dispatch({...cache,day:E.dayKey(),me,lots:saved.lots,action:b.action,
   payload,nonce:()=>random(12),signature:digest})
  if(b.action==='status'){
   const guests=[]
   for(const [id,pos] of crowd){
    if(id===who.id||pos.wing!==(pose?.wing??0))continue
    const peer=users.get(id)
    guests.push({id,name:peer.name,avatar:peer.avatar,x:pos.x,z:pos.z,yaw:pos.yaw})
   }
   result.guests=guests
   result.attendance=crowd.size
  }
  return result
 }
}
module.exports={createExpo}
