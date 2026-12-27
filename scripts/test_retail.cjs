'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {createService,library}=require('./street-server.cjs')
const R=require('../web/street-retail-core.js')
const {B,Shops}=library()
const nonce=(bytes=12)=>randomBytes(bytes).toString('hex')
const work=i=>({name:Shops.list[i].name,parts:structuredClone(Shops.list[i].parts),revision:B.revision(Shops.list[i].parts)})
const first=(key='0',items=[work(0)])=>({requestId:nonce(),version:0,key,name:'小小晴天',description:'一扇窗，一栋房',greeting:'请进来吹吹风。',items})
const edit=(s,change={})=>({...first(s.key,s.items.map(({name,parts,revision})=>({name,parts,revision}))),id:s.id,version:s.version,...change})
const close=s=>({id:s.id,version:s.version,requestId:nonce()})
const heart=(s,i=0)=>({...close(s),revision:s.items[i].revision})
const lots=()=>Array.from({length:8},(_,i)=>({key:String(i),version:1,...(i<5?work(i):{name:'空地',parts:Shops.blank()})}))
function solo(){
 let state=R.empty()
 const street=lots()
 function ask(action,payload={},id='me',options={}){
  const before=JSON.stringify(state),original=state
  try{return R.dispatch({B,state,lots:street,action,payload,me:{id,name:'同名店主'},nonce:()=>nonce(),
    commit:n=>{state=structuredClone(n);return true},...options})}
  finally{assert.equal(JSON.stringify(original),before,'原存档被修改')}
 }
 return {ask,street,read:()=>structuredClone(state)}
}
test('本机小店凭据独立生成并持久化，写入失败明确报错',()=>{
 const bag=new Map([['post-profile',nonce(24)]])
 const read=k=>bag.get(k)
 const value=R.profile(read,(k,v)=>{bag.set(k,v);return true})
 assert.match(value,/^[a-f0-9]{48}$/)
 assert.notEqual(value,bag.get('post-profile'))
 assert.equal(value,R.profile(read,()=>false))
 assert.throws(()=>R.profile(()=>null,()=>false),{code:'RETAIL_STORAGE'})
 assert.throws(()=>R.profile(()=>null,()=>true),{code:'RETAIL_STORAGE'})
 assert.match(R.nonce(),/^[a-f0-9]{24}$/)
 const {ask,read:get}=solo()
 const payload=first()
 for(const commit of [()=>false,()=>{},()=>{throw Error('模拟磁盘已满')}]){
  assert.throws(()=>ask('save',payload,'me',{commit}),{code:'RETAIL_STORAGE'})
  assert.deepEqual(get(),R.empty())
 }
 assert.equal(ask('save',payload).shop.version,1)
})
test('空地、同址竞争、每人一店、所有权、迁店、旧版请求与撤店重试',()=>{
 const {ask,street}=solo()
 const a=first()
 assert.throws(()=>ask('save',first('7')),{code:'SHOP_VACANT'})
 const data=ask('save',a),s=data.shop
 assert.equal(s.key,'0')
 assert.equal(s.mine,true)
 assert.equal(s.ownerName,'同名店主')
 assert.equal(data.shops.length,1)
 assert.equal(ask('save',R.pack(a)).again,true)
 assert.throws(()=>ask('save',{...a,name:'重用编号'}),{code:'RETAIL_MISMATCH'})
 assert.throws(()=>ask('save',first('1')),{code:'ONE_SHOP'})
 assert.throws(()=>ask('save',first('0'),'friend'),{code:'SHOP_OCCUPIED'})
 assert.throws(()=>ask('save',edit(s),'friend'),{code:'NOT_OWNER'})
 assert.throws(()=>ask('close',close(s),'friend'),{code:'NOT_OWNER'})
 assert.throws(()=>ask('heart',heart(s)),{code:'OWN_SHOP'})
 street[0].name='换了名字'
 const overview=ask('list',{version:data.version})
 assert.ok(overview.shops)
 assert.notEqual(overview.version,data.version)
 assert.deepEqual(ask('list',{version:overview.version}),{same:true,version:overview.version})
 street[0].parts=Shops.blank()
 const vacant=ask('view',{id:s.id}).shop
 assert.equal(ask('list',{version:overview.version}).shops[0].vacant,true)
 assert.equal(vacant.vacant,true)
 assert.throws(()=>ask('heart',heart(s),'friend'),{code:'SHOP_VACANT'})
 const move=edit(s,{key:'2',name:'迁店之后'})
 const moved=ask('save',move).shop
 assert.equal(moved.version,2)
 assert.equal(moved.vacant,false)
 assert.equal(moved.id,s.id)
 for(const [act,p] of [['save',edit(s)],['close',close(s)],['view',{id:s.id,version:s.version}]]){
  assert.throws(()=>ask(act,p),{code:'SHOP_CHANGED'})
 }
 const end=close(moved)
 street[2].parts=Shops.blank()
 assert.deepEqual(ask('close',end).shops,[])
 assert.equal(ask('close',end).again,true)
 assert.equal(ask('save',move).again,true)
 assert.equal(ask('list').shops.length,0)
 assert.throws(()=>ask('view',{id:s.id}),{code:'SHOP_MISSING'})
 assert.notEqual(ask('save',first('1')).shop.id,s.id)
})
test('图纸与回应互不引用，投心按人按作品计算，改名或换序保留票，换图不继承',()=>{
 const {ask}=solo(),a=first('1',[work(0),work(1),work(2)])
 const s=ask('save',a).shop
 const original=s.items[0].revision
 a.items[0].parts[0].color=999
 s.items[0].parts[0].color=888
 const fresh=ask('view',{id:s.id},'friend').shop
 assert.equal(B.revision(fresh.items[0].parts),original)
 assert.equal(fresh.mine,false)
 assert.equal(fresh.items[0].count,work(0).parts.length)
 assert.ok(!JSON.stringify(ask('list')).includes('parts'))
 const vote=heart(fresh)
 const voted=ask('heart',vote,'friend')
 assert.equal(voted.shop.version,1)
 assert.equal(voted.shop.items[0].hearts,1)
 assert.equal(voted.shop.items[0].hearted,true)
 assert.equal(ask('heart',vote,'friend').again,true)
 assert.equal(ask('heart',heart(fresh),'friend').version,voted.version)
 assert.equal(ask('heart',heart(fresh),'visitor').shop.items[0].hearts,2)
 assert.equal(ask('heart',heart(fresh,1),'friend').shop.items[1].hearts,1)
 const edited=ask('save',edit(fresh,{items:[work(1),{...work(0),name:'海边咖啡屋'},work(3)]})).shop
 assert.deepEqual(edited.items.map(w=>w.hearts),[1,2,0])
 assert.deepEqual(edited.items.map(w=>w.hearted),[false,false,false])
 assert.deepEqual(ask('view',{id:s.id},'friend').shop.items.map(w=>w.hearted),[true,true,false])
 assert.throws(()=>ask('heart',heart(fresh,2),'visitor'),{code:'SHOP_CHANGED'})
 assert.throws(()=>ask('heart',{...heart(edited),revision:work(2).revision},'visitor'),{code:'SHOP_CHANGED'})
 assert.equal(ask('save',edit(edited,{items:[work(4)]})).shop.items[0].hearts,0)
})
test('拒绝无效设计、夹带隐私或报价、重复图纸、过期版本和恶意输入',()=>{
 const {ask}=solo()
 const bad=[
  p=>{p.items=[]},p=>{p.items=[work(0),work(1),work(2),work(3)]},p=>{p.items=[work(1),work(1)]},
  p=>{p.items[0].parts=Shops.blank()},p=>{p.items[0].parts[0].x=-1},p=>{p.items[0].parts[0].id='__proto__'},
  p=>{p.items[0].parts[0].color=999},p=>{p.items[0].parts.push(null)},p=>{p.items[0].parts.push(p.items[0].parts[0])},
  p=>{p.name='<img onerror=x>'},p=>{p.description='https://example.invalid/'},p=>{p.greeting=nonce(24)},
  p=>{p.name='x'.repeat(19)},p=>{p.key='8'},p=>{p.owner='fake'},p=>{p.price=9},p=>{p.items[0].votes=['a']},
  p=>{p.items[0].hearts=123},p=>{p.items[0].rows=[]},p=>{p.requestId='1'},p=>{p.version=-1},p=>{p.id='fake'}
 ]
 for(const mutate of bad){
  const p=first()
  mutate(p)
  assert.throws(()=>ask('save',p),String(mutate))
 }
 const stale=first()
 stale.items[0].revision='deadbeef'
 assert.throws(()=>ask('save',stale),{code:'WORK_CHANGED'})
 const malformed=R.pack(first())
 malformed.items[0].rows[0].push('extra')
 assert.throws(()=>ask('save',malformed))
 assert.throws(()=>ask('order',{}))
 assert.equal(ask('list').shops.length,0)
})
async function init(t){
 let server,origin
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-retail-'))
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
 async function guest({token,lots,at,profile=nonce(24),name='同名玩家'}={}){
  const session=nonce(24),player={name,room:''}
  const room=await api(token?'join':'create',{token,lots,at,session,player})
  const run=(op,body)=>api(op,{session,token:room.token,at,...body})
  const ask=(action,params={})=>run('retail',{action,payload:R.pack({profile,...params})})
  return {run,ask,session,profile,room,player}
 }
 return {guest,data,restart:async()=>{await close();await start()}}
}
test('多人抢店、匿名投心与并行编辑、重连恢复管理权、跨区隔离及密钥保护',async t=>{
 const {guest,data,restart}=await init(t)
 const a=await guest(),{token,lots,roomId}=a.room,b=await guest({token}),c=await guest({token})
 const p=first('0',[work(1),work(2)])
 const race=await Promise.allSettled([a.ask('save',p),b.ask('save',p)])
 assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
 assert.equal(race.find(r=>r.status==='rejected').reason.code,'SHOP_OCCUPIED')
 const [owner,visitor]=race[0].status==='fulfilled'?[a,b]:[b,a]
 const s=race.find(r=>r.status==='fulfilled').value.shop
 assert.equal((await owner.ask('save',p)).again,true)
 await assert.rejects(visitor.ask('save',edit(s)),{status:403,code:'NOT_OWNER'})
 await assert.rejects(visitor.ask('close',close(s)),{status:403,code:'NOT_OWNER'})
 await assert.rejects(owner.ask('heart',heart(s)),{status:403,code:'OWN_SHOP'})
 await assert.rejects(a.run('retail',{action:'list',payload:{}}),{status:400})
 await assert.rejects(a.ask('list',{profile:'bad'}),{status:400})
 const same=await guest({token,profile:owner.profile,name:'换了昵称'})
 assert.equal((await same.ask('view',{id:s.id})).shop.mine,true)
 assert.equal((await visitor.ask('view',{id:s.id})).shop.mine,false)
 const vote=heart(s)
 await Promise.all([visitor.ask('heart',vote),visitor.ask('heart',heart(s)),c.ask('heart',vote)])
 const edited=edit(s,{name:'改名的小店'})
 const results=await Promise.allSettled([same.ask('save',edited),owner.ask('save',edit(s,{name:'另一家小店'}))])
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 assert.equal(results.find(r=>r.status==='rejected').reason.code,'SHOP_CHANGED')
 const current=await visitor.ask('view',{id:s.id})
 assert.equal(current.shop.version,2)
 assert.equal(current.shop.items[0].hearts,2)
 assert.equal(current.shop.items[0].hearted,true)
 const vacant=await owner.run('save',{lot:{...lots[0],parts:Shops.blank()}})
 assert.ok(vacant.version>1)
 assert.equal((await visitor.ask('list',{version:current.version})).shops[0].vacant,true)
 await assert.rejects(c.ask('heart',heart(current.shop,1)),{status:409,code:'SHOP_VACANT'})
 const at={x:1,z:0},adjacent=await guest({token,at,lots,profile:owner.profile})
 assert.deepEqual((await adjacent.ask('list')).shops,[])
 await assert.rejects(adjacent.ask('close',close(current.shop)),{status:404,code:'SHOP_MISSING'})
 const second=await adjacent.ask('save',p)
 assert.notEqual(second.shop.id,s.id)
 const file=path.join(data,'retail',roomId+'.json')
 const stored=fs.readFileSync(file,'utf8'),raw=JSON.parse(stored)
 const out=JSON.stringify(current)
 for(const marker of [a.profile,b.profile,c.profile,token,a.session,b.session,p.requestId,vote.requestId,edited.requestId]){
  assert.ok(!stored.includes(marker),'裸凭据落盘')
  assert.ok(!out.includes(marker),'裸凭据返回浏览者')
 }
 for(const marker of [raw.shops[0].owner,...raw.shops[0].items[0].votes,'"votes"','"requests"','"owner"'])assert.ok(!out.includes(marker))
 const other=JSON.parse(fs.readFileSync(path.join(data,'retail',adjacent.room.roomId+'.json'),'utf8'))
 assert.notEqual(raw.shops[0].owner,other.shops[0].owner)
 await restart()
 const ownerAgain=await guest({token,profile:owner.profile})
 const reopened=await ownerAgain.ask('view',{id:s.id})
 assert.ok(reopened.shop.mine&&reopened.shop.vacant)
 assert.equal(reopened.shop.items[0].hearts,2)
 assert.equal((await ownerAgain.ask('save',p)).again,true)
 const end=close(reopened.shop)
 assert.deepEqual((await ownerAgain.ask('close',end)).shops,[])
 await restart()
 const again=await guest({token,profile:owner.profile})
 assert.equal((await again.ask('close',end)).again,true)
 assert.deepEqual((await again.ask('list')).shops,[])
 const nearby=await guest({token,at,profile:owner.profile})
 assert.equal((await nearby.ask('list')).shops[0].id,second.shop.id)
})
test('三件各 2500 零件经压缩可提交，目录和其他商店详情不夹带图纸',async t=>{
 const {guest}=await init(t)
 const a=await guest(),b=await guest({token:a.room.token})
 function packed(i){
  const parts=[Shops.blank()[0]]
  for(let j=0;j<2499;j++)parts.push({id:'3005',x:j%16,z:(j>>4)%16,y:1+Math.floor(j/256)*3,color:[15,4,14][i],r:j%2})
  return {name:'立方体'+i,parts,revision:B.revision(parts)}
 }
 const request=first('0',[packed(0),packed(1),packed(2)])
 assert.ok(Buffer.byteLength(JSON.stringify(R.pack(request)))<400000)
 const saved=await a.ask('save',request)
 const nearby=await b.ask('save',first('1'))
 const list=await a.ask('list')
 assert.equal(list.shops.length,2)
 assert.ok(!JSON.stringify(list).includes('"parts"'))
 assert.deepEqual(await a.ask('list',{version:list.version}),{same:true,version:list.version})
 const view=await b.ask('view',{id:saved.shop.id})
 assert.equal(view.shop.items.reduce((n,i)=>n+i.count,0),7500)
 assert.equal(JSON.stringify(view).match(/"parts"/g).length,3)
 for(const item of view.shop.items)assert.equal(B.revision(item.parts),item.revision)
 assert.equal(JSON.stringify(await a.ask('view',{id:nearby.shop.id})).match(/"parts"/g).length,1)
})
