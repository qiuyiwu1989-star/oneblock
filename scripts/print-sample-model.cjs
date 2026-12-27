'use strict'
// Freeze one actual lantern from the street. No copied or substituted geometry.
const assert=require('node:assert/strict')
global.window=global
for(const name of ['library','model','street-brickwork','street-fair-core','street-review','print'])require('../web/'+name+'.js')
const {B,LIB,StreetFair:F}=global
const design={index:0,theme:0,bits:F.motifs[0].bits}
const work=F.kit(design)
const doc={...B.pack(0,0,work.parts),module_id:'coastal_fair_heart_01',name:work.name,source:work.source}
const clinic=require('../web/street-clinic-core.js').create(B).analyze(doc).report
const ldraw=require('../web/street-ldraw.js').create(B,LIB).convert(doc)
const {parts,steps,bom,revision}=doc
const script=[
 ['摆正起始板','沙绿色的 16×16 薄板平放，凸点朝上。先选定左后角 A1，接下来都保持这一朝向。'],
 ['铺水面和临海步道','最靠近你的两行是浅蓝灰步道，紧挨着一排白边。天蓝色水面在另一头。'],
 ['围出灯座和花圃','保持上一步的高度。两块深蓝灰 6×6 薄板并排放，中缝在 H 列和 I 列之间。'],
 ['让上层薄板跨缝','浅蓝灰 6×6 板从 H6 起，横跨上一层中缝。左右后方各立一块深绿方砖。'],
 ['叠起深红灯座','两块长砖并排拼出 8×4 的面。四颗小薄板落在前侧的两座花圃上。'],
 ['给后排绿植加叶','左右各放一块绿色 2×2 薄板，位置在两棵深绿方砖的正上方。'],
 ['围第一道金边','亮橙黄大薄板压住深红灯座。后方两块青柠绿薄板与绿叶上下对齐。'],
 ['搭出花灯底沿','左右绿植各点上白色和红棕色小件。中间拼成横向 10 格、纵向 4 格的灯底。'],
 ['从心尖开始','把黄色 1×2 砖放在 H10。两边各接一块红砖，背面和两端用长砖围住。'],
 ['让黄心宽到四格','正面黄色横跨 G 到 J 列。后排和两侧改用不同长度的砖，让竖缝错开。'],
 ['再向两边各伸一格','黄色 1×6 砖从 F10 开始。左右各留一格，分别补上红色方砖。'],
 ['铺第一行满宽黄砖','黄色长砖从 E10 一直排到 L10。背面红砖的接缝落在 I 列和 J 列之间。'],
 ['叠第二行满宽黄砖','正面仍是整排黄色。两块深红长砖纵向摆放，扣住上一层的边角。'],
 ['分开心形的两瓣','正面从左到右依次为红 1 格、黄 2 格、红 2 格、黄 2 格、红 1 格。'],
 ['用一行红砖收口','正面最后一行全部为红色。先核对完整图案，确认后再封上灯盖。'],
 ['盖上第一层红棕板','两块薄板从 D7 和 J7 放下。板下中间留空，沿有凸点的四边轻压。'],
 ['让金边盖过上一道缝','亮橙黄的长板改从 H7 开始。左侧补一块 4×4 方板，两层接缝要错开。'],
 ['向四周伸出一格','两块深红板对齐后共占 12×6 格。外边缘下方留空，按压靠近中心的位置。'],
 ['把屋檐向里收','回到 D7 至 M10 范围。先放左边的长板，再在右侧放方板。'],
 ['收成八格宽的顶盖','深红 4×8 薄板长边横放。左右各比上一层少一格，前后边线保持不动。'],
 ['摆正顶部金饰','亮橙黄 2×4 薄板从 G8 开始放，四角都在深红板上。'],
 ['立起灯钮','红棕色 2×2 砖放在 H8，左右各露出一排金色凸点。'],
 ['最后盖上光面板','将亮橙黄 2×2 光面板扣在灯钮上。摸一摸顶面，这一件不带凸点。']
]
const groups=[{id:'A',name:'海边灯座',start:1,end:8},{id:'B',name:'心愿灯身',start:9,end:15},{id:'C',name:'金边灯盖',start:16,end:23}]
const pad=n=>String(n).padStart(2,'0')
const at=p=>String.fromCharCode(65+p.x)+(p.z+1)
const plans=Array.from(global.manualHTML(doc).matchAll(/<div class="plan">(<svg[\s\S]*?<\/svg>)/g),m=>m[1])
const partMap=new Map(),seen=new Set()
let total=0
const cards=steps.map((indices,i)=>{
  const n=i+1,group=groups.find(g=>g.start<=n&&n<=g.end)
  const pieces=indices.map(index=>{
    const p=parts[index],type=B.types[p.id],element_id=B.ids(p.id,p.color)[0]
    if(!partMap.has(element_id)){
      const entry=bom.find(r=>r.element_id===element_id)
      partMap.set(element_id,{...entry,code:'P'+pad(partMap.size+1),family:B.names[type.family],type,first:n,
        cname:B.colors[p.color],hex:LIB.e.colors[p.color].hex,proof:LIB.evidence[element_id]||'',use:[0,0,0]})
    }
    const sku=partMap.get(element_id)
    sku.use[groups.indexOf(group)]++
    const info=clinic.rows[index]
    assert.equal(info.step,n)
    assert(!seen.has(index));seen.add(index)
    return {index,p,sku,w:info.w,d:info.d,pins:info.pins.length,area:info.area,at:at(p)}
  })
  total+=pieces.length
  const [title,tip]=script[i]
  return {n,title,tip,total,pieces,y:pieces[0].p.y,plan:plans[i],group}
})
const inventory=[...partMap.values()]
for(const g of groups)g.count=cards.filter(c=>c.group===g).reduce((n,c)=>n+c.pieces.length,0)
// Reconstruct with an independent height map from the printed coordinates,
// dimensions, SKU and orientation. No access to original x/z inside this loop.
function verify(){
  assert.equal(revision,'7a0637c7','Street model changed, review the printed tips before regenerating.')
  assert.deepEqual([parts.length,bom.length,inventory.length,steps.length,script.length,plans.length,seen.size],[99,40,40,23,23,23,99])
  assert.deepEqual(groups.map(g=>g.count),[46,41,12])
  assert.equal(clinic.findings.length,0)
  assert.equal(clinic.summary.crossed,30)
  assert.equal(clinic.summary.height,39)
  assert(ldraw.ok)
  assert.equal(ldraw.text.split(/\r?\n/).filter(s=>s.startsWith('1 ')).length,99)
  for(const v of inventory){
    assert.equal(v.qty,v.use.reduce((n,m)=>n+m,0))
    assert.equal(v.element_id,B.ids(v.id,v.color)[0])
  }
  const front=Array.from({length:7},()=>[]),last=[],built=[],replay=[]
  for(const c of cards){
    assert(c.plan.includes('第 '+c.n+' 步俯视图'))
    const numbers=Array.from(c.plan.matchAll(/font-weight="650">([0-9]+)<\/text>/g),m=>Number(m[1]))
    assert.deepEqual(numbers.slice(-c.pieces.length),c.pieces.map((_,i)=>i+1))
    for(const r of c.pieces){
      const {sku,w,d,index}=r,x=r.at.charCodeAt(0)-65,z=Number(r.at.slice(1))-1,y=c.y
      const {id,color,type}=sku
      const rot=Number(type.w!==type.l&&type.l===d)
      assert.deepEqual(B.footprint({id,r:rot}),[w,d])
      let contacts=0
      for(let v=z;v<z+d;v++)for(let u=x;u<x+w;u++){
        assert(u>=0&&u<16&&v>=0&&v<16)
        const k=v*16+u,b=last[k]
        if(b){
          assert(b.height<=y,'collision')
          if(b.height===y&&b.studs)contacts++
        }
        last[k]={height:y+type.plates,studs:type.family!=='Tile'}
        if(c.group.id==='B'&&v===9&&u>=4&&u<12)front[15-c.n][u-4]=color===14?'1':'0'
      }
      assert.equal(r.pins,contacts)
      assert(index===0||contacts>0)
      const p={id,color,x,y,z,r:rot}
      replay[index]=p;built.push(p)
    }
    B.check(built)
  }
  assert.equal(front.map(r=>r.join('')).join(''),design.bits)
  assert.equal(B.revision(replay),revision)
}
function csv(rows){
  return '\uFEFF'+rows.map(row=>row.map(v=>String(v).match(/[",\r\n]/)?'"'+String(v).replaceAll('"','""')+'"':v).join(',')).join('\r\n')+'\r\n'
}
function totals(){
  return csv([['element_id','qty','code','LDraw','design_id','color_code','颜色','类型','短边','长边','A灯座','B灯身','C灯盖','首用步骤','官方抽核页'],
   ...inventory.map(v=>[v.element_id,v.qty,v.code,v.id,v.design_id,v.color,v.cname,v.family,v.type.w,v.type.l,...v.use,v.first,v.proof])])
}
function positions(){
  return csv([['段','步骤','步内序号','件序','code','element_id','颜色','类型','LDraw','起点','横','纵','底高_板','扣点','占格'],
   ...cards.flatMap(c=>c.pieces.map((r,i)=>[c.group.id,c.n,i+1,r.index+1,r.sku.code,r.sku.element_id,r.sku.cname,r.sku.family,r.sku.id,r.at,r.w,r.d,c.y,r.pins,r.area]))])
}
module.exports={doc,clinic,ldraw,groups,inventory,cards,design,totals,positions,verify,pad,wish:F.makers[0].wish}
