// One row-major matrix drives the physical build, flat photograph target,
// textual row guide and counts. The saved card needs no scripts or network.
;(function(root){
'use strict'
const palette=[15,0,4,1,14]
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)}
const escape=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k])
function label(value){
 const name=typeof value==='string'?value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').trim():''
 // No URLs, pasted invitations or very long identifiers on a keepsake.
 if(!name||/https?:|www\.|(?:street|token|key|receipt|signature)\s*=|[0-9a-z_-]{32}/i.test(name))return '街区坐标'
 const chars=Array.from(name)
 return escape(chars.length>22?chars.slice(0,21).join('')+'…':name)
}
function readCells(cells){
 ensure((Array.isArray(cells)||cells instanceof Uint8Array)&&cells.length===36,'门牌需要 36 格颜色。')
 const values=Array.from(cells)
 ensure(values.every(n=>Number.isInteger(n)&&n>=0&&n<=3),'门牌只接受白、黑、红、蓝四种颜色。')
 return values
}
function build(cells){
 const values=readCells(cells),{B,StreetPortal:C}=root
 ensure(B&&C,'请先载入零件库和传送门规则。')
 const parts=[{id:'91405',color:322,x:0,y:0,z:0,r:0}]
 // A 3068b is a smooth tile, one plate tall. Do not silently substitute a
 // studded surface, even for one colour, if the catalogue ever changes.
 C.grid(values).forEach((v,i)=>{
   parts.push({id:'3068b',color:palette[v],x:2*(i%8),y:1,z:2*Math.floor(i/8),r:0})
 })
 const result=B.check(parts)
 ensure(parts.length===65&&result.max===2&&!result.weak.length&&result.last.every(s=>s?.top===2),
   '未铺满整面门牌，请先检查图纸。')
 return parts
}
function colorHex(color){
 const hex=root.LIB.e.colors[color]?.hex
 ensure(/^#[0-9a-f]{6}$/i.test(hex),'零件库缺少印刷参考色。')
 return hex
}
function board(parts){
 // Solid SVG fills survive a browser's "do not print backgrounds" setting.
 // The hairline is OUTSIDE the quiet, white southwest cell so it stays visible.
 return '<svg id="portal-board" role="img" aria-label="八行八列门牌，左上红、右上蓝、右下黑、左下白" viewBox="0 0 8 8" shape-rendering="crispEdges">'+
   parts.slice(1).map(p=>'<rect x="'+p.x/2+'" y="'+p.z/2+'" width="1" height="1" fill="'+colorHex(p.color)+'"/>').join('')+'</svg>'
}
function materialList(parts){
 const {B}=root
 const bom=B.bom(parts)
 ensure(bom.length===6&&bom.reduce((s,p)=>s+p.qty,0)===65,'无法核对纸卡材料。')
 const rows=[322,14,4,1,0,15].map(c=>{
   const item=bom.find(p=>p.color===c)
   ensure(item&&/^[0-9]+$/.test(item.element_id),'需要六项可核对的候选元素号。')
   return '<tr><th scope="row"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="3" fill="'+colorHex(c)+'" stroke="#23394e" stroke-opacity=".35"/></svg>'+
     escape(B.colors[c])+'</th><td>'+escape(item.element_id)+'</td><td>× '+item.qty+'</td></tr>'
 }).join('')
 return '<table aria-label="材料清单"><thead><tr><th>颜色</th><th>候选元素号</th><th>件数</th></tr></thead><tbody>'+rows+'</tbody></table>'
}
function rows(parts){
 const {B}=root
 return '<ol aria-label="中央六行，从上到下">'+Array.from({length:6},(_,i)=>{
   const row=parts.slice(10+i*8,16+i*8)
   return '<li><small>'+(i+1)+'</small>'+row.map(p=>'<span>'+escape(B.colors[p.color])+'</span>').join('')+'</li>'
 }).join('')+'</ol>'
}
const icon='<svg class="badge" aria-hidden="true" viewBox="0 0 92 90">'+
 '<path d="M11 78V29h10V17h12V7h23v10h12v12h10v49Z" fill="#224252"/>'+
 '<path d="M5 73V24h11V13h12V3h24v10h12v11h10v49Z" fill="#21505a" stroke="#21505a" stroke-width="4" stroke-linejoin="round"/>'+
 '<path d="M7 72V27h11V15h12V5h20v10h12v12h10v45Z" fill="#53d0b0"/>'+
 '<path d="M7 44h12v14H7zm53 0h12v14H60zM19 16h11v11H19zm31 0h11v11H50z" fill="#27a991"/>'+
 '<path d="M21 72V30h10V19h18v11h10v42Z" fill="#21505a"/><path d="M25 70V33h9V24h12v9h9v37Z" fill="#fcf8ea"/>'+
 '<path d="M32 11h16" stroke="#ffdc6b" stroke-width="6" stroke-linecap="round"/>'+
 '<path d="M4 75h72l10 9H14Z" fill="#ffca53" stroke="#21505a" stroke-width="3" stroke-linejoin="round"/>'+
 '<path d="M40 33l4 10 9 3-9 4-4 11-4-11-9-4 9-3z" fill="#e97044"/>'+
 '<path d="M78 8v12M72 14h12" stroke="#e97044" stroke-linecap="round" stroke-width="4"/></svg>'
const css=String.raw`
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box}
html{color:#183e4a;font:10pt/1.48 Arial,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body,h1,h2,p,ol,figure{margin:0} main{width:210mm;margin:auto;padding:14mm 11mm 10mm;background:white}
header,footer,.title,.destination,.spec{display:flex;align-items:center}
header,footer{justify-content:space-between;gap:5mm}
header{border-bottom:.45mm solid #204651;padding-bottom:4mm}
.badge{width:18.5mm;height:auto;margin-right:3.5mm;flex:none}
.title{flex:none} .label{font-size:9pt;color:#156c5c;letter-spacing:.2mm;font-weight:700}
h1{font-size:22pt;line-height:1.2;letter-spacing:.5mm;margin-top:1mm}
.destination{flex-direction:column;align-items:flex-end;min-width:0;max-width:100mm;gap:1.4mm}
.name{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12pt;font-weight:700}
.coords{font:700 11pt/1.3 ui-monospace,Menlo,Consolas,monospace;white-space:nowrap;letter-spacing:.18mm}
.coords b{font-size:9pt;color:#126555;background:#dcf5ea;border-radius:1.5mm;padding:.5mm 1.5mm;margin-right:1.4mm}
.coords b+b{margin-left:4mm}
figure{padding:12.5mm 0;background:white}
#portal-board{display:block;width:128mm;height:128mm;margin:auto;outline:.22mm solid #8c9eaa}
.spec{border-block:.35mm solid #a9c9c6;padding:3mm 0;justify-content:space-between;gap:3mm;font-weight:650;font-size:10pt}
.spec em{font-style:normal;color:#146455} .spec span{white-space:nowrap}
section{display:grid;grid-template-columns:1fr 1fr 1.15fr;gap:5mm;margin:5mm 0 4.8mm}
article+article{border-left:.3mm solid #c9d9db;padding-left:5mm}
h2{font-size:12.5pt;line-height:1.3;margin-bottom:2.5mm;white-space:nowrap}
h2 i{font:700 10pt/1 ui-monospace,Menlo,Consolas,monospace;padding:1mm 1.6mm;border-radius:1.8mm;background:#d8f4e9;color:#13634c;margin-right:1.7mm}
article:nth-child(2) h2 i{background:#fff0c2;color:#835301}
article:nth-child(3) h2 i{background:#fce5dc;color:#943a20}
table{border-collapse:collapse;width:100%;font-size:10pt;font-variant-numeric:tabular-nums;text-align:left}
th,td{padding:0;white-space:nowrap;text-align:left;height:6.35mm}
td:nth-child(2){font-family:ui-monospace,Menlo,Consolas,monospace}
th:last-child,td:last-child{text-align:right;font-weight:700}
thead th{font-size:9pt;color:#48636b;font-weight:500}
tbody tr{border-top:.2mm solid #dae6e5} th svg{width:3.6mm;vertical-align:-.6mm;margin-right:1.2mm}
p{font-size:10pt;line-height:1.55} ol{list-style:none;padding:0;margin-top:2mm}
li{display:grid;grid-template-columns:repeat(7,1fr);align-items:center;height:5.65mm;text-align:center;font-weight:650}
li:nth-child(odd){background:#eff5f3} small{font:600 9pt/1 monospace;color:#526e74;border-right:.25mm solid #b1c6c7}
article:last-child p+p{margin-top:2mm}
strong{color:#126453} code{font:600 9.2pt/1.25 ui-monospace,Menlo,Consolas,monospace;white-space:nowrap}
footer{border-top:.4mm dashed #8aabae;padding-top:3.2mm;font-size:9pt;color:#3f5d64}
footer span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}
@media screen{
 body{padding:16px 0;background:#dbe8e6}
 main{max-width:100%;box-shadow:0 4px 30px #092f3520}
}
@media screen and (max-width:780px){
 body{padding:0}main{padding:20px 5%}
 header,.spec,footer{flex-wrap:wrap;gap:10px}
 .destination{align-items:flex-start;max-width:100%}
 #portal-board{width:min(128mm,80vw);height:auto;aspect-ratio:1}
 figure{padding:8vw 0}
 section{grid-template-columns:1fr;gap:16px}
 article+article{padding:16px 0 0;border:none;border-top:1px solid #c9d9db}
 th,td,li{height:29px}table,li,p{font-size:15px}
 article:last-child p+p{margin-top:7px}
 .coords{letter-spacing:0;font-size:10pt}
 .name{white-space:normal;overflow-wrap:anywhere}
}
`
function sheet(cells,{name,x,z}={}){
 const values=readCells(cells),parts=build(values),{StreetPortal:C,B}=root
 const at=C.unpack(values),back=C.recognize(parts)
 ensure(at&&back&&values.every((v,i)=>v===back[i]),'这张门牌还不能定位。请核对颜色后再打印。')
 ensure((x===undefined&&z===undefined)||(x===at.x&&z===at.z),'门牌与目标坐标不一致，请重新生成。')
 const rev=B.revision(parts)
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
   '<meta name="viewport" content="width=device-width,initial-scale=1">'+
   '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">'+
   '<title>拼砖传送门 · '+at.x+' / '+at.z+' · 我的第一条街</title><style>'+css+'</style></head><body><main>'+
   '<header><div class="title">'+icon+'<div><div class="label">我的第一条街 · 实物门牌</div><h1>拼砖传送门</h1></div></div>'+
   '<div class="destination"><div class="name" dir="auto">'+label(name)+'</div><div class="coords"><b>X</b>'+at.x+'<b>Z</b>'+at.z+'</div></div></header>'+
   '<figure>'+board(parts)+'</figure>'+
   '<div class="spec"><span><em>底层</em>&nbsp;&nbsp;&nbsp;天蓝 16 × 16 薄板 91405 × 1</span><span><em>表层</em>&nbsp;&nbsp;&nbsp;2 × 2 光面板 3068b × 64</span><span>共 65 件</span></div>'+
   '<section><article><h2><i>01</i>备齐六种颜色</h2>'+materialList(parts)+'</article>'+
   '<article><h2><i>02</i>从四角开始拼</h2><p>摆好四角，每边补 6 块黄板。中间按下表从左到右逐行拼。</p>'+rows(parts)+'</article>'+
   '<article><h2><i>03</i>拍一拍，回街上</h2><p>在「造物手册」选「拼砖传送门」，也可以打开 <code>street.html?play=portal</code></p>'+
   '<p>从正上方拍色卡或拼好的门牌，避开反光。顺时针点<strong>图案最外侧的四个顶点</strong>，从左上角开始。</p>'+
   '<p><strong>红 → 蓝 → 黑 → 白</strong>，再核对坐标。</p></article></section>'+
   '<footer><span>色块只记录坐标，不含入场权限或建筑内容。</span><span>A4 纵向 · 彩色原大打印&nbsp;&nbsp;&nbsp;图纸 '+rev+'</span></footer>'+
   '</main></body></html>'
}
root.StreetPortalPrint={build,sheet}
if(typeof module!=='undefined')module.exports=root.StreetPortalPrint
})(globalThis)
