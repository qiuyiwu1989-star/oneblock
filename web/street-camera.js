'use strict'
// A camera uses the current 3D street, never the device's camera. Raw frames
// live only for the duration of the review or the next local mosaic draft.
function streetCameraUI({show,hide,btn,icon,game,where,blocked,notice,esc,text,studioPhoto,cleanup,stamp}){
 const $=s=>document.querySelector(s)
 const poses={stand:'站好',hello:'挥手',hooray:'欢呼',fly:'起飞'}
 const times={day:'晴日',dusk:'黄昏',night:'星夜'}
 const seasons={clear:'晴空',petals:'花瓣',leaves:'落叶',snow:'初雪'}
 const presets={group:['合照',22,.145,.05,4.6],self:['特写',12,.132,.04,3.85],street:['街景',39,.21,.177,8],high:['俯看',54,.62,-.41,5.6]}
 let s,stage,bar,job,review
 function start(name){
  const [,distance,pitch,angle,height]=presets[name]
  Object.assign(s,{distance,pitch,angle,height,view:name})
 }
 function controls(){
  const set=(map,key)=>Object.entries(map).map(([k,v])=>btn('shPick:'+key+','+k,Array.isArray(v)?v[0]:v,'','','aria-pressed="'+(s[key]===k)+'"')).join('')
  bar.innerHTML='<div class="lcTop"><div>'+btn('shExit','退出','x')+btn('shGrid','构图线','scan','','aria-pressed="'+s.grid+'"')+'</div>'+
   '<div class="lcTimes">'+set(times,'time')+'</div></div>'+
   '<div class="lcReticle" '+(s.grid?'':'hidden')+'></div><div class="lcCount" role="status"></div>'+
   '<div class="lcBase"><div class="lcTitle">'+esc(where().name)+' · 拖动画面转动，双指或滚轮变焦</div>'+
   '<div class="lcPresets">'+set(presets,'view')+'</div>'+
   '<div class="lcTray"><div class="lcGroup"><div>'+set(poses,'pose')+'</div><div>'+set(seasons,'season')+'</div></div>'+
   '<div class="lcSnap">'+btn('shTimer',s.delay?'3 秒':'即拍','clock','','aria-pressed="'+s.delay+'"')+btn('shClick','<span></span>','','lcShutter','aria-label="快门" title="按空格键拍照"')+btn('shToggle',s.people?'藏人仔':'显人仔',s.people?'eye':'person-standing')+'</div></div></div>'
 }
 function open(previous){
  if(blocked()||stage)return
  hide()
  s=previous||{pose:'hello',season:game.ambience.season,time:game.ambience.phase||'day',people:true,look:true,grid:false,delay:false}
  if(!s.view)start('group')
  bar=document.createElement('section')
  bar.id='streetLens'
  document.body.append(bar)
  stage=game.streetCamera(s)
  if(!stage){bar.remove();return}
  document.body.classList.add('lens-open')
  controls()
 }
 function exit(){
  if(!stage)return
  clearTimeout(job);job=null;bar.remove();stage.dispose();stage=null
  document.body.classList.remove('lens-open')
 }
 function pick(arg){
  const [k,v]=arg.split(',')
  if(k==='view')start(v)
  else s[k]=v
  if(k==='pose')s.people=true
  stage.update(k==='view');controls()
 }
 function shutter(){
  if(!stage||job)return
  let n=s.delay?3:0
  function count(){
   if(n){
    $('.lcCount').textContent=n--
    job=setTimeout(count,1000)
    return
   }
   let raw
   try{raw=stage.shoot()}catch{notice('照片未生成，请缩小窗口后重拍。')}
   exit()
   if(raw)develop(raw)
  }
  count()
 }
 function develop(raw){
  const name=where().name,loc=game.near().name
  let framed=true
  show('街拍相纸','<div id="lcReview"><canvas aria-label="明信片预览"></canvas></div>'+
   '<label class="lcCaption">落款<input id="lcNote" maxlength="20" placeholder="写下一句今天的心情" value="'+esc(name+' · '+loc)+'"></label>'+
   '<div class="lcToggles">'+btn('shPaper','明信片','','','aria-pressed="true"')+btn('shPlain','原图','','','aria-pressed="false"')+'</div>'+
   '<small>仅本机处理。做招牌取原图，不带落款。请先征得朋友同意再对外分享合影。</small>',
   btn('shRetry','重拍','rotate-cw')+btn('shMake','做招牌','boxes')+btn('shSave','保存照片','download','sun'),true)
  $('#pop').classList.add('lcDialog')
  const paper=$('#lcReview canvas'),note=$('#lcNote'),c=paper.getContext('2d')
  const today=new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'})
  function paint(){
   const w=raw.width,h=raw.height,margin=framed?Math.round(Math.min(w,h)*.036):0,row=framed?Math.round(Math.min(w*.14,h*.117)):0
   paper.width=w+margin*2;paper.height=h+margin*2+row
   c.fillStyle='#fffef8';c.fillRect(0,0,paper.width,paper.height)
   c.drawImage(raw,margin,margin)
   if(!framed)return
   const size=row*.39
   c.fillStyle='#142d46';c.textBaseline='middle'
   c.font='740 '+size+'px -apple-system, sans-serif'
   c.fillText(text(note.value,20)||name,margin,h+margin+row*.5,w-.9*row)
   c.fillStyle='#55828f';c.font='600 '+size*.56+'px -apple-system, sans-serif'
   c.fillText('积木街拍　/　'+today,margin,h+margin+row*.98,w-row)
   const d=row*.34
   c.translate(w+margin-d,h+margin+row*.65);c.rotate(-.18)
   c.lineWidth=d*.08;c.strokeStyle='#e74836';c.strokeRect(-d,-d,2*d,2*d)
   c.fillStyle='#e74836'
   for(const i of [-.43,.43])for(const j of [-.43,.43]){c.beginPath();c.arc(i*d,j*d,.29*d,0,7);c.fill()}
  }
  function style(value){
   framed=value;note.disabled=!value
   $('[data-do=shPaper]').setAttribute('aria-pressed',value)
   $('[data-do=shPlain]').setAttribute('aria-pressed',!value)
   paint()
  }
  note.oninput=paint
  paint()
  review={
   style,make:()=>studioPhoto.open({capture:raw,name:loc+'的街拍馆'}),
   save:()=>paper.toBlob(blob=>{
    if(!blob)return notice('无法保存，请重试')
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='街角留影-'+Date.now()+'.png';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
   },'image/png')
  }
  cleanup(()=>{review=null;paper.width=paper.height=0})
 }
 function key(e){
  if(e.code==='Escape'){e.preventDefault();exit()}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)shutter()}
 }
 const calls={streetShot:()=>open(),shExit:exit,shPick:pick,shClick:shutter,
  shGrid:()=>{s.grid=!s.grid;controls()},shTimer:()=>{s.delay=!s.delay;controls()},
  shToggle:()=>{s.people=!s.people;stage.update();controls()},
  shRetry:()=>open(s),shPaper:()=>review?.style(true),shPlain:()=>review?.style(false),shMake:()=>review?.make(),shSave:()=>review?.save()}
 return {open,calls,key,get active(){return !!stage}}
}
