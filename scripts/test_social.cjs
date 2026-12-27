'use strict'
// Run with node --test scripts/test_social.cjs. Uses temporary files and a random loopback port.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {tmpdir}=require('node:os')
const {randomBytes}=require('node:crypto')
const fs=require('node:fs'),path=require('node:path')
const {createService,library}=require('./street-server.cjs')
const post=require('../web/street-social-core.js')
const {B}=library()
const nonce=(bytes=12)=>randomBytes(bytes).toString('hex')
async function street(t){
 const data=fs.mkdtempSync(path.join(tmpdir(),'brick-post-'))
 let server,origin
 const stop=()=>new Promise(resolve=>server.close(resolve))
 async function start(){
  server=createService({data}).server
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  origin='http://127.0.0.1:'+server.address().port
 }
 t.after(async()=>{if(server?.listening)await stop();fs.rmSync(data,{recursive:true,force:true})})
 await start()
 async function request(op,input){
  const res=await fetch(origin+'/api/street/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)})
  const body=await res.json()
  if(!res.ok)throw Object.assign(Error(body.message),body,{status:res.status})
  return body
 }
 async function user(name,token,at,profile=nonce(24),lots){
  const session=nonce(24),player={name,room:''}
  const room=await request(token?'join':'create',{session,player,token,at,lots})
  const run=(op,body)=>request(op,{session,token:room.token,at,...body})
  const ask=(action,payload={})=>run('social',{action,payload:{profile,...payload}})
  const send=p=>ask('send',{requestId:nonce(),note:'给街坊',to:'',kind:'gift',gift:'light',...p})
  return {room,run,ask,send,profile,player,session}
 }
 return {user,data,restart:async()=>{await stop();await start()}}
}
test('三件可拼的礼物在所有可选改色下保持有效；底板不变',()=>{
 const desk=post.createDesk(B)
 assert.equal(Object.keys(desk.gifts).length,3)
 for(const kit of Object.values(desk.gifts)){
  const q=B.pack(0,0,kit.parts)
  assert.equal(q.review_overhang_count,0)
  assert.equal(q.steps.flat().length,kit.parts.length)
  assert.ok(q.bom.every(part=>part.element_id))
  for(const g of post.palette(B,kit.parts))for(const tone of g.tones){
   const parts=post.recolor(B,kit.parts,g.from,tone)
   assert.equal(B.check(parts).weak.length,0)
   assert.deepEqual(parts[0],kit.parts[0])
   assert.notEqual(B.revision(parts),q.revision)
  }
 }
})
test('同名街坊、私信、送达重试、未读、接力及重连',async t=>{
 const {user,restart,data}=await street(t)
 const a=await user('海风'),token=a.room.token,b=await user('海风',token),c=await user('过客',token)
 const sender=(await a.ask('list')).me,recipient=(await b.ask('list')).me
 assert.notEqual(sender.id,recipient.id)
 const draft={to:recipient.id,note:'一起搭灯塔吧',requestId:nonce()}
 const [first,again]=await Promise.all([a.send(draft),a.send(draft)])
 const id=first.id
 assert.equal(again.id,id)
 await assert.rejects(a.send({...draft,note:'改了'}),{code:'MISMATCH'})
 assert.equal((await b.ask('poll')).unread,1)
 assert.equal((await c.ask('poll')).unread,0)
 const seenByC=JSON.stringify(await c.ask('list'))
 for(const part of [id,draft.note,token,a.profile,b.profile,a.session])assert.ok(!seenByC.includes(part))
 for(const action of ['react','open','withdraw'])await assert.rejects(c.ask(action,{id,icon:'heart'}),{code:'NO_CARD'})
 await assert.rejects(c.send({kind:'relay',parent:id,to:sender.id}),{code:'NO_CARD'})
 const opened=await b.ask('open',{id})
 assert.equal(opened.unread,0)
 assert.equal((await a.ask('open',{id})).card.opened,true)
 await assert.rejects(b.ask('withdraw',{id}),{code:'NOT_SENDER'})
 await assert.rejects(a.ask('react',{id,icon:'star'}))
 await b.ask('react',{id,icon:'heart'})
 await b.ask('react',{id,icon:'heart'})
 await b.ask('react',{id,icon:'sprout'})
 const report=await a.ask('list')
 assert.equal(report.unread,1)
 assert.equal(report.cards.length,1)
 assert.deepEqual(report.cards[0].counts,{sprout:1})
 assert.ok(!JSON.stringify(report).includes('parts'))
 const seed=post.palette(B,opened.card.parts)[0],relay={kind:'relay',parent:id,from:seed.from,tone:seed.tones[0]}
 await assert.rejects(b.send(relay),{code:'RELAY_SCOPE'})
 const linked=await b.send({...relay,to:sender.id})
 assert.equal((await a.ask('open',{id})).card.children[0].id,linked.id)
 assert.equal((await a.ask('poll')).unread,1)
 assert.equal((await c.ask('list')).cards.length,0)
 await a.run('leave')
 await assert.rejects(a.ask('poll'),{code:'SESSION'})
 await restart()
 // Reconnect with a different session and the same per-browser mailbox.
 await assert.rejects(b.ask('list'),{code:'SESSION'})
 await b.run('sync',{player:b.player})
 const a2=await user('海风',token,undefined,a.profile)
 const reply=await a2.ask('open',{id:linked.id})
 assert.equal(reply.card.parent.id,id)
 assert.notEqual(reply.card.revision,opened.card.revision)
 assert.equal(reply.unread,0)
 assert.equal((await a2.send(draft)).id,id)
 await a2.ask('withdraw',{id})
 await assert.rejects(a2.send(draft),{code:'WITHDRAWN'})
 await assert.rejects(b.ask('open',{id}),{code:'NO_CARD'})
 const survivor=(await a2.ask('open',{id:linked.id})).card
 assert.equal(survivor.hasParent,false)
 B.check(survivor.parts)
 const folder=path.join(data,'post',a.room.roomId)
 assert.equal(fs.existsSync(path.join(folder,id+'.json')),false)
 const metadata=fs.readFileSync(path.join(folder,'desk.json'),'utf8')
 for(const secret of [token,a.profile,b.profile,draft.note])assert.ok(!metadata.includes(secret))
})
test('只有同一街区可见；坐标相同但邀请码不同也相互隔离；表情跟随房间',async t=>{
 const {user}=await street(t)
 const a=await user('甲'),b=await user('乙',a.room.token),addr=(await a.ask('list')).me
 const {id}=await a.send({})
 await a.ask('cheer',{icon:'wave'})
 assert.equal((await b.ask('poll')).cheers[0].session,a.room.selfId)
 await b.run('sync',{player:{...b.player,room:'0'}})
 assert.deepEqual((await b.ask('poll')).cheers,[])
 await assert.rejects(a.ask('cheer',{icon:'__proto__'}))
 await assert.rejects(a.ask('cheer',{icon:'heart'}),{code:'TOO_SOON'})
 const far=await user('甲',a.room.token,{x:405,z:-200},a.profile,a.room.lots)
 const other=await user('甲',undefined,undefined,a.profile)
 for(const person of [far,other]){
  const list=await person.ask('list')
  assert.equal(list.cards.length,0)
  assert.notEqual(list.me.id,addr.id)
  await assert.rejects(person.ask('open',{id}),{code:'NO_CARD'})
  await assert.rejects(person.send({to:addr.id}),{code:'UNKNOWN_CONTACT'})
 }
})
test('旧版地块被拒；作品架只存标准积木；恶意资料不进入图纸；两人争空地只保存一份',async t=>{
 const {user}=await street(t)
 const a=await user('甲'),b=await user('乙',a.room.token),lot=a.room.lots[0]
 const payload={kind:'lot',key:'0',version:lot.version,revision:lot.revision,parts:[null],name:'伪造'}
 const {id}=await a.send(payload)
 await a.run('save',{lot:{...lot,name:'新版'}})
 await assert.rejects(a.send(payload),{code:'LOT_CHANGED'})
 const old=(await b.ask('open',{id})).card
 assert.equal(old.name,lot.name)
 assert.equal(old.revision,lot.revision)
 assert.equal(B.revision(old.parts),lot.revision)
 const copy=person=>person.run('save',{lot:{...a.room.lots[7],parts:old.parts,name:old.name}})
 const both=await Promise.allSettled([copy(a),copy(b)])
 assert.equal(both.filter(r=>r.status==='fulfilled').length,1)
 assert.equal(both.find(r=>r.status==='rejected').reason.code,'CONFLICT')
 const body={kind:'work',parts:lot.parts.map(p=>({...p,image:'秘密'})),name:'海港',note:'<img src=x onerror=alert(1)>\u202e\n'}
 const work=await a.send(body),view=(await b.ask('open',{id:work.id})).card
 assert.ok(!/[<>\u202e\n]/.test(view.note))
 assert.ok(!JSON.stringify(view).includes('秘密'))
 assert.equal(view.revision,lot.revision)
 for(const o of [{parts:[null,null]},{parts:[lot.parts[0],lot.parts[0]]},{parts:[lot.parts[0],{id:'constructor'}]},{parts:Array(2501).fill({})},
  {note:'长'.repeat(101)},{note:{}},{profile:'123'},{kind:'gift',gift:'__proto__'},{kind:'lot',key:'../../..'}])
  await assert.rejects(a.send({...body,...o}),e=>e.status<500)
 await assert.rejects(b.ask('react',{id,icon:'toString'}))
 const relay=post.palette(B,view.parts)[0]
 const next=await b.send({kind:'relay',parent:work.id,from:relay.from,tone:relay.tones[0]})
 assert.equal((await a.ask('poll')).unread,1)
 assert.equal((await a.ask('open',{id:next.id})).card.turn,2)
 assert.equal((await a.ask('poll')).unread,0)
})
test('本机自寄、重新打开、删除、接力、坏存档与容量上限',()=>{
 const desk=post.createDesk(B),me={id:'a'.repeat(24),name:'街坊'}
 let storage=JSON.stringify({state:post.empty(),files:{}})
 function sendOp(action,payload={}){
  const record=JSON.parse(storage)
  return desk.dispatch({state:record.state,me,action,payload,nonce:()=>nonce(),fingerprint:payload.requestId,
   load:id=>record.files[id],
   commit(state,{add,remove}){
    if(add)record.files[add.id]=add.parts
    if(remove)delete record.files[remove]
    storage=JSON.stringify({state,files:record.files})
   }})
 }
 const gift=()=>sendOp('send',{kind:'gift',gift:'shop',requestId:nonce(),to:me.id,note:'记得浇花'})
 const {id}=gift()
 assert.equal(sendOp('list').cards.length,1)
 const card=sendOp('open',{id}).card
 assert.equal(card.opened,true)
 const group=post.palette(B,card.parts)[0]
 const other=sendOp('send',{kind:'relay',parent:id,requestId:nonce(),to:me.id,note:'换色',from:group.from,tone:group.tones[0]})
 sendOp('withdraw',{id})
 assert.equal(sendOp('open',{id:other.id}).card.hasParent,false)
 assert.equal(sendOp('poll').unread,0)
 for(let i=1;i<32;i++)gift()
 assert.throws(gift,{code:'MAIL_FULL'})
 const record=JSON.parse(storage)
 record.state.schema=0
 storage=JSON.stringify(record)
 assert.throws(()=>sendOp('list'),{code:'MAIL_VERSION'})
})
