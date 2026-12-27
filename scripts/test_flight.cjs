'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{once}=require('node:events')
const {createHash,randomBytes}=require('node:crypto')
const {createService,library}=require('./street-server.cjs')
const {createFlight}=require('./street-flight.cjs')
const {B,Shops}=library()
const random=n=>randomBytes(n).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const pose={x:-.25,z:1.5,y:41,yaw:-Math.PI,pitch:0,roll:.2,speed:55,color:0}
const census=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>{
 const file=path.join(dir,f.name)
 return f.isDirectory()?census(file):[[file,fs.statSync(file).mtimeMs,digest(fs.readFileSync(file))]]
})
async function isolated(t){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'brick-flight-test-'))
 let server,url
 async function close(){if(server?.listening)await new Promise(done=>server.close(done))}
 async function restart(){
  await close()
  server=createService({data}).server
  server.listen(0,'127.0.0.1');await once(server,'listening')
  url='http://127.0.0.1:'+server.address().port+'/api/street/'
 }
 t.after(async()=>{await close();fs.rmSync(data,{recursive:true,force:true})})
 await restart()
 function visitor(name){
  const id={session:random(24),player:{name}}
  async function op(key,body={}){
   const res=await fetch(url+key,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...id,...body})})
   const json=await res.json()
   if(!res.ok)throw Object.assign(Error(json.message),{status:res.status,code:json.code})
   if(key==='join'||key==='create')Object.assign(id,{token:json.token,at:json.at})
   return json
  }
  return {id,op,flight:(action,payload={})=>op('flight',{action,payload})}
 }
 return {data,visitor,restart}
}
test('飞行地形只读同一邀请世界的已建街区，更新和主机重启后仍为最新缩影',async t=>{
 const {data,visitor,restart}=await isolated(t)
 const a=visitor('初云'),b=visitor('北风'),c=visitor('远山')
 const home=await a.op('create'),at={x:1,z:-1}
 const lots=home.lots.map(({key,name,parts})=>({key,name,parts}))
 const story={name:'小船街',style:'金秋',opening:'不进入空中预览的故事',scenes:Array.from({length:3},()=>({name:'书屋',form:'书屋',levels:2,roof:'双坡顶',accent:'海蓝',letter:'私人小笺'}))}
 const neighbor=await b.op('join',{token:home.token,lots,at,story})
 await c.op('create',{lots:[{...lots[0],name:'另一座世界'}]})
 const files=census(data)
 const scan=(r=2)=>a.flight('scan',{x:0,z:0,radius:r})
 const map=await scan()
 assert.equal(map.districts.length,2)
 assert.equal((await scan(0)).districts.length,1)
 for(const d of map.districts){
  assert.deepEqual(Object.keys(d).sort(),['lots','name','style','x','z'])
  assert.equal(d.lots.length,8)
  assert.equal(d.name,d.x?'小船街':'我的第一条街')
  for(const [i,l] of d.lots.entries()){
   assert.deepEqual(Object.keys(l).sort(),['cells','color','height','key','name'])
   assert.equal(l.key,String(i));assert.equal(l.name,lots[i].name)
   assert.equal(l.height,lots[i].parts.length===1?0:B.check(lots[i].parts).max)
   assert.equal(l.cells.length,16)
   assert.equal(Math.max(...l.cells.map(x=>x[0])),l.height)
   assert.ok(l.cells.every(([h,c])=>h>=0&&h<=120&&B.swatches.includes(c)))
  }
 }
 for(const secret of [a.id.session,home.token,home.roomId,neighbor.roomId,neighbor.selfId,'另一座世界','私人小笺','不进入空中预览','updatedBy','interiors','parts','quote','order','mail'])assert.ok(!JSON.stringify(map).includes(secret))
 assert.deepEqual(census(data),files)
 assert.deepEqual(await a.flight('scan',{x:1e9,z:-1e9}),{districts:[]})
 const parts=[Shops.blank()[0],{id:'3001',x:3,z:7,r:1,color:4,y:1},{id:'3005',x:4,z:8,r:0,color:0,y:4}]
 await b.op('save',{lot:{key:'5',name:'两层屋',parts,version:1}})
 const updated=await scan(),lot=updated.districts.find(d=>d.x===at.x).lots[5]
 assert.equal(lot.name,'两层屋');assert.equal(lot.color,4);assert.equal(lot.height,7)
 assert.deepEqual(lot.cells[0],[0,378]);assert.deepEqual(lot.cells[4],[4,4]);assert.deepEqual(lot.cells[9],[7,0])
 const files2=census(data)
 await restart()
 await a.op('join')
 assert.deepEqual(await scan(),updated)
 assert.deepEqual(await scan(),updated)
 assert.deepEqual(census(data),files2)
 for(const payload of [{x:'1',z:0},{x:.2,z:0},{x:0,z:1e9+1},{x:0,z:0,radius:3},{x:0,z:0,radius:-1},{x:0,z:0,file:'a.json'}])
  await assert.rejects(a.flight('scan',payload),{status:400,code:'FLIGHT_INPUT'})
})
test('跨区同航仅返回临时公开姿态，隔离其他世界、离开即清除、五秒断联过期',async t=>{
 const {data,visitor}=await isolated(t)
 const a=visitor('小鲸'),b=visitor('海燕'),other=visitor('风车')
 const home=await a.op('create')
 const remote=await b.op('join',{token:home.token,lots:home.lots,at:{x:12,z:-9}})
 await other.op('create')
 const before=census(data)
 assert.deepEqual(await a.flight('sync',pose),{pilots:[]})
 const view=await b.flight('sync',{...pose,x:123.7})
 const one=view.pilots[0]
 assert.equal(view.pilots.length,1)
 assert.match(one.id,/^[a-f0-9]{18}$/)
 const {id,name,age,...xyz}=one
 assert.equal(name,'小鲸');assert.ok(age>=0&&age<5000);assert.deepEqual(xyz,pose)
 for(const secret of [home.token,a.id.session,home.selfId,remote.selfId,home.roomId,'avatar','branch','order','mail'])assert.ok(!JSON.stringify(view).includes(secret))
 assert.deepEqual(await other.flight('sync',pose),{pilots:[]})
 const aPing=await a.flight('sync',{...pose,color:0xffffff,y:180,speed:100,pitch:Math.PI})
 assert.equal(aPing.pilots[0].name,'海燕')
 const bPing=await b.flight('sync',pose)
 assert.equal(bPing.pilots[0].id,id)
 assert.equal(bPing.pilots[0].color,0xffffff)
 await a.flight('leave')
 assert.deepEqual(await b.flight('sync',pose),{pilots:[]})
 await a.flight('sync',pose)
 assert.notEqual((await b.flight('sync',pose)).pilots[0].id,id)
 for(const bad of [{y:181},{speed:-1},{x:1e9+1},{z:null},{roll:'0'},{pitch:-3.15},{color:1.2},{color:0x1000000},{name:'伪装'},{id:'冒用'},{yaw:4}])
  await assert.rejects(a.flight('sync',{...pose,...bad}),{status:400,code:'FLIGHT_INPUT'})
 await assert.rejects(a.flight('poll'),{status:400})
 await assert.rejects(a.op('flight',{session:random(24),action:'sync',payload:pose}),{status:403})
 await new Promise(done=>setTimeout(done,5100))
 assert.deepEqual(await a.flight('sync',pose),{pilots:[]})
 assert.deepEqual(census(data),before)
})
test('同一飞行会话跨区不复制，同航队伍最多给出最近的 24 架',()=>{
 const flight=createFlight({B,fail:()=>assert.fail(),digest,random})
 const token=random(24)
 const send=(session,x,whoId='1')=>flight({token,b:{session,action:'sync',payload:{...pose,x}},who:{id:whoId,name:'同行'}})
 const me=random(24)
 for(let x=33;x>=1;x--)send(random(24),x)
 send(me,1.2)
 const got=send(me,0,'2')
 assert.deepEqual(got.pilots.map(p=>p.x),Array.from({length:24},(_,i)=>i+1))
})
