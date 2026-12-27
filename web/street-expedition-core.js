// The original generator is also the base for story streets. Only previously
// empty, ordinary districts are seeded with the new lots. Never patch a save.
;(function(root){
'use strict'
const W=root.StreetWorld,B=root.B,sites=new Map()
const raw=at=>!at.home&&!at.story&&!at.branch&&!at.motif
const code=(style,index)=>style*6+index
const id=at=>code(at.style,at.seed%6)
function site(n){
 if(!Number.isInteger(n)||n<0||n>=36)throw Error('这处风景还不在图鉴里。')
 if(!sites.has(n)){
  const m=root.StreetLandmarks.build(Math.floor(n/6),n%6)
  sites.set(n,{...m,num:n,revision:B.revision(m.parts)})
 }
 return sites.get(n)
}
function dwelling(at){
 const seed=at.seed,H=root.HomeDesign
 const h=[1,3,0,2,0,2][at.style],upper=(seed>>>15)%6
 const lower=(upper+1+(seed>>>8)%5)%6
 const plan=H.draft((seed>>>5)%4?h:(h+1)%4,[3,2,1,4,0,5][at.style],lower,upper)
 return H.make(plan)
}
function seed(at){
 const lots=W.generate(at)
 if(!raw(at))return lots
 const add=(k,m)=>{lots[k]={...lots[k],name:m.name,parts:m.parts.map(p=>({...p}))}}
 add(2,site(id(at)))
 add(3,dwelling(at))
 if((at.seed>>>3)%3!==2){
  const P=root.PostRide
  add(6,P.build(P.generate(at.seed,at.style,(at.seed>>>11)%3)))
 }
 return lots
}
function equal(parts,m){
 return Array.isArray(parts)&&parts.length===m.parts.length&&B.revision(parts)===m.revision&&parts.every((p,i)=>{
  const q=m.parts[i]
  return p.id===q.id&&p.color===q.color&&p.y===q.y&&p.r===q.r&&p.z===q.z&&p.x===q.x
 })
}
function locate(at,lots){
 if(!raw(at))return null
 const m=site(id(at))
 return equal(lots[2]?.parts,m)?m:null
}
// Deterministic expanding square in-bounds, including at all four corners.
// Return alternate destinations when a friend has rebuilt the planned plot.
function route(at,style,skip=[],want=-1){
 if(!Number.isInteger(style)||!W.styles[style]||!Number.isInteger(want)||want>35||want< -1)return null
 const exclude=new Set([at.id,...skip])
 function check(x,z){
  if(!W.legal(x,z))return null
  const a=W.region(x,z)
  return raw(a)&&a.style===style&&(want===-1||id(a)===want)&&!exclude.has(a.id)?a:null
 }
 for(let r=1;r<=48;r++)for(let k=-r;k<r;k++){
  const next=check(at.x+k,at.z-r)||check(at.x+r,at.z+k)||check(at.x-k,at.z+r)||check(at.x-r,at.z-k)
  if(next)return next
 }
 // A very narrow strip of latitudes is reserved for the branch generator.
 for(let i=1;i<=900;i++){
  const next=check(at.x,at.z>0?at.z-50000-i:at.z+50000+i)
  if(next)return next
 }
 return null
}
function local(at,read,store){
 if(!raw(at))return W.generate(at)
 const name='wild:v2:'+at.id
 if(!read(name)){
  const legacy=read('islands:v1:solo',{}).seen?.[at.id]||read('visit:'+at.id)||read('passport:offline',{}).recent?.includes(at.id)||
   Array.from({length:8},(_,i)=>'area:'+at.id+':').some((prefix,i)=>read(prefix+'lot'+i)||read(prefix+'interior:'+i))
  if(legacy||!store(name,2))return W.generate(at)
 }
 return seed(at)
}
const api={site,id,code,locate,seed,raw,route,local,equal}
root.StreetExpedition=api
if(typeof module!=='undefined')module.exports=api
})(globalThis)
