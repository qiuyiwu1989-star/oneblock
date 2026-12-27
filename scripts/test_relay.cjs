'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {createService,library}=require('./street-server.cjs')
const R=require('../web/street-relay-core.js')
const {B,Shops}=library(),bench=R.createBench(B)
const nonce=(bytes=12)=>randomBytes(bytes).toString('hex')
const mini=(kit='duck')=>({kind:'mini',kit,requestId:nonce()})
function move({id,stage,targets,cursor},parts,index=targets[0],all=false){
 const {id:brickId,color,r}=parts[index]
 const cells=all?targets.filter(i=>parts[i].id===brickId&&parts[i].color===color&&parts[i].r===r):[index]
 return {id,stage,cursor,cells,brick:{id:brickId,color,r},requestId:nonce()}
}
function solo(){
 let state=R.empty()
 return (action,payload={},id='me')=>bench.dispatch({state,action,payload,me:{id,name:'小栗'},lots:[],
  nonce,commit(next){state=JSON.parse(JSON.stringify(next))}})
}
test('三张小套装与一张地块设计能逐步拼至正确版本，步骤和选项均有效',()=>{
 for(const item of [...Object.values(bench.boxes),Shops.list[0]]){
  const run=solo()
  let table=run('start',item.key?mini(item.key):{...item,kind:'work',requestId:nonce()})
  const {parts,base}=table.model,built=[parts[base]]
  assert.equal(B.check(parts).weak.length,0)
  for(let i=0;i<parts.length;i++)if(i!==base){
   const p=parts[i],answers=R.choices(B,p,i)
   assert.equal(answers.length,3)
   assert.equal(answers.filter(c=>p.id===c.id&&p.color===c.color).length,1)
   assert.equal(new Set(answers.map(p=>p.id+'/'+p.color)).size,3)
   assert.ok(answers.every(c=>B.ids(c.id,c.color).length))
  }
  let safety=0
  while(!table.complete){
   assert.ok(++safety<parts.length)
   const action=move(table,parts,table.targets.at(-1),true)
   table=run('place',action)
   assert.equal(table.events.length,1)
   for(const cell of table.events[0].cells)built.push(parts[cell])
   assert.equal(table.count,built.length-1)
   B.check(built)
  }
  assert.equal(table.count,parts.length-1)
  assert.equal(table.actors[0].count,table.count)
  assert.equal(table.stage,B.pack(0,0,parts).steps.length-1)
  const reopened=run('join',{id:table.id})
  assert.equal(B.revision(reopened.model.parts),B.revision(item.parts))
  assert.equal(new Set(reopened.events.flatMap(e=>e.cells)).size,parts.length-1)
  assert.equal(reopened.complete,true)
 }
})
test('不同玩家在同一层同时拼不同目标，重复、错误和抢位不会重记贡献',()=>{
 const run=solo(),first=run('start',mini('parcel'),'a')
 const {parts}=first.model
 const p=move(first,parts),q=move(first,parts,first.targets[1])
 assert.throws(()=>run('place',{...p,brick:{...p.brick,color:-1}},'a'),{code:'WRONG_BRICK'})
 assert.throws(()=>run('place',{...p,cells:[p.cells[0],p.cells[0]]},'a'))
 assert.throws(()=>run('place',{...p,stage:1},'a'),{code:'WRONG_STEP'})
 const last=B.pack(0,0,parts).steps[2][0]
 assert.throws(()=>run('place',{...move(first,parts,last),stage:1},'a'),{code:'WRONG_STEP'})
 assert.equal(run('place',p,'a').count,1)
 assert.equal(run('place',p,'a').again,true)
 assert.throws(()=>run('place',{...q,requestId:p.requestId},'a'),{code:'MOVE_MISMATCH'})
 assert.equal(run('place',p,'b').taken,true)
 const second=run('place',q,'b')
 assert.equal(second.stage,0)
 assert.equal(second.count,2)
 assert.equal(second.actors[1].me,true)
 const bulk=move(first,parts,first.targets[0],true)
 const finished=run('place',bulk,'a')
 assert.equal(finished.accepted.length,1)
 assert.equal(finished.stage,1)
 assert.equal(finished.count,3)
 assert.equal(finished.chain,3)
 assert.equal(run('place',bulk,'b').taken,true)
 assert.equal(run('status',{id:first.id,cursor:finished.cursor}).unchanged,true)
})
test('同一图纸恢复进行中的桌次，完成后可重玩，保留最近八张完工桌',()=>{
 const run=solo()
 let earliest
 for(let i=0;i<10;i++){
  const spec=mini('parcel')
  let table=run('start',spec)
  earliest??=table.id
  assert.equal(run('start',mini('parcel')).id,table.id)
  const {parts}=table.model
  while(!table.complete)table=run('place',move(table,parts))
  assert.equal(run('start',spec).id,table.id)
 }
 assert.equal(run('list').tables.length,8)
 assert.throws(()=>run('join',{id:earliest}),{code:'NO_TABLE'})
})
async function serverTest(t){
 let server,origin
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-relay-'))
 const close=()=>new Promise(resolve=>server.close(resolve))
 async function start(){
  server=createService({data}).server
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  origin='http://127.0.0.1:'+server.address().port
 }
 t.after(async()=>{if(server?.listening)await close();fs.rmSync(data,{recursive:true,force:true})})
 await start()
 async function api(op,input){
  const res=await fetch(origin+'/api/street/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)})
  const body=await res.json()
  if(!res.ok)throw Object.assign(Error(body.message),body,{status:res.status})
  return body
 }
 async function guest({token,lots,at,profile=nonce(24),name='街坊'}={}){
  const session=nonce(24),player={name,room:''}
  const room=await api(token?'join':'create',{token,lots,at,session,player})
  const run=(op,payload)=>api(op,{session,token:room.token,at,...payload})
  const ask=(action,payload={})=>run('relay',{action,payload:{profile,...payload}})
  return {run,ask,session,profile,room,player}
 }
 return {guest,data,restart:async()=>{await close();await start()}}
}
test('联机抢同一位置、并发提交、短时离席、服务器重启及街区隔离',async t=>{
 const {guest,restart,data}=await serverTest(t)
 const a=await guest({name:'蓝莓'}),{token,lots}=a.room,b=await guest({token,name:'橘子'})
 const [first,again]=await Promise.all([a.ask('start',mini()),b.ask('start',mini())])
 assert.equal(first.id,again.id)
 assert.notEqual(first.suggest,again.suggest)
 const id=first.id,{parts}=first.model
 const initial=await a.ask('status',{id,cursor:0,focus:first.suggest})
 assert.equal(initial.guests.length,1)
 const p=move(first,parts)
 const race=await Promise.all([a.ask('place',p),b.ask('place',{...p,requestId:nonce()})])
 assert.equal(race.filter(r=>r.taken).length,1)
 assert.ok(race.every(r=>r.count===1))
 const [m,n]=await Promise.all([a.ask('place',move(first,parts,first.targets[1])),b.ask('place',move(first,parts,first.targets[2]))])
 assert.equal(Math.max(m.count,n.count),3)
 await b.ask('leave',{id})
 assert.deepEqual((await a.ask('status',{id})).guests,[])
 const disk=fs.readFileSync(path.join(data,'relay',a.room.roomId,id+'.json'),'utf8')
 for(const secret of [a.session,b.session,a.profile,b.profile,token])assert.ok(!disk.includes(secret))
 await restart()
 await assert.rejects(a.ask('join',{id}),{code:'SESSION'})
 await a.run('sync',{player:a.player})
 const next=await guest({token,profile:b.profile,name:'橘子'})
 let current=await next.ask('join',{id})
 assert.equal(current.count,3)
 assert.equal(current.actors.length,2)
 assert.equal(current.actors.find(actor=>actor.name==='橘子').me,true)
 while(!current.complete)current=await next.ask('place',move(current,parts))
 const final=await a.ask('status',{id,cursor:3})
 assert.equal(final.complete,true)
 assert.equal(final.actors.reduce((s,o)=>s+o.count,0),parts.length-1)
 assert.ok(!JSON.stringify(final).includes('requestId'))
 assert.equal((await a.run('sync',{player:a.player})).lots[0].version,lots[0].version)
 for(const away of [await guest(),await guest({token,lots,at:{x:3,z:-45}})]){
  assert.equal((await away.ask('list')).tables.length,0)
  await assert.rejects(away.ask('join',{id}),{code:'NO_TABLE'})
 }
})
test('联机地块冻结版本，恶意名称、零件和不合法进度被拒绝',async t=>{
 const {guest}=await serverTest(t)
 const a=await guest(),lot=a.room.lots[0]
 const source={kind:'lot',requestId:nonce(),key:lot.key,version:lot.version,revision:lot.revision,name:'伪造',parts:[null,null]}
 const posted=await a.ask('start',source)
 assert.equal(B.revision(posted.model.parts),lot.revision)
 assert.equal(posted.name,lot.name)
 await a.run('save',{lot:{...lot,name:'新版本'}})
 await assert.rejects(a.ask('start',{...source,requestId:nonce()}),{code:'LOT_CHANGED'})
 const clean={kind:'work',parts:a.room.lots[1].parts.map(p=>({...p,cookie:'隐藏信息'})),name:'图纸',requestId:nonce()}
 const offer=await a.ask('start',clean)
 assert.ok(!JSON.stringify(offer.model).includes('隐藏信息'))
 for(const override of [{profile:'abc'},{parts:[null,null]},{parts:[lot.parts[0],{id:'constructor'}]},{name:'<>'},{kind:'mini',kit:'constructor'}])
  await assert.rejects(a.ask('start',{...clean,requestId:nonce(),...override}),e=>e.status<500)
 const task=move(offer,offer.model.parts)
 for(const override of [{stage:999},{cells:[-1]},{cells:[0]},{cells:['0']},{brick:{id:1,color:2,r:1}}])
  await assert.rejects(a.ask('place',{...task,...override}),e=>e.status<500)
 assert.equal((await a.ask('join',{id:offer.id})).count,0)
})
