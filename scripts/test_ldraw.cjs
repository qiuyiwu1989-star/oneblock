#!/usr/bin/env node
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),os=require('node:os')
const {execFileSync,spawnSync}=require('node:child_process')
const {B,LIB,Shops}=require('./street-server.cjs').library()
const {create}=require('../web/street-ldraw.js')
const L=create(B,LIB),root=path.join(__dirname,'..')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const clone=x=>JSON.parse(JSON.stringify(x))
const rows=read('data/ldraw.jsonl').trim().split('\n').map(s=>JSON.parse(s))
const raw=new Map(rows.map(row=>[row.id,row]))
const std=JSON.parse(read('data/standard.json')),manifest=JSON.parse(read('data/manifest.json'))
const list=read('scripts/rectangular.txt').trim().split(/\s+/)
assert.equal(manifest.standard,133)
assert.equal(std.length,list.length)
assert.deepEqual(new Set(std.map(x=>x.id)),new Set(list))
function near(v){return Math.abs(v)<.00001?0:v}
function convertBounds(t,m,id){
 // Transform all eight vertices of the independent local measurement box.
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
 const {min_ldu:a,max_ldu:b}=raw.get(id)
 for(const x of [a[0],b[0]])for(const y of [a[1],b[1]])for(const z of [a[2],b[2]]){
   for(let i=0;i<3;i++){
     const p=near(t[i]+m[i*3]*x+m[i*3+1]*y+m[i*3+2]*z)
     low[i]=Math.min(low[i],p);high[i]=Math.max(high[i],p)
   }
 }
 return [low,high]
}
function verifyPose(source,t,m){
 const {id,x,y,z,r}=source,def=B.types[id]
 const [a,b,c,d,e,f,g,h,i]=m
 assert.equal(a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g),1)
 assert.deepEqual([b,e,h],[0,1,0])
 assert.deepEqual([a,d,g],r?[0,0,-1]:[1,0,0])
 const sizeX=r?def.w:def.l,sizeZ=r?def.l:def.w
 const body=def.family==='Baseplate'?4:def.plates*8
 const extra=def.family==='Tile'?0:4
 assert.deepEqual(t,[20*(x+sizeX/2-8),-8*y-body,20*(8-z-sizeZ/2)])
 const [lo,hi]=convertBounds(t,m,id)
 assert.deepEqual(lo,[(x-8)*20,-8*y-body-extra,(8-z-sizeZ)*20])
 assert.deepEqual(hi,[(x+sizeX-8)*20,near(-8*y),(8-z)*20])
 return [lo,hi]
}
for(const t of std){
 const row=raw.get(t.id),g=L.geometry(t.id)
 assert.equal(row.kind,'Part')
 assert.equal(row.ref,'')
 assert.deepEqual(g.min,row.min_ldu)
 assert.deepEqual(g.max,row.max_ldu)
 assert.equal(g.body_ldu,t.family==='Baseplate'?4:8*t.plates)
 assert.equal(g.stud_ldu,t.family==='Tile'?0:4)
 assert.equal(g.buildable,Object.hasOwn(LIB.cross,t.id))
 for(const r of [0,1]){
   const model={id:t.id,r,x:3,y:5,z:7}
   const p=L.placement(model)
   const [min,max]=verifyPose(model,p.position,p.matrix)
   assert.deepEqual(p.min,min);assert.deepEqual(p.max,max)
 }
}
const zip=path.join(root,'.cache','ldraw.zip')
let config=null
if(fs.existsSync(zip)){
 const unzip=spawnSync('unzip',['-p',zip,'ldraw/LDConfig.ldr'],{encoding:'utf8'})
 if(unzip.status===0)config=unzip.stdout
}
for(const c of B.swatches){
 const v=L.colour(c)
 assert.equal(v.rb_code,c);assert.equal(v.rb_name,LIB.e.colors[c].name)
 const ldrawName=v.ldraw_name.replaceAll('_',' ').replace('Grey','Gray')
 assert.equal(ldrawName,c===85?'Medium Lilac':v.rb_name)
 assert.equal(v.ldraw_code,c)
 assert.match(v.display,/^#[A-F0-9]{6}$/i)
 if(config){
   const line=config.split(/\r?\n/).map(s=>s.split(/\s+/)).find(t=>t[1]==='!COLOUR'&&t[3]==='CODE'&&Number(t[4])===v.ldraw_code)
   assert.ok(line);assert.equal(line[2],v.ldraw_name);assert.equal(line[6],v.display)
 }
}
assert.equal(B.swatches.length,22)
function check(doc){
 const expected=B.pack(0,0,doc.parts),r=L.convert(doc)
 assert.ok(r.ok,r.issues[0]?.message)
 assert.equal(r.report.source_sha256,manifest.sha256)
 assert.equal(r.report.part_count,doc.parts.length)
 assert.equal(r.report.placements.length,doc.parts.length)
 assert.equal(r.report.step_count,expected.steps.length)
 assert.equal(r.filename,'brick-'+expected.revision+'.ldr')
 assert.equal(r.text[0],'0')
 assert.equal(r.text.charCodeAt(0)===0xfeff,false)
 assert.ok(r.text.endsWith('\r\n'))
 assert.ok(!r.text.replaceAll('\r\n','').match(/[\r\n]/))
 const lines=r.text.trimEnd().split('\r\n')
 assert.equal(lines[1],'0 Name: '+r.filename)
 assert.notEqual(lines.at(-1),'0 STEP')
 let s=0,n=0,p=0
 const got=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(const line of lines){
   if(line==='0 STEP'){
     assert.equal(n,expected.steps[s].length)
     s++;n=0;continue
   }
   if(line.startsWith('0 '))continue
   const fields=line.split(' ')
   assert.equal(fields.length,15)
   assert.equal(fields[0],'1')
   const sourceIndex=expected.steps[s][n++],input=doc.parts[sourceIndex]
   assert.equal(fields[14],input.id+'.dat')
   assert.equal(Number(fields[1]),L.colour(input.color).ldraw_code)
   assert.ok(fields.slice(1,14).every(x=>/^-?\d+$/.test(x)))
   const pos=fields.slice(2,5).map(Number),matrix=fields.slice(5,14).map(Number)
   const [min,max]=verifyPose(input,pos,matrix)
   for(let j=0;j<3;j++){got[j]=Math.min(got[j],min[j]);hi[j]=Math.max(hi[j],max[j])}
   assert.equal(r.report.placements[p].index,sourceIndex)
   p++
 }
 assert.equal(p,doc.parts.length)
 assert.equal(s+1,expected.steps.length)
 assert.equal(n,expected.steps.at(-1).length)
 assert.deepEqual(r.report.bounds.min,got)
 assert.deepEqual(r.report.bounds.max,hi)
 return r
}
let pairs=0
for(const id of Object.keys(LIB.cross))for(const color of B.swatches){
 if(!B.ids(id,color).length)continue
 pairs++
 for(const r of [0,1]){
   const t=B.types[id]
   const p={id,color,x:0,y:id==='91405'?0:1,z:16-(r?t.l:t.w),r}
   check({name:'测试',parts:id==='91405'?[p]:[...Shops.blank(),p]})
 }
}
assert.equal(pairs,787)
const samples=[]
function walk(folder){
 for(const file of fs.readdirSync(path.join(root,folder),{withFileTypes:true})){
   const p=path.join(folder,file.name)
   if(file.isDirectory())walk(p)
   else if(p.endsWith('.json')){
     const doc=JSON.parse(read(p))
     if(doc.format==='brick-world/v1'){check(doc);samples.push(p)}
   }
 }
}
walk('samples')
assert.ok(samples.length>=13)
for(const lot of Shops.list)check(lot)
for(let i=-5;i<6;i++)check(B.pack(i,-i,B.generate(i,-i)))
const data=JSON.parse(read('samples/第一条街/晨光咖啡.json'))
assert.equal(check(data).text,read('docs/brick-15b3c852.ldr'))
const asymmetric={name:'a\n0 FILE sneaky.ldr\u20280 STEP',parts:[...Shops.blank(),{id:'3023b',x:0,y:1,z:14,color:4,r:1}]}
const out=check(asymmetric)
assert.match(out.text,/1 4 -150 -16 -140 0 0 1 0 1 0 -1 0 0 3023b\.dat/)
assert.doesNotMatch(out.text,/\r\n0 FILE sneaky/)
function blocked(mut,code){
 const x=clone(data)
 mut(x)
 const y=L.convert(x)
 assert.equal(y.ok,false);assert.equal(y.text,'');assert.equal(y.filename,'')
 assert.equal(y.issues[0].code,code,y.issues[0].message)
}
blocked(x=>x.format='wrong','FORMAT')
blocked(x=>x.parts[1].id='../3001','PART')
blocked(x=>x.parts[1].id='3023','PART')
blocked(x=>x.parts[1].id='3811','UNMAPPED')
blocked(x=>x.parts[1].color=16,'COLOUR')
blocked(x=>x.parts[1].color=24,'COLOUR')
blocked(x=>x.parts[1].element_id='0','ELEMENT')
blocked(x=>x.parts[1].r=2,'POSE')
blocked(x=>x.parts[1].y=.5,'POSE')
blocked(x=>x.parts[1].z=100,'LAYOUT')
blocked(x=>x.bom[0].qty++,'BOM')
blocked(x=>x.bom[0].element_id='111','ELEMENT')
blocked(x=>x.bom[0].design_id='111','DESIGN')
blocked(x=>x.bom[0].rb_part='111','RB_PART')
blocked(x=>delete x.bom,'BOM')
blocked(x=>delete x.revision,'REVISION')
blocked(x=>x.steps[0]=x.steps[1],'STEPS')
assert.equal(create(B,{...LIB,meta:{}}).convert(data).issues[0].code,'LIBRARY')
const ctx=vm.createContext({window:{B,LIB}})
vm.runInContext(read('web/street-ldraw.js'),ctx)
const browser=ctx.window.StreetLDraw.convert(data)
assert.equal(browser.text,check(data).text)
const run=(args,extra={})=>execFileSync(process.execPath,['scripts/export_ldraw.cjs',...args],{encoding:'utf8',cwd:root,...extra})
assert.equal(run(['samples/第一条街/晨光咖啡.json']),browser.text)
assert.equal(JSON.parse(run(['--report','samples/第一条街/晨光咖啡.json'])).ok,true)
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brick-ldraw-'))
try{
 const args=['--dir',dir,'samples/第一条街/晨光咖啡.json']
 const filename=run(args).trim()
 assert.equal(fs.readFileSync(filename,'utf8'),browser.text)
 assert.throws(()=>run(args,{stdio:'pipe'}))
}finally{fs.rmSync(dir,{recursive:true,force:true})}
console.log('通过 LDraw 测试。133 个几何编号、38 种街区件、22 色、'+pairs+' 个有效配对各两个朝向、'+samples.length+' 份样例，以及编号、材料清单、步骤与坐标错误拦截。'+(config?'已读取本地 LDConfig.ldr 复核。':'无本地归档，使用已记录的配色表。'))
