// The railway uses the same public coordinates and styles as on-foot travel.
// A ticket is only a recipe. It cannot join a private world or place an order.
;(function(root){
'use strict'
const duration=24000,beats=[5000,11000,17000],radius=900
const words=['海风','春樱','青林','丰收','初雪','星光']
const valid=(x,max)=>Number.isInteger(x)&&x>=0&&x<max
const car=v=>({car:valid(v?.car,5)&&v.car!==0?v.car:1,color:valid(v?.color,6)?v.color:0})
const mix=x=>{x=Math.imul(x^x>>>16,0x21f0aaad);x=Math.imul(x^x>>>15,0x735a2d97);return (x^x>>>15)>>>0}
const mod=4294967296
const count=m=>Number(!!(m&1))+Number(!!(m&2))+Number(!!(m&4))
function journey(seed=0,round=0,style=0){
 if(!valid(seed,mod)||!valid(round,mod)||!valid(style,6))throw Error('请核对线路信息。')
 const x=mix(seed^Math.imul(round+1,0x6d2b79f5))%840000000+100000
 const z=mix(round^Math.imul(seed+1,0x9e3779b9))%900000000+200000
 for(let i=0;i<1024;i++){
  const region=root.StreetWorld.region(x,z+i)
  if(region.style===style&&!region.motif)return region
 }
 throw Error('暂时找不到这一站。')
}
function timing(now){
 const ms=Math.max(0,Math.min(duration,now)),t=ms/1000
 // Trapezoidal velocity, 16 studs per second at cruise. A cycle repeats
 // at exactly 20 sections, with the platform aligned at both ends.
 const distance=t<2?4*t*t:t<20?16*(t-1):t<22?320-4*(22-t)**2:320
 const speed=t<2?8*t:t<20?16:t<22?8*(22-t):0
 const near=beats.findIndex(n=>Math.abs(n-ms)<=radius)
 const next=beats.findIndex(n=>n+radius>=ms)
 return {ms,distance,speed,near,next,seconds:next===-1?0:Math.max(0,Math.ceil((beats[next]-ms)/1000))}
}
function winner(people,style){
 const votes=Array(6).fill(0)
 for(const p of people)if(valid(p.vote,6))votes[p.vote]++
 const max=Math.max(...votes)
 return max?votes.indexOf(max):(style+1)%6
}
function alone(choice,player,seed,start){
 const mine={id:'solo',name:player.name,avatar:player.avatar,...car(choice),vote:-1,bells:0}
 return {people:[mine],selfId:mine.id,now:start,started:start,seed,round:0,style:seed%6,previous:seed%6,count:0}
}
function advance(packet,now){
 const elapsed=Math.max(0,now-packet.started)
 const round=Math.floor(elapsed/duration)
 if(round>packet.round){
  let n=round-packet.round
  const style=winner(packet.people,packet.style)
  packet.previous=n===1?packet.style:(style+n-2)%6
  packet.style=(style+n-1)%6;packet.round=round
  for(const p of packet.people){p.bells=0;p.vote=-1}
 }
 packet.now=now
 return packet
}
function ring(packet,now){
 advance(packet,now)
 const {near}=timing(now-packet.started-packet.round*duration)
 const p=packet.people[0]
 if(near<0||(p.bells>>near)&1)return false
 p.bells|=1<<near;packet.count++
 return true
}
const pack=n=>n.toString(36).padStart(7,'0').toUpperCase()
function ticket(packet){
 const {seed,round,style}=packet,p=packet.people.find(v=>v.id===packet.selfId)
 if(!p)throw Error('请先登车。')
 const code='R'+pack(seed)+pack(round)+style+p.car+p.color
 return code+'-'+(mix(seed^mix(round)^Number(code.slice(15)))%1296).toString(36).padStart(2,'0').toUpperCase()
}
function decode(code){
 if(typeof code!=='string'||!/^R[0-9A-Z]{14}[0-5][1-4][0-5]-[A-Z0-9]{2}$/.test(code))return null
 const seed=parseInt(code.slice(1,8),36),round=parseInt(code.slice(8,15),36),style=Number(code[15]),v={id:'solo',car:+code[16],color:+code[17]}
 if(!valid(seed,mod)||!valid(round,mod)||ticket({seed,round,style,selfId:'solo',people:[v]})!==code)return null
 return {seed,round,style,car:v.car,color:v.color,destination:journey(seed,round,style)}
}
function compile(coaches,engine=0){
 if(!Array.isArray(coaches)||!coaches.length||coaches.length>6)throw Error('每列车可以带一到六节车厢。')
 const C=root.StreetTrainCars,configs=[{car:0,color:valid(engine,6)?engine:0},...coaches.map(car)]
 const works=configs.map(c=>{
  const w=C.build(c)
  return {...w,source:'环岛小火车',revision:root.B.revision(w.parts)}
 })
 const quote=root.StreetSeries.quote({works})
 return {works,quote,configs,mm:128*works.length}
}
const T={car,count,journey,timing,beats,duration,radius,words,winner,alone,advance,ring,ticket,decode,compile}
root.RailJourney=T
if(typeof module!=='undefined')module.exports=T
})(globalThis)
