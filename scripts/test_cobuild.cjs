'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {createService,library}=require('./street-server.cjs')
const C=require('../web/street-cobuild-core.js')
const {B,Shops}=library(),R=C.create(B)
const nonce=(bytes=12)=>randomBytes(bytes).toString('hex')
const add=(x=2,z=4,y=0,more={})=>({mode:'add',mirror:'off',id:'3001',r:0,color:4,x,z,y,...more})
const paint=(x,z,y,color=15,mirror='off')=>({mode:'paint',mirror,color,x,z,y})
const erase=(x,z,y,mirror='off')=>({mode:'erase',mirror,x,z,y})
const go=(seen,edit=add(),id=1)=>({id,seen,edit,requestId:nonce()})
const undo=(seen,step=seen,id=1)=>({id,seen,step,requestId:nonce()})
const open=(source={type:'blank'},name='港口施工图')=>({source,name,requestId:nonce()})
function local(lots=[]){
 let state=R.empty()
 function ask(action,payload={},id='A',commit=next=>{state=next;return true}){
  const prev=state,snapshot=JSON.stringify(prev)
  try{return R.dispatch({state,me:{name:'同名积木客',id},action,payload,lots,commit})}
  finally{assert.equal(JSON.stringify(prev),snapshot,'上一个版本不能被改动')}
 }
 return {ask,state:()=>structuredClone(state)}
}
test('同一套公式给出 37 种零件的预览、镜像、转向与真实元素号，分步拼回原稿',()=>{
 const parts=R.empty().desks[0].parts
 assert.equal(R.ids.length,37)
 for(const id of R.ids)for(const r of [0,1])for(const color of B.swatches){
  const e=add(0,2,0,{id,color,r,mirror:'x'})
  if(!B.ids(id,color).length){assert.throws(()=>R.plan(parts,e));continue}
  const view=R.plan(parts,e)
  assert.equal(view.parts.length,3)
  assert.equal(view.parts[2].x,16-B.footprint(e)[0])
  assert.equal(view.check.weak.length,0)
  assert.equal(B.check(view.parts).max,1+B.types[id].plates)
 }
 const {ask}=local()
 let cache=ask('watch')
 const intents=[add(1,2,0,{mirror:'x'}),add(1,2,1,{id:'3010',mirror:'x'}),paint(2,2,4,25,'x'),erase(1,2,4,'x')]
 for(const e of intents)cache=R.patch(cache,ask('move',go(cache.version,e)))
 assert.equal(cache.parts.length,3)
 assert.equal(cache.revision,ask('watch').revision)
 const book=B.pack(0,0,cache.parts),built=[]
 for(const step of book.steps){built.push(...step.map(i=>cache.parts[i]));B.check(built)}
 assert.equal(B.revision(built),cache.revision)
 for(let i=4;i>0;i--)cache=R.patch(cache,ask('undo',undo(cache.version,i)))
 assert.equal(cache.parts.length,1);assert.equal(cache.revision,B.revision(parts));assert.equal(cache.undo,0)
})
test('并发分区合并，覆盖同格、借名撤销和撤销他人依赖的步骤都被拒绝',()=>{
 const {ask}=local()
 const a=go(0),b=go(0,add(10,4))
 ask('move',a);assert.equal(ask('move',b,'B').moved,1)
 assert.throws(()=>ask('undo',undo(2),'A'),{code:'CB_CHANGED'})
 const old=ask('watch').revision
 assert.throws(()=>ask('move',go(0,add(3,4))),{code:'CB_CHANGED'})
 assert.throws(()=>ask('move',go(2,add(0,4))),/更高的积木/)
 assert.throws(()=>ask('move',go(2,erase(1,4,0))))
 assert.equal(ask('watch').revision,old)
 const entry=ask('undo',undo(1,1),'A')
 assert.equal(entry.version,3)
 assert.equal(ask('watch').parts[1].x,10)
 ask('move',go(3,paint(10,4,1,19)))
 assert.throws(()=>ask('undo',undo(4,2),'B'),{code:'CB_CHANGED'})
 ask('undo',undo(4,4))
 assert.equal(ask('watch').parts[1].color,4)
 assert.throws(()=>ask('undo',undo(5,2),'B'),{code:'CB_CHANGED'})
 ask('move',go(5,add(10,4,1)),'A')
 assert.throws(()=>ask('move',go(6,erase(10,4,1)),'B'),/最上层/)
 assert.throws(()=>ask('move',go(6,add(13,5,4))),/支撑不足/)
 assert.equal(ask('watch').version,6)
})
test('镜像一对原子提交，拒绝无效位置、光面上拼接、伪造字段、高度与不明颜色',()=>{
 const {ask}=local()
 ask('move',go(0,add(10,3,0,{id:'87079'})))
 const frozen=ask('watch')
 const edits=[add(2,3,0,{mirror:'x'}),add(10,3,1),add(0,0,0,{id:'91405'}),add(7,5,0,{mirror:'x'}),
  add(3.5,4),add(0,16),add(-1,2),add(1,1,-1),add(1,1,0,{mirror:'xy'}),add(1,1,0,{r:2}),
  add(1,1,0,{id:'__proto__'}),add(1,1,0,{color:'15'}),paint(10,3,1,19,'x'),erase(10,3,1,'x'),{...erase(10,3,1),id:'3001'}]
 for(const e of edits)assert.throws(()=>ask('move',go(1,e)))
 for(const extra of [{actor:'A'},{parts:[]},{requestId:'evil'},{id:0},{seen:2},{secret:0}])assert.throws(()=>ask('move',{...go(1),...extra}))
 for(const bad of [null,{},[],{mode:1}])assert.throws(()=>ask('move',go(1,bad)))
 assert.deepEqual(ask('watch'),frozen)
 for(let i=0;i<39;i++)ask('move',go(1+i,add(4,14,i?i*3-2:0)))
 assert.throws(()=>ask('move',go(40,add(4,14,115))),/120/)
 assert.equal(B.check(ask('watch').parts).max,118)
 assert.equal(ask('watch').version,40)
})
test('请求重试、回执、版本增量和窗口过期均保持一致。存储失败保留原存档',()=>{
 const {ask,state}=local()
 const cache=ask('watch'),p=go(0)
 assert.equal(ask('move',p).version,1)
 assert.equal(ask('move',p).again,true)
 assert.throws(()=>ask('move',{...p,edit:add(5,5)}),{code:'CB_REPLAY'})
 assert.equal(ask('watch',{id:1,pending:p.requestId}).accepted,true)
 assert.equal(ask('watch',{id:1,pending:p.requestId},'B').accepted,undefined)
 const delta=ask('watch',{id:1,version:0})
 assert.equal(delta.parts,undefined)
 assert.throws(()=>R.patch(cache,{...delta,revision:'bad'}),{code:'CB_SYNC'})
 assert.equal(R.patch(cache,delta).version,1)
 assert.equal(ask('watch',{id:1,version:1}).same,true)
 for(const commit of [()=>{},()=>false,()=>{throw Error('full')}]){
  assert.throws(()=>ask('move',go(1,add(10,9)),'A',commit),{code:'CB_STORAGE'})
 }
 assert.equal(ask('watch').version,1)
 for(let i=1;i<=C.windowSize;i++)ask('move',go(i,paint(2,4,1,i%2?25:4)),'B')
 assert.equal(ask('watch').undo,0)
 assert.equal(ask('watch',{id:1,version:1}).parts.length,2)
 assert.throws(()=>ask('move',p),{code:'CB_CHANGED'})
 const saved=state().desks[0]
 assert.equal(saved.entries.length,C.windowSize)
 assert.equal(R.restore(saved,1).id,1)
 saved.entries.at(-1).changes[0].after.x=10
 assert.throws(()=>R.restore(saved,1))
})
test('复制老地块和工作台是独立版本，原件不会变化。建台名称、限额与重复请求',()=>{
 const lots=[{version:2,key:'0',name:'原件',parts:Shops.list[0].parts}]
 const {ask}=local(lots),old=B.revision(lots[0].parts)
 assert.throws(()=>ask('open',open({type:'lot',key:'0',version:1})),{code:'CB_CHANGED'})
 for(const name of ['','<img>','\u202e','https://example.test','foo'.repeat(50)])assert.throws(()=>ask('open',open(undefined,name)))
 assert.throws(()=>ask('open',open({type:'desk',version:0})))
 const p=open({type:'lot',key:'0',version:2})
 const copy=ask('open',p)
 assert.equal(copy.id,2);assert.equal(copy.revision,old)
 assert.equal(ask('open',p).id,2)
 assert.throws(()=>ask('open',{...p,name:'改名'}),{code:'CB_REPLAY'})
 const q=ask('open',open({type:'desk',id:2,version:0}))
 assert.equal(q.revision,old)
 const tip=B.check(q.parts).history.at(-1)
 ask('move',go(0,erase(tip.x,tip.z,tip.y),3))
 assert.notEqual(ask('watch',{id:3}).revision,old)
 assert.equal(ask('watch',{id:2}).revision,old)
 assert.equal(B.revision(lots[0].parts),old)
 for(let i=3;i<C.limit;i++)ask('open',open())
 assert.throws(()=>ask('open',open()),{code:'CB_LIMIT'})
 assert.equal(ask('desks').list.length,C.limit)
})
async function host(t){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-cobuild-'))
 let server,origin
 const stop=()=>new Promise(resolve=>server.close(resolve))
 async function start(){
  server=createService({data}).server
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  origin='http://127.0.0.1:'+server.address().port
 }
 t.after(async()=>{if(server?.listening)await stop();fs.rmSync(data,{recursive:true,force:true})})
 await start()
 async function api(op,body){
  const res=await fetch(origin+'/api/street/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})
  const result=await res.json()
  if(!res.ok)throw Object.assign(Error(result.message),{status:res.status,...result})
  return result
 }
 async function guest({token,profile=nonce(24),at,lots,name='同名街坊'}={}){
  const session=nonce(24),player={name,room:''}
  const room=await api(token?'join':'create',{token,at,lots,session,player})
  const ask=(action,p={})=>api('cobuild',{token:room.token,at,session,action,payload:{profile,...p}})
  return {ask,profile,session,room}
 }
 return {guest,data,restart:async()=>{await stop();await start()}}
}
test('多人同台选格、抢格、撤销、访客离开、分支与世界隔离，重启恢复副本和回执',async t=>{
 const {guest,data,restart}=await host(t)
 const a=await guest(),{token,roomId,lots}=a.room,b=await guest({token})
 const cursor={x:5,z:7,y:0}
 await a.ask('watch',{cursor,ping:true})
 const peers=await b.ask('watch')
 assert.equal(peers.guests.length,1)
 assert.deepEqual(peers.guests[0].cursor,cursor)
 assert.ok(peers.guests[0].ping)
 await a.ask('leave',{id:1})
 assert.deepEqual((await b.ask('watch')).guests,[])
 const p=go(0),q=go(0,add(10,4))
 const first=await Promise.all([a.ask('move',p),b.ask('move',q)])
 assert.deepEqual(first.map(v=>v.version).sort(),[1,2])
 const board=await b.ask('watch')
 assert.equal(board.parts.length,3)
 assert.equal((await b.ask('move',q)).again,true)
 const both=await Promise.allSettled([a.ask('move',go(2,add(2,10))),b.ask('move',go(2,add(2,10)))])
 assert.equal(both.filter(r=>r.status==='fulfilled').length,1)
 const err=both.find(r=>r.status==='rejected').reason
 assert.equal(err.status,409);assert.equal(err.code,'CB_CHANGED')
 const owner=both[0].status==='fulfilled'?a:b,other=owner===a?b:a
 await assert.rejects(other.ask('undo',undo(3)),{code:'CB_CHANGED'})
 await owner.ask('undo',undo(3))
 const view=await a.ask('watch')
 assert.equal(view.revision,board.revision)
 const opened=await a.ask('open',open({type:'lot',key:'0',version:lots[0].version}))
 assert.equal(opened.revision,B.revision(lots[0].parts))
 assert.equal((await b.ask('desks')).list[0].people,1)
 assert.equal((await b.ask('watch',{id:1})).guests.length,0)
 const branch=await guest({token,profile:a.profile,at:{x:1,z:4},lots})
 assert.equal((await branch.ask('watch')).version,0)
 const elsewhere=await guest({profile:a.profile})
 assert.equal((await elsewhere.ask('watch')).version,0)
 for(const invalid of [{profile:'xxx'},{cursor:{...cursor,token}},{cursor:{...cursor,z:16}},{ping:true}]){
  await assert.rejects(a.ask('watch',invalid),{status:400})
 }
 const file=path.join(data,'cobuild',roomId,'1.json'),raw=fs.readFileSync(file,'utf8')
 for(const marker of [token,a.profile,b.profile,a.session,b.session,p.requestId,q.requestId]){
  assert.ok(!raw.includes(marker));assert.ok(!JSON.stringify(view).includes(marker))
 }
 for(const e of JSON.parse(raw).desk.entries)assert.ok(!JSON.stringify(view).includes(e.author))
 await restart()
 const c=await guest({token,profile:a.profile})
 assert.deepEqual(c.room.lots,lots)
 const reloaded=await c.ask('watch',{id:1,pending:p.requestId})
 assert.equal(reloaded.accepted,true);assert.equal(reloaded.undo,view.undo)
 assert.deepEqual(reloaded.parts,view.parts)
 assert.equal((await c.ask('watch',{id:1,pending:q.requestId})).accepted,undefined)
 assert.equal((await c.ask('move',p)).again,true)
 assert.equal((await c.ask('watch')).id,2)
 assert.equal(fs.readFileSync(file,'utf8'),raw)
 await restart()
 fs.renameSync(file,file+'.backup')
 const fresh=await guest({token})
 await assert.rejects(fresh.ask('watch'),{status:503,code:'CB_STORAGE'})
 assert.equal(fs.existsSync(file),false)
})
