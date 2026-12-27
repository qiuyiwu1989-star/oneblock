#!/usr/bin/env node
// CPU-only test of the actual Three.js graph. Canvas painting is stubbed here.
// The real WebGL rendering and mobile event flow are exercised separately.
'use strict'
const assert=require('node:assert/strict')
global.window=global
const T=global.THREE=require('../vendor/three.min.js')
for(const file of ['library','model','street-art','street-brickwork','street-jiangnan','street-interior-rain','street-interior']){
 require('../web/'+file+'.js')
}
let reduced=false
global.matchMedia=()=>({matches:reduced})
const noop=()=>{}
const context=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(target,key)=>target[key]||noop})
const attached=new Set()
global.document={
 querySelector:()=>({append:item=>attached.add(item)}),
 createElement:()=>({dataset:{},classList:{toggle:noop},setAttribute:noop,getContext:()=>context,lastChild:{textContent:''},
  addEventListener(k,fn){this.callback=fn},removeEventListener(k,fn){assert.equal(this.callback,fn)},
  remove(){attached.delete(this)}})
}
const buildings=StreetJiangnan.build()
const versions=buildings.map(b=>B.revision(b.parts))
const selected=['听雨茶庭','月下画舫','晴雨伞阁']
const station=[[-16.96,5.66],[-15.72,7.87],[-15.67,9.97]]
const expected=[['斟一盏茶','品一口茶'],['摇橹出发','靠岸歇脚'],['收起纸伞','撑开纸伞']]
const themes=['day','sunset','night']
const vec=(...v)=>new T.Vector3(...v)
let count=0,shops=0,releases=0
function check(kind,theme,layout,decor,shop){
 const building=buildings[kind].name
 const scene=new T.Scene(),bg=new T.Color(0x123456),fog=new T.Fog(0xffeedd,1,99)
 scene.background=bg;scene.fog=fog
 const kit=streetInterior(scene,{building,theme,layout,decor,shop})
 assert.equal(kit.name,selected[kind])
 assert.ok(kit.enclosed)
 const ui=[...attached].find(q=>q.className==='jnAction')
 assert.ok(ui)
 const clear=(x,z)=>!kit.solids.some(([a,b,c,d,h])=>h>.45&&x>a-1.13&&x<b+1.13&&z>c-1.13&&z<d+1.13)
 for(const [x,z] of [[0,8],[-5.15,9.45],[5.15,9.45],[0,2.5],[0,-3]])assert.ok(clear(x,z))
 for(let z=-6;z<=13;z++)for(const x of [-2,0,2])assert.ok(clear(x,z))
 const cast=(x,y)=>new T.Raycaster(vec(x,y,8),vec(0,0,-1))
 let t=0
 const tick=immersive=>{kit.tick(t,immersive);scene.updateMatrixWorld(true);t+=.16}
 tick(false)
 assert.ok(kit.hit(cast(...station[kind])))
 assert.ok(!kit.hit(cast(0,6)))
 assert.ok(!kit.hit(cast(-4.02,4.32)))
 assert.ok(!kit.hit(cast(4.2,4.96)))
 assert.equal(kit.displays.length,shop?3:0)
 if(shop){
  shops++
  for(const d of kit.displays){
   const [x,y]=d.anchor
   assert.equal(d.id,'inside')
   assert.ok(cast(x,y).intersectObject(d.model,true).length>0)
  }
  assert.deepEqual(kit.displays.map(d=>d.i).sort(),[0,1,2])
 }
 const repeat=layout===0?4:2
 for(let j=0;j<repeat;j++){
  assert.equal(ui.title,expected[kind][j%2])
  if(j%2)ui.callback()
  else kit.ritual()
  for(let i=0;i<30;i++){
   kit.tick(t,i<20)
   t+=.16
  }
  tick(false)
  assert.equal(ui.title,expected[kind][1-j%2])
  if(!kind&&j%2===0)assert.ok(kit.hit(cast(-2.02,4.37)))
 }
 const instanced=new Set()
 scene.traverse(m=>{
  assert.ok(m.matrixWorld.elements.every(Number.isFinite))
  if(m.isInstancedMesh){
   assert.ok(m.instanceMatrix.array.every(Number.isFinite))
   instanced.add(m)
   m.addEventListener('dispose',()=>{
    assert.ok(instanced.delete(m))
    releases++
   })
  }
 })
 kit.dispose();kit.dispose()
 assert.equal(attached.size,0)
 assert.equal(instanced.size,0)
 assert.equal(scene.children.length,0)
 assert.equal(scene.background,bg)
 assert.equal(scene.fog,fog)
 count++
}
assert.equal(streetRainInterior(new T.Scene(),{building:'寻常小屋'}),undefined)
for(let i=0;i<3;i++)for(const theme of themes)for(let layout=0;layout<3;layout++)for(let decor=0;decor<3;decor++){
 reduced=theme==='sunset'&&layout===2
 check(i,theme,layout,decor,decor===layout?{id:'inside',items:buildings}:null)
}
assert.deepEqual(buildings.map(b=>B.revision(b.parts)),versions)
console.log('江南雨巷室内',count+' 组布置',shops+' 组有展品',releases+' 个实例网格已释放，通路、交互、灯光、视角切换和原图纸一致性检查通过')
