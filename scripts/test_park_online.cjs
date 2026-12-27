'use strict'
// All network tests own a new loopback port and a disposable, empty world.
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {randomBytes,createHash}=require('node:crypto'),{once}=require('node:events')
const {createPark}=require('./street-park.cjs')
const {createService}=require('./street-server.cjs')
const random=n=>randomBytes(n).toString('hex')
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>{
 const file=path.join(dir,f.name)
 return f.isDirectory()?files(file):[[file,fs.statSync(file).mtimeMs,createHash('sha256').update(fs.readFileSync(file)).digest('hex')]]
})
async function local(t){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-park-'))
 const server=createService({data}).server
 t.after(async()=>{await new Promise(done=>server.close(done));fs.rmSync(data,{recursive:true,force:true})})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port+'/api/street/'
 function visitor(name,avatar={}){
  const auth={session:random(24),player:{name,avatar}}
  async function send(op,body={}){
   const req=await fetch(base+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...auth,...body})})
   const res=await req.json()
   if(!req.ok)throw Object.assign(Error(res.message),{code:res.code,status:req.status})
   if(op==='create'||op==='join')Object.assign(auth,{at:res.at,token:res.token})
   return res
  }
  const park=(action='sync',payload={})=>send('park',{action,payload})
  return {auth,send,park,sit:(ride,seat)=>park('sit',{ride,seat})}
 }
 return {visitor,data}
}
const seatFor=(state,id=state.selfId)=>{
 const p=state.peers.find(q=>q.id===id)
 return p?[p.ride,p.seat]:null
}
test('两位同名玩家并发抢座只有一人成功，换座失败保留原位，离开或回街立即让座',async t=>{
 const {visitor,data}=await local(t)
 const a=visitor('小雨',{style:'cap'}),b=visitor('小雨',{style:'long'})
 const start=await a.send('create')
 await b.send('join',{token:start.token})
 const before=files(data)
 const p=await a.park(),q=await b.park()
 assert.notEqual(p.selfId,q.selfId)
 assert.equal(q.peers.length,2)
 assert.deepEqual(seatFor(q),[-1,-1])
 assert.ok(Math.abs(q.now-Date.now())<2000)
 const race=await Promise.allSettled([a.sit(0,0),b.sit(0,0)])
 const winner=race.findIndex(r=>r.status==='fulfilled')
 assert.notEqual(winner,-1)
 assert.equal(race[1-winner].reason?.status,409)
 assert.equal(race[1-winner].reason?.code,'PARK_OCCUPIED')
 const first=[a,b][winner],second=[b,a][winner]
 const kept=await first.sit(0,0)
 assert.deepEqual(seatFor(kept),[0,0])
 await second.sit(1,3)
 await assert.rejects(first.sit(1,3),{code:'PARK_OCCUPIED'})
 assert.deepEqual(seatFor(await first.park()),[0,0])
 const newSpot=await first.sit(2,1)
 assert.deepEqual(seatFor(newSpot),[2,1])
 assert.deepEqual(seatFor(await second.sit(0,0)),[0,0])
 assert.deepEqual(seatFor(await first.park('stand')),[-1,-1])
 await second.sit(2,1)
 const left=await second.park('leave')
 assert.equal(seatFor(left),null)
 assert.equal(left.peers.length,1)
 await first.sit(2,1)
 assert.notEqual((await second.park()).selfId,left.selfId)
 await first.send('leave')
 assert.equal((await second.sit(2,1)).peers.length,1)
 await assert.rejects(first.park(),{status:403})
 assert.deepEqual(files(data),before)
})
test('跨邀请和跨街区各自独立，公开人仔随主街装扮更新，不透传凭据、照片或账户字段',async t=>{
 const {visitor}=await local(t)
 const a=visitor('飞鱼',{style:'cap'}),b=visitor('小溪'),c=visitor('森林'),d=visitor('另一街')
 const home=await a.send('create')
 await b.send('join',{token:home.token})
 await c.send('create')
 await d.send('join',{token:home.token,at:{x:-5,z:2},lots:home.lots})
 const one=await a.sit(2,3)
 for(const visitor of [c,d])assert.equal((await visitor.sit(2,3)).peers.length,1)
 await a.send('sync',{player:{name:'飞鱼',avatar:{style:'bun',glasses:true},photo:'未公开原图',phone:'未公开联系方式'}})
 for(const kind of ['wave','star','heart']){
  await a.park('signal',{kind})
  const other=await b.park()
  assert.equal(other.peers.length,2)
  const partner=other.peers.find(p=>p.id===one.selfId)
  assert.equal(partner.avatar.style,'bun');assert.equal(partner.avatar.glasses,true)
  assert.equal(partner.kind,kind);assert.ok(partner.signalAge>=0&&partner.signalAge<6000)
  assert.deepEqual(Object.keys(partner).sort(),['age','avatar','id','kind','name','ride','seat','signalAge'])
  assert.deepEqual(Object.keys(partner.avatar).sort(),['detail','face','glasses','hair','pants','shirt','style'])
  for(const word of [home.selfId,a.auth.session,b.auth.session,home.token,home.roomId,'未公开','orders','mail','另一街','森林'])
   assert.ok(!JSON.stringify(other).includes(word))
 }
 for(const [act,payload] of [['sync',{id:one.selfId}],['stand',{ride:2}],['sit',{ride:'0',seat:0}],['signal',{kind:'<img>'}],['sit',null],['jump',{}]])
  await assert.rejects(a.park(act,payload),{status:400})
 for(const [ride,seat] of [[0,-1],[0,6],[1,4],[2,4],[3,0],[1.1,0],[-1,0],[2,1.5],[2,null]])
  await assert.rejects(a.sit(ride,seat),{code:'PARK_SEAT'})
 assert.deepEqual(seatFor(await a.park()),[2,3])
})
test('十四个座位同时使用，旁观者可看全场并发送信号，六秒后过期与收回空座',async()=>{
 const park=createPark({random,fail:(message,status,code)=>{throw Object.assign(Error(message),{status,code})}})
 const room={users:new Map()},users=[]
 for(let n=0;n<24;n++){
  const player={id:random(10),name:'街坊'+n,avatar:{style:'cap'}}
  users.push(player);room.users.set(random(16),{player})
 }
 const ask=(n,action='sync',payload={})=>park({room,who:users[n],b:{action,payload}})
 let next=0
 for(const [ride,max] of [6,4,4].entries())for(let seat=0;seat<max;seat++)ask(next++,'sit',{ride,seat})
 for(let n=14;n<24;n++)ask(n)
 const state=ask(22,'signal',{kind:'star'})
 assert.equal(state.peers.length,24)
 assert.equal(new Set(state.peers.filter(p=>p.seat>=0).map(p=>p.ride+'/'+p.seat)).size,14)
 assert.equal(state.peers.filter(p=>p.seat===-1&&p.ride===-1).length,10)
 const id=state.selfId
 await new Promise(done=>setTimeout(done,3100))
 assert.equal(ask(22).peers.length,24)
 await new Promise(done=>setTimeout(done,3070))
 const after=ask(22,'sit',{ride:0,seat:1})
 assert.equal(after.peers.length,1)
 assert.equal(after.selfId,id)
 assert.deepEqual(seatFor(after),[0,1])
 assert.equal(after.peers[0].kind,'');assert.equal(after.peers[0].signalAge,-1)
})
