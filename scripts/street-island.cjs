'use strict'
// A dock is scoped to one live street and route. Clients still own their
// platformer physics. Only a pair of colours and ephemeral runners are shared.
const ttl=4000
const finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
const fields=['run','level','x','y','z','yaw','pad','offset','walking','paused','won','stars','progress','bridge','bridgeColor']
function publicAvatar({hair,face,shirt,pants,style,detail,glasses}){
 return {hair,face,shirt,pants,style,detail,glasses}
}
function createIsland({fail,random}){
 const locations=new WeakMap()
 function remove(track,id){
  clearTimeout(track.get(id)?.timer)
  track.delete(id)
 }
 function pose(q){
  if(Object.keys(q).some(k=>!fields.includes(k))||!integer(q.level,1,99999)||!finite(q.x,-46,46)||
    !finite(q.y,-9,32)||!finite(q.z,-216,24)||!Number.isFinite(q.yaw)||!integer(q.pad,-1,12)||
    !finite(q.offset,-12,12)||!integer(q.stars,0,10)||!finite(q.progress,0,1)||!finite(q.bridge,0,1)||
    !integer(q.bridgeColor,0,2)||![q.walking,q.paused,q.won].every(v=>typeof v==='boolean'))
   fail('请检查云端乐园路线与跑动状态。',400,'ISLAND_INPUT')
  const {level,x,y,z,yaw,pad,offset,walking,paused,won,stars,progress,bridge,bridgeColor}=q
  // Turning along the shortest arc can accumulate multiple revolutions.
  return {level,x,y,z,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pad,offset,walking,paused,won,stars,progress,bridge,bridgeColor}
 }
 return function island({b,who,room}){
  const track=locations.get(room)||new Map(),p=b.payload,key=who.id
  if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.run!=='string'||!/^[a-f0-9]{16}$/.test(p.run))
   fail('请从当前路线进入。',400,'ISLAND_INPUT')
  if(b.action==='leave'){
   if(track.get(key)?.run===p.run)remove(track,key)
   return {left:true}
  }
  if(!['sync','lay','finish'].includes(b.action))fail('未知的乐园操作。',400,'ISLAND_ACTION')
  const state=pose(p),now=Date.now(),members=new Map()
  for(const {player} of room.users.values())members.set(player.id,player)
  for(const [k,q] of track)if(!members.has(k)||now-q.time>=ttl)remove(track,k)
  let me=track.get(key)
  if(b.action!=='sync'){
   if(me?.run!==p.run||me.pose.level!==state.level)fail('这趟跑道已更新，请重新连接。',409,'ISLAND_RUN')
   if(state.pad!==3||state.bridge||state.won||state.paused)
    fail('先到第一面旗子的码头，再来拼桥。',409,'ISLAND_DOCK')
   if(b.action==='finish'&&!me.pair)fail('这半座桥已离开当前路线。',409,'ISLAND_GONE')
  }
  if(me?.run!==p.run||me.pose.level!==state.level){
   remove(track,key)
   const timer=setTimeout(()=>track.delete(key),ttl)
   timer.unref()
   me={run:p.run,id:random(9),timer}
   track.set(key,me);locations.set(room,track)
  }else me.timer.refresh()
  me.pose=state;me.time=now
  if(state.bridge>0&&!me.pair?.second)me.pair=null
  const candidates=()=>[...track.values()].filter(q=>q!==me&&q.pose.level===state.level&&
    !q.pose.won&&!q.pose.bridge&&q.pair&&!q.pair.second)
  const own=()=>({id:me.id,name:who.name,color:state.bridgeColor})
  // First four planks belong to one runner. A second claim finishes exactly
  // one pair. Retries return the same pair without taking the next bridge.
  if(b.action==='lay'&&!me.pair){
   const partner=candidates()[0]
   if(partner)partner.pair=me.pair={first:partner.pair.first,second:own()}
   else me.pair={first:own(),second:null}
  }
  if(b.action==='finish'){
   if(!me.pair.second)me.pair={first:me.pair.first,second:own()}
  }
  const peers=[],counts=new Map()
  for(const [k,q] of track){
   const {level}=q.pose
   counts.set(level,(counts.get(level)||0)+1)
   if(k===key||level!==state.level)continue
   const person=members.get(k)
   peers.push({id:q.id,name:person.name,avatar:publicAvatar(person.avatar),...q.pose,age:Math.max(0,now-q.time)})
  }
  const levels=[...counts].sort((a,b)=>a[0]-b[0]).map(([level,count])=>({level,count}))
  const pair=me.pair||(!state.bridge&&candidates()[0]?.pair)||null
  return {selfId:me.id,peers,online:1+peers.length,levels,pair}
 }
}
module.exports={createIsland}
