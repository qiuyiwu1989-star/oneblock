'use strict'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=n=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>'
const action=(name,text,i,cls='',title='')=>'<button data-act="'+name+'" class="'+cls+'" title="'+esc(title||text)+'">'+(i?icon(i):'')+text+'</button>'
const {std,cross,e,meta,unit}=LIB
const {types,footprint,ids,names,colors,check,pack,location:loc}=B
const chip=c=>'<span class="chip" style="background:'+e.colors[c].hex+'"></span>'
const dim=t=>t.w+' × '+t.l
const spec=t=>names[t.family]+' '+dim(t)+(t.plates>3?' × '+t.plates/3:'')
const storage=(key)=>{try{return JSON.parse(localStorage.getItem('bw1:'+key))}catch{return null}}
function save(key,value){try{localStorage.setItem('bw1:'+key,JSON.stringify(value))}catch{toast('本地存储不可用，请下载模组 JSON 保存')}}
const scenePanel=$('#scene'),side=$('#side'),modal=$('#popup')
let around=false,centerX=0,centerZ=0,X=0,Z=0,parts=[],layers=[],step=0,tab='world',tool='look',selected='3001',color=4,rot=0,undo=[],redo=[],timer,scene
const titles=new WeakMap()
function safeTitle(value){
 return typeof value==='string'?value.replace(/[\x00-\x1f]/g,'').trim().slice(0,22):''
}
function worldName(){return titles.get(parts)||loc(X,Z).name}
function currentDoc(){
 if(tab==='studio')return Studio.draft()
 return {...pack(X,Z,parts),name:worldName()}
}
function openManual(d){
 const html=manualHTML(d),w=window.open('','_blank')
 if(!w)download('拼搭图册.html',html,'text/html;charset=utf-8')
 else{w.document.open();w.document.write(html);w.document.close()}
}
function placeNew(doc){
 check(doc.parts)
 // Find the nearest unedited tile, leaving the current module and all prior edits intact.
 for(let r=1;r<=80;r++)for(let dx=r;dx>=-r;dx--)for(let dz of new Set([r-Math.abs(dx),Math.abs(dx)-r])){
  const x=X+dx,z=Z+dz
  if(Math.max(Math.abs(x),Math.abs(z))>2147483647||storage(x+'_'+z)!=null)continue
  jump(x,z)
  edit(doc.parts.map(p=>({...p})),true,safeTitle(doc.name))
  scene?.front();toast('已放入地块 '+x+' , '+z+'，可以继续搭建')
  return
 }
 toast('附近地块均有作品，请移动到新区域再放置')
}
function toast(s){clearTimeout(timer);$('#message').textContent=s;$('#message').classList.add('show');timer=setTimeout(()=>$('#message').classList.remove('show'),2700)}
function brick(t,code=4){
 const w=t.l,l=t.w,h=Math.min(t.plates*.4||.25,3.2)
 const A=.43,B=.64,f=(x,y,z)=>[x-z*A,x*.20+z*B-y],poly=(arr,c)=>'<polygon points="'+arr.map(p=>f(...p).join(',')).join(' ')+'" fill="'+c+'"/>'
 let rgb=parseInt(e.colors[code].hex.slice(1),16),shade=(a,b=0)=>'rgb('+[16,8,0].map(s=>Math.min(255,Math.round(((rgb>>s)&255)*a+b))).join(',')+')'
 let body=poly([[0,0,0],[0,0,l],[0,h,l],[0,h,0]],shade(.75))+poly([[0,0,l],[w,0,l],[w,h,l],[0,h,l]],shade(.93))+poly([[w,0,l],[w,0,0],[w,h,0],[w,h,l]],shade(.68))+poly([[0,h,0],[w,h,0],[w,h,l],[0,h,l]],shade(.82,40))
 if(t.family!=='Tile')for(let x=.5;x<w;x++)for(let z=.5;z<l;z++){
  const [i,j]=f(x,h,z)
  body+='<g transform="translate('+i+' '+j+')"><ellipse rx=".31" ry=".19" fill="'+shade(.64)+'"/><path d="M-.31 0V-.2H.31V0" fill="'+shade(.8)+'"/><ellipse cy="-.2" rx=".31" ry=".19" fill="'+shade(.77,57)+'" stroke="'+shade(.8)+'" stroke-width=".013"/></g>'
 }
 return '<svg class="brick" viewBox="'+[-l*A-.14,-h-.44,w+l*A+.28,w*.2+l*B+h+.6].join(' ')+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+body+'</svg>'
}
$$('i[data-i]').forEach(n=>n.outerHTML=icon(n.dataset.i))
$('#logo').innerHTML=brick(types['3003'],1)
const tools=[['look','查看','mouse-pointer-2'],['add','搭建','square-plus'],['paint','上色','paint-bucket'],['remove','拆除','eraser']]
function renderTools(){
 const guide=tab==='guide'
 $('#tools').innerHTML=guide?action('prev','上一步','chevron-left')+'<b>'+(step+1)+' / '+layers.length+'</b>'+action('next','下一步','chevron-right','primary'):tools.map(([k,l,i])=>action(k,l,i,k===tool?'active':'')).join('')+(tool==='add'?action('turn','','rotate-cw',rot?'active':'','旋转零件（R）'):'')
 $('#tips').textContent=guide?'拖动旋转视角，彩色部分是本步新增零件':({look:'拖动旋转 · 滚轮缩放 · 点选积木查看规格',add:'点选凸点放置积木 · R 旋转 · 拖动调整视角',paint:'选择颜色后，点选要上色的积木',remove:'点选积木拆除 · 可撤销'})[tool]
}
const paletteIDs={Brick:['3005','3004','3622','3010','3003','3001','3002','3009','2456','3008','3007'],Plate:['3024','3023b','3623','3710','3022','3020','3021','3666','3795','3460','3034','3031','3032','3035','3958','3036','41539','91405'],Tile:['3070b','3069b','63864','2431','3068b','87079','26603','6636','4162']}
function panel(keep=false){
 const t=types[selected],f=t.family,scroll=keep?$('.parts')?.scrollTop||0:0,sleft=keep?$('.parts')?.scrollLeft||0:0
 const on=tool==='paint'
 side.innerHTML='<div class="split"><h2>零件托盘</h2><div class="links">'+action('undo','','undo-2','icon','撤销')+action('redo','','redo-2','icon','重做')+'</div></div><div class="seg">'+Object.keys(paletteIDs).map(k=>action('family:'+k,names[k],null,k===f?'active':'')).join('')+'</div><div class="parts">'+paletteIDs[f].map(id=>'<button title="'+spec(types[id])+' · '+id+'" data-act="part:'+id+'" class="'+(id===selected?'active':'')+'">'+brick(types[id],ids(id,color).length?color:71)+dim(types[id])+'</button>').join('')+'</div><div class="palette"><div class="split"><h3>颜色</h3><small>'+colors[color]+' · '+(on?'上色工具':'可选配色')+'</small></div><div class="paints">'+B.swatches.map(c=>'<button aria-label="'+colors[c]+'" title="'+colors[c]+'" data-act="color:'+c+'" style="background:'+e.colors[c].hex+'" class="'+(c===color?'active':'')+'"'+(on||ids(selected,c).length?'':' disabled')+'></button>').join('')+'</div></div><div class="inspect"><div class="split"><b>'+spec(t)+'</b>'+action('detail:'+t.id,'#'+t.id+' ↗')+'</div><div class="measure">'+t.length+' × '+t.width+' × '+t.total+' mm</div><small>单件长 × 宽 × 总高　·　'+t.source+'</small></div>'
 $('.parts').scrollTop=scroll;$('.parts').scrollLeft=sleft
 $('[data-act=undo]').disabled=!undo.length;$('[data-act=redo]').disabled=!redo.length
}
function item(q){
 const t=types[q.id]
 return '<div class="item">'+brick(t,q.color)+'<span><b>'+spec(t)+'</b> · '+colors[q.color]+'<small>#'+q.id+'　元素 '+q.element_id+'</small></span><strong>× '+q.qty+'</strong></div>'
}
function guide(){
 step=Math.min(Math.max(step,0),layers.length-1)
 const layer=layers[step],list=B.bom(layer.items)
 side.innerHTML='<div class="split"><h2>拼搭说明</h2><small>'+parts.length+' 件 · 共 '+layers.length+' 步</small></div><div class="steps"><div class="split"><b>第 '+(step+1)+' 步</b><small>本步加入 '+layer.items.length+' 件</small></div><input aria-label="拼搭步骤" type="range" min="1" max="'+layers.length+'" value="'+(step+1)+'"><div class="muted">零件底面离地 '+layer.y+' 个板高，约 '+(layer.y*3.2).toFixed(1)+' mm</div></div><div class="stepbody">'+list.map(item).join('')+'</div><div class="guide-end"><p class="note">按步骤从下往上拼。打开图册可查看每件的定位网格，打印或另存为 PDF。</p>'+action('manual','打开完整图册','book-open','primary')+'</div>'
 $('.steps input').onchange=ev=>{step=Number(ev.target.value)-1;guide()}
 scene?.draw(layers.slice(0,step+1).flatMap(l=>l.items),layer.items,parts)
 renderTools();$('[data-act=prev]').disabled=step===0;$('[data-act=next]').disabled=step===layers.length-1
}
function update(){
 layers=B.steps(parts)
 $('#name').textContent=worldName()
 $('#coord').textContent='地块  '+X+' , '+Z
 $('#amount').textContent=parts.length
 $('#counts').textContent='16 × 16 格　·　'+parts.length+' 件积木　·　'+layers.length+' 步'
 if(tab==='guide')guide()
 if(tab==='world'){panel(true);renderTools();scene?.draw(parts)}
}
function blocks(x,z){
 let data=storage(x+'_'+z)
 try{check(data)}catch{data=B.generate(x,z)}
 return data
}
function viewWorld(x,z){
 if(!scene)return toast('请启用 WebGL 后重试')
 if(![x,z].every(n=>Math.abs(n)<2147483647))return toast('已到坐标边界，请换一个方向')
 around=true;centerX=x;centerZ=z
 const tiles=[]
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const tx=x+dx,tz=z+dz
   tiles.push({dx,dz,x:tx,z:tz,parts:tx===X&&tz===Z?parts:blocks(tx,tz)})
 }
 scene.neighborhood(tiles);side.hidden=true
 $('#name').textContent='世界全景'
 $('#coord').textContent='中心  '+x+' , '+z
 $('#counts').textContent='9 块地形 · 点选任意地块进入搭建'
 $('#random').hidden=true;$('#order').disabled=true;$('#files').disabled=true
 $('#overview').innerHTML=icon('chevron-left')+'返回搭建'
 $('#tips').textContent='浏览相邻区域 · 按 Esc 返回'
 $('#tools').innerHTML=[['west','向西'],['north','向北'],['south','向南'],['east','向东']].map(([key,label])=>action(key,label)).join('')
}
function change(which){
 if(['studio','library'].includes(tab)||['studio','library'].includes(which))try{
  const target=['studio','library'].includes(which)?'#'+which:''
  if(location.hash!==target)history.replaceState(null,'',location.href.split('#')[0]+target)
 }catch{}
 around=false;side.hidden=false
 $('#overview').innerHTML=icon('earth')+'世界全景'
 $('#overview').hidden=which!=='world';$('#order').disabled=false;$('#files').disabled=false
 tab=which;$('#desk').hidden=tab==='library'||tab==='studio';$('#library').hidden=tab!=='library'
 $('#studio').hidden=tab!=='studio';$('#files').hidden=tab==='studio'
 if(tab!=='studio')$('#amount').textContent=parts.length
 $$('[data-tab]').forEach(el=>el.classList.toggle('active',el.dataset.tab===tab))
 $('#random').hidden=tab==='guide'
 if(tab==='studio')Studio.mount()
 else if(tab==='library')library()
 else{if(tab==='guide')step=0;update()}
}
function jump(x,z){
 if(![x,z].every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=2147483647))return toast('请输入 32 位范围内的整数坐标')
 parts=blocks(x,z);titles.set(parts,safeTitle(storage('title:'+x+'_'+z)));X=x;Z=z;undo=[];redo=[];tool='look';step=0;save('last',[x,z]);modal.close()
 scene?.reset();change('world')
}
function edit(ps,history=true,title=titles.get(parts)){
 check(ps)
 if(history){undo.push(parts);if(undo.length>100)undo.shift();redo=[]}
 if(history)titles.set(ps,title||'')
 parts=ps;save(X+'_'+Z,parts);save('title:'+X+'_'+Z,titles.get(parts)||'');update()
}
function select(id,c,mode='add'){
 let t=types[id]
 const keep=types[selected].family===t.family
 selected=id;tool=mode;rot=0
 color=ids(id,c).length?c:B.swatches.find(i=>ids(id,i).length>0)
 panel(keep);renderTools()
}
function candidate(hit){
 const {part:p,x,z}=hit
 if(tool==='add')return {id:selected,color,x,z,y:p.y+types[p.id].plates,r:rot}
 if(tool==='paint')return {...p,color}
 return p
}
function attempt(hit,p){
 if(tool==='add')return parts.concat(p)
 if(tool==='remove')return parts.filter(t=>t!==p)
 if(tool==='paint')return parts.map(t=>t===hit.part?p:t)
}
function hover(hit){
 if(around)return scene.outline(hit)
 if(!scene||tab!=='world'||!hit)return scene?.hide()
 const p=candidate(hit)
 let ok=true
 if(tool!=='look')try{check(attempt(hit,p))}catch{ok=false}
 scene.highlight(p,ok,tool==='add')
}
function click(hit){
 if(around)return hit&&jump(hit.x,hit.z)
 if(!hit||tab!=='world')return
 const p=candidate(hit)
 if(tool==='look'){select(p.id,p.color,'look');rot=p.r;detail(p.id,p.color);return}
 if(p.y===0&&tool==='remove')return toast('地块的起始板需要保留')
 try{edit(attempt(hit,p))}catch(err){toast(err.message)}
}
function dialog(title,body,footer='',wide=false){
 modal.classList.toggle('wide',wide)
 modal.innerHTML='<div class="head split"><h2>'+esc(title)+'</h2>'+action('close','','x','icon','关闭')+'</div><div class="content">'+body+'</div>'+(footer?'<div class="footer">'+footer+'</div>':'')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function mapView(){
 if(around)change('world')
 let s='<p class="smalltext">选择相邻地块，或输入任意整数坐标。每座小岛独立保存，带圆点的地块已有本地修改。</p><div class="tiles">'
 for(let z=Z-1;z<=Z+1;z++)for(let x=X-1;x<=X+1;x++){
  const d=loc(x,z)
  s+='<button data-act="go:'+x+','+z+'" class="'+(X===x&&Z===z?'active':'')+'">'+brick(types[['3001','3003','3004','3005'][d.kind]],d.roof)+esc(safeTitle(storage('title:'+x+'_'+z))||d.name)+(storage(x+'_'+z)?' •':'')+'<small>'+x+' , '+z+'</small></button>'
 }
 s+='</div><form class="route"><input aria-label="地块 X 坐标" type="number" step="1" required value="'+X+'"><input aria-label="地块 Z 坐标" type="number" step="1" required value="'+Z+'"><button class="primary">前往</button></form>'
 dialog('世界地图',s,action('go:0,0','回到原点','map-pin','border')+action('blank','清空当前地块','trash-2','border'))
 $('.route').onsubmit=ev=>{ev.preventDefault();jump(...$$('.route input').map(n=>Number(n.value)))}
}
function download(file,body,mime='text/plain;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([body],{type:mime}))
 const a=document.createElement('a');a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function exportFile(type){
 const d=currentDoc(),key='地块_'+d.module_id+'_'+d.revision
 if(type==='json')download(key+'.json',JSON.stringify(d,null,2),'application/json')
 if(type==='ldr'){const r=StreetLDraw.convert(d);if(!r.ok)return toast(r.issues[0].message);download(r.filename,r.text)}
 if(type==='csv'){
  const fields=['id','rb_part','color','design_id','element_id','qty']
  download(key+'_BOM.csv','\uFEFF'+fields+'\r\n'+d.bom.map(t=>fields.map(f=>t[f]).join(',')).join('\r\n'),'text/csv;charset=utf-8')
 }
 if(type==='pab'){
  const agg=new Map()
  for(const a of d.bom)agg.set(a.element_id,(agg.get(a.element_id)||0)+a.qty)
  if(agg.size>200)return toast('本模组超过 200 种元素，请先拆分清单')
  if([...agg.values()].some(n=>n>999))return toast('单一元素超过 999 件，请导出用料 CSV 核对')
  download(key+'_PAB.csv','elementId,quantity\r\n'+[...agg].map(a=>a.join(',')).join('\r\n'),'text/csv')
 }
}
function files(){
 dialog('保存与分享','<p class="smalltext">本地编辑会按坐标保存在当前浏览器。分享 JSON 即可让其他人导入并继续搭建。</p><div class="files">'+action('export:json','保存模组与拣货需求 · JSON','save')+action('import','导入模组 · JSON','upload')+action('export:ldr','导出三维模型 · LDraw','box')+action('restore','恢复当前地块原貌','rotate-ccw')+'</div>')
}
$('#fileInput').onchange=async ev=>{
 const f=ev.target.files[0];if(!f)return
 try{
  if(f.size>3000000)throw new Error('文件过大')
  const m=JSON.parse(await f.text())
  if(m.format!=='brick-world/v1'||!Array.isArray(m.parts))throw new Error('请选择由本应用导出的 JSON 文件')
  const ps=m.parts.map(({id,color,x,y,z,r})=>({id,color,x,y,z,r}))
  check(ps)
  if(B.revision(ps)!==m.revision)throw new Error('模组内容和版本不匹配')
  change('world');edit(ps,true,safeTitle(m.name));modal.close();toast('已导入当前地块，清单按本地库重新计算。可撤销。')
 }catch(e){modal.close();toast('导入失败 · '+e.message)}
 ev.target.value=''
}
function order(){
 const d=currentDoc(),rows=d.bom
 let s='<div class="split"><h3>'+esc(d.name)+'　·　'+d.parts.length+' 件 / '+rows.length+' 种配色件</h3><small>草稿 '+d.revision+'</small></div><p class="note">本清单按 Rebrickable 配色匹配候选元素号。尚未核价、查库存或下单。'+(d.review_overhang_count?'有 '+d.review_overhang_count+' 件支撑格不足一半，试拼时请重点检查。':'仍需实物试拼。')+'</p><div id="stockarea" class="note"></div><div class="sheet"><table><thead><tr><th>零件</th><th>颜色</th><th>设计号</th><th>候选元素号</th><th>数量</th></tr></thead><tbody>'
 for(const q of rows)s+='<tr><td>'+spec(types[q.id])+' <small>#'+q.id+'</small></td><td>'+chip(q.color)+' '+colors[q.color]+'</td><td>'+q.design_id+(q.id.replace(/[a-z]+$/,'')!==q.design_id?' *':'')+'</td><td>'+(LIB.evidence[q.element_id]?'<a target="_blank" rel="noopener" title="查看 LEGO 官方说明书中的配图" href="'+esc(LIB.evidence[q.element_id])+'">'+q.element_id+' ↗</a>':q.element_id)+'</td><td>'+q.qty+'</td></tr>'
 s+='</tbody></table></div><p class="smalltext">* 设计号不一致，需复核模具。可在支持的地区到 <a target="_blank" rel="noopener" href="https://www.lego.com/en-us/pick-and-build/pick-a-brick">LEGO Pick a Brick</a> 用 Upload List 上传 PAB 清单核对有货情况。分拣模拟请保存 JSON。</p>'
 dialog('备料清单',s,action('quote','成本试算','list-checks','border')+action('export:csv','用料 CSV','download','border')+action('export:pab','PAB 清单','shopping-bag','border')+action('export:json','拣货需求 JSON','package-open','primary'),true)
 inventoryCheck(d)
}
const kinds={'Brick':'砖块','Plate':'薄板','Tile':'光面板','Baseplate':'底板','Slope':'斜坡','Wheel':'车轮','Minifig':'人仔','Technic':'科技件','Sticker':'贴纸','Train':'火车','Animal':'动物','Vehicle':'车辆','Duplo':'得宝','Door':'门','Window':'窗','Panel':'面板','Hinge':'铰链'}
function detail(id,c=color){
 const t=types[id],row=window.CAD?.find(a=>a[0]===id)
 if(!t&&!row)return
 const key=(label,val)=>'<div class="split"><span>'+label+'</span><b>'+val+'</b></div>'
 const can=!!cross[id],combo=ids(id,c),cad=t?.cad||row[4]
 let s=t?'<div class="detail">'+brick(t,c)+'<small>外形示意 · '+esc(t.name)+'</small></div>':'<p>'+esc(row[1])+'</p>'
 s+='<div class="kv">'
 if(t){
  s+=key('拼搭占位',t.l*8+' × '+t.w*8+' mm')
  if(t.plates){
   s+=key('单件长 × 宽',t.length+' × '+t.width+' mm')+key('本体高 / 总高',t.body+' / '+t.total+' mm')+key('堆叠高度',t.plates+' 个板高')+key('数据依据',t.source)
  }
 }
 if(cad)s+=key('CAD 外廓 X × Y × Z',cad.join(' × ')+' mm')
 if(!t)s+=key('记录类型',esc(row[3]))+key('作者',esc(row[6]))+key('许可',esc(row[7]))+(row[5]?key('关联编号',esc(row[5])):'')
 if(can&&combo.length)s+=key(colors[c]+'色 · 候选元素号',combo.join(' / '))+key('首选设计号',e.designs[combo[0]])
 if(can&&LIB.evidence[combo[0]])s+=key('官方图示','<a target="_blank" rel="noopener" href="'+esc(LIB.evidence[combo[0]])+'">查看编号与配图 ↗</a>')
 if(can)s+=key('有记录的配色',Object.keys(e.parts[cross[id]]).length+' 种')
 s+='</div><p class="note">'+(t?.plates?'单件尺寸按每轴总间隙 0.2 mm、凸点高 1.8 mm 参考。':'')+'CAD 按 LDraw 模型计算，Y 为竖轴。尚无本地实测，不可直接作为夹具标定值。</p>'
 s+='<div class="smalltext"><a target="_blank" rel="noopener" href="https://library.ldraw.org/library/official/parts/'+encodeURIComponent(id)+'.dat">LDraw 模型</a>　<a target="_blank" rel="noopener" href="'+unit.sources.bartneck_notes+'">尺寸依据</a>　<a target="_blank" rel="noopener" href="https://rebrickable.com/downloads/">配色来源</a></div>'
 dialog((t?spec(t):'LDraw')+'　#'+id,s,action('close','关闭',null,'border')+(can?action('use:'+id+','+c,'用它搭建','square-plus','primary'):''))
}
let mode='rect',q='',category='',page=0
function library(){
 const area=$('#library')
 const all=mode==='all'
 area.innerHTML='<div class="split"><div><h1>零件库</h1><p class="smalltext">133 个矩形件编号 · 106 种规格 · 38 款可搭建　<a href="实物试拼记录台.html" target="_blank" rel="noopener">实物试拼记录台</a></p></div><a class="dl" download href="outputs/stud-library/标准积木尺寸.xlsx">'+icon('download')+'尺寸表</a></div><div class="bar"><div class="seg">'+action('mode:rect','标准矩形件',null,all?'':'active')+action('mode:all','全部 CAD',null,all?'active':'')+'</div><input id="query" placeholder="搜索编号、名称或 2×4" value="'+esc(q)+'"><select aria-label="类别" id="filter"><option value="">全部分类</option></select><small id="hits"></small></div><div id="result"></div><div class="split pages"><small id="pagenum"></small><div class="links">'+action('back','上一页','chevron-left')+action('forward','下一页','chevron-right')+'</div></div><p class="smalltext">'+(all?'LDraw '+meta.release+' 共 25,235 条顶层记录，含组合件、贴纸、别名、已迁移件和 4 个无几何的废弃文件。X × Y × Z 为模型原始朝向的轴对齐外廓，不能等同实物尺寸。':'长、宽、总高为单件参考值。2 款有图纸，115 款按公式估算，16 款底板仅列 CAD。含不同年代和模具的变体，尚未做批量实测。')+'<br>数据来自 <a href="https://library.ldraw.org/updates" target="_blank">LDraw</a> 和 <a href="https://rebrickable.com/downloads/" target="_blank">Rebrickable</a>。<a href="data/ldraw/credits.tsv" download>署名清单</a>　<a href="data/bricks.sqlite" download>SQLite 数据库</a></p>'
 function fill(){
  const a=$('#filter')
  for(let k of (all?[...new Set(CAD.map(r=>r[2]))].sort():Object.keys(names)))a.add(new Option(kinds[k]||k,k))
  a.value=category;results()
 }
 $('#query').oninput=ev=>{q=ev.target.value;page=0;results()}
 $('#filter').onchange=ev=>{category=ev.target.value;page=0;results()}
 if(!all||window.CAD)fill()
 else{let s=document.createElement('script');s.src='web/catalog.js';s.onload=()=>{if(mode==='all')fill()};s.onerror=()=>toast('请确认 web/catalog.js 在本地目录中');document.body.append(s)}
}
function results(){
 const all=mode==='all'
 if(all&&!window.CAD)return
 let norm=s=>s.toLowerCase().replace(/\s+/g,'').replace(/[×*]/g,'x')
 let key=norm(q),test=(id,n,k)=>!key||norm(id+' '+n+' '+(kinds[k]||'')).includes(key)||key===('#'+id)
 let rows=all?CAD.filter(([id,n,k])=>(!category||k===category)&&test(id,n,k)):std.filter(t=>(!category||t.family===category)&&(test(t.id,t.name,t.family)||key===t.l+'x'+t.w))
 if(key)rows.sort((a,b)=>+(key===(b.id||b[0]))-+(key===(a.id||a[0])))
 const pages=Math.max(1,Math.ceil(rows.length/25));page=Math.max(0,Math.min(page,pages-1))
 $('#hits').textContent=rows.length.toLocaleString()+' 条记录'
 let h='<div class="sheet"><table><thead><tr>'+(all?['LDraw 编号','目录名称','类型','CAD 外廓 X × Y × Z (mm)']:['外形','编号','规格','单件长 × 宽 (mm)','本体高 (mm)','总高 (mm)','依据','搭建']).map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'
 for(let t of rows.slice(page*25,page*25+25)){
   const i=all?t[0]:t.id
   let fields=all?[esc(t[0]),'<span class="cut">'+esc(t[1])+'</span>',esc(t[3]),t[4]?.join(' × ')||'—']:[brick(t,{Brick:4,Tile:14,Plate:1,Baseplate:2}[t.family]),t.id,spec(t),t.plates?t.length+' × '+t.width:'—',t.body??'—',t.total??'—',t.source,cross[t.id]?'<b class="blue">可用</b>':'—']
   h+='<tr tabindex="0" data-act="detail:'+esc(i)+'">'+fields.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
 }
 $('#result').innerHTML=rows.length?h+'</tbody></table></div>':'<p class="note">没有匹配记录。可切换至全部 CAD 查找变体、别名或异形件。</p>'
 $('#pagenum').textContent='第 '+(page+1)+' / '+pages+' 页'
 $('[data-act=back]').disabled=!page;$('[data-act=forward]').disabled=page+1===pages
}
function act(value){
 const [k,arg]=value.split(':')
 if(['north','east','south','west'].includes(k))return viewWorld(centerX+(k==='east')-(k==='west'),centerZ+(k==='south')-(k==='north'))
 if(k==='close')modal.close()
 if(k==='go')jump(...arg.split(',').map(Number))
 if(k==='part')select(arg,color)
 if(k==='family')select(paletteIDs[arg][0],color)
 if(k==='color'){
  color=Number(arg)
  if(tool==='look'||tool==='remove')tool='add'
  panel(true);renderTools()
 }
 if(k==='detail')detail(arg)
 if(k==='use'){modal.close();change('world');const a=arg.split(',');select(a[0],Number(a[1]))}
 if(k==='turn'){rot=1-rot;renderTools();toast(rot?'已旋转 90°':'已恢复原方向')}
 if(tools.some(t=>t[0]===k))select(selected,color,k)
 if(k==='mode'){mode=arg;category='';page=0;library()}
 if(k==='back'||k==='forward'){page+=k==='back'?-1:1;results();$('#library').scrollTop=0}
 if(k==='blank'||k==='restore'){modal.close();change('world');edit(k==='blank'?B.generate(X,Z).slice(0,1):B.generate(X,Z),true,k==='blank'?'自由地块':'');toast('已更新当前地块，可撤销')}
 if(k==='undo'&&undo.length){redo.push(parts);edit(undo.pop(),false)}
 if(k==='redo'&&redo.length){undo.push(parts);edit(redo.pop(),false)}
 if(k==='next'||k==='prev'){step+=k==='next'?1:-1;guide()}
 if(k==='manual')openManual(currentDoc())
 if(k==='quote')showQuote(currentDoc())
 if(k==='export')exportFile(arg)
 if(k==='stock')$('#stockfile').click()
 if(k==='import')$('#fileInput').click()
}
document.addEventListener('click',ev=>{
 let el=ev.target.closest('[data-act],[data-tab]')
 if(el?.dataset.tab)change(el.dataset.tab)
 else if(el?.dataset.act)act(el.dataset.act)
})
document.addEventListener('keydown',ev=>{
 if(modal.open)return
 if(around){if(ev.key==='Escape')change('world');return}
 if(ev.target.matches('tr')&&ev.key==='Enter')return act(ev.target.dataset.act)
 if(tab!=='world')return
 if(ev.code==='KeyR'&&tool==='add'&&!ev.metaKey&&!ev.ctrlKey)act('turn')
 if(ev.code==='KeyZ'&&(ev.metaKey||ev.ctrlKey)){ev.preventDefault();act(ev.shiftKey?'redo':'undo')}
 if(ev.key==='Escape')act('look')
})
$('#plus').onclick=()=>scene?.scale(1.14);$('#minus').onclick=()=>scene?.scale(1/1.14)
$('#reset').onclick=()=>scene?.reset();$('#top').onclick=()=>scene?.top()
$('#overview').onclick=()=>around?change('world'):viewWorld(X,Z)
$('#shelf').onclick=openShelf
$('#map').onclick=mapView;$('#files').onclick=files;$('#order').onclick=order
$('#random').onclick=()=>{
 let x,z
 do{x=Math.floor(Math.random()*20001)-10000;z=Math.floor(Math.random()*20001)-10000}while(loc(x,z).kind===loc(X,Z).kind)
 jump(x,z)
}
try{scene=createScene(scenePanel,hover,click)}catch(error){
 console.warn(error);scenePanel.innerHTML='<p style="margin:160px 50px;text-align:center">此浏览器未启用 WebGL，仍可查看零件库、导出清单和打印图册。</p>'
}
const startInStudio=location.hash==='#studio'||location.search==='?studio'
jump(...(storage('last')||[0,0]))

window.addEventListener('hashchange',()=>{if(['#studio','#library'].includes(location.hash))change(location.hash.slice(1))})
if(location.hash==='#library')change('library')
else if(startInStudio)change('studio')
