#!/usr/bin/env node
'use strict'
// Uses real loopback HTTP, two isolated client instances and a disposable store.
const assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm')
const crypto=require('node:crypto')
const {once}=require('node:events')
const {createService,merchant,library,localPeer}=require('./street-server.cjs')
const ROOT=path.resolve(__dirname,'..'),{B,Shops}=library()
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const copy=x=>JSON.parse(JSON.stringify(x))
async function until(fn){
 for(let i=0;i<90;i++){if(fn())return;await wait(50)}
 assert.fail('timeout waiting for client update')
}
function client(url,hash=''){
 const states=[]
 const ctx=vm.createContext({B,crypto:crypto.webcrypto,URLSearchParams,AbortController,setTimeout,clearTimeout,
   location:{hash,protocol:new URL(url).protocol},fetch:(resource,init)=>fetch(url+resource,init)})
 ctx.window=ctx
 vm.runInContext(fs.readFileSync(path.join(ROOT,'web/street-api.js'),'utf8'),ctx)
 const api=ctx.StreetAPI
 api.onchange=ev=>states.push(copy(ev))
 return {api,states}
}
const defaults=Array.from({length:8},(_,i)=>({key:String(i),version:0,theme:'day',layout:0,decor:0}))
async function testInteriors(first,second,init,join,request){
 const a=first.api,b=second.api
 assert.deepEqual(copy(init.interiors),defaults)
 assert.deepEqual(copy(join.interiors),defaults)
 assert.equal(init.players[0].room,'')
 const peer=(states,id,fn)=>states.some(e=>e.players?.some(p=>p.id===id&&fn(p)))
 const quote=await a.quote('0',1,2)
 a.move({room:'0',x:-29,y:11,z:28,walking:true,carry:14})
 b.move({room:'0',x:7,y:2,z:-3,yaw:1.5})
 await until(()=>peer(second.states,init.selfId,p=>p.room==='0'&&p.x===-22&&p.z===14&&p.y===10&&p.walking&&p.carry===14))
 await until(()=>peer(first.states,join.selfId,p=>p.room==='0'&&p.x===7&&p.y===2&&p.z===-3&&p.yaw===1.5))

 // Old clients do not send a room or interiorVersions. They should not show ghosts outdoors.
 const auth={session:crypto.randomBytes(24).toString('hex'),token:init.token}
 const dusk={theme:'sunset',layout:2,decor:1},night={theme:'night',layout:1,decor:2}
 const payload={...auth,key:'0',version:0,...dusk}
 assert.equal((await request('furnish',payload)).status,403)
 assert.equal((await request('join',{...auth,player:{room:'8'}})).status,400)
 const old={...auth,player:{name:'旧版访客'}}
 const oldState=await (await request('join',old)).json()
 assert.deepEqual(oldState.players.map(p=>p.name),['旧版访客'])
 const sync=await (await request('sync',old)).json()
 assert.ok(!Object.hasOwn(sync,'interiors'))
 assert.equal(sync.players.length,1)
 assert.equal(sync.lots.length,8)
 await request('leave',auth)
 for (const invalid of [{theme:'other'},{decor:3},{layout:'1'},{layout:-1}]){
   await assert.rejects(a.furnish('0',0,{...dusk,...invalid}),{code:'INVALID'})
 }
 await assert.rejects(a.furnish('8',0,dusk),{code:'INVALID'})
 const edit=await a.furnish('0',0,dusk)
 assert.deepEqual(copy(edit),{key:'0',version:1,...dusk})
 await until(()=>second.states.some(e=>e.type==='interior'&&e.interior.key==='0'&&e.interior.version===1))
 assert.deepEqual(second.states.find(e=>e.type==='interior').interior,copy(edit))
 const race=await Promise.allSettled([b.furnish('0',1,night),a.furnish('0',1,defaults[0])])
 const won=race.find(r=>r.status==='fulfilled').value, lost=race.find(r=>r.status==='rejected').reason
 assert.equal(won.version,2)
 assert.equal(lost.code,'CONFLICT')
 assert.deepEqual(copy(lost.interior),copy(won))
 const other=await b.furnish('7',0,night)
 assert.deepEqual(copy(other),{key:'7',version:1,...night})
 await until(()=>first.states.some(e=>e.type==='interior'&&e.interior.key==='7'))
 assert.equal(second.states.filter(e=>e.type==='interior'&&e.interior.key==='0'&&e.interior.version===1).length,1)
 assert.deepEqual(copy(await b.quote('0',1,2)),copy(quote))
 a.move({room:'7',x:23,y:-3,z:-15})
 await until(()=>peer(second.states,init.selfId,p=>p.room==='7'&&p.x===22&&p.y===0&&p.z===-14))
 a.move({room:'',x:-155,z:145,y:57,carry:0})
 b.move({room:'',x:80,z:125,y:0})
 await until(()=>peer(second.states,init.selfId,p=>p.room===''&&p.x===-155&&p.y===57&&p.z===145))
 return defaults.map(i=>i.key==='0'?copy(won):i.key==='7'?copy(other):i)
}
async function test(){
 const interfaces=[{ip:'192.168.1.9',mask:'255.255.255.0'},{ip:'172.18.2.9',mask:'255.255.254.0'}]
 assert.ok(localPeer('127.0.0.1','127.0.0.1',interfaces))
 assert.ok(localPeer('192.168.1.77','192.168.1.9',interfaces))
 assert.ok(localPeer('172.18.3.15','172.18.2.9',interfaces))
 assert.ok(!localPeer('172.18.4.15','172.18.2.9',interfaces))
 for(const ip of ['203.0.113.4','10.42.1.55','192.168.2.1','::1','',undefined]){
   assert.ok(!localPeer(ip,'192.168.1.9',interfaces))
 }
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-street-test-'))
 let server,url,port=0
 const open=async stockFile=>{
   server=createService({data,stockFile}).server
   server.listen(port,'127.0.0.1')
   await once(server,'listening')
   port=server.address().port
   url='http://127.0.0.1:'+port
 }
 const close=async()=>{
   if(!server?.listening)return
   const done=once(server,'close');server.close();server.closeAllConnections?.()
   await done
 }
 const clients=[]
 const make=hash=>{const result=client(url,hash);clients.push(result.api);return result}
 async function request(op,body,origin=url){
   return fetch(url+'/api/street/'+op,{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json',Origin:origin}})
 }
 try{
   await open()
   for(const file of ['street.html','index.html','实物试拼记录台.html','开始游玩.html','web/street-api.js','web/street-builds.js','web/library.js','vendor/three.min.js','samples/模拟库存.csv','outputs/stud-library/标准积木尺寸.xlsx','samples/双人试玩/乘风去寄信.pdf','samples/拼砖传送门/帆影集市.pdf','docs/滑行邮局纸卡/潮汐邮局·先玩不看答案.pdf','output/pdf/松林小屋拼搭说明书.pdf','samples/街景系列01/时光照相馆说明书.pdf']){
     const res=await fetch(url+'/'+encodeURI(file),{method:'HEAD'})
     assert.equal(res.status,200,file)
   }
   for(const name of ['.git/config','scripts/street-server.cjs','orders/test.json','web/../scripts/test.cjs','data/ldraw.jsonl','.cache/test.json']){
     assert.equal((await fetch(url+'/'+name)).status,404)
   }
   assert.equal((await request('create',{},'https://another.invalid')).status,403)
   const first=make(),a=first.api,player={name:'小河',x:5,z:-2,y:.5,yaw:1.25,walking:true,
     avatar:{face:19,hair:70,shirt:1,pants:0,style:'side',detail:'stripe',glasses:true,raw:'do not send'}}
   const offline=client('file:///tmp/street.html').api
   assert.equal(offline.available,false)
   const blank=Shops.blank()
   assert.equal(offline.estimate(blank,2).total_cents,4156)
   assert.throws(()=>offline.estimate(blank,0))
   await assert.rejects(offline.create(player),{code:'OFFLINE'})
   const init=await a.create(player,[{key:'0',name:'我的小店',parts:B.generate(0,0)}])
   assert.equal(init.players[0].avatar.raw,undefined)
   assert.equal(init.players[0].avatar.glasses,true)
   assert.equal(init.players[0].id,init.selfId)
   assert.equal(init.lots.length,Shops.list.length+3)
   assert.equal(init.lots.at(-1).name,'新地块 3')
   assert.equal(init.lots[0].parts.length,123)
   assert.ok(init.inviteUrl.startsWith(url+'/street.html#street='))
   const second=make(new URL(init.inviteUrl).hash),b=second.api
   assert.equal(b.invite(),init.token)
   await assert.rejects(b.join('wrong',{name:'无效邀请'}),{code:'DENIED'})
   const join=await b.join(init.inviteUrl,{name:'文舟'})
   assert.equal(join.roomId,init.roomId)
   assert.notEqual(join.selfId,init.selfId)
   assert.equal(join.players.length,2)
   a.move({x:12,z:4,y:1,yaw:2,walking:false,avatar:{style:'cap'}})
   await until(()=>second.states.some(e=>e.players?.some(p=>p.id===init.selfId&&p.x===12&&p.avatar.style==='cap'&&!p.walking)))
   const separate=make(),room2=separate.api
   const isolated=await room2.create({name:'独立访客'})
   assert.equal(isolated.players.length,1)
   assert.notEqual(isolated.roomId,init.roomId)
   assert.equal(isolated.lots[0].name,Shops.list[0].name)
   const furnished=await testInteriors(first,second,init,join,request)
   assert.ok(!separate.states.some(e=>e.type==='interior'))
   const lot=join.lots[0]
   const estimate=offline.estimate(lot.parts,2),q=await a.quote(lot.key,lot.version,2)
   assert.equal(q.unit_cents,9456);assert.equal(q.total_cents,18912)
   for(const [k,v] of Object.entries(estimate))assert.deepEqual(copy(q[k]),copy(v))
   const session=crypto.randomBytes(24).toString('hex'),auth={session,token:init.token}
   const query={...auth,key:'0',version:1,quantity:2}
   assert.equal((await request('quote',query)).status,403)
   assert.equal((await request('join',{...auth,player:{name:'验算'}})).status,200)
   assert.equal((await request('order',{...query,requestId:'fake',total_cents:1})).status,400)
   await request('leave',auth)
   const receipt=await Promise.all([a.order('0',1,2,'request-0'),a.order('0',1,2,'request-0')])
   const order=receipt[0]
   assert.equal(order.order_id,receipt[1].order_id)
   assert.equal(order.status,'PENDING_REVIEW')
   assert.equal(order.total_cents,18912)
   assert.equal(order.buyer,'小河')
   assert.equal(merchant(data,'list').length,1)
   assert.equal(merchant(data,'show',order.order_id).receipt,undefined)
   assert.equal(merchant(data,'pack',order.order_id).parts.length,123)
   assert.equal(merchant(data,'pack',order.order_id).revision,B.revision(lot.parts))
   await assert.rejects(a.order('0',1,3,'request-0'),{code:'REUSED_REQUEST'})
   await assert.rejects(b.receipt(order.order_id,'wrong'),{code:'NOT_FOUND'})
   await assert.rejects(a.save({...lot,parts:[...blank,...blank]}),{code:'INVALID_LAYOUT'})
   await assert.rejects(a.save({...lot,parts:[...blank,{id:'3001',x:1,z:0,y:2,r:0,color:4}]}),{code:'INVALID_LAYOUT'})
   await assert.rejects(a.save({...lot,name:'<b>非法名称</b>'}),{code:'INVALID'})
   const race=await Promise.allSettled([a.save({...lot,name:'甲',parts:blank}),b.save({...lot,name:'乙',parts:blank})])
   const won=race.find(x=>x.status==='fulfilled').value,lost=race.find(x=>x.status==='rejected').reason
   assert.equal(won.version,2)
   assert.equal(lost.code,'CONFLICT')
   assert.equal(lost.lot.version,2)
   await until(()=>[...first.states,...second.states].some(e=>e.lot?.name===won.name&&e.lot?.version===2))
   await assert.rejects(b.order('0',1,1,'old-version'),{code:'CONFLICT'})
   assert.equal((await a.order('0',1,2,'request-0')).order_id,order.order_id)
   assert.equal(merchant(data,'pack',order.order_id).name,'我的小店')
   assert.equal(merchant(data,'pack',order.order_id).parts.length,123)
   await b.leave()
   await until(()=>first.states.filter(e=>e.type==='players').at(-1)?.players.length===1)
   await room2.leave()
   await close()
   // Simulate a pre-interior room file in the disposable store. Loading must leave it alone.
   const oldFile=path.join(data,'rooms',crypto.createHash('sha256').update(isolated.token).digest('hex')+'.json')
   const previous=JSON.parse(fs.readFileSync(oldFile,'utf8'))
   delete previous.interiors
   fs.writeFileSync(oldFile,JSON.stringify(previous))
   await until(()=>first.states.some(e=>e.status==='reconnecting'))
   await open()
   await until(()=>first.states.filter(e=>e.type==='status').at(-1)?.status==='online')
   assert.equal((await a.order('0',1,2,'request-0')).order_id,order.order_id)
   assert.equal((await a.quote('0',2)).part_count,1)
   const restored=await b.join(init.token,{name:'回到原地'})
   assert.equal(restored.lots[0].name,won.name)
   assert.deepEqual(copy(restored.interiors),furnished)
   const legacy=await room2.join(isolated.token,{name:'读取旧存档'})
   assert.deepEqual(copy(legacy.lots),previous.lots)
   assert.deepEqual(copy(legacy.interiors),defaults)
   assert.equal(fs.readFileSync(oldFile,'utf8'),JSON.stringify(previous))
   const fresh=await room2.furnish('1',0,{theme:'night',layout:2,decor:2})
   const upgraded=JSON.parse(fs.readFileSync(oldFile,'utf8'))
   assert.deepEqual(upgraded.interiors[1],copy(fresh))
   delete upgraded.interiors
   assert.deepEqual(upgraded,previous)
   await room2.leave()
   merchant(data,'review',order.order_id,'REVIEWED')
   assert.equal((await b.receipt(order.order_id,order.receipt)).status,'REVIEWED')
   assert.throws(()=>merchant(data,'review',order.order_id,'DECLINED'))
   await a.leave();await b.leave();await close()
   const stockFile=path.join(data,'demo.csv')
   const el=B.bom(blank)[0].element_id
   fs.writeFileSync(stockFile,'element_id,unit_price,available\n'+el+',2.34,1\n')
   port=0
   await open(stockFile)
   const c=make().api
   await c.join(init.token,player)
   const available=await c.quote('0',2)
   assert.equal(available.unit_parts_cents,234)
   assert.equal(available.ready,true)
   const short=await c.quote('0',2,3)
   assert.equal(short.ready,false);assert.equal(short.missing[0].qty,2)
   await assert.rejects(c.order('0',2,3),{code:'SHORTAGE'})
   const missing=await c.quote('1',1)
   assert.equal(missing.total_cents,null)
   assert.ok(missing.missing.some(r=>r.unpriced))
   await assert.rejects(c.order('1',1),{code:'SHORTAGE'})
   assert.equal((await c.order('0',2)).total_cents,available.unit_cents)
   assert.equal(merchant(data,'list').length,2)
   console.log('通过：双客户端同步、室内拜访和布置、旧存档和旧客户端、房间隔离、冲突保护、断线重连、版本冻结、幂等接单、回执核价与库存拦截。')
 }finally{
   await Promise.all(clients.map(c=>c.leave()))
   await close()
   fs.rmSync(data,{force:true,recursive:true})
 }
}
test().catch(e=>{console.error(e);process.exitCode=1})
