'use strict'
// An invitation has at most one train. No timer, vote, car, or public handle
// is serialized. Only an authenticated, explicit board can add a passenger.
const period=24000,ttl=9000,beats=[5000,11000,17000],windowMs=1350,capacity=6
const fields={board:['car','color','seed'],sync:[],vote:['round','style'],ring:['round','beat'],leave:[]}
const integer=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b
function valid(action,p){
 if(typeof action!=='string'||!Object.hasOwn(fields,action)||!p||typeof p!=='object'||Array.isArray(p))return false
 const names=fields[action]
 if(names.length!==Object.keys(p).length||!names.every(k=>Object.hasOwn(p,k)))return false
 if(action==='board')return integer(p.car,1,4)&&integer(p.color,0,5)&&integer(p.seed,0,0xffffffff)
 if(action==='vote'||action==='ring')return integer(p.round,0,Number.MAX_SAFE_INTEGER)&&
   (action==='vote'?integer(p.style,0,5):integer(p.beat,0,2))
 return true
}
// The street service has validated this profile. Copy only the visible
// colours and accessories, never the source picture, location or player ID.
function appearance({hair,face,shirt,pants,style,detail,glasses}={}){
 return {hair,face,shirt,pants,style,detail,glasses}
}
function createTrain({fail,random,digest}){
 const trains=new Map()
 function drop(world,t,key){
  clearTimeout(t.cars.get(key)?.timer)
  t.cars.delete(key)
  if(!t.cars.size)trains.delete(world)
 }
 function settle(world,t,now){
  if(!t)return
  const round=Math.floor((now-t.started)/period)
  if(round>t.round){
   const votes=[0,0,0,0,0,0],boundary=t.started+(t.round+1)*period
   // Test membership at the boundary, not at the next poll. A delayed
   // timeout cannot add an expired vote or erase an on-time one.
   for(const car of t.cars.values()){
    if(car.vote!==-1&&car.until>boundary)votes[car.vote]++
    car.vote=-1
   }
   const high=Math.max(...votes)
   const first=high?votes.indexOf(high):(t.style+1)%6
   const skipped=round-t.round-1
   t.previous=skipped?(first+skipped-1)%6:t.style
   t.style=(first+skipped)%6
   t.round=round
   t.bells.clear()
  }
  for(const [k,car] of t.cars)if(car.until<=now)drop(world,t,k)
  return t.cars.size?t:undefined
 }
 function touch(world,t,key,car,now){
  car.until=now+ttl
  if(car.timer){car.timer.refresh();return}
  function timeout(){
   if(trains.get(world)!==t||t.cars.get(key)!==car)return
   const time=Date.now()
   if(time<car.until){car.timer=setTimeout(timeout,car.until-time).unref();return}
   settle(world,t,time)
  }
  car.timer=setTimeout(timeout,ttl).unref()
 }
 function packet(t,now,selfId=''){
  // Do not disclose the passenger list to an unboarded leave or a late retry.
  if(!t)return {now,started:0,seed:0,round:0,selfId,people:[],style:0,previous:0,count:0}
  const people=[]
  for(const [key,p] of t.cars){
   people.push({id:p.id,name:p.name,avatar:appearance(p.avatar),car:p.car,color:p.color,vote:p.vote,bells:t.bells.get(key)||0})
  }
  const {started,seed,round,style,previous,count}=t
  return {now,started,seed,round,selfId,people,style,previous,count}
 }
 return function train({b,who,token}){
  const {action,payload:p}=b
  if(!valid(action,p))fail('请检查车厢、投票或响铃参数。',400,'TRAIN_INPUT')
  // A street's player ID changes across districts. The same session keeps
  // one car throughout the invitation, and a random, train-only public ID.
  const world=digest(token),key=digest('train/'+token+'/'+(b.session??who.id))
  const now=Date.now()
  let t=settle(world,trains.get(world),now),me=t?.cars.get(key)
  if(action==='leave'){
   if(me)drop(world,t,key)
   return packet(me?t:null,now)
  }
  if(action==='board'){
   if(!t){
    const {seed}=p,style=seed%6
    t={started:now,seed,round:0,style,previous:style,count:0,cars:new Map(),bells:new Map()}
    trains.set(world,t)
   }
   if(!me){
    if(t.cars.size>=capacity)fail('六节车厢已经挂满，请稍后再上车。',409,'TRAIN_FULL')
    me={id:random(9),vote:-1}
    t.cars.set(key,me)
   }
   me.car=p.car;me.color=p.color
  }
  if(!me)fail('你已离开这趟小火车，请重新上车。',409,'TRAIN_GONE')
  me.name=who.name
  me.avatar=appearance(who.avatar)
  touch(world,t,key,me,now)
  // Old/future retries and off-beat taps just obtain the current view.
  if(p.round===t.round){
   if(action==='vote')me.vote=p.style
   if(action==='ring'){
    const offset=now-t.started-t.round*period
    const mask=t.bells.get(key)||0,bit=1<<p.beat
    if(!(mask&bit)&&Math.abs(offset-beats[p.beat])<=windowMs){
     // The round remembers only scored keys so a leave/reboard cannot
     // count the same passenger twice. Drop the ledger at the next stop.
     t.bells.set(key,mask|bit)
     t.count++
    }
   }
  }
  return packet(t,now,me.id)
 }
}
module.exports={createTrain}
