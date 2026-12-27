'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {library}=require('./street-server.cjs')
const C=require('../web/street-album-core.js')
const {B,Shops}=library()
const secret='绝不能进入文件'
const story={
 name:'星光桥',style:'星夜',opening:'第一盏灯亮了。',
 scenes:['书屋','咖啡店','灯塔'].map((form,i)=>({name:'星光'+form,form,levels:i+1,roof:'双坡顶',accent:'海蓝',letter:'今晚来'+form+'看灯吧。',image:secret})),
 prompt:secret,token:secret
}
function original(){
 const lots=[...Shops.list,...[0,1,2].map(i=>({parts:Shops.blank(),name:'空地 '+i}))].map((l,i)=>({
  ...l,key:String(i),version:57,updatedBy:secret,roomId:secret,receipt:secret,
  parts:l.parts.map(p=>({...p,hidden:secret}))
 }))
 return {name:story.name,style:5,lots,story,interiors:lots.map(({key},i)=>({
  key,theme:['day','sunset','night'][i%3],layout:(i+1)%3,decor:(i+2)%3,version:8,note:secret
 })),x:92844192,z:-82938139,user:secret,token:secret,inviteUrl:secret,orders:[secret],album:[secret],journal:{secret}}
}
test('重排八块地与内装后仍可往返，只带公开故事与积木设计',()=>{
 const input=original(),lots=input.lots.slice()
 input.lots.reverse();input.interiors.reverse()
 const doc=C.encode(B,input),text=JSON.stringify(doc)
 for(const marker of [secret,'92844192','-82938139','updatedBy','token','image','version','inviteUrl','roomId'])
  assert.ok(!text.includes(marker))
 assert.ok(text.length<JSON.stringify(lots).length/5)
 const imported=C.parse(B,text)
 assert.equal(imported.name,input.name)
 assert.equal(imported.story.opening,story.opening)
 assert.deepEqual(imported.story.scenes.map(s=>s.letter),story.scenes.map(s=>s.letter))
 for(let i=0;i<8;i++){
  const item=imported.lots[i]
  assert.equal(item.key,String(i))
  assert.equal(item.name,lots[i].name)
  assert.equal(B.revision(item.parts),B.revision(lots[i].parts))
  assert.ok(B.check(item.parts))
  assert.equal(imported.interiors[i].theme,['day','sunset','night'][i%3])
  assert.equal(imported.interiors[i].layout,(i+1)%3)
  assert.equal(imported.interiors[i].decor,(i+2)%3)
 }
 assert.equal(JSON.stringify(C.encode(B,imported)),text)
 imported.lots[0].parts[0].color=1000
 assert.notEqual(lots[0].parts[0].color,1000)
})
test('八块地共 20000 件，也可以放进一个小于 110 KB 的文件',()=>{
 const input=original(),parts=[Shops.blank()[0]]
 for(let i=0;i<2499;i++)parts.push({id:'3005',x:i%16,z:(i>>4)%16,y:1+Math.floor(i/256)*3,color:i%2?15:4,r:i%2})
 input.lots.forEach(l=>{l.parts=parts})
 const text=JSON.stringify(C.encode(B,input))
 assert.ok(Buffer.byteLength(text)<110*1024)
 const imported=C.parse(B,text)
 assert.equal(imported.lots.length,8)
 for(const item of imported.lots)assert.equal(B.revision(item.parts),B.revision(parts))
})
test('高板层、有字母的编号、房间布置和不含故事的普通街可独立解码',()=>{
 const input=original();input.story=null
 input.lots[0].parts=[Shops.blank()[0]]
 for(let i=1;i<120;i++)input.lots[0].parts.push({id:'3023b',color:322,x:15,z:14,y:i,r:1})
 const doc=C.encode(B,input)
 const unpacked=C.parse(B,'\uFEFF'+JSON.stringify(doc))
 assert.equal(unpacked.story,null)
 assert.deepEqual(unpacked.lots[0].parts.at(-1),{id:'3023b',color:322,x:15,y:119,z:14,r:1})
})
test('拒绝非法形状、损坏、超长文件、凭据、隐藏字段和脚本内容',()=>{
 const valid=C.encode(B,original())
 const cases=[
  d=>{d.format='brick-street-album/99'},d=>{d.lots.pop()},d=>{d.lots.push(d.lots[0])},d=>{d.palette=[['__proto__',4]]},
  d=>{d.lots[0].extra=secret},d=>{d.passport=secret},d=>{d.story.image=secret},d=>{d.story.scenes[0].image=secret},
  d=>{d.story.opening='<img src=x onerror=alert(1)>'},d=>{d.story.opening='https://example.invalid/#street=abc'},
  d=>{d.name='http://example.invalid'},d=>{d.style=-1},d=>{d.style=4},d=>{d.story.scenes[0].form='任意脚本'},
  d=>{d.lots[0].room=[0,'0',2]},d=>{d.lots[0].room=[1,2,3,4]},d=>{d.lots[0].data='_____'},
  d=>{d.lots[0].data='Z'.repeat(12505)},d=>{d.lots[0].data+='a'},d=>{d.lots[0].data+='00000'},
  d=>{d.lots[0].revision='00000000'},d=>{d.palette.push(d.palette[0])},d=>{d.palette[0]=['91405',999]},
  d=>{d.lots[2].name='\u202e危险'},d=>{d.lots[0].name='a'.repeat(33)}
 ]
 for(const mutate of cases){
  const d=structuredClone(valid);mutate(d)
  assert.throws(()=>C.parse(B,JSON.stringify(d)),String(mutate))
 }
 for(const v of [null,'','not json','{}',' '.repeat(C.limit+1),'中'.repeat(C.limit/2)])assert.throws(()=>C.parse(B,v))
 const dupe=original()
 dupe.interiors[1].key='0'
 assert.throws(()=>C.encode(B,dupe))
})
test('同风格坐标原子建街，抢同一坐标或损坏文件不写入，刷新及重启后保留各自修改',async t=>{
 const {createService}=require('./street-server.cjs')
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
 const {randomBytes}=require('node:crypto')
 const ctx=library()
 require('node:vm').runInContext(fs.readFileSync(path.join(__dirname,'../web/street-infinity.js'),'utf8'),ctx)
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-album-'))
 let server,url
 async function start(){
  server=createService({data}).server
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  url='http://127.0.0.1:'+server.address().port+'/api/street/'
 }
 const stop=()=>new Promise(resolve=>server.close(resolve))
 t.after(async()=>{if(server?.listening)await stop();fs.rmSync(data,{recursive:true,force:true})})
 await start()
 const session=randomBytes(24).toString('hex'),player={name:'旅行者'}
 let token
 async function api(op,input={}){
  const res=await fetch(url+op,{method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify({session,token,player,...input})})
  const result=await res.json()
  if(!res.ok)throw Object.assign(Error(result.message),result,{status:res.status})
  return result
 }
 const home=await api('create')
 token=home.token
 const album=C.encode(B,original())
 const coords=Array.from({length:128},(_,i)=>({x:i+1,z:8}))
 const style=at=>ctx.StreetWorld.region(at.x,at.z).style
 const [at,other]=coords.filter(p=>style(p)===album.style),different=coords.find(p=>style(p)!==album.style)
 assert.ok(at&&other&&different)
 await assert.rejects(api('branch',{album}),{status:400})
 await assert.rejects(api('branch',{album,at:different}),{status:400})
 for(const payload of [{...album,photo:secret},{...album,name:'<script>'},{...album,lots:[]},{...album,story:{...album.story,token:secret}}])
  await assert.rejects(api('branch',{at,album:payload}),{status:422,code:'BAD_ALBUM'})
 const peer=randomBytes(24).toString('hex')
 const race=await Promise.allSettled([api('branch',{at,album}),api('branch',{at,album,session:peer})])
 assert.equal(race.filter(r=>r.status==='fulfilled').length,1)
 const err=race.find(r=>r.status==='rejected').reason
 assert.equal(err.status,409)
 assert.equal(err.code,'BRANCH_OCCUPIED')
 const saved=await api('join',{at})
 assert.notEqual(saved.roomId,home.roomId)
 assert.equal(saved.branchName,album.name)
 assert.deepEqual(saved.story,album.story)
 for(let i=0;i<8;i++){
  assert.equal(saved.lots[i].revision,album.lots[i].revision)
  assert.equal(saved.lots[i].version,1)
  assert.equal(saved.lots[i].updatedBy,null)
  const [theme,layout,decor]=album.lots[i].room
  assert.deepEqual(saved.interiors[i],{key:String(i),theme,layout,decor,version:1})
 }
 const [room,lot]=await Promise.all([
  api('furnish',{at,key:'0',theme:'night',layout:2,decor:2,version:1}),
  api('save',{at,lot:{...saved.lots[1],name:'给星星的礼物'}})
 ])
 assert.equal(room.version,2);assert.equal(lot.version,2)
 const sync=await api('sync',{at,session:peer,versions:Object.fromEntries(saved.lots.map(l=>[l.key,l.version])),
  interiorVersions:Object.fromEntries(saved.interiors.map(i=>[i.key,i.version]))})
 assert.deepEqual(sync.lots,[lot]);assert.deepEqual(sync.interiors,[room])
 const second=await api('branch',{at:other,album:{...album,name:'另一个家',story:null}})
 assert.equal(second.branchName,'另一个家');assert.equal(second.story,undefined)
 await stop();await start()
 await assert.rejects(api('branch',{at,album}),{status:409,code:'BRANCH_OCCUPIED'})
 const loaded=await api('join',{at}),homeAgain=await api('join'),untouched=await api('join',{at:other})
 assert.equal(loaded.branchName,album.name)
 assert.deepEqual(loaded.story,album.story)
 assert.deepEqual(loaded.interiors[0],room);assert.deepEqual(loaded.lots[1],lot)
 for(const [before,after] of [[home,homeAgain],[second,untouched]]){
  assert.equal(before.roomId,after.roomId)
  assert.deepEqual(before.lots,after.lots)
  assert.deepEqual(before.interiors,after.interiors)
  assert.equal(before.branchName,after.branchName)
 }
})
