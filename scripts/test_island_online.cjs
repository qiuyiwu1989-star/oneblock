'use strict'
// All network tests own a new loopback port and a disposable, empty world.
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {randomBytes,createHash}=require('node:crypto'),{once}=require('node:events')
const {createIsland}=require('./street-island.cjs')
const {createService}=require('./street-server.cjs')
const random=n=>randomBytes(n).toString('hex')
const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>{
 const file=path.join(dir,f.name)
 return f.isDirectory()?files(file):[[file,fs.statSync(file).mtimeMs,createHash('sha256').update(fs.readFileSync(file)).digest('hex')]]
})
async function local(t){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-island-'))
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
  const run=random(8)
  const island=(action='sync',overrides={})=>send('island',{action,payload:{...dock(run),...overrides}})
  return {auth,send,island,run}
 }
 return {visitor,data}
}
const dock=run=>({run,level:2,x:2,y:1.6,z:-42,yaw:Math.PI,pad:3,offset:-2,walking:false,paused:false,won:false,stars:3,progress:.25,bridge:0,bridgeColor:0})
test('先铺四块，两个同名朋友抢接只认一人，另一人能自己补齐，重试保留原来配色，跑道无落盘',async t=>{
 const {visitor,data}=await local(t)
 const a=visitor('小苗'),b=visitor('小鹿'),c=visitor('小鹿')
 const home=await a.send('create')
 for(const user of [b,c])await user.send('join',{token:home.token})
 const before=files(data)
 for(const user of [a,b,c])await user.island()
 const start=await a.island('lay',{bridgeColor:1})
 assert.equal(start.online,3);assert.equal(start.pair.second,null)
 assert.deepEqual(start.pair.first,{id:start.selfId,name:'小苗',color:1})
 assert.deepEqual((await a.island('lay',{bridgeColor:2})).pair,start.pair)
 assert.deepEqual((await b.island()).pair,start.pair)
 await assert.rejects(b.island('finish'),{status:409,code:'ISLAND_GONE'})
 const users=[b,c],result=await Promise.all(users.map((u,i)=>u.island('lay',{bridgeColor:i?0:2})))
 assert.equal(result.filter(v=>v.pair.second).length,1)
 const hit=result.findIndex(v=>v.pair.second),duo=result[hit],solo=result[1-hit]
 assert.deepEqual(duo.pair,{first:start.pair.first,second:{id:duo.selfId,name:'小鹿',color:hit?0:2}})
 assert.deepEqual((await a.island()).pair,duo.pair)
 assert.deepEqual((await users[hit].island('lay',{bridgeColor:1})).pair,duo.pair)
 assert.equal(solo.pair.first.id,solo.selfId)
 assert.equal(solo.pair.second,null)
 const ended=await users[1-hit].island('finish',{bridgeColor:1})
 assert.deepEqual(ended.pair.second,{id:solo.selfId,name:'小鹿',color:1})
 assert.deepEqual((await users[1-hit].island('finish',{bridgeColor:2})).pair,ended.pair)
 await a.island('leave')
 const after=await users[hit].island('sync',{bridge:1,pad:4})
 assert.equal(after.online,2);assert.deepEqual(after.pair,duo.pair)
 assert.deepEqual(files(data),before)
})
test('同条路线才同跑，跨街区、跨世界不可见，重开后旧请求不能盖掉新进度',async t=>{
 const {visitor}=await local(t)
 const a=visitor('小苗',{style:'cap'}),b=visitor('小鹿'),c=visitor('别的世界'),d=visitor('另一街区')
 const home=await a.send('create')
 await b.send('join',{token:home.token})
 await c.send('create')
 await d.send('join',{token:home.token,at:{x:-4,z:2},lots:home.lots})
 const first=await a.island()
 await a.island('lay')
 for(const u of [c,d]){
  const v=await u.island()
  assert.equal(v.online,1);assert.equal(v.pair,null)
  assert.deepEqual(v.levels,[{level:2,count:1}])
  await u.island('lay')
 }
 const other=await b.island('sync',{level:99999})
 assert.equal(other.pair,null);assert.deepEqual(other.peers,[])
 assert.deepEqual(other.levels,[{level:2,count:1},{level:99999,count:1}])
 await a.send('sync',{player:{name:'小苗',avatar:{style:'bun',glasses:true},phone:'未公开电话',photo:'未公开照片'}})
 const v=await b.island()
 assert.equal(v.online,2);assert.notEqual(v.selfId,other.selfId)
 assert.equal(v.pair.first.id,first.selfId)
 const p=v.peers[0]
 assert.equal(p.id,first.selfId);assert.equal(p.avatar.style,'bun');assert.equal(p.avatar.glasses,true)
 assert.deepEqual(Object.keys(p.avatar).sort(),['detail','face','glasses','hair','pants','shirt','style'])
 for(const word of [home.selfId,home.token,home.roomId,home.worldId,a.auth.session,b.auth.session,a.run,b.run,'未公开','别的世界','另一街区','orders','mail'])
  if(word)assert.ok(!JSON.stringify(v).includes(word))
 const run=random(8)
 const fresh=await a.island('sync',{run})
 assert.notEqual(fresh.selfId,first.selfId)
 assert.equal(fresh.pair,null)
 await a.island('leave')
 await assert.rejects(a.island('lay'),{status:409,code:'ISLAND_RUN'})
 const db=await b.island()
 assert.equal(db.pair,null);assert.equal(db.peers[0].id,fresh.selfId)
 await a.island('leave',{run})
 assert.equal((await b.island()).online,1)
})
test('验证跑道范围、接桥状态与角色数据，连续转身仍能同步',async t=>{
 const {visitor}=await local(t)
 const a=visitor('转圈'),b=visitor('小乐')
 const home=await a.send('create')
 await b.send('join',{token:home.token})
 await assert.rejects(a.island('lay'),{status:409,code:'ISLAND_RUN'})
 await a.island('sync',{yaw:Math.PI*45+.3})
 for(const q of [{level:100000},{level:0},{level:1.4},{stars:11},{x:47},{z:-220},{y:33},{pad:13},{offset:13},
   {run:'a'},{run:'0123456789abcdef0'},{yaw:null},{walking:1},{paused:null},{won:'false'},{progress:.3,avatar:{}},
   {id:home.selfId},{bridge:-1},{bridgeColor:3},{bridgeColor:undefined},{level:'2'},{stars:-1},{progress:2}]){
  await assert.rejects(a.island('sync',q),{status:400,code:'ISLAND_INPUT'})
 }
 await assert.rejects(a.island('warp'),{status:400,code:'ISLAND_ACTION'})
 await assert.rejects(a.send('island',{action:'sync',payload:null}),{status:400,code:'ISLAND_INPUT'})
 for(const q of [{pad:-1},{pad:4},{pad:0},{won:true},{paused:true},{bridge:.5}]){
  await assert.rejects(a.island('lay',q),{status:409,code:'ISLAND_DOCK'})
 }
 const seen=await b.island()
 assert.equal(seen.pair,null)
 assert.ok(Math.abs(seen.peers[0].yaw+Math.PI-.3)<.00001)
})
test('24 人可同场，关闭或超时释放半桥，仍在线的玩家可独自补齐',async()=>{
 const island=createIsland({random,fail:(msg,status,code)=>{throw Object.assign(Error(msg),{status,code})}})
 const room={users:new Map()},users=[]
 for(let n=0;n<24;n++){
  const player={id:random(10),name:'街坊'+n,avatar:{style:'cap'}}
  users.push(player);room.users.set(n,{player})
 }
 const ask=(n,action='sync')=>island({room,who:users[n],b:{action,payload:dock(n.toString(16).padStart(16,'0'))}})
 for(let n=0;n<24;n++)ask(n)
 const all=ask(0,'lay')
 assert.equal(all.online,24);assert.equal(all.peers.length,23)
 assert.equal(ask(1).pair.first.id,all.selfId)
 room.users.delete(0)
 assert.equal(ask(1).pair,null)
 const half=ask(1,'lay')
 assert.equal(ask(2).pair.first.id,half.selfId)
 await new Promise(r=>setTimeout(r,2100))
 const stable=ask(2).selfId
 await new Promise(r=>setTimeout(r,2100))
 const lonely=ask(2)
 assert.equal(lonely.selfId,stable)
 assert.equal(lonely.pair,null);assert.equal(lonely.online,1)
 assert.equal(ask(2,'lay').pair.first.id,stable)
 assert.equal(ask(2,'finish').pair.second.id,stable)
})
