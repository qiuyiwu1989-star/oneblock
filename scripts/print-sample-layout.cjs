'use strict'
// Self-contained A4 pages. Coordinates and part lists come from the same
// frozen step arrays as the game and picking list.
const css=`
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
:root{--ink:#143447;--muted:#435e6c;--fine:#d1dfe1;--blue:#1c667b;--teal:#007665;--warm:#bf432d;--ice:#eef6f6;--sun:#f5b23a}
body{margin:0;color:var(--ink);background:#e5e8e7;font:10pt/1.5 "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",Arial,sans-serif;font-variant-numeric:tabular-nums}
main{padding:10mm 12mm 11mm;position:relative;height:296mm;width:210mm;background:white;margin:0 auto 4mm;break-after:page;break-inside:avoid}
main:last-child{break-after:auto}
@media print{body{background:white}main{margin:0}}
p,h1,h2,h3{margin:0}
b,strong,h1,h2,h3,th{font-weight:670}
header,footer,.titleRow,.name,.count,.brand,.hotline,.facts,.intro,.legend,.labeltop,.stepTitle,.chipLine,.tip{display:flex;align-items:center}
header{height:11mm;gap:3mm;border-bottom:.45mm solid var(--ink);padding-bottom:2.5mm;font-weight:600;font-size:9.2pt}
header em{font-style:normal;color:var(--muted);margin-left:auto}
header .brand{gap:2mm;font-size:12pt;font-weight:700}
.brand svg{height:7mm;width:7mm}
header .ch{color:var(--blue);border-left:.28mm solid #aec7cb;padding-left:3mm}
footer{position:absolute;bottom:8mm;left:12mm;right:12mm;border-top:.24mm solid var(--fine);padding-top:2mm;font-size:8.5pt;color:var(--muted);justify-content:space-between}
footer b{color:var(--ink)}
.hero{background:linear-gradient(170deg,#fffcf6,#fff6e3 73%,#fff 73%)}
.coverTitle{margin-top:7mm;text-align:center}
.coverTitle .series{font-size:11pt;letter-spacing:1.8pt;color:var(--warm);font-weight:650}
h1{font-size:31pt;letter-spacing:1pt;margin:1.2mm 0;line-height:1.3;color:#162f43}
.coverTitle p{color:var(--muted);font-size:11pt}
.heroArt{margin:6mm 0 8mm;height:150mm;display:grid;place-items:center;position:relative}
.heroArt:before{content:"";position:absolute;inset:0;margin:auto;width:145mm;height:145mm;border-radius:50%;background:radial-gradient(ellipse at top,#ffe3a7,#ffeeca 55%,#ffedc0)}
.heroArt img{position:relative;width:160mm;height:150mm;object-fit:contain}
.heroArt .specks{position:absolute;inset:0;width:100%;height:100%}
.facts{gap:4mm;border-top:.45mm solid var(--ink);padding-top:4mm}
.facts>div{flex:1;display:grid;gap:.6mm;padding-left:3mm;border-left:1mm solid var(--warm)}
.facts small{font-size:9.4pt;color:var(--muted)}
.facts b{font-size:18pt;line-height:1.2}
.quote{margin-top:6mm;padding:4.4mm 5mm;background:#f0f6f5;border-radius:2.2mm;font-size:11.5pt;display:grid;grid-template-columns:25mm 1fr;gap:5mm}
.quote b{color:var(--teal)}
.caption{color:var(--muted);font-size:9pt;line-height:1.5}
.titleRow{margin-top:6mm;gap:4mm;justify-content:space-between}
.titleRow b{color:var(--warm);white-space:nowrap;font-size:10pt}
h2{font-size:20pt;line-height:1.26;letter-spacing:.3pt}
h3{font-size:12pt}
.titleRow+p{margin-top:2.2mm;color:var(--muted)}
.milestones{display:grid;grid-template-columns:repeat(3,1fr);gap:3.5mm;margin:5mm 0}
.milestone{background:var(--ice);border-radius:2.7mm;padding:3.4mm}
.milestone img{width:100%;height:37mm;object-fit:contain}
.milestone small{display:block;font-size:8.8pt;color:var(--muted);margin-top:.5mm}
.sec{display:flex;gap:2mm;align-items:center}
.token{background:var(--ink);display:inline-grid;place-items:center;color:white;min-width:7mm;height:7mm;border-radius:1.6mm;font-size:10pt;font-weight:700}
.A{--sign:#176876}.B{--sign:#ba432c}.C{--sign:#856017}
.token:is(.A,.B,.C){background:var(--sign)}
.how{display:grid;grid-template-columns:87mm 1fr;gap:6mm;padding:4mm 0 3mm;border-top:.35mm solid var(--fine)}
.how .map svg{display:block;width:84mm;height:84mm}
.how h3{margin-bottom:2mm}
.how p{margin-bottom:2.8mm;line-height:1.55;font-size:10pt}
.how p b,.stageView b{color:var(--teal)}
.species{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:3mm 0;gap:3mm;border-top:.35mm solid var(--fine)}
.species div{display:grid;grid-template-columns:19mm 1fr;gap:1mm 3mm;align-items:center}
.species svg{grid-row:1/3;height:16mm;width:19mm}
.species span{font-size:8.8pt;color:var(--muted)}
.tip{margin-top:4mm;background:#fff4dd;padding:3.2mm 4mm;border-radius:1.8mm;gap:3mm;font-size:9.2pt;color:#714b11}
.tip b{white-space:nowrap;color:#6b4812}
table{border-collapse:collapse;width:100%;text-align:left;white-space:nowrap}
td,th{padding:.45mm 1mm;line-height:1.16;vertical-align:middle}
tr:nth-child(even) td{background:#f2f6f6}
th{background:var(--ink);color:white;height:7.3mm}
.invTable{margin-top:4.5mm;font-size:9.4pt}
.invTable td{height:9.6mm}
.invTable td:nth-child(2),.invTable td:nth-child(10){font-weight:680;color:var(--teal)}
.invTable :is(td,th):nth-child(n+7){text-align:center}
.invTable td:first-child{width:8mm}
.invTable td:nth-child(3){width:19mm}
.invTable svg{width:16.5mm;height:8mm;display:block}
.invTable .key{font-size:8.4pt}
.mark{width:3.8mm;height:3.8mm;border:.27mm solid #718a90;border-radius:.65mm;display:inline-block;vertical-align:middle}
.swatch{width:3mm;height:3mm;display:inline-block;vertical-align:-.35mm;border:.26mm solid #17334148;border-radius:.65mm;margin-right:1mm}
.chipLine{justify-content:space-between;color:var(--muted);margin-top:3.2mm;font-size:9pt}
.chipLine b{color:var(--ink)}
article.step{padding-top:4mm;height:126mm}
article+article{border-top:.34mm solid #aac2c8;margin-top:2.4mm}
.stepTitle{height:10.5mm;gap:2.2mm;white-space:nowrap}
.stepTitle strong{min-width:12mm;background:var(--sign);color:white;font-size:15pt;line-height:9.8mm;text-align:center;border-radius:2mm}
.stepTitle h3{font-size:13.2pt}
.stepTitle span,.stepTitle em{font-size:8.7pt;color:var(--muted);font-style:normal}
.stepTitle span{margin-left:auto}
.stepTitle b{color:var(--sign);font-size:10pt}
.stepBody{display:grid;grid-template-columns:93mm 89mm;gap:4mm;margin-top:2.9mm}
.plan>svg{display:block;width:93mm;height:92.6mm;font-family:Arial,sans-serif}
.plan .legend{font-size:8.1pt;color:var(--muted);justify-content:center;gap:3.5mm;margin-top:2mm}
.plan .legend b{color:var(--ink)}
.detail{display:flex;flex-direction:column;gap:2.3mm;height:101mm}
.detail table{font-size:8.45pt}
.detail td{height:6mm}
.detail td:first-child,.detail td:nth-child(4){font-weight:bold;color:var(--sign)}
.detail td:nth-child(2){font-size:8pt}
.detail :is(th,td):nth-child(n+4){text-align:center}
.detail td,.detail th{padding-inline:.65mm}
.detail th{height:6mm;background:#e8f1f2;color:var(--ink)}
.detail .swatch{margin-right:.65mm;width:2.5mm;height:2.5mm}
.stepTip{padding:2mm 2.4mm;border-radius:1.7mm;background:#f1f6f5;color:#284e59;font-size:9pt;line-height:1.45}
.stageView{flex:1;min-height:0;display:flex;align-items:center;justify-content:space-between;gap:2mm}
.stageView img{width:67mm;height:100%;display:block;object-fit:contain}
.stageView b{font-size:8.6pt;display:block;color:var(--sign)}
.stageView small{font-size:8.3pt;color:var(--muted)}
.matrix{width:68mm;display:grid;grid-template-columns:repeat(8,1fr);gap:.45mm;align-self:center}
.matrix i{display:block;height:8mm;border-radius:.8mm}
.verify{padding:6mm 1mm 0}
.verify>div:not(.titleRow){display:grid;grid-template-columns:75mm 1fr;gap:5mm;align-items:center;margin-top:3mm}
.verify p{margin:3mm 0;line-height:1.55}
.verify .caption{margin-top:5mm}
.verify aside{display:flex;gap:7mm;padding:3.4mm 0;border-block:.25mm solid var(--fine);margin-top:4mm;color:var(--blue)}
.verify aside .mark{margin-right:2mm;vertical-align:-.45mm}
.labels{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2mm 2.6mm;margin-top:4mm}
.label{padding:2.4mm 3mm;height:25.8mm;border:.3mm dashed #829ca2}
.labeltop{justify-content:space-between;gap:2mm}
.labeltop strong{color:var(--sign);font-size:14pt}
.labeltop b{font-size:11pt}
.label .caption{display:block;font-size:8.2pt;margin:.6mm 0}
.lfoot{display:flex;gap:1.5mm;justify-content:space-between;font-size:8.25pt;color:var(--muted)}
.lfoot .mark{width:3mm;height:3mm;vertical-align:-.4mm;margin-right:.6mm}
`
const pad=n=>String(n).padStart(2,'0')
const chip=c=>'<i class="swatch" style="background:'+c+'"></i>'
const mark='<i class="mark"></i>'
const brand='<span class="brand"><svg viewBox="0 0 36 36"><rect x="1" y="1" width="34" height="34" rx="8" fill="#143447"/>'+[11,25].map(x=>[11,25].map(y=>'<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="'+(x===25&&y===11?'#ffbb39':'#fff')+'"/>').join('')).join('')+'</svg>积木工厂</span>'
function icon(s){
  const {l,w,plates,family}=s.type,h=plates*.4
  const point=(x,z,y)=>[x-.46*z,.23*x+.63*z-y]
  const surface=(a,c)=>'<polygon fill="'+c+'" stroke="#132f4833" stroke-width=".024" points="'+a.join(' ')+'"/>'
  const c=s.hex
  const dark=f=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('')
  let art=surface([point(0,w,0),point(l,w,0),point(l,w,h),point(0,w,h)],dark(.86))+
    surface([point(l,w,0),point(l,0,0),point(l,0,h),point(l,w,h)],dark(.66))+
    surface([point(0,0,h),point(l,0,h),point(l,w,h),point(0,w,h)],c)
  if(family!=='Tile')for(let z=.5;z<w;z++)for(let x=.5;x<l;x++){
    const [a,b]=point(x,z,h)
    art+='<ellipse cx="'+a+'" cy="'+b+'" rx=".315" ry=".16" fill="'+dark(.62)+'"/><ellipse cx="'+a+'" cy="'+(b-.11)+'" rx=".315" ry=".16" fill="'+c+'" stroke="#1a2d3b60" stroke-width=".046"/>'
  }
  return '<svg viewBox="'+[-.46*w-.15,-h-.35,l+.46*w+.3,.23*l+.63*w+h+.55].join(' ')+'">'+art+'</svg>'
}
function layout(m,images){
 const {cards,groups,inventory,doc,design}=m
 const rev=doc.revision
 const image=(id,alt='')=>'<img alt="'+alt+'" src="'+images[id]+'">'
 const panel=(title,body,cls='')=>({title,body,cls})
 function build(pages,name){
   return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>'+doc.name+' · '+name+'</title><style>'+css+'</style></head><body>'+
    pages.map((p,i)=>'<main class="'+p.cls+'"><header>'+brand+'<span class="ch">'+p.title+'</span><em>'+(p.cls==='hero'?'街区作品　/　试拼版':doc.name)+'</em></header>'+
      p.body+'<footer><span>沿海灯会　/　心愿　　 版本 '+rev+'</span><b>'+pad(i+1)+'　/　'+pad(pages.length)+'</b></footer></main>').join('')+'</body></html>'
 }
 const stars='<svg class="specks" viewBox="0 0 186 134">'+[[26,33,3],[18,39,1],[161,50,2.5],[150,20,1.5],[30,85,1.4],[164,93,1.4]].map(([x,y,r])=>'<path fill="#e38436" d="M'+x+' '+(y-r)+'l'+r*.29+' '+r*.71+' '+r*.71+' '+r*.29+' '+(-r*.71)+' '+r*.29+' '+(-r*.29)+' '+r*.71+' '+(-r*.29)+' '+(-r*.71)+' '+(-r*.71)+' '+(-r*.29)+' '+r*.71+' '+(-r*.29)+'Z"/>').join('')+'</svg>'
 const facts=[['零件总数','99 件'],['配色件','40 种'],['拼搭步骤','23 步'],['拼搭范围','16 × 16 格']]
 const cover=panel('拼搭说明书','<section class="coverTitle"><div class="series">沿海灯会　01　/　心愿</div><h1>'+doc.name+'</h1><p>从一块沙绿薄板出发，在海边搭起一盏心形花灯。</p></section>'+
   '<section class="heroArt">'+stars+image('hero','完成图')+'</section><div class="facts">'+facts.map(([title,value])=>'<div><small>'+title+'</small><b>'+value+'</b></div>').join('')+'</div>'+
   '<section class="quote"><b>桃桃的心愿</b><p>'+m.wish+'</p></section>','hero')
 const index=panel('入门　/　先看图纸','<div class="titleRow"><h2>三段拼完一盏灯</h2><b>第 05 页开始拼搭</b></div><p>先对照第 03、04 页清点零件，再按 A、B、C 三段摆放。每一步的序号都从 1 重新开始。</p>'+
  '<section class="milestones">'+groups.map(g=>'<div class="milestone"><div class="sec"><b class="token '+g.id+'">'+g.id+'</b><h3>'+g.name+'</h3></div>'+image(g.end)+'<small>第 '+pad(g.start)+'–'+pad(g.end)+' 步　·　'+g.count+' 件</small></div>').join('')+'</section>'+
  '<section class="how"><div class="map">'+cards[8].plan+'<p class="caption">第 09 步示例　·　图下方朝向自己</p></div>'+
  '<div><h3>从白圈开始数格</h3><p>左后角为 A1。字母从左向右，数字从后向前。坐标不随搭建进度改变。</p>'+
  '<p><b>例如第 09 步的第 5 件</b><br>在 H10 放一块黄色 1×2 砖，横放占 H10、I10 两格。这就是心尖。</p>'+
  '<p><b>核对高度</b><br>薄板和光面板高 1 板，砖块高 3 板。图示高度从桌面量到本步零件底面，每板按 3.2 mm 计算。</p>'+
  '<p><b>看扣点和斜纹</b><br>扣点列写成可扣格数 / 占格数。斜纹下方没有凸点，拼接时按有支点的位置。</p></div></section>'+
  '<section class="species">'+[[11,'砖块','高 3 板，有凸点'],[6,'薄板','高 1 板，有凸点'],[39,'光面板','高 1 板，顶面平']].map(([i,title,note])=>'<div>'+icon(inventory[i])+'<b>'+title+'</b><span>'+note+'</span></div>').join('')+'</section>'+
  '<div class="tip"><b>试拼前</b><span>图纸已按数字模型核对，尚未实物试拼。花灯是积木摆件，不含发光元件。图中零件按版面缩放，不能用作实物量规。</span></div>')
 const bompages=[0,20].map(start=>{
   const entries=inventory.slice(start,start+20)
   return panel('备料　/　零件清单','<div class="titleRow"><h2>零件清单</h2><b>'+entries[0].code+' 至 '+entries.at(-1).code+'　/　共 40 种</b></div>'+
     '<p>按首次出现排序。P 号用于本册查找。A、B、C 列为各段用量，合计已包含三段，勿重复备料。</p>'+
     '<table class="invTable"><thead><tr><th>齐</th><th>本册</th><th>示意</th><th>颜色与规格</th><th>LDraw</th><th>候选元素号</th><th>A</th><th>B</th><th>C</th><th>合计</th></tr></thead><tbody>'+
     entries.map(v=>'<tr><td>'+mark+'</td><td class="key">'+v.code+'</td><td>'+icon(v)+'</td><td>'+chip(v.hex)+v.cname+' '+v.family+' '+v.type.w+'×'+v.type.l+'</td><td>'+v.id+'</td><td>'+v.element_id+'</td>'+
       v.use.map(n=>'<td>'+(n||'–')+'</td>').join('')+'<td>'+v.qty+'</td></tr>').join('')+'</tbody></table>'+
     '<div class="chipLine"><span>本页 <b>'+entries.reduce((n,v)=>n+v.qty,0)+' 件</b></span><span>A 灯座 46 件　/　B 灯身 41 件　/　C 灯盖 12 件</span><b>全套 99 件</b></div>'+
     '<div class="tip"><b>核对实物</b><span>同一款式有多个候选编号时，本表列出当前首选。采购前请复核颜色、模具细节与可用量。示意图不按同一比例绘制。</span></div>')
 })
 function step(c){
   const count=c.pieces.length,k=c.n
   const rows=c.pieces.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+r.sku.code+'</td><td>'+chip(r.sku.hex)+r.sku.cname+' '+r.sku.family+'</td><td>'+r.at+'</td><td>'+r.w+'×'+r.d+'</td><td>'+(c.y?r.pins+'/'+r.area:'桌面')+'</td></tr>').join('')
   const pic=count>8?'':'<div class="stageView">'+image(k,'本步完成后')+'<div><b>完成后</b><small>共 '+c.total+' 件</small></div></div>'
   return '<article class="step '+c.group.id+'"><div class="stepTitle"><strong>'+pad(k)+'</strong><h3>'+c.title+'</h3><span>底高 '+c.y+' 板　'+(c.y*3.2).toFixed(1)+' mm</span><b>＋'+count+' 件</b><em>累计 '+c.total+'</em></div>'+
    '<div class="stepBody"><div class="plan">'+c.plan+'<div class="legend"><b>正面朝自己</b><span>'+chip('#d9ecff')+'可扣</span><span>'+chip('#eef2f6')+'低处或光面</span><span>'+chip('#93a6ba')+'高处</span></div></div>'+
    '<div class="detail"><table><thead><tr><th>序</th><th>本册</th><th>颜色与件型</th><th>起点</th><th>横×纵</th><th>扣点</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<div class="stepTip">'+c.tip+'</div>'+pic+'</div></div></article>'
 }
 const matrix='<div class="matrix">'+design.bits.split('').map((bit,i)=>{
   const p=cards[14-Math.floor(i/8)].pieces.find(v=>v.p.z===9&&v.p.x<=4+i%8&&v.p.x+v.w>4+i%8)
   return '<i style="background:'+p.sku.hex+'"></i>'
 }).join('')+'</div>'
 const check='<article class="verify"><div class="titleRow"><h2>检查灯身正面</h2><b>第 15 步完成　/　累计 87 件</b></div><div>'+matrix+
   '<div><h3>八列，七行，一个心愿</h3><p>从白色步道这一侧看，正面 E 到 L 列组成左图。上方整行是红色，心形尖端朝下。</p><p>从下到上数，每层的黄色格数依次为 <b>2、4、6、8、8、4、0</b>。第六行中间隔着两个红格。</p>'+
   '<p>检查红色和深红色是否拿反。两端的深红立边在图案之外，别把它们算进八列。</p></div></div>'+
   '<aside><b>封盖前核对</b><span>'+mark+'图案一致</span><span>'+mark+'四边顶面齐平</span><span>'+mark+'角部没有明显松动</span></aside>'+
   '<p class="caption">可在这里暂停。回到下一步时，保持步道朝自己，从第 16 步开始盖灯顶。</p></article>'
 const pages=[cover,index,...bompages]
 for(const g of groups)for(let i=g.start;i<=g.end;i+=2){
   pages.push(panel(g.id+'　/　'+g.name+'　·　第 '+pad(i)+(i<g.end?'–'+pad(i+1):'')+' 步',step(cards[i-1])+(i<g.end?step(cards[i]):check)))
 }
 const labels=cards.map(c=>'<div class="label '+c.group.id+'"><div class="labeltop"><strong>'+c.group.id+'　'+pad(c.n)+'</strong><b>'+c.pieces.length+' 件</b></div>'+
     '<span class="caption">'+c.title+'</span><div class="lfoot"><span>心愿 '+rev+'</span><span>'+mark+'配好　'+mark+'复核</span></div></div>').join('')+
     '<div class="label A"><div class="labeltop"><strong>心愿</strong><b>99 件</b></div><span class="caption">桃桃的朱砂红花灯</span><div class="lfoot"><span>'+rev+'</span><span>共 23 步</span></div></div>'
 const sheet=panel('分袋　/　裁切标签','<div class="titleRow"><h2>每步一袋</h2><b>23 枚步骤签　/　1 枚总签</b></div><p>沿虚线裁切。字母是搭建阶段，数字是全册步号。核对每袋件数与版本，再勾选复核框。</p><section class="labels">'+labels+'</section>')
 return {manual:build(pages,'拼搭说明书'),picking:build([...bompages,sheet],'备料与分袋')}
}
module.exports={layout}
