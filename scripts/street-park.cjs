'use strict'
// One park per live street. Seats, reactions and public player handles are
// intentionally ephemeral. Neither a visit nor a ride edits saved designs.
const seats=[6,4,4],ttl=6000
function avatarOf({hair,face,shirt,pants,style,detail,glasses}){
 return {hair,face,shirt,pants,style,detail,glasses}
}
function createPark({fail,random}){
 const parks=new WeakMap()
 function release(park,key){
  clearTimeout(park.get(key)?.timer)
  park.delete(key)
 }
 function enter(park,key){
  const timer=setTimeout(()=>park.delete(key),ttl)
  timer.unref()
  const p={id:random(9),ride:-1,seat:-1,kind:'',lastSignal:0,timer}
  park.set(key,p)
  return p
 }
 return function park({b,who,room}){
  const {action,payload}=b
  if(!payload||typeof payload!=='object'||Array.isArray(payload)||!['sync','sit','stand','leave','signal'].includes(action))
   fail('未知的游乐园操作。',400,'PARK_INPUT')
  const fields=Object.keys(payload)
  const {ride,seat,kind}=payload
  if(action==='sit'){
   if(fields.length!==2||!Number.isInteger(ride)||ride<0||ride>=seats.length||
      !Number.isInteger(seat)||seat<0||seat>=seats[ride])
    fail('请在可乘坐的座位中选择。',400,'PARK_SEAT')
  }else if(action==='signal'){
   if(fields.length!==1||!['wave','star','heart'].includes(kind))
    fail('请选择招手、星星或爱心。',400,'PARK_SIGNAL')
  }else if(fields.length)fail('请检查游乐园参数。',400,'PARK_INPUT')

  const now=Date.now(),visitors=parks.get(room)||new Map()
  const users=new Map([...room.users.values()].map(({player:p})=>[p.id,p]))
  for(const [key,p] of visitors)if(!users.has(key)||now-p.time>=ttl)release(visitors,key)
  const key=who.id
  let me=visitors.get(key)
  if(action==='leave')release(visitors,key)
  else{
   // Claim the destination before releasing the previous seat. This entire
   // read/check/update runs without yielding to a competing request.
   if(action==='sit'){
    for(const [other,q] of visitors)if(other!==key&&q.ride===ride&&q.seat===seat)
     fail('这个位置已经有人了，换个座位吧。',409,'PARK_OCCUPIED')
   }
   if(!me)me=enter(visitors,key)
   else me.timer.refresh()
   me.time=now
   if(action==='sit'){me.ride=ride;me.seat=seat}
   if(action==='stand'){me.ride=-1;me.seat=-1}
   if(action==='signal'){me.kind=kind;me.lastSignal=now}
   parks.set(room,visitors)
  }
  const peers=[]
  for(const [id,q] of visitors){
   const user=users.get(id)
   const active=q.kind&&now-q.lastSignal<ttl
   peers.push({id:q.id,name:user.name,avatar:avatarOf(user.avatar),ride:q.ride,seat:q.seat,
    age:Math.max(0,now-q.time),kind:active?q.kind:'',signalAge:active?Math.max(0,now-q.lastSignal):-1})
  }
  return {selfId:me?.id||'',now,peers}
 }
}
module.exports={createPark}
