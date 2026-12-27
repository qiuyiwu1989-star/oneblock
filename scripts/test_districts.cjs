#!/usr/bin/env node
'use strict'
// Run against a private disposable loopback server. No existing street is touched.
const assert=require('node:assert/strict'),crypto=require('node:crypto')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm')
const {once}=require('node:events')
const {createService,merchant,library}=require('./street-server.cjs')
const clientSource=fs.readFileSync(path.join(__dirname,'../web/street-api.js'),'utf8')
const {B,Shops}=library()
const plain=x=>JSON.parse(JSON.stringify(x))
async function until(check){
 for(let i=0;i<100;i++){
   if(check())return
   await new Promise(resolve=>setTimeout(resolve,50))
 }
 assert.fail('街区同步超时')
}
function makeClient(url){
 const events=[],wire=[]
 let hold=null
 const ctx=vm.createContext({crypto:crypto.webcrypto,URLSearchParams,AbortController,setTimeout,clearTimeout,
   location:{protocol:'http:',hash:''},
   async fetch(resource,init){
    const op=resource.split('/').at(-1)
    wire.push({op,...JSON.parse(init.body)})
    const result=await fetch(url+resource,init)
    if(hold?.op===op){
      const gate=hold;hold=null
      gate.started();await gate.wait
    }
    return result
   }})
 ctx.window=ctx
 vm.runInContext(clientSource,ctx)
 const api=ctx.StreetAPI
 api.onchange=e=>events.push(plain(e))
 return {api,events,wire,
   peers:()=>events.filter(e=>e.type==='players').at(-1)?.players||[],
   status:()=>events.filter(e=>e.type==='status').at(-1)?.status,
   holdNext(op){
    let started,release
    const sent=new Promise(resolve=>{started=resolve})
    const wait=new Promise(resolve=>{release=resolve})
    hold={op,wait,started}
    return {sent,release}
   }}
}
async function test(){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'street-district-'))
 const clients=[]
 let server,port=0,url
 async function open(){
   server=createService({data}).server
   server.listen(port,'127.0.0.1')
   await once(server,'listening')
   port=server.address().port
   url='http://127.0.0.1:'+port
 }
 async function close(){
   if(!server?.listening)return
   const done=once(server,'close')
   server.close();server.closeAllConnections?.()
   await done
 }
 function client(){
   const c=makeClient(url)
   clients.push(c.api)
   return c
 }
 async function post(op,body,status=200){
   const res=await fetch(url+'/api/street/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   const json=await res.json()
   assert.equal(res.status,status,op+' '+(json.message||''))
   return json
 }
 const lots=Array.from({length:8},(_,i)=>({key:String(i),name:'河岸 '+i,parts:i===0?B.generate(0,0):Shops.blank()}))
 const river={x:-14,z:3},mountain={x:1e9,z:-1e9},origin={x:0,z:0}
 const player={name:'旅人',x:4,z:2},night={theme:'night',layout:1,decor:2}
 try{
   await open()
   const a=client(),b=client(),c=client()
   await assert.rejects(c.api.travel(1,0,lots,player),{code:'NO_ROOM'})
   const home=await a.api.create(player,lots),{token,inviteUrl}=home
   assert.deepEqual(plain(home.at),origin)
   const old=await c.api.join(inviteUrl,{name:'街坊'})
   assert.equal(old.roomId,home.roomId)
   const homeFile=path.join(data,'rooms',crypto.createHash('sha256').update(token).digest('hex')+'.json')
   const preserved=fs.readFileSync(homeFile,'utf8')
   const roomCount=()=>fs.readdirSync(path.join(data,'rooms')).length
   const legacy={token,session:crypto.randomBytes(24).toString('hex'),player:{name:'旧版访客'}}
   for(const at of [{x:'1',z:0},{x:null,z:0},{x:1.5,z:0},{x:0,z:1e9+1},{x:-1e9-1,z:0},{x:1}]){
      await assert.rejects(a.api.travel(at.x,at.z,lots,player),{code:'INVALID'})
      await post('join',{...legacy,at,lots},400)
   }
   await post('join',{...legacy,at:river,lots,token:'f'.repeat(48)},404)
   await post('sync',{...legacy,at:river,lots},404)
   await assert.rejects(a.api.travel(-14,3,lots.slice(1),player),{code:'INVALID'})
   await assert.rejects(a.api.travel(-14,3,[...lots.slice(0,7),lots[0]],player),{code:'INVALID'})
   await assert.rejects(a.api.travel(-14,3,[{...lots[0],parts:[...Shops.blank(),...Shops.blank()]},...lots.slice(1)],player),{code:'INVALID_LAYOUT'})
   assert.equal(roomCount(),1)
   assert.equal(a.api.selfId,home.selfId)
   assert.equal(a.api.roomId,home.roomId)
   a.api.move({x:82})
   await until(()=>c.peers().some(p=>p.id===home.selfId&&p.x===82))

   const homeQuote=await a.api.quote('0',1)
   const first=await a.api.travel(river.x,river.z,lots,player)
   assert.equal(first.token,token);assert.equal(first.inviteUrl,inviteUrl)
   assert.notEqual(first.roomId,home.roomId)
   assert.deepEqual(plain(a.api.at),river)
   assert.equal(first.players.length,1)
   const copy=a.api.at
   copy.x=0;first.at.z=0
   assert.deepEqual(plain(a.api.at),river)
   const direct=await b.api.join(inviteUrl+'&at=-14,3',{name:'桥'}, {...river,lots:lots.map(l=>({...l,name:'另一种初始数据'}))})
   assert.equal(direct.roomId,first.roomId)
   assert.equal(direct.players.length,2)
   assert.equal(direct.lots[0].name,lots[0].name)
   assert.ok(b.wire.every(x=>x.at?.x===river.x&&x.at.z===river.z))
   await until(()=>c.peers().length===1&&a.peers().length===2)
   assert.equal(c.peers()[0].name,'街坊')
   b.api.move({x:8,room:'2'})
   await until(()=>a.peers().some(p=>p.name==='桥'&&p.x===8&&p.room==='2'))
   assert.equal((await a.api.quote('0',1)).roomId,first.roomId)
   // Same session, request identifier, lot contents, version and quantity.
   // Only the coordinates differ. No quote or idempotency result can cross over.
   const raw={token,session:legacy.session,key:'0',version:1,quantity:1,requestId:'same-request'}
   assert.equal((await post('join',legacy)).roomId,home.roomId)
   await post('quote',{...raw,at:river},403)
   const sub=await post('join',{...legacy,at:river})
   assert.equal(sub.roomId,first.roomId)
   const homeOrder=await post('order',{...raw,quote_id:homeQuote.quote_id})
   const mismatch=await post('order',{...raw,at:river,quote_id:homeQuote.quote_id},409)
   assert.equal(mismatch.code,'REQUOTE')
   const riverOrder=await post('order',{...raw,at:river,quote_id:mismatch.quote.quote_id})
   assert.notEqual(homeOrder.order_id,riverOrder.order_id)
   assert.equal(riverOrder.roomId,first.roomId)
   assert.equal(homeOrder.roomId,home.roomId)
   await post('leave',legacy);await post('leave',{...legacy,at:river})
   const signed=await b.api.save({...direct.lots[0],name:'桥边小店'})
   const lamp=await a.api.furnish('0',0,night)
   await until(()=>a.events.some(e=>e.lot?.name===signed.name)&&b.events.some(e=>e.interior?.theme==='night'))
   assert.ok(!c.events.some(e=>e.lot||e.interior))
   assert.equal((await c.api.quote('0',1)).name,lots[0].name)
   await assert.rejects(a.api.save(first.lots[0]),{code:'CONFLICT'})
   const priced=await b.api.quote('0',signed.version)
   const order=await b.api.order('0',signed.version,1,'receipt')
   assert.equal(order.quote_id,priced.quote_id)
   assert.equal(merchant(data,'pack',order.order_id).module_id,'street_'+first.roomId+'_0')
   assert.equal(merchant(data,'list').length,3)

   // A previously issued quote arriving after successful travel must be discarded.
   const pause=a.holdNext('quote'),late=a.api.quote('0',signed.version)
   await pause.sent
   const high=await a.api.travel(mountain.x,mountain.z,lots,player)
   pause.release()
   await assert.rejects(late,{code:'CANCELLED'})
   assert.notEqual(high.roomId,first.roomId)
   assert.deepEqual(plain(high.at),mountain)
   await until(()=>b.peers().length===1)
   const after=a.events.length
   const changed=await b.api.save({...signed,name:'桥头咖啡'})
   await until(()=>a.peers().some(p=>p.id===high.selfId))
   assert.equal((await a.api.quote('0',1)).name,lots[0].name)
   assert.ok(!a.events.slice(after).some(e=>e.lot||e.interior))
   assert.equal(roomCount(),3)
   await close()
   await until(()=>[a,b,c].every(u=>u.status()==='reconnecting'))
   await open()
   await until(()=>[a,b,c].every(u=>u.status()==='online'))
   assert.equal((await b.api.order('0',signed.version,1,'receipt')).order_id,order.order_id)
   assert.equal((await b.api.quote('0',changed.version)).name,changed.name)
   assert.equal((await a.api.quote('0',1)).roomId,high.roomId)
   assert.equal((await c.api.quote('0',1)).roomId,home.roomId)
   await post('sync',{...legacy,at:river})
   assert.equal((await post('order',{...raw,at:river})).order_id,riverOrder.order_id)
   await post('leave',{...legacy,at:river})
   const back=await a.api.travel(river.x,river.z,undefined,player)
   assert.equal(back.roomId,first.roomId)
   assert.deepEqual(plain(back.lots[0]),plain(changed))
   assert.deepEqual(plain(back.interiors[0]),plain(lamp))
   const homeAgain=await a.api.travel(0,0,[],player)
   assert.equal(homeAgain.roomId,home.roomId)
   assert.equal(homeAgain.interiors[0].version,0)
   assert.equal(homeAgain.lots[0].name,lots[0].name)
   assert.equal(fs.readFileSync(homeFile,'utf8'),preserved)
   const fresh=await a.api.create(player)
   const another=await a.api.travel(river.x,river.z,lots,player)
   assert.notEqual(fresh.token,token)
   assert.notEqual(another.roomId,first.roomId)
   assert.equal(another.lots[0].name,lots[0].name)
   assert.equal(another.players.length,1)
   // Simultaneous first joins, different seeds, no home session and a map
   // larger than the normal sync request limit. The first valid seed wins.
   const maps=['甲','乙'].map(mark=>lots.map((l,i)=>({name:mark+i,parts:lots[0].parts})))
   assert.ok(JSON.stringify(maps[0]).length>16384)
   const race=await Promise.all(maps.map((seed,i)=>client().api.join(fresh.token,{name:'邻居'+i},{x:8,z:-2,lots:seed})))
   assert.equal(race[0].roomId,race[1].roomId)
   assert.deepEqual(plain(race[0].lots),plain(race[1].lots))
   assert.ok(maps.some(seed=>seed.every((l,i)=>race[0].lots[i].name===l.name)))
   await a.api.leave()
   assert.equal(a.api.at,null)
   console.log('通过多街区测试。验证了首次生成、双人共建、失败保留原会话、断线重连、回家、旧版存档、跨区报价及订单隔离。')
 }finally{
   await Promise.all(clients.map(api=>api.leave()))
   await close()
   fs.rmSync(data,{recursive:true,force:true})
 }
}
test().catch(e=>{console.error(e);process.exitCode=1})
