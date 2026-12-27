// Standalone printable document, no external scripts, fonts or images.
(function () {
'use strict'
const esc = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const pad = n => String(n).padStart(2,'0')
const axis = x => String.fromCharCode(65+x)
const addr = p => axis(p.x)+(p.z+1)
const ink='#102b49', blue='#1168ed'
const color = code => window.LIB.e.colors[code].hex
const chip = c => '<span class="chip" style="background:'+c+'"></span>'
const svg = (box,title,contents) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" role="img" aria-label="'+esc(title)+'">'+contents+'</svg>'
const box = (x,y,w,h,c,opt='') => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+opt+'/>'
const line = (x,y,X,Y,c,w=1,extra='') => '<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+w+'" '+extra+'/>'
const text = (x,y,s,size=13,c=ink) => '<text fill="'+c+'" text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="650">'+esc(s)+'</text>'
const ellipse = (x,y,a,b,c,more='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'" '+more+'/>'
const logo=svg('0 0 42 32','积木工厂',box(1,8,40,23,blue,'rx="5"')+box(6,1,12,6,blue,'rx="2"')+box(24,1,12,6,blue,'rx="2"')+box(9,15,5,9,'white','rx="1"')+box(19,15,14,9,'white','rx="1"'))
function tint(c,f){
 const n=parseInt(c.slice(1),16)
 return '#'+[16,8,0].map(k=>{
   const v=(n>>k)&255
   return Math.round(f>0?v+(255-v)*f:v*(1+f)).toString(16).padStart(2,'0')
 }).join('')
}
// Paint individual cell stacks from back to front so a tall tree can sit in front of a roof.
function artwork(history,B){
 const grid=Array.from({length:256},()=>[])
 for(const p of history)B.cells(p,(x,z)=>grid[z*16+x].push(p))
 const shapes=[]
 let high=0
 const face=(xy,c)=>'<polygon points="'+xy.join(' ')+'" fill="'+c+'" stroke="'+c+'" stroke-width=".55" stroke-linejoin="round"/>'
 for(let d=0;d<=30;d++)for(let x=Math.max(0,d-15);x<=Math.min(d,15);x++){
   const z=d-x,u=(x-z)*15, stack=grid[z*16+x]
   stack.forEach((p,n)=>{
     const [w,l]=B.footprint(p), t=B.types[p.id], top=p.y+t.plates
     const v=d*8-top*7,b=d*8-p.y*7,c=color(p.color),r=x===p.x+w-1,f=z===p.z+l-1
     const dark=tint(c,-.42)
     high=Math.min(high,v-4)
     if(f){
       shapes.push(face([u-15,v+8,u,v+16,u,b+16,u-15,b+8],tint(c,-.19)),line(u-15,b+8,u,b+16,dark,.85))
       if(x===p.x)shapes.push(line(u-15,v+8,u-15,b+8,dark,.7))
     }
     if(r){
       shapes.push(face([u+15,v+8,u,v+16,u,b+16,u+15,b+8],tint(c,-.32)),line(u+15,b+8,u,b+16,dark,.85))
       if(f)shapes.push(line(u,v+16,u,b+16,dark,.75))
     }
     if(stack[n+1]?.y===top)return
     shapes.push(face([u,v,u+15,v+8,u,v+16,u-15,v+8],c))
     if(z===p.z)shapes.push(line(u,v,u+15,v+8,dark,.55))
     if(x===p.x)shapes.push(line(u,v,u-15,v+8,dark,.55))
     if(r)shapes.push(line(u,v+16,u+15,v+8,dark,.55))
     if(f)shapes.push(line(u,v+16,u-15,v+8,dark,.55))
     if(t.family!=='Tile'){
       shapes.push(ellipse(u,v+8,6.35,3.55,dark),box(u-6.35,v+4.6,12.7,3.4,dark),
                   ellipse(u,v+4.6,6.35,3.5,tint(c,.16),'stroke="'+tint(c,-.23)+'" stroke-width=".6"'))
     }
   })
 }
 return svg('-255 '+(high-12)+' 510 '+(291-high),'完成后的模组示意图',
  '<polygon points="-239,144 0,16 239,144 0,272" fill="#c4d8ec"/>'+shapes.join(''))
}
// One top-down view per step. All rows and columns retain the same world orientation.
function plan(previous,items,B,k){
 const y=items[0].y, s=22, edges=[], fills=[], extras=[], current=[], spans=[]
 const touch=q=>q&&q.top===y&&B.types[q.p.id].family!=='Tile'
 for(let i=0;i<16;i++){
   extras.push(text(i*s+s/2,-6,axis(i),12),text(-12,i*s+15,i+1,12))
   edges.push(line(i*s,0,i*s,352,'#b5c7d8',.65),line(0,i*s,352,i*s,'#b5c7d8',.65))
   for(let j=0;j<16;j++){
     const q=previous[i+j*16],u=i*s,v=j*s
     if(!q)continue
     const usable=touch(q)
     fills.push(box(u,v,s,s,usable?'#d9ecff':q.top>y?'#93a6ba':'#eef2f6'))
     if(usable)fills.push(ellipse(u+11,v+11,4.4,4.4,'none','stroke="#88b0d7" stroke-width="1.2"'))
     if(i&&q.p!==previous[i+j*16-1]?.p)extras.push(line(u,v,u,v+s,'#788da5',1.25))
     if(j&&q.p!==previous[i+(j-1)*16]?.p)extras.push(line(u,v,u+s,v,'#788da5',1.25))
   }
 }
 edges.push(box(0,0,352,352,'none','stroke="#627d9a" stroke-width="1.6"'))
 items.forEach((p,i)=>{
   const [w,l]=B.footprint(p),u=p.x*s,v=p.z*s,c=color(p.color)
   current.push(box(u+1,v+1,w*s-2,l*s-2,c,'rx="2.5" stroke="'+ink+'" stroke-width="2.1"'))
   let contacts=0
   B.cells(p,(x,z)=>{
     const supported=touch(previous[x+z*16])
     if(supported)contacts++
     if(y&&!supported){
       const gap='M'+(x*s+2)+' '+(z*s+10)+'l8 -8m-8 18l18 -18m-8 18l8 -8'
       current.push('<path d="'+gap+'" stroke="#fff" stroke-width="3"/><path d="'+gap+'" stroke="#40536a" stroke-width="1.4"/>')
     }
     if(B.types[p.id].family!=='Tile')current.push(ellipse(x*s+11,z*s+11,5.9,5.9,'none','stroke="'+tint(c,-.28)+'" stroke-width="1.15"'))
     if(x>p.x)current.push(line(x*s,z*s+1,x*s,z*s+s-1,tint(c,-.28),.8))
     if(z>p.z)current.push(line(x*s+1,z*s,x*s+s-1,z*s,tint(c,-.28),.8))
   })
   spans.push([contacts,w*l])
   current.push(ellipse(u+11,v+11,8.4,8.4,'white','stroke="'+ink+'" stroke-width="1.15"'),text(u+11,v+15,i+1,i>=9?11:12))
 })
 return {figure:svg('-24 -22 379 377','第 '+k+' 步俯视图',fills.join('')+edges.join('')+extras.join('')+current.join('')),spans}
}
// Height section through the first new brick. Only the selected row is shown.
function section(previous,items,B){
 const z=items[0].z,y=items[0].y
 const heights=previous.slice(z*16,z*16+16).map(q=>q?.top||0)
 const tops=Array(16).fill(null)
 for(const p of items)B.cells(p,(x,j)=>{if(j===z)tops[x]=p})
 const max=Math.max(5,...heights,...tops.map(p=>p?y+B.types[p.id].plates:0))
 const scale=78/max
 const lines=[line(22,90,342,90,ink),text(9,94,0,10)]
 heights.forEach((h,x)=>{
   const u=22+20*x,p=tops[x]
   for(let q=previous[z*16+x];q;q=q.below)lines.push(box(u,90-q.top*scale,19.6,(q.top-q.p.y)*scale,'#c4d3e3','stroke="#f9fcff" stroke-width=".4"'))
   if(p){
     const ht=B.types[p.id].plates
     lines.push(box(u,90-(y+ht)*scale,20,ht*scale,color(p.color),'stroke="'+ink+'" stroke-width=".8"'))
   }
   lines.push(text(u+10,103,axis(x),10))
 })
 if(y)lines.push(line(22,90-y*scale,342,90-y*scale,blue,1.3,'stroke-dasharray="4 2"'),text(9,93-y*scale,y,11,blue))
 return '<div class="section"><b>第 '+(z+1)+' 行侧视</b><span>从第 16 行向里看，纵向按板高缩放</span>'+
   svg('0 0 344 106','第 '+(z+1)+' 行高度示意',lines.join(''))+'</div>'
}
function step(previous,items,B,k){
 const {figure,spans}=plan(previous,items,B,k),y=items[0].y
 const warn=(a,b)=>y&&(a*2<b||a===1&&b>1)
 const weak=spans.some(([a,b])=>warn(a,b))
 const rows=items.map((p,i)=>{
   const [w,d]=B.footprint(p),[a,b]=spans[i],t=B.types[p.id]
   return '<tr><td><b>'+(i+1)+'</b></td><td>'+chip(color(p.color))+B.colors[p.color]+'</td><td>'+esc(p.id)+'</td><td>'+B.names[t.family]+'</td><td>'+addr(p)+'</td><td>'+w+'×'+d+'</td><td'+(warn(a,b)?' class="warning"':'')+'>'+(y?a+'/'+b:'桌面')+'</td></tr>'
 }).join('')
 const title='<div class="stepTitle"><strong>'+pad(k)+'</strong><h2>'+(y?'底面高度 '+y+' 板':'铺好起始板')+'</h2><span>'+(y?'距桌面 '+(y*3.2).toFixed(1)+' mm':'凸点朝上')+'</span><b>新增 '+items.length+' 件</b></div>'
 const detail='<div class="detail"><table><thead><tr><th>序</th><th>颜色</th><th>件号</th><th>类别</th><th>起点</th><th>横×纵</th><th>支撑格</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 (items.length<=6?section(previous,items,B):'')+
 '<p class="'+(weak?'notice':'hint')+'">'+(weak?'橙色表示支撑不足一半或多格件只连一个凸点。试拼后检查偏转与松动。':y?'支撑格为可扣合的凸点数与占格数。斜纹表示该格下方没有可扣合的凸点。':'将左上角标作 A1。后续步骤保持起始板方向不变，所有坐标都从这个角开始数。')+'</p></div>'
 const legend=chip('#d9ecff')+'同高可扣'+chip('#eef2f6')+'低处或光面'+chip('#93a6ba')+'高于本步底面'
 return '<article>'+title+'<div class="layout"><div class="plan">'+figure+'<div class="legend">'+legend+'</div></div>'+detail+'</div></article>'
}
function inventory(rows,B){
 if(!rows.length)return ''
 return '<table class="parts"><thead><tr><th>颜色</th><th>LDraw 号</th><th>类型与占格</th><th>带色件号</th><th>件数</th></tr></thead><tbody>'+
 rows.map(p=>{
   const t=B.types[p.id]
   return '<tr><td>'+chip(color(p.color))+B.colors[p.color]+'</td><td>'+esc(p.id)+'</td><td>'+B.names[t.family]+' '+t.w+'×'+t.l+'</td><td>'+esc(p.element_id||'待核')+'</td><td><b>'+p.qty+'</b></td></tr>'
 }).join('')+'</tbody></table>'
}
window.shelfImage=parts=>artwork(window.B.check(parts).history,window.B)
window.manualHTML=function manualHTML(pack){
 const B=window.B,{parts,bom,steps}=pack,model=B.check(parts),name=esc(pack.name)
 const mod=esc(pack.module_id),rev=esc(pack.revision),pages=[]
 const counts=[['零件总数',parts.length+' 件'],['零件与配色',bom.length+' 种'],['搭建步骤',steps.length+' 步'],['占地格数','16 × 16']]
 const facts=counts.map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join('')
 const review=model.weak.length?'有 '+model.weak.length+' 件的支撑格少于占格的一半，见步骤表中橙色数字。':'请先检查连接、悬挑和装入空间。'
 pages.push(['拼搭说明书','<div class="cover"><p class="eyebrow">地块 '+mod+'</p><h1>'+name+'</h1><div class="art">'+artwork(model.history,B)+'</div><div class="facts">'+facts+'</div>'+
 '<h3>开始前</h3><p>先按总清单分拣。俯视图左上角是 A1，列从左向右，行从上向下。每个白圈标注一件新增积木的起点。按表内的横向、纵向格数从起点向右、向下数格。</p>'+
 '<p>以桌面为 0 板，1 板为 3.2 mm。每步标出的高度是新增件底面的位置。两步高度相同时，继续向同一层加件。</p>'+
 '<p>斜纹标出新增件下方没有凸点支撑的格子。侧视图只画指定的一行，蓝色虚线标出本步底面。</p>'+
 '<aside><b>尚未实物试拼</b><span>'+review+' 整体试拼通过后再安排分装。</span></aside></div>'])
 const chunk=44
 for(let i=0;i<bom.length;i+=chunk){
   const subset=bom.slice(i,i+chunk),half=Math.ceil(subset.length/2)
   pages.push(['分拣准备','<div class="inventory"><div class="intro"><h2>零件总清单</h2><b>第 '+(i+1)+'–'+(i+subset.length)+' 项，共 '+bom.length+' 项</b></div>'+
    '<p>按零件号和颜色分拣，共 '+parts.length+' 件。带色件号为候选 Element ID，采购前请核对模具、颜色和库存。</p>'+
    '<div class="columns"><div>'+inventory(subset.slice(0,half),B)+'</div><div>'+inventory(subset.slice(half),B)+'</div></div></div>'])
 }
 // Series prototypes keep the global step numbers for the workshop and
 // separate each bag's pick list and assembly pages in the same booklet.
 const modules=pack.series?.format==='promenade/v1'?pack.series.modules:null
 const previous=Array(256).fill(null)
 const groups=modules||[{steps:steps.map((_,i)=>i+1)}]
 for(const [index,group] of groups.entries()){
 const start=group.steps[0]-1,end=group.steps.at(-1)
 const label=modules?'第 '+(index+1)+' 袋　'+esc(group.name):'分步拼搭'
 if(modules)for(let n=0;n<group.bom.length;n+=chunk){
  const rows=group.bom.slice(n,n+chunk),half=Math.ceil(rows.length/2)
  pages.push([label,'<div class="inventory"><div class="intro"><h2>分袋清单 · '+group.count+' 件</h2><b>第 '+(start+1)+'–'+end+' 步　·　'+esc(group.revision)+'</b></div>'+
   '<p>本袋第 '+(n+1)+'–'+(n+rows.length)+' 项，共 '+group.bom.length+' 项。已包含在总清单内，勿重复备料。'+(index?'从上一层预留的六处接点开始。':'街面朝自己，开放的一侧朝后。')+'</p>'+
   '<div class="columns"><div>'+inventory(rows.slice(0,half),B)+'</div><div>'+inventory(rows.slice(half),B)+'</div></div></div>'])
 }
 for(let i=start;i<end;i+=2){
   let both=''
   for(let j=i;j<Math.min(i+2,end);j++){
     const items=steps[j].map(n=>parts[n])
     both+=step(previous,items,B,j+1)
     for(const p of items)B.cells(p,(x,z)=>{previous[z*16+x]={p,top:p.y+B.types[p.id].plates,below:previous[z*16+x]}})
   }
   pages.push([label,both])
 }
 }
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+name+' · 积木工厂拼搭说明书</title><style>'+css+'</style></head><body>'+
 '<nav><button type="button" onclick="window.print()">打印或保存 PDF</button></nav>'+
 pages.map(([title,html],i)=>'<main><header>'+logo+'<b>积木工厂</b><span>'+title+'</span><em>'+name+'</em></header>'+html+
 '<footer><span>地块 '+mod+'　版本 '+rev+'</span><b>'+pad(i+1)+' / '+pad(pages.length)+'</b></footer></main>').join('')+'</body></html>'
}
const css=[
'@page{size:A4 portrait;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
'body{background:#e6ecf4;color:#102b49;font:10pt/1.55 Arial,"PingFang SC","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;margin:0}',
'nav{text-align:center;margin:16px auto}button{border:0;border-radius:9px;font-size:14px;font-weight:600;font-family:inherit;color:white;background:#1168ed;padding:11px 18px;cursor:pointer}',
'main{width:210mm;height:296mm;padding:10mm 12mm 11mm;position:relative;margin:0 auto 5mm;background:white;break-inside:avoid;break-after:page}main:last-child{break-after:auto}',
'@media print{body{background:white}nav{display:none}main{margin:0}}',
'header,footer,.stepTitle,.facts,.intro,.legend,aside{display:flex;align-items:center}header{height:12mm;gap:2.6mm;border-bottom:.4mm solid #102b49;padding-bottom:3mm}',
'header svg{width:8mm}header b{font-size:14pt;letter-spacing:.5pt}header span{color:#1168ed;font-weight:bold;border-left:1px solid #aec3df;padding-left:3mm}header em{font-weight:bold;font-style:normal;margin-left:auto}',
'footer{position:absolute;bottom:8mm;left:12mm;right:12mm;border-top:.25mm solid #bccddd;padding-top:2mm;justify-content:space-between;font-size:8.7pt;color:#415c76}footer b{color:#1168ed}',
'h1,h2,h3,p{margin:0}h1{font-size:32pt;line-height:1.2;margin-bottom:5mm}.eyebrow{color:#1168ed;font-weight:bold;margin:7mm 0 1mm;letter-spacing:1pt}',
'.art{height:126mm;border-radius:4mm;background:#edf5ff;display:grid;place-items:center;background-image:radial-gradient(#c9dced .28mm,transparent .32mm);background-size:6mm 6mm}.art svg{height:119mm;width:170mm}',
'.facts{margin:5mm 0 6mm;justify-content:space-between}.facts div{padding-left:3mm;border-left:1mm solid #1168ed;display:grid;width:24%}.facts span{font-size:9.5pt;color:#48617b}.facts b{font-size:16pt}',
'h3{font-size:14pt;margin-bottom:1mm}.cover p:not(.eyebrow){line-height:1.65;margin:0 0 1.5mm;font-size:10.5pt}aside{padding:3mm;margin:4mm 0;border-radius:2mm;background:#fff4e6;gap:3mm;color:#854711;font-size:9pt}aside b{white-space:nowrap}',
'.intro{justify-content:space-between;margin:6mm 0 1mm}.intro h2{font-size:19pt}.intro b{font-size:10pt;color:#1168ed}.inventory p{margin:0 0 4mm;color:#415c76}',
'.columns,.layout{display:grid;gap:5mm;grid-template-columns:1fr 1fr}table{width:100%;border-collapse:collapse;text-align:left;font-size:8.4pt;line-height:1.12;white-space:nowrap}',
'th{color:#375679;font-weight:bold;background:#e8f1fc;height:6.3mm}td,th{padding:.6mm .5mm}tr:nth-child(even){background:#f4f7fa}td:first-child,th:first-child{padding-left:1mm}td:last-child,th:last-child{padding-right:1mm;text-align:right}',
'.parts tr,.parts th{height:9mm}.parts th{color:white;background:#163759}.parts b{font-size:10pt;color:#1168ed}.chip{display:inline-block;width:3.1mm;height:3.1mm;border-radius:.6mm;border:.25mm solid #102b494d;vertical-align:-.38mm;margin-right:1.15mm}',
'article{padding-top:4mm;height:126mm}article+article{border-top:.35mm solid #8faccd;margin-top:2mm;padding-top:5mm}.stepTitle{gap:3mm;height:11mm;margin-bottom:2.4mm}',
'.stepTitle strong{background:#1168ed;color:white;font-size:15pt;line-height:10mm;min-width:12mm;text-align:center;border-radius:2mm;padding:0 1mm}.stepTitle h2{font-size:14pt}.stepTitle span{font-size:9pt;color:#526782}.stepTitle b{margin-left:auto;color:#1168ed}',
'.layout{gap:4mm;grid-template-columns:90mm 92mm}.plan svg{display:block;width:90mm}.legend{padding-top:2.5mm;white-space:nowrap;color:#34526e;font-size:8.1pt;justify-content:center}.legend .chip:not(:first-child){margin-left:2.4mm}',
'.detail{padding-top:1mm}.detail td{height:6.6mm}.detail td:first-child,.detail th:first-child{color:#1168ed}.detail td:nth-child(5){font-weight:bold}.detail .chip{margin-right:.7mm;width:2.8mm;height:2.8mm}',
'.detail p{font-size:8.6pt;margin-top:2.2mm;padding:1.8mm 2mm;line-height:1.5;border-radius:1.3mm;white-space:normal}.hint{background:#edf5ff;color:#304d70}.notice,.warning{background:#fff1d9;color:#9a4405}.warning{font-weight:bold}',
'.section{margin-top:3.2mm;font-size:8.1pt}.section span{margin-left:2mm;color:#516882}.section svg{display:block;width:89mm;margin-top:1mm}'
].join('\n')
})()
