// A reversible, multi-stroke draft. Changes stay local up to the explicit commit.
function streetDrawPanel({show,hide,esc,btn,icon,money,notice,cleanup,saveEdit,editing,download}){
 const D=StreetDraw,$=s=>document.querySelector(s)
 let active=null
 const opens=(op,field,values,name,current)=>'<label>'+name+'<select id="'+op+'" data-param="'+field+'">'+Object.entries(values).map(([key,value])=>'<option value="'+key+'" '+(String(current)===key?'selected':'')+'>'+value+'</option>').join('')+'</select></label>'
 function open(){
  const lot=editing();if(!lot)return
  const version=lot.version,base=lot.parts.slice(),n=base.length
  const cost=parts=>StreetAPI.estimate(parts).unit_cents
  const p={mode:n===1?'house':'paint',main:n===1?19:4,trim:1,count:n===1?2:1,turn:0}
  p.box=D.presets[p.mode].slice()
  const strokes=[],future=[]
  let head=base,candidate,drag,task,previewOn=true,stale=false
  const quote=cost(base),before=streetReview(base)
  const mk=(id,s,g='',cls='',key='')=>'<button data-stroke="'+id+'" class="'+cls+'" '+key+'>'+(g?icon(g):'')+s+'</button>'
  const colorNames=Object.fromEntries(B.swatches.map(c=>[c,B.colors[c]]))
  show('速建画板 · '+lot.name,
   '<div id="drawWorkspace"><div class="drawFrame"><div id="drawView"><canvas></canvas><div class="drawLens">'+mk('front','正面','rotate-ccw','small')+mk('rear','背面','rotate-3d','small')+mk('top','俯视','grid-2x2','small')+'</div><span id="drawBadge"></span></div><div id="drawSummary"></div></div>'+
   '<div class="drawPad"><div class="drawOptions">'+opens('drawMode','mode',D.modes,'画什么',p.mode)+'<label id="drawHeight">层数<select id="drawCount"></select></label>'+
   opens('drawColor','main',colorNames,'主色',p.main)+opens('drawTrim','trim',colorNames,'点缀',p.trim)+
   '<div class="drawAdjust">'+mk('turn','转向','rotate-cw','small')+mk('reset','示例范围','target','small')+'</div></div>'+
   '<div class="drawMap"><canvas width="544" height="544" id="drawMap" aria-label="按住并拖动画框，底边朝向街道，也可用坐标数字"></canvas>'+
   '<div class="drawNumber">'+['左列','后排','宽度','深度'].map((s,i)=>'<label>'+s+'<input type="number" min="1" max="16" id="drawN'+i+'"></label>').join('')+'</div></div></div></div>'+
   '<div class="drawRow"><div class="row">'+mk('prev','撤销','undo-2','small')+mk('redo','重做','redo-2','small')+mk('export','备份','download','small')+'</div>'+
   '<p id="drawStatus"></p></div>',
   mk('close','取消','chevron-left')+mk('layer','叠下一笔','plus')+mk('commit','应用到地块','check','sun'),true)
  const pop=$('#pop'),host=$('#drawView'),canvas=$('#drawMap'),ctx=canvas.getContext('2d')
  pop.classList.add('drawBook')
  const view=kitViewer(host)
  const control=k=>$('[data-stroke="'+k+'"]')
  const axes=()=>[0,1,2,3].map(i=>$('#drawN'+i))
  function styles(){
   const house=p.mode==='house'||p.mode==='loft'
   const cap=house?3:['solid','room'].includes(p.mode)?10:1
   p.count=Math.min(p.count,cap)
   $('#drawHeight').firstChild.nodeValue=house?'层数':'砖高'
   $('#drawCount').disabled=cap===1
   $('#drawCount').innerHTML=Array.from({length:cap},(_,i)=>'<option value="'+(i+1)+'">'+(cap===1?'自动':(i+1))+'</option>').join('')
   $('#drawCount').value=p.count
   $('#drawTrim').disabled=!['house','loft','room','stair'].includes(p.mode)
   $('#drawColor').disabled=p.mode==='take'
   for(const key of ['drawColor','drawTrim']){
    const s=$('#'+key)
    s.style.setProperty('--ds',LIB.e.colors[s.value].hex)
   }
   control('turn').disabled=['paint','take','tile','solid','plate','room'].includes(p.mode)
  }
  function chart(){
   const {last}=B.check(head),{x,z,w,d}=D.rect(p.box)
   ctx.clearRect(0,0,544,544)
   ctx.fillStyle='#dfeaf1';ctx.fillRect(16,16,512,512)
   ctx.fillStyle='#597180';ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
   for(let a=0;a<16;a++){
    ctx.fillText(String.fromCharCode(a+65),32+32*a,8)
    ctx.fillText(String(a+1),8,32+32*a)
   }
   for(let i=0;i<256;i++){
    const top=last[i],xx=16+(i%16)*32,zz=16+Math.floor(i/16)*32
    ctx.fillStyle=top?.part.y?LIB.e.colors[top.part.color].hex:'#cbdde6'
    ctx.fillRect(xx+1,zz+1,30,30)
    if(B.types[top.part.id].family!=='Tile'){
     ctx.beginPath();ctx.arc(xx+16,zz+16,9,0,Math.PI*2)
     ctx.fillStyle='#fff4';ctx.fill()
    }
   }
   ctx.fillStyle=previewOn?'#2c83fb4a':'#0000'
   ctx.fillRect(16+x*32,16+z*32,w*32,d*32)
   if(previewOn)for(const [radius,c] of [[8,'#fff'],[4,'#095ad2']]){
    ctx.lineWidth=radius;ctx.strokeStyle=c;ctx.strokeRect(16+x*32,16+z*32,w*32,d*32)
   }
   ctx.fillStyle='#617f96';ctx.font='bold 15px system-ui';ctx.fillText('街 道',272,537)
   axes().forEach((el,i)=>el.value=[x+1,z+1,w,d][i])
  }
  function plan(){
   if(!host.isConnected)return
   let parts=head,err=''
   candidate=null
   if(previewOn)try{candidate=D.build(head,p);parts=candidate.parts}catch(e){err=e.message}
   const {max}=B.check(parts),report=streetReview(parts)
   view.update({ranges:[parts],check:{max}})
   const dw=parts.length-n,delta=cost(parts)-quote,{x,z,w,d}=D.rect(p.box)
   $('#drawSummary').innerHTML='<div><b>'+parts.length+' 件</b><small>共计 '+(dw>=0?'+':'')+dw+' 件</small></div><div><b>'+money(quote+delta)+'</b><small>演示差额 '+(delta<0?'−':'+')+money(Math.abs(delta))+'</small></div><div><b>'+report.checks.length+' 处</b><small>建议试拼 · 原 '+before.checks.length+'</small></div>'
   $('#drawBadge').textContent=previewOn?(String.fromCharCode(65+x)+(z+1)+'　'+w+' × '+d+'　'+(!err?(candidate.edits+' 件变化'):'范围待调整')):'已叠 '+strokes.length+' 笔'
   const tip=stale?'同伴刚更新了地块。请先备份草图再退出。':err||(!previewOn?'上一笔已加入草图。拖动方格或切换工具，继续设计。':p.mode==='paint'||p.mode==='take'?'选框碰到的可见整件会一起变化，起始板保留。':'按住方格拖动，预览会跟着变。正门朝'+['下','左','上','右'][p.turn]+'。')
   $('#drawStatus').textContent=tip
   $('#drawStatus').className=err||stale?'drawBad':''
   control('layer').disabled=!candidate||!!err||stale||strokes.length>=40
   control('commit').disabled=!!err||stale||B.revision(parts)===B.revision(base)
   control('prev').disabled=!strokes.length;control('redo').disabled=!future.length
  }
  function sync(now=false){
   cancelAnimationFrame(task);chart()
   if(now)plan()
   else task=requestAnimationFrame(plan)
  }
  function mutate(){
   previewOn=true;styles();sync(true)
  }
  function setShape(){
   const mode=$('#drawMode').value
   if(p.mode!==mode){p.mode=mode;p.box=D.presets[mode].slice();p.turn=0}
   p.count=+$('#drawCount').value||1
   p.main=+$('#drawColor').value;p.trim=+$('#drawTrim').value
   mutate()
  }
  function byNumber(){
   const [x,z,w,d]=axes().map(el=>Math.max(1,Math.min(16,Math.floor(+el.value)||1)))
   p.box=[x-1,z-1,Math.min(15,x+w-2),Math.min(15,z+d-2)]
   mutate()
  }
  function cell(e){
   const r=canvas.getBoundingClientRect()
   return [[e.clientX-r.x,r.width],[e.clientY-r.y,r.height]].map(([u,v])=>Math.max(0,Math.min(15,Math.floor(u/v*17-.5))))
  }
  canvas.onpointerdown=e=>{
   if(drag||e.button!==0)return
   canvas.setPointerCapture(e.pointerId);previewOn=true
   drag={start:cell(e),id:e.pointerId};p.box=[...drag.start,...drag.start];sync()
  }
  canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const v=cell(e)
   if(v[0]!==p.box[2]||v[1]!==p.box[3]){p.box=[...drag.start,...v];sync()}
  }
  canvas.onlostpointercapture=()=>{drag=null;sync(true)}
  function act(e){
   const a=e.target.closest('[data-stroke]')?.dataset.stroke
   if(!a)return
   if(a==='close')return hide()
   if(['top','front','rear'].includes(a))return view.setMode(a)
   if(a==='reset'){p.box=D.presets[p.mode].slice();return mutate()}
   if(a==='turn'){
    const {x,z,w,d}=D.rect(p.box),X=Math.max(0,Math.min(16-d,Math.round(x+(w-d)/2))),Z=Math.max(0,Math.min(16-w,Math.round(z+(d-w)/2)))
    p.turn=(p.turn+1)%4;p.box=[X,Z,X+d-1,Z+w-1];return mutate()
   }
   if(a==='prev'&&strokes.length){future.push(head);head=strokes.pop();previewOn=false;return sync(true)}
   if(a==='redo'&&future.length){strokes.push(head);head=future.pop();previewOn=false;return sync(true)}
   const parts=candidate?.parts||head
   const name=n===1&&/^新地块/.test(lot.name)?'我的街角作品':lot.name
   if(a==='export')return download({...B.pack(0,0,parts),name},name+'-速建草稿')
   if(lot!==editing()||version!==lot.version){stale=true;return sync(true)}
   if(a==='layer'&&candidate){
    strokes.push(head);future.length=0;head=candidate.parts;previewOn=false;return sync(true)
   }
   if(a==='commit'){
    hide();saveEdit({name,parts},'add',true)
   }
  }
  for(const el of pop.querySelectorAll('select'))el.onchange=setShape
  for(const el of axes())el.onchange=byNumber
  pop.addEventListener('click',act)
  active={lot,stale:()=>{stale=true;sync(true)}}
  cleanup(()=>{active=null;cancelAnimationFrame(task);pop.removeEventListener('click',act);view.dispose()})
  styles();sync(true)
 }
 return {open,changed(l){if(active?.lot===l)active.stale()}}
}
