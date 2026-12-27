// The clinic works on a snapshot. Only explicit physical-test notes are
// saved locally. World coordinates use the same units as StreetArt.kit.
;(function(){
'use strict'
const T=window.THREE,A=window.StreetArt,C=window.StreetClinicCore
const tones=[0x008b84,0xf19b44,0x4282cc,0x9653c9,0xea6679]
const target=0xff8b26,loose=0xe7485a,tied=0x05a58d
function viewport(host,analysis,pick){
 const {doc,report}=analysis,{rows}=report
 const toID=new Map(doc.parts.map((p,i)=>[p,i]))
 const sorted=doc.parts.slice().sort((a,b)=>a.y-b.y)
 const engine=new T.WebGLRenderer({alpha:true,antialias:true})
 let closed=false
 engine.setClearColor(0,0);engine.setPixelRatio(Math.min(devicePixelRatio,2))
 const canvas=engine.domElement
 host.prepend(canvas)
 canvas.setAttribute('aria-label','旋转检查模型。拖动改变视角，轻点可查询单件与它的连接。')
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,260),focus=new T.Vector3()
 const sun=new T.DirectionalLight(0xfff6e6,2.05),rim=new T.DirectionalLight(0xcbdfff,1.17)
 sun.position.set(-23,55,26);rim.position.set(20,17,-32)
 scene.add(sun,rim,new T.HemisphereLight(0xffffff,0xdbedff,1.95))
 const xray=new T.MeshPhongMaterial({transparent:true,opacity:.24,depthWrite:false,shininess:12})
 const cube=new T.BoxGeometry(),edge=new T.EdgesGeometry(cube),pinGeo=new T.SphereGeometry(.165,10,8)
 const outline=new T.LineBasicMaterial({color:0x833915})
 const removed=new T.LineDashedMaterial({color:0xb54234,dashSize:.19,gapSize:.14,depthTest:false,transparent:true})
 const marker=new T.MeshBasicMaterial({color:0xef334b,depthTest:false,transparent:true})
 const strip=new T.MeshBasicMaterial({color:0xf23a44,depthTest:false,transparent:true,opacity:.85})
 const groups=[],extras=[],clickable=[],toFree=[]
 let view='xray',yaw=.44,pitch=.54,zoom=1,drag=null,current,box=[]
 const clear=()=>{
   for(const a of groups)A.dispose(a)
   for(const obj of extras)obj.removeFromParent()
   for(const v of toFree)v.dispose()
   groups.length=extras.length=clickable.length=toFree.length=0
 }
 function addExtra(node,order=2){
   extras.push(node);scene.add(node);node.renderOrder=order
   return node
 }
 function frame(r,hidden=false){
   const g=hidden?edge.clone():edge
   const line=addExtra(new T.LineSegments(g,hidden?removed:outline))
   if(hidden){line.computeLineDistances();toFree.push(g)}
   line.scale.set(r.w,r.h*.4,r.d)
   line.position.set(r.x+r.w/2-8,(r.y+r.h/2)*.4,r.z+r.d/2-8)
 }
 function render(){
   if(closed)return
   const w=host.clientWidth,h=host.clientHeight
   if(!w||!h||!current)return
   const k=w/h,c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw))
   const [x,z,y,dx,dz,dy]=box
   const span=Math.max((dx*c+dz*s)/k,dy*Math.cos(pitch)+(dx*s+dz*c)*Math.sin(pitch))
   const half=(span*.55+.48)/zoom
   Object.assign(cam,{left:-half*k,right:half*k,top:half,bottom:-half})
   focus.set(x,y,z)
   cam.position.set(x+Math.sin(yaw)*Math.cos(pitch)*100,y+Math.sin(pitch)*100,z+Math.cos(yaw)*Math.cos(pitch)*100)
   cam.lookAt(focus);cam.updateProjectionMatrix()
   engine.render(scene,cam)
 }
 function resize(){
   if(closed)return
   if(!host.clientWidth||!host.clientHeight)return
   engine.setSize(host.clientWidth,host.clientHeight,false);render()
 }
 function update(data,mode=view,reset=true){
   clear();current=data;view=mode
   if(reset)zoom=1
   const {hot=[],affected=[],hidden=-1,seam,pins=[],lift,shift=3.4}=data
   const tint=new Map(affected.map(i=>[i,loose]))
   if(lift&&!data.natural)lift.groups.forEach((arr,i)=>arr.forEach(j=>tint.set(j,tones[i%tones.length])))
   for(const i of hot)tint.set(i,target)
   if(data.base!=null&&!hot.includes(data.base)&&data.base!==report.base)tint.set(data.base,tied)
   const active=[],others=[],raised=[]
   for(const p of sorted){
     const i=toID.get(p)
     if(i===hidden)continue
     if(lift&&p.y>=lift.cut.y)raised.push(p)
     else if(tint.has(i))active.push(p)
     else others.push(p)
   }
   const translucent=view!=='all'&&tint.size&&!lift
   function build(parts,dim=false,offset=0){
     if(!parts.length)return
     const group=A.kit(parts,true)
     group.position.y=offset
     group.traverse(m=>{
       if(!m.isInstancedMesh)return
       clickable.push(m)
       const fog=new T.Color(0xbad2dd),paint=new T.Color()
       if(dim&&translucent)m.material=xray
       m.userData.refs.forEach((p,k)=>{
         const id=toID.get(p),colour=tint.get(id)
         if(colour!==undefined)paint.setHex(colour)
         else{
           m.getColorAt(k,paint)
           if(tint.size)paint.lerp(fog,dim&&translucent?.65:.35)
         }
         m.setColorAt(k,paint)
       })
       m.instanceColor.needsUpdate=true
     })
     groups.push(group);scene.add(group)
   }
   if(view==='all'&&!lift&&hidden===-1)build(sorted)
   else{build(others,true);build(active);build(raised,false,shift)}
   if(hot.length<90)for(const id of hot)if(id!==hidden)frame(rows[id])
   if(hidden>=0)frame(rows[hidden],true)
   if(pins.length&&(lift||pins.length<=80)){
     const dots=addExtra(new T.InstancedMesh(pinGeo,marker,pins.length),5)
     const m=new T.Matrix4()
     pins.forEach(([k,y],i)=>dots.setMatrixAt(i,m.makeTranslation(k%16-7.5,y*.4+.1,(k>>4)-7.5)))
     dots.instanceMatrix.needsUpdate=true;toFree.push(dots)
   }
   if(seam){
     const s=seam,u=(s.to+s.from)/2-8,flat=s.axis==='x'
     const gap=addExtra(new T.Mesh(cube,strip),6)
     gap.position.set(flat?s.plane-8:u,(s.top+s.bottom)*.2,flat?u:s.plane-8)
     gap.scale.set(flat?.10:s.to-s.from+.12,(s.top-s.bottom)*.4,flat?s.to-s.from+.12:.10)
   }
   const whole=(report.summary.height*.4)+(lift?shift:0)
   box=[0,0,whole/2,16,16,whole]
   const selected=hot.length&&view==='focus'&&!lift
   if(selected){
     let left=16,right=0,top=0,bottom=120,back=16,front=0
     for(const i of hot){
       const r=rows[i]
       left=Math.min(left,r.x);right=Math.max(right,r.x+r.w)
       back=Math.min(back,r.z);front=Math.max(front,r.z+r.d)
       bottom=Math.min(bottom,r.y);top=Math.max(top,r.y+r.h)
     }
     box=[(left+right)/2-8,(back+front)/2-8,(bottom+top)*.2,
       Math.max(4,right-left+2.6),Math.max(4,front-back+2.6),Math.max(3,(top-bottom)*.4+2.8)]
   }
   resize()
 }
 function control(op){
   if(op==='reset'){yaw=.44;pitch=.54;zoom=1}
   if(op==='top'){yaw=0;pitch=Math.PI/2-.001;zoom=1}
   if(op==='plus'||op==='minus')zoom=Math.max(.6,Math.min(4,zoom*(op==='plus'?1.22:1/1.22)))
   render()
 }
 const observer=new ResizeObserver(resize);observer.observe(host)
 const ray=new T.Raycaster()
 function clicked(e){
   const b=canvas.getBoundingClientRect()
   ray.setFromCamera(new T.Vector2((e.clientX-b.left)*2/b.width-1,1-2*(e.clientY-b.top)/b.height),cam)
   const hits=ray.intersectObjects(clickable,false).filter(h=>toID.get(h.object.userData.refs[h.instanceId])!==report.base)
   const hit=hits.find(h=>h.object.material!==xray)||hits[0]
   if(hit)pick(toID.get(hit.object.userData.refs[hit.instanceId]))
 }
 canvas.onpointerdown=e=>{
   if(drag)return
   canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false}
 }
 canvas.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true
   if(!drag.moved)return
   yaw=drag.yaw+(drag.x-e.clientX)*.011
   pitch=Math.min(Math.PI/2-.001,Math.max(.06,drag.pitch+(e.clientY-drag.y)*.009))
   render()
 }
 canvas.onpointerup=e=>{if(e.pointerId===drag?.id&&!drag.moved)clicked(e);drag=null}
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.6,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));render()}
 function close(){
   if(closed)return
   closed=true
   clear();observer.disconnect()
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onlostpointercapture=canvas.onwheel=null
   for(const obj of [cube,edge,pinGeo,outline,removed,marker,strip,xray])obj.dispose()
   canvas.remove();engine.dispose();engine.forceContextLoss()
 }
 return {close,control,update}
}
const priority=['','优先','复核','观察']
const outcomes=['未记录','暂未发现问题','有松动或偏转','需要改版','待复测']
const noteText=v=>Array.from(String(v||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,120).join('')
const addr=r=>'#'+(r.index+1)+' · '+r.address+' · 第 '+r.step+' 步'
const partName=r=>B.colors[r.color]+' '+B.names[r.kind]+' '+B.types[r.id].w+'×'+B.types[r.id].l
function paper(report,esc){
 const {summary:s,revision,name,findings,rows,interfaces}=report
 const whole=report.test_notes?.find(r=>r.finding===0)
 const item=(v,i)=>{
   const list=v.type==='neck'?v.targets.slice(0,1):v.targets
   const saved=report.test_notes?.find(r=>r.finding===i+1)
   const record=saved?'本机手记　'+esc(saved.result)+'　'+esc(saved.comment)+'　'+esc(saved.date):'记录'
   const pieces=list.map(n=>{const r=rows[n];return '<li>'+esc(addr(r))+'　'+esc(partName(r))+'　元素 '+esc(r.element)+'</li>'}).join('')
   return '<section><h3>□ '+(i+1)+'　'+priority[v.priority]+' · '+esc(v.title)+'</h3><p>'+esc(v.why)+'</p><ul>'+pieces+
     '</ul><p><b>试拼建议</b>　'+esc(v.fix)+'</p><p class="record">'+record+'</p></section>'
 }
 const levels=interfaces.filter(q=>!q.crossing).map(q=>'<tr><td>'+(q.y+1)+'</td><td>'+q.count+'</td><td>'+q.groups+'</td><td>'+q.contacts+'</td><td>'+q.spanX+' × '+q.spanZ+'</td></tr>').join('')
 const parts=rows.filter(r=>r.detached>0).sort((a,b)=>b.detached-a.detached||a.index-b.index).slice(0,12)
 return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(name)+' · 试拼表</title>'+
 '<style>body{font:14px/1.55 system-ui;color:#153247;padding:20px;max-width:800px;margin:auto}h1{font-size:23px}h2{font-size:18px;border-top:2px solid #153247;padding-top:10px}h3{font-size:15px;color:#08695c}p,h3,ul{margin:6px 0}ul{padding-left:20px}section{padding:8px 0;break-inside:avoid}.record{border-bottom:1px dotted #789;color:#789;padding:4px 0}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:5px;border-bottom:1px solid #d1dbe2}footer{margin:20px 0;color:#526475} @media print{body{font-size:10pt;padding:0}h2{break-after:avoid}tr{break-inside:avoid}} @page{size:A4;margin:15mm}</style>'+
 '<body><h1>'+esc(name)+' · 数字试拼表</h1><p>版本 '+revision+' · '+s.pieces+' 件 · '+s.steps+' 步 · '+s.crossed+' 件跨接多块下层积木。</p>'+
 '<p>优先 '+s.priority+' 项　复核 '+s.review+' 项　观察 '+s.notes+' 项。面向正门，左后为 A1。井号为图纸件序，从 1 开始。</p><p>'+esc(report.rules.limit)+'</p>'+
 (whole?'<p>整体实拼手记　'+esc(whole.result)+'　'+esc(whole.comment)+'　'+esc(whole.date)+'</p>':'')+
 '<h2>按位置试拼</h2>'+(findings.map(item).join('')||'<p>本次规则未命中，仍需实物验证。</p>')+
 '<h2>假设移除单件后与底板失联的数量</h2><p>最多列出 12 项。只是连接图推演，不表示能够直接取出。</p><ul>'+
 (parts.map(r=>'<li>'+esc(addr(r))+'　'+r.detached+' 件分成 '+r.groups+' 组</li>').join('')||'<li>没有其他件失联。</li>')+
 '</ul><h2>不穿过零件的横向分界</h2><p>上部多于一组时不能作为整体提起。连成一组也需试拼验证。</p><table><thead><tr><th>起始板层</th><th>上部件数</th><th>独立组数</th><th>扣点</th><th>分布格数</th></tr></thead><tbody>'+
 levels+'</tbody></table><footer>'+Object.values(report.rules).map(t=>'<p>'+esc(t)+'</p>').join('')+'</footer></body></html>'
}
function savePaper(report,esc){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([paper(report,esc)],{type:'text/html;charset=utf-8'}))
 a.download='试拼表-'+report.revision+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
}
window.streetClinic=function({show,hide,icon,esc,notice,download,guide,cleanup,read,store}){
 const button=(id,text,glyph='',cls='',attrs='')=>'<button data-clinic="'+id+'" class="'+cls+'" '+attrs+'>'+(glyph?icon(glyph):'')+text+'</button>'
 const tool=(id,name,glyph)=>button(id,'',glyph,'clIcon','aria-label="'+name+'" title="'+name+'"')
 const stat=(n,label)=>'<div><b>'+n+'</b><small>'+label+'</small></div>'
 function open(work,back,example=null,restore={}){
   const analysis=C.analyze(work),{doc,report}=analysis
   const {rows,summary:s,interfaces,findings,base}=report
   const use=example!==null
   const localNotes=!use&&read&&store,noteKey='clinic-notes-v1:'+doc.revision
   const signature=i=>{
     if(i===-1)return JSON.stringify([doc.revision,rows.length,s.steps,s.contacts])
     const f=findings[i]
     return JSON.stringify([f.type,f.title,f.targets.map(k=>[k,...Object.values(doc.parts[k])])])
   }
   function notes(){
     const records=localNotes?read(noteKey,{}):{}
     const valid={}
     for(let i=-1;i<findings.length;i++){
       const r=records?.[i]
       if(!r||!Number.isInteger(r.outcome)||!outcomes[r.outcome]||!r.outcome||r.key!==signature(i))continue
       valid[i]={key:r.key,outcome:r.outcome,comment:noteText(r.comment),date:noteText(r.date)}
     }
     return valid
   }
   let batch=notes()
   const exportReport=()=>({...report,test_notes:Object.entries(notes()).map(([i,r])=>({
     finding:Number(i)+1,scope:Number(i)===-1?'作品整体':'检查项',result:outcomes[r.outcome],comment:r.comment,date:r.date
   }))})
   const order=rows.filter(r=>r.index!==base).sort((a,b)=>b.detached-a.detached||a.step-b.step||a.index-b.index)
   const safePlanes=interfaces.filter(c=>!c.crossing)
   const focusPlane=safePlanes.find(c=>c.groups===1&&c.count>=4&&c.count<=s.pieces*.40)||safePlanes.find(c=>c.groups===1&&c.count>=3)||safePlanes.at(-1)||interfaces[0]
   let tab=restore.tab||'issues',issue=restore.issue||0,selected=restore.selected??order[0].index,level=restore.level??focusPlane.y
   let view=restore.view||'all',hidden=false,scene=null,closed=false,natural=false,mark=false
   const summary='<div class="clStats">'+stat(s.pieces,'总件数')+stat(s.crossed,'跨层搭接')+stat(s.priority,'优先试拼')+stat(s.review,'需要复核')+stat(s.notes,'观察记录')+'</div>'
   const tabs='<div class="clTabs">'+button('issues','检查 '+findings.length,'list-checks')+button('piece','抽件','box')+button('levels','分层','move-3d')+'</div>'
   const preview='<div class="clStage"><div id="cl3D"><div class="clZoom">'+tool('plus','放大','plus')+tool('minus','缩小','minus')+tool('reset','回正','rotate-ccw')+'</div>'+
    '<div class="clTag" id="clTag"></div></div><div class="clViews" id="clWhole">'+button('all','整栋')+button('xray','透视')+button('focus','定位','target')+button('top','俯视','grid-2x2')+'</div>'+
    '<div class="clViews" id="clLayerTools" hidden>'+button('collapse','合拢')+button('natural','原色')+button('mark','扣点')+button('overhead','俯视','grid-2x2')+'</div>'+
    '<div class="clLegend" id="clLegend"></div></div>'
   const help='<details class="clHelp"><summary>检查依据与报告下载 · '+report.revision+'</summary>'+
     '<p>按底板左后角 A1 找到位置，面向正门。零件序号从 1 开始。跨层搭接表示同一件扣到多件下层积木。</p>'+
     Object.values(report.rules).map(v=>'<p>'+esc(v)+'</p>').join('')+
     '<div class="clTools">'+button('json','详细数据 JSON','download')+button('sheet','打印试拼表','printer')+'</div></details>'
   const trial=use?'<div class="clTrial"><div><b>对照试验</b><small>'+(example?'长砖跨缝，另加一处支点。':'墙体齐缝，黄板只扣住一格。')+'</small></div>'+button('switch',example?'看原版':'看加固版','rotate-cw')+'</div>':''
   const body='<div class="clBox">'+trial+summary+'<div class="clMain">'+preview+'<div class="clSide">'+tabs+'<div id="clRead" aria-live="polite"></div></div></div>'+
      '<small>拖动旋转，点积木查单件。仅分析数字连接关系，实际强度需试拼。</small>'+help+'</div>'
   const foot='<div class="clFoot">'+button('back','返回','chevron-left')+(use?'':button('sample','试验墙','hammer'))+
    button('guide','跟拼','boxes')+button('sheet','导出试拼表','file-down','primary')+'</div>'
   show(doc.name+' · 试拼诊所',body,foot,true)
   const pop=document.querySelector('#pop')
   pop.classList.add('clinic')
   const $=q=>pop.querySelector(q)
   const by=k=>$('[data-clinic="'+k+'"]')
   const resume=()=>open(doc,back,example,{tab,issue,selected,level,view})
   function act(fn){
     try{fn()}catch(e){notice(e.message)}
   }
   function choose(i){
     if(!rows[i]||i===base)return
     tab='piece';selected=i;hidden=false
     if(view==='all')view='xray'
     render()
   }
   try{scene=viewport($('#cl3D'),analysis,i=>act(()=>choose(i)))}
   catch(e){$('#cl3D').innerHTML='<p>三维视图暂不可用。仍可逐项查看位置和下载报告。</p>'}
   function display(data,tag,legend){
     $('#clTag').textContent=tag
     $('#clLegend').innerHTML=legend
     $('#clWhole').hidden=!!data.lift
     $('#clLayerTools').hidden=!data.lift
     for(const k of ['all','xray','focus']){
       by(k).disabled=!data.hot?.length&&k==='focus'
       by(k).setAttribute('aria-pressed',view===k)
     }
     scene?.update(data,data.lift?'all':view)
   }
   const pinLegend='<span class="clMark clRed">扣点</span>'
   const amber='<span class="clMark clAmber">选中件</span>'
   const affected='<span class="clMark clRed">失联件</span>'
   const meta=r=>'<div class="clMeta"><b>'+esc(partName(r))+'</b><span>'+esc(addr(r))+'</span><small>第 '+(r.y+1)+' 板层 · '+esc(r.id)+' · 元素 '+esc(r.element)+'</small></div>'
   function entry(){
     if(!localNotes)return ''
     const r=batch[findings.length?issue:-1],count=Object.keys(batch).length
     return '<details class="clEntry"><summary>'+(findings.length?'实拼记录 · '+count+' / '+findings.length:'整体实拼记录')+(r?' · '+outcomes[r.outcome]:'')+'</summary>'+
       '<small>按本版本和检查项保存到本机。导出时会写入报告。</small>'+
       '<select aria-label="实拼结果" id="clResult">'+outcomes.map((v,i)=>'<option value="'+i+'" '+(i===r?.outcome?'selected':'')+'>'+(i?v:'未记录 / 清除记录')+'</option>').join('')+'</select>'+
       '<input id="clComment" aria-label="试拼说明" maxlength="120" value="'+esc(r?.comment||'')+'" placeholder="例如 左半边轻压后有松动">'+
       button('record','保存本机记录','save')+'<small id="clSaved" role="status">'+esc(r?.date||'')+'</small></details>'
   }
   function saveEntry(){
     const i=findings.length?issue:-1,latest=notes(),outcome=Number($('#clResult').value),comment=noteText($('#clComment').value)
     const message=s=>{$('#clSaved').textContent=s}
     if(JSON.stringify(latest[i])!==JSON.stringify(batch[i]))return message('其他页面更新了本项。请重新打开检查。')
     if(!outcomes[outcome]||(!outcome&&comment))return message('请选择结果。清除记录时也请清空说明。')
     if(outcome)latest[i]={key:signature(i),outcome,comment,date:new Date().toLocaleDateString('zh-CN')}
     else delete latest[i]
     if(store(noteKey,latest)){
       batch=latest
       $('.clEntry').outerHTML=entry()
       $('.clEntry').open=true
       message(outcome?'本机已保存 · '+batch[i].date:'本项记录已清除')
     }
   }
   function stepper(id,list,index,label){
     return '<div class="clStep">'+tool('prev','上一项','chevron-left')+
      '<select id="'+id+'" aria-label="选择'+label+'">'+list.map((item,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+esc(item)+'</option>').join('')+'</select>'+
      tool('next','下一项','chevron-right')+'</div>'
   }
   function issuePanel(){
     if(!findings.length){
       display({hot:[]},'完整模型','<span>原色显示 · 点击可查看单件</span>')
       return '<div class="clEmpty">'+icon('circle-check')+'<b>当前规则未发现明显疑点</b><p>有 '+s.crossed+' 件扣在两块以上的下层积木上。还可以检查哪些零件不能直接抽走，或者试着分开楼层。</p>'+button('levels','试试分层','move-3d')+'</div>'+entry()
     }
     const f=findings[issue],r=rows[f.targets[0]],neck=f.type==='neck'
     const hot=neck?[r.index]:f.targets,pins=f.seam?[]:hot.flatMap(i=>rows[i].pins.map(k=>[k,rows[i].y]))
     const data={hot,pins,seam:f.seam}
     let legend=amber+(f.seam?'<span class="clMark clRed">通缝</span>':pins.length<=80?pinLegend:'')
     if(neck){
       data.base=f.targets[1];data.affected=analysis.removal(r.index).flat()
       legend='<span class="clMark clAmber">入口件</span><span class="clMark clRed">所连上部</span>'+(data.base===base?'':'<span class="clMark clGreen">下方支点</span>')
     }
     display(data,f.seam?'通缝 · '+(f.seam.bottom+1)+'–'+f.seam.top+' 板层':addr(r),legend)
     const options=findings.map((v,i)=>(i+1)+' / '+findings.length+' · '+priority[v.priority]+' · '+v.title)
     const related=hot.length>1?'<div class="clTargets">'+hot.slice(0,12).map(i=>button('select'+i,'#'+(i+1))).join('')+(hot.length>12?'<small>共 '+hot.length+' 件</small>':'')+'</div>':''
     return stepper('clIssue',options,issue,'检查项')+
      '<div class="clNotice tier'+f.priority+'"><small>'+priority[f.priority]+' · 第 '+r.step+' 步</small><b>'+esc(f.title)+'</b><p>'+esc(f.why)+'</p></div>'+
      '<div class="clFix"><b>怎么试</b><p>'+esc(f.fix)+'</p></div>'+meta(r)+related+
      button('trace','查看 #'+(r.index+1)+' 的连接','target','clCTA')+entry()
   }
   function piecePanel(){
     const r=rows[selected],parts=analysis.removal(selected).flat()
     const data={hot:[selected],affected:parts,hidden:hidden?selected:-1}
     display(data,addr(r),(hidden?'<span class="clMark clDot">虚线为原位置</span>':amber)+(parts.length?affected:'<span>其余件仍连到底板</span>'))
     const i=order.indexOf(r)
     const head=stepper('clPiece',order.map(t=>'#'+(t.index+1)+' · '+t.address+' · 失联 '+t.detached+' 件'),i,'单件')
     const cause=r.covered?'有 '+r.covered+' 格正上方存在其他零件。这是抽掉后的推演，不能直接向上拿。':'上方未发现遮挡。实际能否取出仍看扣合和拿取空间。'
     const text=parts.length?'假设移走这件，另有 '+parts.length+' 件与底板失去连接，分成 '+r.groups+' 组。':'假设移走这件，其他积木仍然有通到底板的扣合路径。'
     return head+meta(r)+'<div class="clNums">'+stat(r.pins.length+' / '+r.area,'扣点 / 底格')+stat(r.parents.length,'接到下方')+stat(r.children.length,'接到上方')+'</div>'+
       '<div class="clNotice tier'+(parts.length?2:3)+'"><b>'+text+'</b><p>'+cause+'</p></div>'+
       '<small>按失联数量排列。这里只检查连接，不判定是否会倒塌。</small>'+
       button('hidePart',hidden?'放回这一件':'模拟移除这一件',hidden?'undo-2':'move-3d','clCTA')
   }
   function planePanel(){
     const {cut,through,groups,pins}=analysis.lift(level)
     const idx=interfaces.indexOf(cut)
     const head=stepper('clLevel',interfaces.map(c=>'第 '+(c.y+1)+' 板层 · '+(c.crossing?'穿过 '+c.crossing+' 件':c.groups+' 组 / '+c.count+' 件')),idx,'分层')
     const label='第 '+(level+1)+' 板层起 · '+(level*3.2).toFixed(1)+' mm'
     if(through.length){
       display({hot:through},label,'<span class="clMark clAmber">穿过切面的零件</span>')
       return head+'<div class="clNotice tier2"><b>这层不能直接抬起</b><p>切面穿过 '+through.length+' 件完整积木。先换一处没有穿件的分界。</p></div>'+meta(rows[through[0]])+
        button('clearLevel','跳到完整分界','move-3d','clCTA')
     }
     const many=groups.length>1,slim=cut.contacts<4||Math.min(cut.spanX,cut.spanZ)<2
     by('collapse').textContent=closed?'抬起':'合拢'
     by('natural').setAttribute('aria-pressed',natural)
     by('mark').setAttribute('aria-pressed',mark)
     const legend=natural?'<span>原件配色</span>':'<span class="clMark clGreen">上部按组着色</span>'+(groups.length>5?'<span>5 色轮用</span>':'')
     display({hot:[],lift:{cut,groups},shift:closed?0:3.4,natural,pins:mark?pins.map(k=>[k,level]):[]},label,legend+(mark?pinLegend:''))
     const title=many?'上部会分成 '+groups.length+' 组':'上部连成一组'
     const info=many?'撤去下部连接后，上部各组之间没有扣合路径。要整层搬运，可让同一块横板跨过两组。':
       slim?'分界扣点偏少或集中成一排。试拼时检查晃动，并托住底面。':'仍要确认接口松紧、施力位置和取出空间。先用实物测试能否分离。'
     const chips=groups.slice(0,8).map((g,i)=>'<span>'+(natural?'第 '+(i+1)+' 组 ':'<i style="background:#'+tones[i%5].toString(16).padStart(6,'0')+'"></i>')+g.length+' 件</span>').join('')
     return head+'<div class="clNums">'+stat(cut.count,'上部件数')+stat(cut.contacts,'分界扣点')+stat(cut.spanX+'×'+cut.spanZ,'分布格数')+'</div>'+
       '<div class="clNotice tier'+(many||slim?2:3)+'"><b>'+title+'</b><p>'+info+'</p></div>'+
       '<div class="clChips">'+chips+(many&&groups.length>8?'<small>另有 '+(groups.length-8)+' 组</small>':'')+'</div>'+
       '<small>分界从 '+(level*3.2).toFixed(1)+' mm 处开始。抬起距离只作示意。</small>'
   }
   function render(){
     for(const k of ['issues','piece','levels'])by(k).setAttribute('aria-pressed',k===tab)
     $('#clRead').innerHTML=tab==='issues'?issuePanel():tab==='piece'?piecePanel():planePanel()
     const gap=$('#cl3D').getBoundingClientRect().top-$('.head').getBoundingClientRect().bottom
     if(gap<-25)pop.scrollTop=Math.max(0,pop.scrollTop+gap-4)
   }
   function go(i){
     if(tab==='issues')issue=(i+findings.length)%findings.length
     if(tab==='piece'){selected=order[(i+order.length)%order.length].index;hidden=false}
     if(tab==='levels')level=interfaces[(i+interfaces.length)%interfaces.length].y
     render()
   }
   function event(e){
     const k=e.target.closest('[data-clinic]')?.dataset.clinic
     if(!k)return
     act(()=>{
       if(k==='back')return back?back():hide()
       if(k==='sample')return demo(resume)
       if(k==='switch')return open(C.example(!example),back,!example)
       if(k==='guide')return guide(doc,resume)
       if(k==='sheet')return savePaper(exportReport(),esc)
       if(k==='json')return download(exportReport(),'试拼报告-'+report.revision)
       if(k==='record')return saveEntry()
       if(k==='trace')return choose(findings[issue].targets[0])
       if(k.startsWith('select'))return choose(Number(k.slice(6)))
       if(k==='hidePart'){hidden=!hidden;return render()}
       if(k==='collapse'){closed=!closed;return render()}
       if(k==='mark'){mark=!mark;return render()}
       if(k==='natural'){natural=!natural;return render()}
       if(k==='overhead')return scene?.control('top')
       if(k==='clearLevel'){level=focusPlane.y;return render()}
       if(['plus','minus','reset','top'].includes(k))return scene?.control(k)
       if(['issues','piece','levels'].includes(k)){tab=k;hidden=false;return render()}
       if(['xray','focus','all'].includes(k)){view=k;return render()}
       if(k==='prev'||k==='next')return go($('.clStep select').selectedIndex+(k==='prev'?-1:1))
     })
   }
   const change=e=>{if(e.target.matches('#clRead .clStep select'))act(()=>{go(e.target.selectedIndex);$('.clStep select')?.focus({preventScroll:true})})}
   pop.addEventListener('click',event);pop.addEventListener('change',change)
   cleanup(()=>{
     pop.removeEventListener('click',event);pop.removeEventListener('change',change)
     pop.classList.remove('clinic');scene?.close()
   })
   render()
 }
 function inspect(work,back){try{open(work,back)}catch(e){notice(e.message)}}
 function demo(back){try{open(C.example(),back,false)}catch(e){notice(e.message)}}
 return {inspect,demo}
}
})()
