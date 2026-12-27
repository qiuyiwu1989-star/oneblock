'use strict'
const test=require('node:test'),a=require('node:assert/strict')
require('./street-kits.cjs')
for(const v of ['brickwork','builds','story-core','facade-core','facade-plan','facade-bricks','series-core','facade-neighbors'])require('../web/street-'+v+'.js')
const P=require('../web/street-facade-plan.js'),F=require('../web/street-facade-core.js'),D=StreetFacadeBricks
const album=require('../web/street-album-core.js'),S=StreetSeries
global.FacadePlan=P
const photo={...D.initial,columns:[2,3,3],trim:288,top:72,wall:19,sign:'bakery',windows:['rect','rect','rect']}
test('角点映射支持透视校正，拒绝过小和交叉的取景框',()=>{
 const box=[[.16,.12],[.79,.04],[.96,.94],[.05,.74]],transform=F.frame(box)
 for(const [i,[x,y]] of F.corners(0,0,1,1).entries()){
  const [a1,b1]=transform(x,y)
  a(Math.hypot(a1-box[i][0],b1-box[i][1])<1e-8)
 }
 a.throws(()=>F.frame([box[0],box[3],box[1],box[2]]));a.throws(()=>F.frame(F.corners(.1,.1,.12,.12)))
 a.throws(()=>F.read({width:80,height:60,data:[]},box))
})
test('模拟原始光栅能推测 1–3 层和 2–4 列楼上窗，区分门位；低反差时要求复核',()=>{
 const n=240,data=new Uint8ClampedArray(n*n*4),q=F.corners(0,0,1,1)
 const rect=(x,y,w,h,c)=>{for(let i=y;i<y+h;i++)for(let j=x;j<x+w;j++)data.set([...c,255],4*(i*n+j))}
 const read=()=>F.read({width:n,height:n,data},q)
 rect(0,0,n,n,[201,201,201]);a(read().uncertain)
 for(let h=1;h<=3;h++)for(let num=2;num<=4;num++)for(let d=0;d<3;d++){
  const full=204/h
  rect(0,0,n,n,[225,193,139]);rect(0,0,n,20,[91,113,127])
  for(let i=0;i<h;i++){
   const span=n/(i?num:3)
   for(let j=0;j<(i?num:3);j++){
    rect(Math.round((j+.21)*span),Math.round(n-full*(i+.83)),Math.floor(span*.59),Math.floor(full*.59),[20,30,34])
   }
  }
  rect(28+80*d,n-33,34,33,[25,31,37])
  const r=read()
  a.equal(r.raw.door,['left','center','right'][d])
  a.equal(r.raw.floors,h)
  if(h>1)a.equal(r.raw.columns[1],num)
 }
})
test('模型只提议指定更改，明确的要求和分组锁优先，额外命令不进入设计',()=>{
 a.deepEqual([...F.colors].sort(),D.colors.slice().sort())
 a.deepEqual(Object.keys(P.aliases).map(Number).sort(),D.colors.slice().sort())
 const hint={...D.initial,floors:1,roof:'flat',top:72,trim:4,wall:15,awning:15,sign:'cafe',scene:'mail',door:'left',order:{payment:true}}
 const next=P.merge(photo,'蓝色屋顶，改成书店，门换到右边，窗边放长椅',[0],hint)
 a.deepEqual(next,{...photo,top:1,sign:'books',scene:'bench'})
 const update=P.merge(photo,'一楼左开门，二楼开三扇方窗，三楼开四扇拱窗，屋顶黑色，雨篷红白相间')
 a.deepEqual(update,{...photo,floors:3,columns:[2,3,4],windows:['rect','rect','arch'],door:'left',top:0,awning:4})
 for(let k=0;k<16;k++){
  const lock=[0,1,2,3].filter(i=>k>>i&1)
  const x=P.merge(photo,'重新设计，橙色屋顶，三层，蓝窗框，花店',lock,hint)
  for(const i of lock)for(const key of P.groups[i])a.deepEqual(x[key],photo[key])
  a(!Object.hasOwn(x,'order'));B.check(D.build(x).parts)
 }
 a.throws(()=>P.validate({...photo,trim:492}));a.throws(()=>P.validate({...photo,columns:new Array(3)}))
})
test('变更清单按款色守恒，六种相片故事街的中央作品都保留原图纸，明信片不含源文件',()=>{
 const first=D.build(photo),next=D.build(P.merge(photo,'深绿屋顶，做成书店，放张长椅'))
 const diff=P.compare(B,first.parts,next.parts)
 a.equal(diff.extra+diff.used,next.parts.length);a.equal(diff.spare+diff.used,first.parts.length)
 a.equal(diff.extra,diff.lines.reduce((s,row)=>s+row[2],0))
 first.photo='private.jpg';first.name='海盐糕点房'
 for(let i=0;i<6;i++){
  const v=FacadeStreet.trio(S.decorate(first),i),encoded=album.encode(B,S.world(v)),s=album.decode(B,encoded)
  a.equal(v.works[1].revision,B.revision(s.lots[0].parts))
  a.deepEqual(first.parts,s.lots[0].parts)
  a(!JSON.stringify(encoded).includes('private.jpg'))
 }
})
