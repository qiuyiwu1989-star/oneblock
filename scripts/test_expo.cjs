'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {randomBytes}=require('node:crypto')
const {createService,library}=require('./street-server.cjs')
const E=require('../web/street-expo-core.js')
const {B,Shops}=library()
const nonce=(bytes=12)=>randomBytes(bytes).toString('hex')
const fixture=E.createGallery(B)
const design=item=>({kind:'work',name:item.name,parts:item.parts,note:'一阵风'})
function session(){
 let state=E.empty(),day='2026-12-27'
 function request(action,payload={},id='A'){
  return fixture.dispatch({state,day,me:{id,name:'街坊'+id},lots:[],action,payload:{day,...payload},nonce,signature:s=>s,
   commit(next){state=JSON.parse(JSON.stringify(next))}})
 }
 return {request,day(d){day=d}}
}
test('原创馆藏可以进入跟拼、出料流程，平票先到者当选',()=>{
 for(const record of fixture.opening){
  const model=B.pack(0,0,record.parts)
  assert.equal(B.check(record.parts).weak.length,0)
  assert.ok(model.bom.every(p=>p.element_id))
  assert.equal(model.revision,record.revision)
  assert.equal(model.steps.flat().length,record.parts.length)
 }
 const {request}=session()
 const first=request('status')
 assert.equal(first.exhibits.length,3)
 assert.ok(first.exhibits.every(o=>o.tally===0&&!o.star))
 const top=status=>status.exhibits.find(o=>o.star)?.id
 const v=(id,who)=>request('vote',{id},who)
 assert.equal(top(v('garden','A')),'garden')
 assert.equal(top(v('theatre','A')),'garden')
 assert.equal(top(v('theatre','B')),'theatre')
 assert.equal(top(v('garden','B')),'theatre')
 assert.equal(v('garden','B').again,true)
 assert.equal(request('status').exhibits.find(o=>o.id==='garden').tally,2)
})
test('换展只保留昨日明星一天，不携带旧票和私有身份',()=>{
 const {request,day}=session()
 const added=request('publish',design(Shops.list[0]))
 request('vote',{id:added.id},'B')
 day('2026-12-28')
 assert.throws(()=>request('vote',{id:added.id,day:added.day}),'过期操作应当被拒绝')
 const reopened=request('status')
 assert.equal(reopened.exhibits.length,4)
 const selected=reopened.exhibits.find(o=>o.archive)
 assert.equal(selected.name,Shops.list[0].name)
 assert.equal(selected.tally,1)
 assert.ok(!Object.hasOwn(selected,'owner'))
 assert.ok(reopened.exhibits.every(o=>!o.star&&!o.voted))
 assert.equal(request('fetch',{ids:[selected.id]}).models[0].revision,selected.revision)
 assert.throws(()=>request('vote',{id:selected.id}),{code:'NO_EXHIBIT'})
 day('2026-12-30')
 assert.equal(request('status').exhibits.length,3)
})
test('改名、调整零件顺序、正方件旋转不产生重复展位；撤展和限制',()=>{
 const {request}=session()
 const post=design(Shops.list[0]),first=request('publish',post)
 const parts=[...post.parts].reverse().map(p=>B.types[p.id].l===B.types[p.id].w?{...p,r:1-p.r}:p)
 const replay=request('publish',{...post,parts,name:'改个名字'},'B')
 assert.equal(replay.again,true)
 assert.equal(replay.id,first.id)
 assert.equal(replay.exhibits[0].mine,false)
 assert.throws(()=>request('withdraw',{id:first.id},'B'),{code:'NOT_EXHIBITOR'})
 request('publish',design(Shops.list[1]))
 request('publish',design(Shops.list[2]))
 assert.throws(()=>request('publish',design(Shops.list[3])),{code:'EXPO_LIMIT'})
 request('withdraw',{id:first.id})
 assert.throws(()=>request('publish',post,'B'),{code:'RETIRED'})
 assert.throws(()=>request('fetch',{ids:[first.id]}),{code:'NO_EXHIBIT'})
 assert.equal(request('publish',design(Shops.list[3])).exhibits.length,6)
})
async function lan(t){
 let server,origin
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-gallery-'))
 const stop=()=>new Promise(resolve=>server.close(resolve))
 async function start(){
  server=createService({data}).server
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  origin='http://127.0.0.1:'+server.address().port
 }
 t.after(async()=>{if(server?.listening)await stop();fs.rmSync(data,{force:true,recursive:true})})
 await start()
 async function api(op,body){
  const res=await fetch(origin+'/api/street/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
  const result=await res.json()
  if(!res.ok)throw Object.assign(Error(result.message),result,{status:res.status})
  return result
 }
 async function guest({token,profile=nonce(24),at,lots}={}){
  const session=nonce(24),player={name:'同名访客',room:''}
  const room=await api(token?'join':'create',{player,session,at,lots,token})
  const run=(op,data)=>api(op,{token:room.token,session,at,...data})
  const ask=(action,payload={})=>run('expo',{action,payload:{profile,day:E.dayKey(),...payload}})
  return {room,ask,run,player,session,profile}
 }
 return {guest,data,restart:async()=>{await stop();await start()}}
}
test('同一浏览器多窗口、并发投票、同名好友、独立展厅、跨街区和重启',async t=>{
 const {guest,restart,data}=await lan(t)
 const a=await guest(),{token,lots}=a.room
 const b=await guest({token}),a2=await guest({token,profile:a.profile})
 const pose={x:1,z:2,yaw:.2,wing:0}
 await a.ask('status',{pose})
 const first=await b.ask('status',{pose})
 assert.equal(first.attendance,2)
 assert.equal(first.guests[0].id,a.room.selfId)
 const moved=await b.ask('status',{pose:{...pose,wing:1},stamp:first.stamp})
 assert.equal(moved.guests.length,0)
 assert.ok(!moved.exhibits)
 await b.ask('leave')
 assert.equal((await a.ask('status',{pose})).attendance,1)
 const vote=person=>person.ask('vote',{id:'theatre',voter:nonce(),tally:100,owner:'not trusted'})
 await Promise.all([vote(a),vote(a2),vote(b),vote(a),vote(b)])
 const tally=state=>state.exhibits.find(c=>c.id==='theatre')
 const status=await b.ask('status')
 assert.equal(tally(status).tally,2)
 assert.equal(tally(status).voted,true)
 for(const secret of [token,a.session,b.session,a.profile,b.profile,'owner','signature','votes'])assert.ok(!JSON.stringify(status).includes(secret))
 for(const person of [await guest({profile:a.profile}),await guest({profile:a.profile,token,lots,at:{x:8,z:-33}})]){
  const remote=await person.ask('status',{pose})
  assert.equal(remote.attendance,1)
  assert.equal(tally(remote).tally,0)
  assert.equal(tally(remote).voted,false)
 }
 const disk=fs.readFileSync(path.join(data,'exhibitions',a.room.roomId+'.json'),'utf8')
 for(const secret of [token,a.profile,b.profile,a.session,b.session])assert.ok(!disk.includes(secret))
 await restart()
 await assert.rejects(vote(a),{code:'SESSION'})
 await a.run('sync',{player:a.player})
 assert.equal((await vote(a)).again,true)
 const fresh=await guest({token,profile:b.profile})
 assert.equal(tally(await vote(fresh)).tally,2)
 assert.equal((await fresh.ask('status',{pose})).attendance,1)
})
test('只接受权威地块或已核验图纸，拒绝旧版本、非法零件、无效站位和越界文本',async t=>{
 const {guest}=await lan(t)
 const a=await guest(),lot=a.room.lots[0]
 const publish={kind:'lot',key:lot.key,revision:lot.revision,version:lot.version,note:'<img src=x onerror=alert(1)>\u202e',name:'伪造',parts:[null,null]}
 const one=await a.ask('publish',publish)
 const item=one.exhibits[0]
 assert.ok(!/[<>\u202e]/.test(item.note))
 assert.equal(item.name,lot.name)
 assert.equal(item.revision,lot.revision)
 assert.ok(!Object.hasOwn(item,'parts'))
 await a.run('save',{lot:{...lot,name:'新版'}})
 await assert.rejects(a.ask('publish',publish),{code:'LOT_CHANGED'})
 const model=(await a.ask('fetch',{ids:[item.id]})).models[0]
 assert.equal(B.revision(model.parts),lot.revision)
 const offered=design(a.room.lots[1])
 const named=await a.ask('publish',{...offered,parts:offered.parts.map(p=>({...p,image:'不可公开'}))})
 const attachment=await a.ask('fetch',{ids:[named.id]})
 assert.ok(!JSON.stringify(attachment).includes('不可公开'))
 for(const bad of [{parts:[null,null]},{parts:[lot.parts[0],{id:'__proto__'}]},{note:'长'.repeat(45)},{profile:'abc'},{name:'<>'},{kind:'lot',key:'../../'}]){
  await assert.rejects(a.ask('publish',{...offered,...bad}),e=>e.status<500)
 }
 await assert.rejects(a.ask('status',{pose:{x:1,z:22,yaw:0,wing:0}}),{code:'INVALID'})
 await assert.rejects(a.ask('fetch',{ids:['a','b','c','d']}),{code:'INVALID'})
})
