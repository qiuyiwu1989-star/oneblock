// A physical address, never a room credential. All 62 coordinate bits are
// visible, low bits first, one x/z pair per square. The last five squares
// are for detecting colour-reading mistakes. They do not authenticate data.
;(function(root){
'use strict'
const limit=1000000000
const postcards=[
 ['扬帆',74498308,-106123114],['花信',536907776,805343232],
 ['晚松',800715652,918421481],['归家',381812736,385745967],
 ['初雪',792922694,696186287],['弦月',-301190776,649986025]
]
const heart='020020222222222222022220002200300003'.split('').map(Number)
function check(a){
 if(!Array.isArray(a)||a.length!==36||Array.from(a).some(n=>!Number.isInteger(n)||n<0||n>3))throw Error('门牌需要 36 格，每格选白、黑、红或蓝。')
}
function parity(a){
 let label=0,tone=0
 for(let i=0;i<31;i++){
  const c=a[i]
  if(c&1)label^=columns[i]
  if(c&2)label^=columns[i]<<1
  tone^=c
 }
 const digits=[0,2,4,6].map(n=>label>>n&3)
 for(const c of digits)tone^=c
 return [...digits,tone]
}
// A single wrong colour always has a unique location. Use all eight bits of
// the label, spreading the data columns around the four reserved columns.
const columns=Array.from({length:128},(_,i)=>i).filter(v=>v>0&&v!==1&&v!==4&&v!==16&&v!==64).sort((a,b)=>(a*51%128)-(b*51%128)).slice(0,31)
function pack(x,z){
 if(![x,z].every(n=>Number.isInteger(n)&&Math.abs(n)<=limit))throw Error('横纵坐标应在正负十亿以内。')
 const zig=v=>v<0?-2*v-1:v*2
 x=zig(x);z=zig(z)
 const message=Array.from({length:31},(_,i)=>((x>>>i)&1)|(((z>>>i)&1)<<1))
 return message.concat(parity(message)).map((v,i)=>v^heart[i])
}
function raw(a){
 let u=0,v=0
 for(let i=0;i<31;i++){
  const c=a[i]
  u|=(c&1)<<i
  v|=(c>>1)<<i
 }
 const signed=n=>n&1?-(n+1)/2:n/2
 const x=signed(u),z=signed(v)
 return Math.abs(x)>limit||Math.abs(z)>limit?null:{x,z}
}
function unpack(cells){
 check(cells)
 const a=cells.map((v,i)=>v^heart[i])
 if(!parity(a).every((v,i)=>v===a[31+i]))return null
 return raw(a)
}
function diagnose(cells){
 const at=unpack(cells)
 if(at)return {at,fix:null}
 // No silent repairs. Multiple errors may also look like one error.
 const copy=cells.slice()
 let fix=null
 for(let i=0;i<36;i++){
  for(let color=0;color<4;color++)if(color!==cells[i]){
   copy[i]=color
   const dest=unpack(copy)
   if(dest){if(fix)return {at:null,fix:null};fix={i,color,dest}}
  }
  copy[i]=cells[i]
 }
 return {at:null,fix}
}
function draw(cells){
 check(cells)
 const p=raw(cells.map((v,i)=>v^heart[i]))
 if(!p)return null
 return pack(p.x,p.z)
}
function grid(cells){
 check(cells)
 return Array.from({length:64},(_,i)=>{
  const x=i%8,y=i>>3
  return ({0:2,7:3,56:0,63:1})[i]??(!x||x===7||!y||y===7?4:cells[6*y+x-7])
 })
}
function recognize(parts){
 if(!Array.isArray(parts)||parts.length!==65||!parts.some(p=>p.id==='91405'&&p.y===0&&!p.x&&!p.z))return null
 const read=new Array(64).fill(-1)
 for(const p of parts){
  if(p.id==='91405')continue
  if(p.id!=='3068b'||p.y!==1||![p.x,p.z].every(v=>Number.isInteger(v)&&v%2===0&&v>=0&&v<=14))return null
  const i=p.x/2+p.z*4
  if(read[i]!==-1)return null
  read[i]=[15,0,4,1,14].indexOf(p.color)
 }
 const cells=read.filter((r,i)=>i%8>0&&i%8<7&&i>=8&&i<56)
 return cells.length===36&&cells.every(c=>c>=0&&c<4)&&grid(cells).every((v,i)=>v===read[i])&&unpack(cells)?cells:null
}
// Nine 2×2 windows. A tap flips a window and all edge-neighbours.
// There are only 512 states. A breadth-first lookup gives an optimal hint.
function press(i){
 if(!Number.isInteger(i)||i<0||i>8)throw Error('请选择九扇窗中的一扇。')
 let result=1<<i
 if(i%3)result|=1<<(i-1)
 if(i%3<2)result|=1<<(i+1)
 if(i>=3)result|=1<<(i-3)
 if(i<6)result|=1<<(i+3)
 return result
}
const paths=new Map([[0,[]]])
for(const [k,path] of paths)for(let i=0;i<9;i++){
 const s=k^press(i)
 if(!paths.has(s))paths.set(s,[i,...path])
}
const solve=mask=>paths.get(mask).slice()
function turn(cells,mask){
 check(cells)
 return cells.map((n,i)=>n^(mask>>(Math.floor(i/12)*3+Math.floor(i%6/2))&1))
}
function challenge(x,z,count){
 const candidates=Array.from(paths.keys()).filter(m=>paths.get(m).length===count)
 if(!candidates.length)throw Error('难度应在 0 到 9 之间。')
 const seed=(Math.imul(3511,x)^Math.imul(1897,z)^71)>>>0
 return candidates[seed%candidates.length]
}
root.StreetPortal={postcards,pack,unpack,diagnose,draw,grid,recognize,press,turn,solve,challenge}
if(typeof module!=='undefined')module.exports=root.StreetPortal
})(globalThis)
