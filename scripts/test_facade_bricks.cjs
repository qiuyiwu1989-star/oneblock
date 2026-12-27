#!/usr/bin/env node
// Offline geometry, connectivity, walking and bill-of-materials tests.
// Pass --full for the extended pairwise colour/layout sweeps.
'use strict'
const assert=require('node:assert/strict')
global.window=global
for(const name of ['library','model','street-review','street-kit-check','street-brickwork','street-facade-bricks']){
  require('../web/'+name+'.js')
}
const clinic=require('../web/street-clinic-core.js').create(B)
const stock=require('../web/street-stockroom-core.js').create(B,LIB)
const M=require('../web/street-mini-core.js')
const {build,normalize,initial,colors}=StreetFacadeBricks
const full=process.argv.includes('--full')
const dw=['left','center','right'],sw=['none','bakery','flower','books','photo','cafe']
const rw=['gable','flat','attic'],shapes=['rect','arch'],props=['none','tree','mail','bench']
const tones=['wall','top','trim','awning']
const base={floors:2,columns:[2,3,3],windows:['rect','rect','rect'],door:'center',roof:'gable',
  wall:19,trim:288,top:72,sign:'bakery',scene:'tree',awning:4}
const book={floors:3,columns:[2,2,2],windows:['rect','rect','rect'],roof:'flat',door:'left',
  wall:4,trim:322,top:15,awning:4,sign:'books',scene:'bench'}
assert.deepEqual(normalize({}),initial)
assert.deepEqual(normalize({floors:undefined,columns:false,door:'up',roof:0,wall:'',awning:null,top:false,scene:'fog'}),initial)
assert.deepEqual(normalize({floors:9,columns:[1,3,6],windows:'arch',trim:'288'}),
  {...initial,floors:3,columns:[2,3,4],windows:['arch','arch','arch'],trim:288})
assert.equal(new Set(colors).size,18)
for(const c of colors)assert.ok(B.swatches.includes(c))

const published=new Map(stock.items.map(row=>[row.id+'/'+row.color,row.sets]))
let count=0,walks=0,smallest=Infinity,largest=0,most=0,steps=0,partsTotal=0,splits=0
const doors=[[3,8,13],[2.5,7.5,13.5],[2,8,14]]
function walk(parts,v){
  const g=M.geometry(parts,true)
  const x=doors[v.columns[0]-2][dw.indexOf(v.door)]
  const sim=M.simulation(g,{x,z:14.5,y:2})
  for(const dz of [-1,1]){
    for(let n=0;n<140;n++)sim.advance(.025,{dz})
    assert.ok(sim.state.grounded&&(dz<0?sim.state.z<1.1:sim.state.z>14.9),'Doorway blocked')
    walks++
  }
  for(let j=1;j<v.floors;j++){
    const y=2+j*21
    for(let z=2;z<6;z++)assert.ok(g.free(9,z,y))
  }
}
function check(input,detail=false){
  const w=build(input)
  const {parts,ranges,config:v}=w
  assert.deepEqual(v,normalize(input))
  assert.ok(parts.length<=1050 && parts.length>150)
  assert.equal(ranges.length,v.floors+1)
  const starts=[0,20,41,62].slice(0,v.floors+1)
  assert.deepEqual(ranges.map(r=>r[0].y),starts)
  assert.ok(ranges.flat().every((p,i)=>parts[i]===p))
  assert.equal(new Set(parts).size,parts.length)
  const qc=KitCheck.run(parts,starts)
  assert.deepEqual(qc.errors,[])
  assert.deepEqual(qc.warnings,[])
  assert.deepEqual(qc.checks,[])
  assert.equal(qc.flat,48)
  assert.equal(qc.weak,0)
  assert.deepEqual(qc.sections.map(s=>s.count),ranges.map(g=>g.length))
  assert.ok(qc.max<=85)
  for(const [i,s] of qc.sections.entries()){
    assert.equal(s.components,1)
    if(i)assert.deepEqual([s.contacts,s.spanX,s.spanZ],[16,16,8])
  }
  const {report,lift}=clinic.analyze(w)
  assert.deepEqual(report.findings,[])
  for(const y of starts.slice(1)){
    const r=lift(y)
    assert.equal(r.pins.length,16)
    assert.equal(new Set(r.pins).size,16)
    assert.equal(r.through.length,0)
    assert.equal(r.groups.length,1)
    assert.equal(r.groups[0].length,parts.filter(p=>p.y>=y).length)
    splits++
  }
  let two=0
  for(const p of parts){
    const [dx,dz]=B.footprint(p)
    assert.ok(dx*dz>=2,'Unexpected 1×1')
    if(dx*dz===2)two++
    assert.ok(published.get(p.id+'/'+p.color)>=50,'Rare part-colour pair '+p.id+'/'+p.color)
  }
  if(detail){
    const again=build(v)
    assert.deepEqual(w,again)
    assert.notEqual(parts[0],again.parts[0])
    const doc=B.pack(0,0,parts)
    assert.equal(doc.revision,report.revision)
    assert.deepEqual(doc.steps.flat(),parts.map((_,i)=>i))
    const actual=new Map()
    for(const r of ranges)for(const line of B.bom(r)){
      const key=line.id+'/'+line.color
      actual.set(key,(actual.get(key)||0)+line.qty)
    }
    for(const item of doc.bom){
      const key=item.id+'/'+item.color
      assert.ok(B.ids(item.id,item.color).includes(item.element_id))
      assert.equal(actual.get(key),item.qty)
      actual.delete(key)
    }
    assert.equal(actual.size,0)
    walk(parts,v)
  }
  count++;partsTotal+=parts.length;steps+=qc.steps
  smallest=Math.min(smallest,parts.length)
  largest=Math.max(largest,parts.length)
  most=Math.max(most,two/parts.length)
  return w
}
function verify(v,detail=false){
  try{return check(v,detail)}
  catch(e){console.error('Reproducible input',JSON.stringify(v));throw e}
}
function voxel(work,x,z,y){
  const p=work.parts.find(v=>{
    if(y<v.y||y>=v.y+B.types[v.id].plates||x<v.x||z<v.z)return false
    const [dx,dz]=B.footprint(v)
    return x<v.x+dx&&z<v.z+dz
  })
  return p?.color
}
const bakery=verify(base,true),library=verify(book,true)
for(let x=0;x<16;x++)assert.equal(voxel(bakery,x,12,17),x%2?15:4)
for(const x of [2,7,12]){
  assert.equal(voxel(bakery,x,7,27),0)
  assert.equal(voxel(bakery,x-1,8,31),288)
  assert.equal(voxel(bakery,x,10,27),4)
}
for(const x of [1,13])assert.equal(voxel(bakery,x,4,53),19)
assert.equal(voxel(library,0,10,17),322)
assert.equal(voxel(library,7,10,17),4)
assert.equal(voxel(library,2,8,10),undefined)
assert.equal(voxel(library,6,9,7),320)
for(const w of [bakery,library]){
  const doc=B.pack(0,0,w.parts)
  console.log(w.name,doc.revision,w.parts.length+' 件',doc.bom.length+' 种',doc.steps.length+' 步',w.ranges.map(g=>g.length).join(' / '))
}
// A parameter change is physical. Changing the uppermost windows also
// preserves the part sequence of every lower assembly.
const revs=cases=>new Set(cases.map(v=>B.revision(build(v).parts))).size
for(const [key,list] of [['door',dw],['roof',rw],['sign',sw],['scene',props],['floors',[1,2,3]]]){
  assert.equal(revs(list.map(x=>({...base,[key]:x}))),list.length,key)
}
for(const key of tones)assert.equal(revs(colors.map(x=>({...base,[key]:x}))),colors.length,key)
for(let j=0;j<3;j++){
  const plans=[]
  for(const n of [2,3,4])for(const shape of shapes){
    const columns=book.columns.slice(),windows=book.windows.slice()
    columns[j]=n;windows[j]=shape
    const v={...book,columns,windows}
    const ref=build(v)
    assert.deepEqual(ref.ranges.slice(0,j),library.ranges.slice(0,j))
    assert.deepEqual(ref.ranges.slice(j+1),library.ranges.slice(j+1))
    plans.push(v)
  }
  assert.equal(revs(plans),6)
}
// Every narrow doorway and every prop is traversed in each shop type.
for(const columns of [2,3,4])for(const door of dw)for(const windows of shapes){
  for(const sign of sw)for(const scene of props){
    verify({...base,columns,door,windows,sign,scene,floors:1},true)
  }
}
// The long-plate preferences differ by colour. Sweep every palette entry,
// including dark green shutters and the less common sage-green rectangles.
for(const [i,c] of colors.entries())for(const [j,roof] of rw.entries())for(const [n,windows] of shapes.entries()){
  verify({...base,wall:c,trim:c,top:c,awning:c,sign:sw[(i+j+n)%6],roof,windows,floors:3,
    columns:[2+j,2+(j+1)%3,2+(j+2)%3],scene:props[(i+n)%4]},true)
}
if(full){
  for(const [i,a] of colors.entries())for(const [j,b] of colors.entries()){
    const seq=i*colors.length+j
    for(const n of [2,3,4])for(const [k,shape] of shapes.entries()){
      verify({...base,wall:a,trim:b,columns:n,windows:shape,door:dw[(seq+n)%3],sign:sw[(seq+n+k)%6]})
    }
    for(const roof of rw)verify({...base,wall:a,top:b,floors:1,roof})
    for(const [k,sign] of sw.entries()){
      verify({...base,trim:a,awning:b,sign,scene:props[seq%4],columns:seq%3+2,door:dw[(seq+k)%3],
        windows:shapes[(i+j+k)%2],floors:1})
    }
  }
  let seed=20261227
  const pick=list=>list[(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%list.length]
  for(let trial=0;trial<500;trial++){
    const columns=Array.from({length:3},()=>pick([2,3,4]))
    const windows=Array.from({length:3},()=>pick(shapes))
    verify({columns,windows,floors:pick([1,2,3]),door:pick(dw),roof:pick(rw),scene:pick(props),sign:pick(sw),
      wall:pick(colors),trim:pick(colors),top:pick(colors),awning:pick(colors)})
  }
}
console.log(count+' 组',smallest+'–'+largest+' 件',partsTotal+' 个零件位置',steps+' 个步骤',splits+' 次抬层',
  walks+' 次实走模拟','1×1 为零，1×2 最高 '+(100*most).toFixed(1)+'%')

