// A real 16×16 placard doubles as a game board and a world bookmark.
// Only a checked coordinate can be used. No URL or other command is decoded.
;(function(){
'use strict'
window.streetPortal=function({show,hide,cleanup,travel,where,icon,esc,btn,read,store,stamp,shelf,guide,notice}){
 const $=s=>document.querySelector(s),C=StreetPortal,W=StreetWorld,V=StreetPortalVision,P=StreetPortalPrint
 const names=['白','黑','红','蓝','黄'],tones=['#fffdf5','#172737','#ed3d30','#1975db','#ffcc2c']
 const stageNames=['制门牌','拍照读','九扇窗'],sid='portal-boards-v1'
 const frame=()=>C.postcards.map(([,x,z])=>W.region(x,z))
 const remembered=()=>{
  const data=read(sid,{})
  return Object.fromEntries(Object.entries(data||{}).filter(([k,v])=>/^[0-5]$/.test(k)&&Number.isInteger(v)&&v>0&&v<100000))
 }
 const gate=(x,z)=>C.pack(x,z),loc=c=>{const at=C.unpack(c);return at&&W.region(at.x,at.z)}
 const cellLabel=i=>'第 '+(Math.floor(i/6)+1)+' 行第 '+(i%6+1)+' 格'
 const card=(a,cols=8)=>'<span class="ptTile" style="--cols:'+cols+'">'+a.map(t=>'<i style="--d:'+tones[t]+'"></i>').join('')+'</span>'
 const button=(id,text,kind='',attr='')=>'<button type="button" data-pt="'+id+'" class="'+kind+'" '+attr+'>'+text+'</button>'
 function open(initial,tab=0){
  let mode=tab,paint=2,photo=null,pixels=null,quad=[],capture=false,photoMode=false,readout=null
  let closed=false,epoch=0,feedback='',hintAt=-1,stage=-1,initialMask=0,mask=0,trail=[],undo=[]
  const source=where()
  let design=Array.isArray(initial)&&loc(initial)?initial.slice():gate(source.x,source.z),scan=design.slice()
  let target=design.slice()
  show('拼砖传送门','<div class="ptPanel"><div class="ptTabs">'+stageNames.map((title,i)=>button('tab:'+i,icon(['boxes','camera','grid-2x2'][i])+title)).join('')+'</div>'+
    '<div class="ptMain"><div class="ptLeft"><div class="ptCaption"></div><div id="ptSurface"></div><div id="ptBar"></div></div>'+
    '<div class="ptRight"><div id="ptTools"></div><div id="ptFeedback" role="status"></div><div id="ptAddress"></div></div></div>'+
    '<input id="ptFile" type="file" accept="image/jpeg,image/png,image/webp" hidden></div>','',true)
  const panel=$('.ptPanel'),dialog=$('#pop')
  dialog.classList.add('ptDialog')
  cleanup(()=>{closed=true;epoch++;photo=pixels=readout=null;quad=[]})
  function clearPhoto(){
   epoch++;photo=pixels=readout=null;quad=[];photoMode=false;capture=false
  }
  const current=()=>mode===0?design:mode===1?scan:target
  const solved=()=>mode!==2||mask===0
  function status(message,warn=false){
   feedback=message
   $('#ptFeedback').classList.toggle('warn',warn)
   $('#ptFeedback').textContent=message
   $('#ptFeedback').hidden=!message
  }
  function level(n){
   stage=n
   target=n<0?design.slice():gate(...C.postcards[n].slice(1))
   const position=C.unpack(target)
   initialMask=mask=C.challenge(position.x,position.z,stage<0?4:n+1)
   trail=[];hintAt=-1
  }
  function tabTo(next){
   if(next===1&&mode!==1){scan=design.slice();readout=null}
   if(next===2&&mode!==2){
    const i=C.postcards.findIndex((_,j)=>!remembered()[j])
    level(i<0?0:i)
   }
   mode=next
   if(mode!==1)clearPhoto()
   undo=[]
   render()
  }
  function destination(){
   const node=$('#ptAddress'),at=solved()?loc(current()):null
   if(!at||photoMode){node.innerHTML='';node.hidden=true;return}
   node.hidden=false
   const nickname=source.id===at.id&&source.name!==at.name?source.name:''
   node.innerHTML='<div class="ptDest"><div><small>'+at.title+'　·　'+at.id+'</small><h3>'+esc(at.name)+'</h3></div>'+
    button('go',(source.id===at.id?'回到街上':'前往这里')+icon('arrow-right'),'ptGo')+'</div>'+
    '<div class="ptTake">'+button('shelf',icon('boxes')+'取图纸')+button('print',icon('file-down')+'存纸卡')+button('guide',icon('book-open')+'跟拼')+'</div>'+
    '<p>'+(nickname?'你在「'+esc(nickname)+'」。纸卡印的是这座岛的地名。':'65 件 · 含 16 × 16 底板。')+'门牌只记坐标。要看朋友搭的建筑，先用邀请进入同一世界。</p>'
  }
  function samples(puzzle){
   const won=remembered()
   return '<div class="ptPresets">'+C.postcards.map(([n,x,z],i)=>button((puzzle?'level:':'load:')+i,card(C.grid(gate(x,z)))+'<span>'+n+(puzzle&&won[i]?' ✓':'')+'</span>','','aria-pressed="'+(puzzle?stage===i:loc(design)?.id===x+','+z)+'" title="'+n+' · '+W.region(x,z).title+'"')).join('')+'</div>'
  }
  function draw(){
   const surface=$('#ptSurface'),bar=$('#ptBar')
   const challenge=mode===2,squares=challenge?C.turn(target,mask):current()
   surface.className='';bar.innerHTML=''
   if(photoMode){
    surface.className='ptPhoto'
    surface.innerHTML='<canvas aria-label="按红蓝黑白顺序标记四角"></canvas>'
    bar.innerHTML=button('clear','重新标角')+button('revert','撤回一点')+button('decode',icon('scan')+'按框读取','ptGo',quad.length===4?'':'disabled')
    photoControls()
    return
   }
   let cover=''
   if(challenge){
    cover='<div class="ptSwitch">'+Array.from({length:9},(_,i)=>button('flip:'+i,'',[(mask>>i&1)?'unlit':'',i===hintAt?'ptHint':''].join(' '),'aria-label="第 '+(i+1)+' 扇窗'+((mask>>i&1)?'，还原中':'，已亮')+'" '+(mask?'':'disabled'))).join('')+'</div>'
    bar.innerHTML=button('reset','重来')+button('undo','退一步','',!trail.length?'disabled':'')+button('hint',icon('spark')+'提示','',!mask?'disabled':'')
   }else{
    bar.innerHTML='<div class="ptPaint">'+tones.slice(0,4).map((t,i)=>button('paint:'+i,'<i style="--d:'+t+'"></i>'+names[i],'','aria-pressed="'+(paint===i)+'"')).join('')+'</div>'+button('undo',icon('undo-2'),'','aria-label="撤销上一格" '+(!undo.length?'disabled':''))
   }
   const unsure=mode===1?readout?.uncertain||[]:[]
   surface.innerHTML='<div class="ptBoard'+(challenge&&mask===0?' win':'')+'">'+C.grid(squares).map((c,i)=>{
    const x=i%8,y=i>>3,index=(y-1)*6+x-1
    const rim=!y||y===7||!x||x===7,check=mode===0&&index>=31
    const style='style="--d:'+tones[c]+'"'
    if(challenge||rim||check)return '<span class="ptBrick'+(!rim&&check?' locked':'')+'" '+style+'>'+(!rim&&check?'<i></i>':'')+'</span>'
    return button('cell:'+index,unsure.includes(index)?'<i>?</i>':'','ptBrick',style+' aria-label="'+cellLabel(index)+'，'+names[c]+'色"')
   }).join('')+cover+'</div>'
  }
  function render(message='',warn=false){
   if(closed)return
   panel.dataset.tab=mode
   panel.querySelectorAll('.ptTabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
   const at=loc(current())
   $('.ptCaption').textContent=photoMode?photo.caption:mode===2?(!mask?'修好了 · 第 '+trail.length+' 步':'轻点一扇窗，带动相邻的窗'):(mode===0?'拼成门牌 · '+at.title:'读到的图案 · 可手动校色')
   let info=''
   if(mode===0){
    info='<h3>画一扇通往远方的门</h3><p>选颜色，点格子。换一块砖，就会换一座岛。最下一行带点的五格由小砌补齐。</p>'+
     samples(false)+'<div class="ptControls">'+button('here','用所在街')+button('dice',icon('dice-5')+'随机')+button('own','玩这张')+'</div>'
   }else if(mode===1){
    if(photoMode){
     info='<h3>标出整块板的四角</h3><p>按红、蓝、黑、白的顺序，点四枚角砖顶面最外侧的尖角。拖动标记可以微调。</p>'+
      '<div class="ptPoints"></div><div class="ptControls">'+button('file','换张照片')+button('manual','手工填色')+'</div>'
    }else{
     info='<h3>朋友把门牌送给你了</h3><p>拍下实体板或纸卡，框住四个角。也可以直接在板上照着填色。</p>'
     const diagnosis=C.diagnose(scan)
     if(diagnosis.fix){
      const {i,color}=diagnosis.fix
      info+='<div class="ptFix">'+button('fix','试把'+cellLabel(i)+'换成'+names[color]+'色')+'</div>'
      if(!message){message='校验未通过。这是一格读错时的建议，请对照原件。';warn=true}
     }else if(!at&&!message){message='校验未通过，请核对方向、角点和各格颜色。';warn=true}
     else if(at&&readout&&!message){message='图案通过校验。请对照实物确认'+(readout.uncertain.length?'标有问号的格子及':'')+'目的地。'}
     else if(at&&!readout&&!message)message='目前是手填图案。照片只在本页处理。'
     info+='<div class="ptControls">'+button('file',icon('camera')+'选照片','ptGo')+button('example','试示例')+(photo?button('crop','重标角'):'')+'</div>'
    }
   }else{
    const steps=C.solve(mask).length
    const won=remembered()
    info='<div class="ptGoal">'+card(C.grid(target))+'<div><small>目标图案 · '+Object.keys(won).length+' / 6</small><h3>'+(stage<0?'自制关卡':'第 '+(stage+1)+' 站 · '+C.postcards[stage][0])+'</h3>'+
     '<p>'+(steps?'走了 '+trail.length+' 步，最少再走 '+steps+' 步':'已复原这张门牌')+'</p></div></div>'+
     '<p>按一扇窗，它和上、下、左、右的窗会一起变色。让九扇窗都与目标一致。</p>'+samples(true)
    if(!mask){
     info+='<div class="ptControls">'+button('level:'+((stage+1)%6),'下一站 '+icon('arrow-right'))+button('reset','再来一次')+'</div>'
     if(!message)message=stage<0?'现在可以带走自己的门牌了。':'本机最佳 '+won[stage]+' 步 · '+(trail.length===stage+1?'达成最少步数！':'试试再少走几步。')
    }
   }
   $('#ptTools').innerHTML=info
   status(message,warn)
   draw();destination()
  }
  function photoControls(){
   const canvas=$('#ptSurface canvas'),ctx=canvas.getContext('2d')
   const w=canvas.width=photo.width,h=canvas.height=photo.height
   const colors=[2,3,1,0]
   function update(){
    ctx.drawImage(photo,0,0,w,h)
    const unit=Math.max(1,Math.round(w/480))
    if(quad.length){
     ctx.beginPath();for(const [x,y] of quad)ctx.lineTo(x,y)
     if(quad.length===4)ctx.closePath()
     ctx.lineWidth=4*unit;ctx.strokeStyle='#162a38';ctx.stroke()
     ctx.lineWidth=2*unit;ctx.strokeStyle='#ffde5a';ctx.stroke()
     quad.forEach(([x,y],i)=>{
      const c=colors[i]
      ctx.beginPath();ctx.arc(x,y,10*unit,0,7);ctx.fillStyle=tones[c];ctx.fill()
      ctx.lineWidth=2*unit;ctx.strokeStyle=c?'white':'black';ctx.stroke()
      ctx.fillStyle=c?'white':'black';ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='bold '+(12*unit)+'px system-ui';ctx.fillText(i+1,x,y)
     })
    }
    $('.ptPoints').innerHTML=colors.map((c,i)=>'<span class="'+(i===quad.length?'next':'')+'"><i style="--d:'+tones[c]+'"></i>'+(i<quad.length?'✓':i+1)+' '+names[c]+'</span>').join('')
    $('[data-pt=decode]').disabled=quad.length!==4
   }
   function point(e){
    const r=canvas.getBoundingClientRect()
    return [Math.min(w-1,Math.max(0,(e.clientX-r.left)*w/r.width)),Math.min(h-1,Math.max(0,(e.clientY-r.top)*h/r.height))]
   }
   canvas.onpointerdown=e=>{
    if(capture||e.button!==0)return
    const [x,y]=point(e),dist=quad.map(([u,v])=>Math.hypot(x-u,y-v))
    const min=Math.min(...dist),near=min<25*w/canvas.clientWidth
    const i=near||quad.length===4?dist.indexOf(min):quad.length
    capture={id:e.pointerId,i};canvas.setPointerCapture(e.pointerId)
    quad[i]=[x,y];update();status('')
   }
   canvas.onpointermove=e=>{if(capture&&capture.id===e.pointerId){quad[capture.i]=point(e);update()}}
   canvas.onlostpointercapture=()=>{capture=null}
   update()
  }
  async function load(file){
   const n=++epoch
   let src,points=[]
   try{
    if(file)src=await PhotoInput.read(file)
    else{
     const sample=V.synth(gate(...C.postcards[5].slice(1)))
     src=document.createElement('canvas')
     src.width=sample.width;src.height=sample.height
     src.getContext('2d').putImageData(new ImageData(sample.data,sample.width,sample.height),0,0)
     points=sample.quad.map(q=>q.slice())
    }
    if(closed||n!==epoch)return
    pixels=src.getContext('2d').getImageData(0,0,src.width,src.height)
    src.caption=file?'本机照片 · 不上传':'合成示例 · 已标四角'
    photo=src;quad=points;photoMode=true;readout=null;capture=false;render()
   }catch(e){if(!closed&&n===epoch)status(e.message,true)}
  }
  function work(at){
   return {name:at.name+' · 传送门',parts:P.build(current()),source:'拼砖传送门'}
  }
  function download(at){
   const data=P.sheet(current(),at)
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}))
   a.download='拼砖门牌-'+at.x+'_'+at.z+'.html'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),12000)
   status('已生成单页纸卡，打开下载的网页即可打印。')
  }
  $('#ptFile').onchange=e=>{
   const file=e.target.files[0]
   if(file)load(file)
   e.target.value=''
  }
  panel.onclick=async e=>{
   const b=e.target.closest('button[data-pt]')
   if(!b||b.disabled||closed)return
   const [kind,raw]=b.dataset.pt.split(':'),i=+raw
   try{
    if(kind==='tab'){if(i!==mode)tabTo(i);return}
    if(kind==='paint'){
     paint=i
     panel.querySelectorAll('.ptPaint button').forEach((k,j)=>k.setAttribute('aria-pressed',paint===j))
     return
    }
    if(kind==='cell'){
     const copy=current().slice()
     if(copy[i]===paint)return
     copy[i]=paint
     const changed=mode===0?C.draw(copy):copy
     if(!changed)return status('这格的颜色超出地图边界，换另一种颜色试试。',true)
     undo.push(current())
     if(undo.length>160)undo.shift()
     if(mode===0)design=changed
     else scan=changed
    }
    if(['load','here','dice'].includes(kind)){
     const pos=kind==='load'?frame()[i]:kind==='here'?source:W.region(Math.floor(Math.random()*2000000001)-1e9,Math.floor(Math.random()*2000000001)-1e9)
     undo.push(design);if(undo.length>160)undo.shift()
     design=gate(pos.x,pos.z)
    }
    if(kind==='undo'){
     if(mode===2){hintAt=-1;if(trail.length)mask^=C.press(trail.pop())}
     else if(undo.length){if(mode===0)design=undo.pop();else scan=undo.pop()}
    }
    if(kind==='own'){mode=2;level(-1)}
    if(kind==='level')level(i)
    if(kind==='reset'){mask=initialMask;trail=[];hintAt=-1}
    if(kind==='hint'&&mask){hintAt=C.solve(mask)[0];return render('试试发光的那扇窗。')}
    if(kind==='flip'&&mask){
     mask^=C.press(i);trail.push(i);hintAt=-1
     if(!mask){
      stamp('portalWin')
      if(stage>=0){
       const data=remembered()
       data[stage]=Math.min(data[stage]||Infinity,trail.length)
       if(store(sid,data)&&Object.keys(data).length===6)stamp('portalSix')
      }
     }
    }
    if(kind==='example')return load()
    if(kind==='file')return $('#ptFile').click()
    if(kind==='crop'&&photo)photoMode=true
    if(kind==='clear')quad=[]
    if(kind==='revert')quad.pop()
    if(kind==='manual')photoMode=false
    if(kind==='decode'){
     readout=V.read(pixels,quad);scan=Array.from(readout.cells);photoMode=false;undo=[]
     if(loc(scan))stamp('portalScan')
    }
    if(kind==='fix'){
     const fix=C.diagnose(scan).fix
     if(fix){undo.push(scan);scan=scan.slice();scan[fix.i]=fix.color;return render('已试改一格。请与原件核对，必要时撤销。')}
    }
    if(['go','shelf','guide','print'].includes(kind)){
     const at=loc(current())
     if(!at||!solved()||photoMode)return
     if(kind==='go'){
      if(where().id===at.id)return hide()
      if(await travel(at))stamp('portalTrip')
      return
     }
     if(kind==='print')return download(at)
     const w=work(at),saved=current().slice(),back=()=>open(saved)
     if(kind==='guide')return guide(w,back)
     if(shelf.saveWork(w))shelf.showcase(w,back)
     return
    }
    render()
    if(e.detail===0&&['flip','cell'].includes(kind))panel.querySelector('[data-pt="'+kind+':'+i+'"]')?.focus({preventScroll:true})
   }catch(err){if(closed)notice(err.message);else status(err.message,true)}
  }
  if(mode===2)level(0)
  render()
 }
 const visit=work=>{
  const cells=C.recognize(work?.parts)
  if(!cells)return false
  open(cells)
  return true
 }
 return {visit,open,calls:{portal:()=>open(),ptGame:()=>open(null,2),ptScan:()=>open(null,1)}}
}
})()
