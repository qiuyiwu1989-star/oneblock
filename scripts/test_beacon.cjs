'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {once}=require('node:events')
const {createService}=require('./street-server.cjs')
async function run(){
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'beacon-'))
 const {server}=createService({data})
 try{
  server.listen(0,'127.0.0.1');await once(server,'listening')
  async function post(op,params,ok=true){
   const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/street/'+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(params)})
   const json=await r.json();assert.equal(r.ok,ok,op+JSON.stringify(json.message));return json
  }
  const start=async n=>{
   const user={session:n.repeat(48),player:{name:'小舟',x:2,z:0}}
   const {token,lots}=await post('create',user)
   return [{...user,token},lots]
  }
  const [a,lots]=await start('a'),[b]=await start('b')
  const c={session:'c'.repeat(48),player:{name:'水手',x:7,z:1},token:a.token,at:{x:-1,z:14}}
  await post('join',{...c,lots})
  const light=(p,action='list',activity='expo',ok)=>post('beacon',{...p,action,activity},ok).then(r=>r.lights)
  assert.deepEqual(await light(a),[])
  await light(c,'light','free text',false)
  await light({...c,session:'0'.repeat(48)},'light','expo',false)
  const first=await light(c,'light');assert(first[0].mine)
  assert.deepEqual(await light(b),[])
  assert.deepEqual(await light({...c,at:undefined,session:a.session}),first.map(v=>({...v,mine:false})))
  await post('sync',c)
  const [t]=await light(a)
  assert.deepEqual(Object.keys(t).sort(),['activity','by','mine','seconds','street','x','z'])
  assert.equal(t.by,'水手');assert.equal(t.x,-1);assert.equal(t.z,14);assert.ok(t.seconds<=900&&t.seconds>=896)
  assert(!fs.readdirSync(path.join(data,'rooms')).some(f=>fs.readFileSync(path.join(data,'rooms',f),'utf8').includes('水手')))
  await light(c,'off');assert.deepEqual(await light(a),[])
  await light(c,'light','garden');assert.equal((await light(a))[0].activity,'garden')
  await post('leave',c);assert.deepEqual(await light(a),[])
  console.log('跨街灯塔 · 手动开启、会话校验、跨街可见、隔离世界、熄灭、离开通过')
 }finally{server.close();server.closeAllConnections?.();fs.rmSync(data,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
