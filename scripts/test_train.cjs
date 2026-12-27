'use strict'
// Fake time for precise beat edges, then a fresh loopback world to exercise
// authentication and real cross-district joins without touching a player save.
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),vm=require('node:vm')
const {randomBytes,createHash}=require('node:crypto'),{once}=require('node:events')
const {createTrain}=require('./street-train.cjs')
const random=n=>randomBytes(n).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const fail=(msg,status,code)=>{throw Object.assign(Error(msg),{code,status})}
const gone={status:409,code:'TRAIN_GONE'},invalid={status:400,code:'TRAIN_INPUT'},full={status:409,code:'TRAIN_FULL'}
const setup={fail,random,digest},car={car:1,color:0,seed:5}
const atStart=1700000000000
const self=q=>q.people.find(p=>p.id===q.selfId)
function clock(){
 let ms=0
 const now=()=>atStart+ms
 const pending=new Set()
 function setTimeout(fn,delay){
  const lease={fn,refresh(){this.due=now()+delay;pending.add(this);return this},unref(){return this}}
  return lease.refresh()
 }
 function to(n,run=true){
  assert.ok(n>=ms)
  // run=false mimics an event loop delayed across a station boundary.
  ms=n
  if(run)for(const t of [...pending])if(t.due<=now()){pending.delete(t);t.fn()}
 }
 const api={}
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'street-train.cjs'),'utf8'),
  {module:api,Date:{now},setTimeout,clearTimeout:t=>pending.delete(t)})
 const service=api.exports.createTrain(setup)
 const token=random(24),people=Array.from({length:10},(_,i)=>({id:random(10),name:'小星'+i,avatar:{style:'bun'}}))
 const ask=(i,action='sync',payload={})=>service({b:{action,payload},who:people[i],token})
 const board=(i,p={})=>ask(i,'board',{...car,...p})
 const ring=(i,round,beat)=>ask(i,'ring',{round,beat})
 const vote=(i,round,style)=>ask(i,'vote',{round,style})
 return {to,ask,board,ring,vote,pending}
}
test('需要本人上车，重试保留同一车厢，自动断联和清空后从新种子发车',()=>{
 const {ask,board,ring,vote,to,pending}=clock()
 for(const op of [()=>ask(0),()=>ring(0,0,0),()=>vote(0,0,0)])assert.throws(op,gone)
 assert.equal(pending.size,0)
 const a=board(0,{seed:0xffffffff,car:4,color:5})
 assert.equal(a.now,atStart);assert.equal(a.started,atStart)
 assert.equal(a.style,0xffffffff%6);assert.equal(a.previous,a.style)
 assert.equal(a.round,0);assert.equal(a.count,0)
 assert.equal(self(a).bells,0);assert.equal(self(a).vote,-1)
 const b=board(1,{seed:0})
 assert.equal(b.seed,0xffffffff);assert.equal(b.people.length,2)
 assert.notEqual(a.selfId,b.selfId)
 const again=board(0)
 assert.equal(again.selfId,a.selfId);assert.equal(again.people.length,2)
 assert.equal(self(again).car,1);assert.equal(self(again).color,0)
 assert.equal(again.people[0].id,a.selfId)
 assert.equal(ask(2,'leave').people.length,0)
 assert.equal(pending.size,2)
 to(8999);assert.equal(ask(1).people.length,2)
 to(9000);assert.equal(pending.size,1)
 for(const op of [()=>ask(0),()=>ring(0,0,0),()=>vote(0,0,0)])assert.throws(op,gone)
 assert.equal(ask(1).people.length,1)
 const back=board(0,{seed:17})
 assert.notEqual(back.selfId,a.selfId);assert.equal(back.seed,a.seed)
 to(18000);assert.equal(pending.size,0)
 assert.throws(()=>ask(0),gone)
 const fresh=board(1,{seed:0})
 assert.equal(fresh.started,atStart+18000)
 assert.equal(fresh.seed,0);assert.equal(fresh.previous,0)
 assert.equal(fresh.people.length,1)
 const end=ask(1,'leave')
 assert.equal(end.selfId,'');assert.equal(end.people.length,0)
 assert.equal(pending.size,0)
 assert.throws(()=>ask(1),gone)
})
test('三个响铃的两侧边界、迟到重试、离队重上，同一段每人每铃只得一分',()=>{
 const {ask,board,ring,vote,to}=clock()
 const a=board(0),b=board(1)
 to(3649);assert.equal(ring(0,0,0).count,0)
 to(3650);assert.equal(ring(0,0,0).count,1)
 assert.equal(ring(0,0,0).count,1)
 assert.equal(ring(0,0,1).count,1)
 assert.equal(ring(0,1,0).count,1)
 assert.equal(ask(0,'leave').people.length,1)
 assert.throws(()=>ring(0,0,0),gone)
 const re=board(0,{seed:76})
 assert.notEqual(re.selfId,a.selfId);assert.equal(re.started,a.started)
 assert.equal(self(re).bells,1);assert.equal(ring(0,0,0).count,1)
 to(6350);assert.equal(ring(1,0,0).count,2)
 board(2);to(6351);assert.equal(ring(2,0,0).count,2);ask(2,'leave')
 to(9649);assert.equal(ring(1,0,1).count,2)
 to(9650);assert.equal(ring(0,0,1).count,3)
 to(12350);assert.equal(ring(1,0,1).count,4)
 assert.equal(self(ask(0)).bells,3)
 to(15650);assert.equal(ring(1,0,2).count,5)
 to(18350);const last=ring(0,0,2)
 assert.equal(last.count,6);assert.ok(last.people.every(p=>p.bells===7))
 assert.equal(board(1).selfId,b.selfId)
 assert.equal(self(vote(1,0,3)).vote,3)
 assert.equal(self(vote(1,0,1)).vote,1)
 vote(0,0,4)
 to(23999);assert.equal(ask(1).round,0)
 to(24000);const current=ring(0,0,2)
 assert.equal(current.round,1);assert.equal(current.count,6)
 assert.equal(current.previous,5);assert.equal(current.style,1)
 assert.ok(current.people.every(p=>p.bells===0&&p.vote===-1))
 assert.equal(self(vote(0,0,5)).vote,-1)
 assert.equal(self(vote(0,2,3)).vote,-1)
 to(29000);assert.equal(ring(0,0,0).count,6)
 assert.equal(ring(1,1,0).count,7)
 assert.equal(ask(0).started,atStart)
})
test('按列车换段时刻结算有效乘客最后一票，多数优先，无人投时循环；计时器迟到也不能改票',()=>{
 const {ask,board,vote,to}=clock()
 board(0);board(1);board(2)
 for(const t of [8000,16000]){to(t);for(let i=0;i<3;i++)ask(i)}
 vote(0,0,1);vote(1,0,4);vote(2,0,4)
 to(24000);const first=ask(0)
 assert.equal(first.style,4);assert.equal(first.previous,5)
 for(const t of [32000,40000]){to(t);ask(0)}
 to(48000);assert.equal(ask(0).style,5)
 for(const t of [56000,64000]){to(t);ask(0)}
 to(72000);const third=ask(0)
 assert.equal(third.style,0);assert.equal(third.previous,5)
 to(80000);ask(0)
 to(86999);board(1);vote(1,3,1)
 to(87001);board(2);vote(2,3,3)
 to(88000);ask(0)
 // The first vote expires just before the station. The second expires
 // just after it. Both riders have stepped off by the time of this poll.
 to(96002,false);const next=ask(0)
 assert.equal(next.people.length,1);assert.equal(next.style,3);assert.equal(next.previous,0)
 to(300000,false);assert.throws(()=>ask(0),gone)
 const nextTrain=board(1,{seed:17})
 assert.equal(nextTrain.round,0);assert.equal(nextTrain.style,5);assert.equal(nextTrain.count,0)
})
test('请求字段和整数范围白名单，不合法请求不续租，返回对象不能改写真实车队',()=>{
 const {ask,board,to}=clock()
 for(const op of ['constructor','__proto__','go','car','',null,6])assert.throws(()=>ask(0,op),invalid)
 for(const p of [null,1,[],{},{...car,token:'no'},{color:0,seed:0}])assert.throws(()=>ask(0,'board',p),invalid)
 for(const p of [{car:0},{car:5},{car:1.5},{color:-1},{color:6},{seed:-1},{seed:0x100000000},{seed:'5'},{seed:Infinity},{seed:NaN}])
  assert.throws(()=>board(0,p),invalid)
 for(let i=0;i<6;i++)board(i,{car:1+i%4,color:i})
 assert.throws(()=>board(6),full)
 const a=ask(0)
 assert.equal(a.people.length,6);assert.equal(new Set(a.people.map(x=>x.id)).size,6)
 a.people[0].avatar.style='edited';a.people[0].name='edited';a.people.pop()
 const b=board(0)
 assert.equal(b.people[0].avatar.style,'bun');assert.equal(b.people[0].name,'小星0')
 assert.equal(b.people.length,6)
 ask(2,'leave');assert.equal(board(6).people.length,6)
 to(8500)
 for(const [act,p] of [['sync',{id:b.selfId}],['leave',{car:1}],['vote',{round:0,style:6}],['vote',{round:0,style:-1}],
   ['vote',{style:2}],['vote',{round:0,style:1.25}],['ring',{round:0,beat:3}],['ring',{round:0,beat:-1}],
   ['ring',{round:0,beat:1,now:0}],['ring',{round:0,beat:'0'}]])assert.throws(()=>ask(0,act,p),invalid)
 for(const round of [-1,1.5,'1',NaN,Infinity,Number.MAX_SAFE_INTEGER+1]){
  assert.throws(()=>ask(0,'ring',{round,beat:1}),invalid)
  assert.throws(()=>ask(0,'vote',{round,style:2}),invalid)
 }
 to(9000,false);assert.throws(()=>ask(0),gone)
 assert.equal(board(2).people.length,1)
})
test('同一邀请按会话识别，全新实例不继承旧车队',()=>{
 const token=random(24),b={session:random(24),action:'board',payload:car}
 const who={id:random(10),name:'同名',room:'5',avatar:{style:'cap',private:'private'}}
 const run=createTrain(setup),a=run({b,who,token})
 const other={...who,id:random(10),avatar:{style:'bun',photo:'private'}}
 const sync={...b,action:'sync',payload:{}}
 const current=run({b:sync,who:other,token})
 assert.equal(current.selfId,a.selfId);assert.equal(current.people.length,1)
 assert.equal(self(current).avatar.style,'bun');assert.doesNotMatch(JSON.stringify(current),/private/)
 assert.throws(()=>run({b:sync,who,token:random(24)}),gone)
 assert.throws(()=>createTrain(setup)({b:sync,who,token}),gone)
})
const census=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
 const f=path.join(dir,entry.name)
 return entry.isDirectory()?census(f):[[f,fs.statSync(f).mtimeMs,digest(fs.readFileSync(f))]]
})
async function local(t){
 const {createService}=require('./street-server.cjs')
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-train-test-'))
 let server,url
 async function close(){
  if(server?.listening)await new Promise(done=>{server.close(done);server.closeAllConnections?.()})
 }
 async function restart(){
  await close()
  server=createService({data}).server
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  url='http://127.0.0.1:'+server.address().port+'/api/street/'
 }
 t.after(async()=>{await close();fs.rmSync(data,{recursive:true,force:true})})
 await restart()
 function visitor(name){
  const auth={session:random(24)}
  async function send(op,body={}){
   const payload={...auth,...body}
   if(['create','join','sync'].includes(op))payload.player={name,...body.player}
   const res=await fetch(url+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)})
   const json=await res.json()
   if(!res.ok)throw Object.assign(Error(json.message),{status:res.status,code:json.code})
   if(op==='create'||op==='join')Object.assign(auth,{token:json.token,at:json.at})
   return json
  }
  const train=(action='sync',payload={})=>send('train',{action,payload})
  return {auth,send,train,board:(overrides={})=>train('board',{...car,...overrides})}
 }
 return {visitor,data,restart}
}
test('本机 HTTP 接入，跨街区同车、跨邀请隔离，只返回公开字段，重启和进出不改存档',async t=>{
 const {visitor,data,restart}=await local(t)
 const a=visitor('星星'),b=visitor('星星'),c=visitor('隔壁世界'),d=visitor('观众')
 const home=await a.send('create')
 const at={x:7,z:-9},remote=await b.send('join',{token:home.token,lots:home.lots,at})
 const elsewhere=await c.send('create')
 await d.send('join',{token:home.token})
 const before=census(data)
 await assert.rejects(a.train(),gone)
 await assert.rejects(a.train('ring',{round:0,beat:0}),gone)
 const first=await a.board({seed:0xffffffff}),second=await b.board({car:4,color:5,seed:7})
 assert.equal(first.started,first.now)
 assert.equal(second.started,first.started);assert.equal(second.seed,first.seed)
 assert.deepEqual(second.people.map(p=>p.id),[first.selfId,second.selfId])
 assert.notEqual(first.selfId,second.selfId)
 assert.equal(second.people[1].car,4);assert.equal(second.people[1].color,5)
 assert.equal((await d.train('leave')).people.length,0)
 await assert.rejects(d.train(),gone)
 const outside=await c.board({seed:0})
 assert.equal(outside.seed,0);assert.equal(outside.people.length,1)
 await a.send('sync',{player:{avatar:{style:'cap',glasses:true,photo:'私人照片'},room:'3',x:6,z:-9,phone:'私有号码'}})
 await a.train('vote',{round:0,style:2})
 const view=await b.train()
 assert.deepEqual(Object.keys(view).sort(),['count','now','people','previous','round','seed','selfId','started','style'])
 assert.equal(view.people.length,2);assert.equal(view.people[0].vote,2)
 assert.equal(view.people[0].avatar.style,'cap');assert.equal(view.people[0].avatar.glasses,true)
 for(const p of view.people){
  assert.deepEqual(Object.keys(p).sort(),['avatar','bells','car','color','id','name','vote'])
  assert.deepEqual(Object.keys(p.avatar).sort(),['detail','face','glasses','hair','pants','shirt','style'])
  assert.match(p.id,/^[0-9a-f]{18}$/)
 }
 const publicJSON=JSON.stringify(view)
 for(const secret of [home.roomId,home.token,home.selfId,home.worldId,remote.selfId,remote.roomId,elsewhere.token,
    a.auth.session,b.auth.session,'隔壁世界','私人照片','私有号码','room','token','session','at":','parts','orders','walking'])
  assert.ok(!publicJSON.includes(secret))
 await assert.rejects(a.train('sync',{id:second.selfId}),invalid)
 await assert.rejects(a.train('board',{...car,player:{name:'随意指定'}}),invalid)
 await assert.rejects(a.send('train',{session:random(24),action:'board',payload:car}),{status:403,code:'SESSION'})
 await a.send('leave')
 await assert.rejects(a.train(),{status:403,code:'SESSION'})
 const moved=await a.send('join',{at})
 assert.notEqual(moved.selfId,home.selfId)
 assert.equal((await a.train()).selfId,first.selfId)
 assert.equal((await b.train('leave')).people.length,1)
 await assert.rejects(b.train('vote',{round:0,style:0}),gone)
 assert.equal((await a.train()).people.length,1)
 assert.deepEqual(census(data),before)
 await restart()
 await a.send('join')
 await assert.rejects(a.train(),gone)
 const fresh=await a.board({seed:3})
 assert.equal(fresh.style,3);assert.equal(fresh.seed,3);assert.equal(fresh.count,0)
 assert.notEqual(fresh.selfId,first.selfId)
 assert.deepEqual(census(data),before)
})
test('本机七人并发上车只挂六节，先上车者决定路线，满员仍能同步和换车厢',async t=>{
 const {visitor}=await local(t),players=Array.from({length:7},(_,i)=>visitor('旅伴'+i))
 const home=await players[0].send('create')
 await Promise.all(players.slice(1).map(p=>p.send('join',{token:home.token})))
 const race=await Promise.allSettled(players.map((p,i)=>p.board({seed:i+100})))
 const boarded=race.flatMap((v,i)=>v.status==='fulfilled'?[i]:[])
 assert.equal(boarded.length,6)
 const last=race.findIndex(v=>v.status==='rejected')
 assert.equal(race[last].reason.code,'TRAIN_FULL');assert.equal(race[last].reason.status,409)
 const packets=await Promise.all(boarded.map(i=>players[i].train()))
 const first=packets[0].people[0],owner=packets.findIndex(q=>q.selfId===first.id)
 assert.equal(packets[0].seed,100+boarded[owner])
 for(const response of packets){
  assert.equal(response.seed,packets[0].seed);assert.equal(response.started,packets[0].started)
  assert.equal(response.people.length,6);assert.deepEqual(response.people,packets[0].people)
 }
 const update=await players[boarded[0]].board({seed:8,car:3,color:4})
 assert.equal(update.seed,packets[0].seed);assert.equal(update.selfId,packets[0].selfId)
 assert.equal(self(update).car,3);assert.equal(self(update).color,4)
 await assert.rejects(players[last].train(),gone)
 await players[boarded[owner]].train('leave')
 const joined=await players[last].board({seed:999})
 assert.equal(joined.seed,packets[0].seed);assert.equal(joined.started,packets[0].started)
 assert.equal(joined.people.length,6);assert.equal(joined.people.at(-1).id,joined.selfId)
})
