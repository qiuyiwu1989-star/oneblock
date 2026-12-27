'use strict'
const test=require('node:test'),a=require('node:assert/strict')
global.window=global
require('../web/street-infinity.js')
const C=require('../web/street-portal-core.js')
test('六座远方岛屿和起点，36 个色块随便变一个都能定位',()=>{
 for(const [i,[name,x,z]] of [...C.postcards,['起点',0,0]].entries()){
  a.equal(StreetWorld.region(x,z).style,i%6)
  const cells=C.pack(x,z)
  a.deepEqual(C.unpack(cells),{x,z})
  for(let n=0;n<36;n++)for(let d=1;d<=3;d++){
   const b=cells.slice()
   b[n]^=d
   a.deepEqual(C.diagnose(b),{at:null,fix:{i:n,color:cells[n],dest:{x,z}}})
   for(let k=n+1;k<36;k++)for(let j=1;j<4;j++){
    const t=b.slice()
    t[k]^=j
    a.equal(C.unpack(t),null)
   }
  }
 }
})
test('往返世界坐标 2 万次，拒绝非法数据，边界不溢出',()=>{
 for(const x of [-1e9,-1,0,1,1e9])for(const z of [-1e9,-1,0,1,1e9])a.deepEqual(C.unpack(C.pack(x,z)),{x,z})
 for(const v of [1e9+1,-1e9-1,1.2,'1',null,NaN])a.throws(()=>C.pack(v,1))
 for(const v of [Array(36),[2],Array(36).fill(-1),null,{},''])a.throws(()=>C.unpack(v))
 let n=72
 function rand(){n=(Math.imul(1664525,n)+1013904223)>>>0;return n%2000000001-1e9}
 for(let i=0;i<20000;i++){
  const x=rand(),z=rand()
  const base=C.pack(x,z)
  a.deepEqual(C.unpack(base),{x,z})
  a.deepEqual(C.draw(base),base)
  a.equal(C.grid(base).length,64)
 }
})
test('九窗挑战的 512 种灯光都能回到原图，提示逐步收敛',()=>{
 const face=C.pack(0,0)
 for(let i=0;i<512;i++){
  const p=C.solve(i)
  a.equal(p.reduce((m,k)=>m^C.press(k),i),0)
  a.deepEqual(C.turn(C.turn(face,i),i),face)
  for(let j=0;j<9;j++)a.ok(C.solve(i^C.press(j)).length>=p.length-1)
 }
 for(let i=0;i<=9;i++)a.equal(C.solve(C.challenge(0,0,i)).length,i)
})
