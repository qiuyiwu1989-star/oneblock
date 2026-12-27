'use strict'
// One sky per invitation. Only public terrain samples cross the preview
// boundary. Flight poses expire in RAM and do not enter a saved district.
const fs=require('node:fs/promises'),path=require('node:path')
const limit=1e9,ttl=5000
const packet=x=>x&&typeof x==='object'&&!Array.isArray(x)
const number=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi
const coordinate=v=>number(v,-limit,limit)
const label=(v,fallback='')=>typeof v==='string'?Array.from(v.replace(/[\u0000-\u001f\u007f<>&"'\\\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,32).join('')||fallback:fallback
function createFlight({rooms,B,region,fail,digest,random}){
 const skies=new Map(),active=new WeakMap(),disk=new Map(),scans=new Map()
 const colors=new Set(B.swatches)
 function requirePacket(ok){if(!ok)fail('请检查飞行位置与姿态。',400,'FLIGHT_INPUT')}
 function remove(world,key){
  const sky=skies.get(world)
  if(!sky)return
  clearTimeout(sky.get(key)?.timer)
  sky.delete(key)
  if(!sky.size)skies.delete(world)
 }
 function sync(world,key,p,who){
  const {x,z,y,yaw,pitch,roll,speed,color}=p
  requirePacket(Object.keys(p).length===8&&coordinate(x)&&coordinate(z)&&number(y,0,180)&&
   [yaw,pitch,roll].every(v=>number(v,-Math.PI,Math.PI))&&number(speed,0,100)&&
   Number.isInteger(color)&&number(color,0,0xffffff))
  const now=Date.now(),sky=skies.get(world)||new Map()
  for(const [k,pilot] of sky)if(now-pilot.time>=ttl)remove(world,k)
  const old=sky.get(key)
  if(!old&&sky.size>=96)fail('这片天空暂时有点拥挤，请稍后再起飞。',429,'FLIGHT_FULL')
  clearTimeout(old?.timer)
  const pose={id:old?.pose.id||random(9),name:label(who.name,'街坊'),x,z,y,yaw,pitch,roll,speed,color}
  const timer=setTimeout(()=>remove(world,key),ttl)
  timer.unref()
  sky.set(key,{pose,time:now,timer})
  skies.set(world,sky)
  const pilots=[]
  for(const [k,v] of sky)if(k!==key)pilots.push({...v.pose,age:Math.max(0,now-v.time)})
  const distance=p=>(p.x-x)**2+(p.z-z)**2+((p.y-y)/144)**2
  pilots.sort((a,b)=>distance(a)-distance(b))
  return {pilots:pilots.slice(0,24)}
 }
 // A lossy height map. The highest surface in each 4 x 4 square supplies
 // its altitude and colour; the overall building colour uses volume above
 // the base. Never copy raw lot metadata or arrays to the response.
 function lotView(lot,index){
  if(!packet(lot)||!Array.isArray(lot.parts)||!lot.parts.length||lot.parts.length>2500)return null
  const cached=active.get(lot)
  if(cached&&cached.version===lot.version)return cached.view
  let base=378,height=0,color=378,best=0
  const top=new Uint8Array(16),modes=Array.from({length:16},()=>new Map()),volume=new Map()
  for(const p of lot.parts){
   if(!packet(p)||typeof p.id!=='string'||!Object.hasOwn(B.types,p.id)||!colors.has(p.color)||
     !Number.isInteger(p.x)||!Number.isInteger(p.z)||!Number.isInteger(p.y)||!(p.r===0||p.r===1))return null
   const t=B.types[p.id],w=p.r?t.w:t.l,d=p.r?t.l:t.w,h=p.y+t.plates
   if(p.x<0||p.x+w>16||p.z<0||p.z+d>16||p.y<0||h>120)return null
   if(p.y===0){base=p.color;continue}
   const weight=(volume.get(p.color)||0)+w*d*t.plates
   volume.set(p.color,weight)
   if(weight>best){best=weight;color=p.color}
   height=Math.max(height,h)
   for(let v=p.z>>2;v*4<p.z+d;v++)for(let u=p.x>>2;u*4<p.x+w;u++){
    const j=4*v+u
    if(h<top[j])continue
    if(h>top[j]){top[j]=h;modes[j].clear()}
    const area=(Math.min(p.x+w,4*u+4)-Math.max(p.x,4*u))*(Math.min(p.z+d,4*v+4)-Math.max(p.z,4*v))
    modes[j].set(p.color,(modes[j].get(p.color)||0)+area)
   }
  }
  const cells=modes.map((mode,i)=>{
   let c=base,max=0
   for(const [k,n] of mode)if(n>max){max=n;c=k}
   return [top[i],c]
  })
  const view={key:String(index),name:label(lot.name,'地块 '+(index+1)),height,color:height?color:base,cells}
  active.set(lot,{version:lot.version,view})
  return view
 }
 function preview(saved,x,z){
  if(!Array.isArray(saved?.lots)||saved.lots.length!==8||(saved.at?.x??0)!==x||(saved.at?.z??0)!==z)return null
  const lots=saved.lots.map(lotView)
  if(lots.includes(null))return null
  const area=region(x,z)
  return {x,z,name:label(saved.branchName)||label(saved.story?.name)||area.name,style:area.style,lots}
 }
 async function inspect(world,x,z,store){
  const id=x||z?world+'.'+x+'.'+z:world
  const live=store.get(id)
  if(live)return preview(live.saved,x,z)
  // Avoid opening a room (and thereby creating it). Check exactly one known
  // path per coordinate, without scanning the order or invitation folders.
  const file=path.join(rooms,id+'.json')
  try{
   const stat=await fs.lstat(file,{bigint:true})
   if(!stat.isFile()||stat.size>3000000n)return null
   const revision=[stat.ino,stat.mtimeNs,stat.size].join('-')
   const cached=disk.get(id)
   if(cached?.revision===revision)return cached.preview
   const raw=await fs.readFile(file,'utf8')
   if(store.has(id))return preview(store.get(id).saved,x,z)
   const result=preview(JSON.parse(raw),x,z)
   if(result){
    if(disk.size>=96)disk.delete(disk.keys().next().value)
    disk.set(id,{revision,preview:result})
   }
   return result
  }catch{return null}
 }
 async function scan(world,x,z,r,store){
  const districts=[]
  for(let v=z-r;v<=z+r;v++)for(let u=x-r;u<=x+r;u++){
   if(!coordinate(u)||!coordinate(v))continue
   const district=await inspect(world,u,v,store)
   if(district)districts.push(district)
  }
  return {districts}
 }
 return function flight({b,who,token,store}){
  const p=b.payload
  requirePacket(packet(p))
  const world=digest(token)
  if(b.action==='scan'){
   const {x,z,radius=2}=p
   requirePacket(Object.keys(p).every(k=>['x','z','radius'].includes(k))&&
    [x,z].every(v=>Number.isInteger(v)&&coordinate(v))&&Number.isInteger(radius)&&number(radius,0,2))
   const id=[world,x,z,radius].join('/')
   if(scans.has(id))return scans.get(id)
   if(scans.size>=32)fail('地形读取中，请稍后再试。',429,'FLIGHT_BUSY')
   const job=scan(world,x,z,radius,store).finally(()=>scans.delete(id))
   scans.set(id,job)
   return job
  }
  // Independent of the sender's current district; never use a room ID or
  // a session hash as the public call sign. Its next takeoff gets a new ID.
  const key=digest('flight/'+token+'/'+b.session)
  if(b.action==='leave'&&!Object.keys(p).length){remove(world,key);return {left:true}}
  requirePacket(b.action==='sync')
  return sync(world,key,p,who)
 }
}
module.exports={createFlight}
