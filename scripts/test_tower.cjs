'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),os=require('node:os')
const {createService,library}=require('./street-server.cjs')
const ctx=library(),{B}=ctx
for(const script of ['street-review','street-kit-check']){
 const f=path.join(__dirname,'../web/'+script+'.js')
 vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f})
}
const T=require('../web/street-tower-core.js'),rules=T.create(B)
const nonce=(bytes=12)=>randomBytes(bytes).toString('hex')
const floor=(i=0,id=1)=>({id,requestId:nonce(),seen:i,design:T.preset(i)})
function local(){
 let state=T.empty()
 const ask=(action,payload={},id='a',commit=next=>{state=structuredClone(next);return true})=>{
  const prev=state,before=JSON.stringify(state)
  try{return rules.dispatch({state,action,payload,me:{id,name:'同名建筑师'},commit})}
  finally{assert.equal(JSON.stringify(prev),before,'先前存档不应被改写')}
 }
 return {ask,state:()=>structuredClone(state)}
}
function verify(designs){
 const kit=rules.build(designs)
 const report=ctx.KitCheck.run(kit.parts,kit.starts)
 assert.equal(report.ok,true,JSON.stringify(report.errors))
 assert.equal(report.warnings.length,0)
 assert.equal(report.checks.length,0)
 assert.equal(report.weak,0)
 assert.equal(report.max,(designs.length+2)*12)
 assert.equal(report.revision,kit.revision)
 assert.ok(kit.parts.length<2500)
 for(const s of report.sections.slice(1)){
  assert.equal(s.components,1)
  assert.equal(s.contacts,104);assert.equal(s.spanX,12);assert.equal(s.spanZ,9)
 }
 for(let i=0;i<designs.length;i++){
  const row=designs[i]
  const face=Array(80).fill(null)
  for(const p of kit.ranges[i+1]){
   assert.ok(B.ids(p.id,p.color).length)
   B.cells(p,(x,z)=>{
    const y=p.y-kit.starts[i+1]
    if(z!==11||x<4||x>11||y<1||y>=11)return
    for(let t=y-1;t<y-1+B.types[p.id].plates;t++)face[t*8+x-4]=p.color
   })
  }
  const pixels=face.map((_,j)=>row.colors[+row.pattern[(4-Math.floor(j/16))*8+j%8]])
  assert.deepEqual(face,pixels)
 }
 return kit
}
test('底座、每一层、塔顶都连通。增加楼层保持旧图纸，封顶后仍可逐步拼搭',()=>{
 const plans=[]
 let old=verify([])
 for(let i=0;i<T.goal;i++){
  plans.push(T.preset(i))
  const kit=verify(plans)
  for(let j=0;j<old.ranges.length-1;j++)assert.equal(B.revision(old.ranges[j]),B.revision(kit.ranges[j]))
  old=kit
 }
 assert.equal(old.check.max,120)
 const doc=B.pack(0,0,old.parts),built=[]
 for(const step of doc.steps){
  built.push(...step.map(i=>old.parts[i]))
  B.check(built)
 }
 assert.equal(B.revision(built),old.revision)
 assert.equal(doc.bom.reduce((n,p)=>n+p.qty,0),old.parts.length)
 assert.throws(()=>rules.build([...plans,T.preset(0)]))
})
test('22 色、四种窗型、棋盘格与任意混色可逐格还原',()=>{
 let seed=617
 const next=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n)
 for(let i=0;i<34;i++){
  const designs=Array.from({length:8},(_,j)=>({...T.preset(j),
   colors:Array.from({length:4},()=>B.swatches[i]??B.swatches[next(22)]),
   pattern:i<22?'01232301'.repeat(5):Array.from({length:40},()=>next(127)%4).join('')
  }))
  verify(designs)
 }
})
test('下位玩家从预设留题得到灵感，开新塔会换起笔样式',()=>{
 for(let id=1;id<=12;id++){
  const tower={id,floors:[]}
  for(let i=0;i<T.goal;i++){
   const design=T.suggest(tower)
   if(id===1)assert.deepEqual(design,T.preset(i))
   if(i){
    const previous=T.art.findIndex(a=>a[6]===tower.floors.at(-1).design.note)
    assert.equal(design.pattern,T.preset(previous+1).pattern)
   }else if(id===2)assert.notEqual(design.pattern,T.preset(0).pattern)
   tower.floors.push({design})
  }
  verify(tower.floors.map(f=>f.design))
 }
 const custom={...T.preset(1),note:'街角有什么？'}
 assert.notEqual(T.suggest({id:1,floors:[{design:custom}]}).pattern,custom.pattern)
})
test('并行接力顺延、同请求重放、本机写入失败、非法改图与撤回请求',()=>{
 const {ask,state}=local()
 assert.throws(()=>ask('next',{id:1}),{code:'TOWER_ACTIVE'})
 const a=floor()
 for(const commit of [()=>false,()=>{throw Error('写入失败')}]){
  assert.throws(()=>ask('stack',a,'a',commit),{code:'TOWER_STORAGE'})
  assert.deepEqual(state(),T.empty())
 }
 const first=ask('stack',a)
 assert.equal(first.accepted,1)
 assert.equal(first.floors[0].mine,true)
 assert.equal(ask('watch',{id:1,version:1,latest:1,pending:a.requestId}).accepted,1)
 assert.equal(ask('watch',{id:1,pending:a.requestId},'b').accepted,undefined)
 assert.throws(()=>ask('watch',{id:1,pending:'other'}))
 assert.equal(ask('stack',a).again,true)
 assert.throws(()=>ask('stack',{...a,design:T.preset(1)}),{code:'TOWER_REPLAY'})
 const second=ask('stack',{...floor(),design:T.preset(2)},'b')
 assert.equal(second.moved,1)
 assert.equal(second.version,2)
 assert.equal(second.relays,1)
 assert.equal(second.people,2)
 assert.deepEqual(second.floors.map(r=>r.mine),[false,true])
 second.floors[0].design.colors[0]=999
 assert.deepEqual(ask('watch').floors[0].design,T.preset(0))
 assert.equal(ask('watch',{id:1,version:2,latest:1}).same,true)
 assert.throws(()=>ask('remove',{id:1,index:1}))
 assert.throws(()=>ask('close',{id:1}))
 for(const mutate of [
  p=>{p.design.pattern='012'},p=>{p.design.pattern='9'.repeat(40)},p=>{p.design.window=4},
  p=>{p.design.name='<b>塔</b>'},p=>{p.design.name='  '},p=>{p.design.note='https://example.invalid/'},
  p=>{p.design.note='a'.repeat(37)},p=>{p.design.colors=[-1,15,4,0]},p=>{p.design.colors=[4,0]},
  p=>{p.author='别人'},p=>{p.design.parts=[]},p=>{p.design.receipt=nonce(24)},p=>{p.design.name=null},
  p=>{p.id='old'},p=>{p.seen=3},p=>{p.requestId='bad'},p=>{p.design.owner='me'}
 ]){
  const req=floor(2);mutate(req);assert.throws(()=>ask('stack',req),String(mutate))
 }
 assert.equal(ask('watch').version,2)
})
test('八层封顶后不能复写。连开九座高塔可翻页且旧作品始终可还原',()=>{
 const {ask}=local()
 const original=[]
 for(let id=1;id<=9;id++){
  const first=floor(0,id)
  ask('stack',first)
  for(let n=1;n<8;n++)ask('stack',floor(n,id))
  const full=ask('watch',{id})
  assert.equal(full.full,true)
  original.push(full.floors)
  assert.throws(()=>ask('stack',floor(0,id)),{code:'TOWER_FULL'})
  assert.equal(ask('next',{id}).id,id+1)
  assert.equal(ask('next',{id}).again,true)
  assert.equal(ask('stack',first).again,true)
 }
 assert.equal(ask('watch').id,10)
 const page=ask('history')
 assert.equal(page.list.length,6)
 assert.ok(page.older)
 const prior=ask('history',{before:page.list.at(-1).id})
 assert.equal(prior.list.length,4)
 assert.equal(prior.older,false)
 for(let n=1;n<=9;n++)assert.deepEqual(ask('watch',{id:n}).floors,original[n-1])
 assert.throws(()=>ask('watch',{id:11}),{code:'TOWER_MISSING'})
})
async function host(t){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-tower-'))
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
  const ask=(action,p={})=>api('tower',{token:room.token,at,session,action,payload:{profile,...p}})
  return {ask,profile,session,room}
 }
 return {guest,data,restart:async()=>{await stop();await start()}}
}
test('同名双人实时并发、最后一层争位、重启保留、访客离开、世界和街区隔离',async t=>{
 const {guest,data,restart}=await host(t)
 const a=await guest(),{token,lots,roomId}=a.room,b=await guest({token})
 await a.ask('watch',{editing:true})
 assert.equal((await b.ask('watch')).guests[0].editing,true)
 await a.ask('leave',{id:1})
 assert.deepEqual((await b.ask('watch')).guests,[])
 const p=floor(),q={...floor(),design:T.preset(3)}
 const first=await Promise.all([a.ask('stack',p),b.ask('stack',q)])
 assert.deepEqual(first.map(v=>v.accepted).sort(),[1,2])
 const view=await a.ask('watch')
 assert.equal(view.people,2)
 assert.equal(view.mine,1)
 assert.equal(view.relays,1)
 assert.equal((await a.ask('stack',p)).again,true)
 for(let i=2;i<7;i++)await a.ask('stack',floor(i))
 const end=await Promise.allSettled([a.ask('stack',floor(7)),b.ask('stack',floor(7))])
 assert.equal(end.filter(r=>r.status==='fulfilled').length,1)
 const err=end.find(r=>r.status==='rejected').reason
 assert.equal(err.code,'TOWER_FULL');assert.equal(err.status,409)
 const full=await b.ask('watch')
 assert.equal(full.version,8)
 const version=verify(full.floors.map(f=>f.design)).revision
 const [{id:i},{id:j}]=await Promise.all([a.ask('next',{id:1}),b.ask('next',{id:1})])
 assert.equal(i,2);assert.equal(j,2)
 const second=await guest({token,profile:a.profile,at:{x:4,z:2},lots})
 assert.equal((await second.ask('watch')).version,0)
 assert.equal((await (await guest({profile:a.profile})).ask('watch')).version,0)
 await assert.rejects(a.ask('watch',{profile:'bad'}),{status:400})
 const file=path.join(data,'towers',roomId,'1.json'),raw=fs.readFileSync(file,'utf8')
 for(const marker of [token,a.profile,a.session,b.profile,p.requestId,q.requestId]){
  assert.ok(!raw.includes(marker));assert.ok(!JSON.stringify(full).includes(marker))
 }
 for(const f of JSON.parse(raw).tower.floors)assert.ok(!JSON.stringify(full).includes(f.author))
 await restart()
 const c=await guest({token,profile:b.profile})
 const reloaded=await c.ask('watch',{id:1})
 assert.deepEqual(reloaded.floors,full.floors)
 assert.equal(verify(reloaded.floors.map(f=>f.design)).revision,version)
 assert.equal((await c.ask('watch')).id,2)
 assert.equal((await c.ask('watch',{id:1,pending:q.requestId})).accepted,first[1].accepted)
 assert.equal((await c.ask('watch',{id:1,pending:p.requestId})).accepted,undefined)
 assert.equal((await c.ask('stack',q)).again,true)
 await c.ask('stack',floor(0,2))
 assert.equal(fs.readFileSync(file,'utf8'),raw)
 await restart()
 const firstFile=path.join(data,'towers',roomId,'1.json')
 fs.renameSync(firstFile,firstFile+'.backup')
 const fresh=await guest({token})
 await assert.rejects(fresh.ask('watch'),{status:503,code:'TOWER_STORAGE'})
 assert.equal(fs.existsSync(firstFile),false)
})
