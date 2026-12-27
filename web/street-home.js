'use strict'
function streetHome({show,btn,notice,esc,icon,blocked,stamp,game,read,store,lots,cleanup,player,market,guide,plant,shelf,miniature,money,inspect}){
 const H=HomeDesign,D=StreetDollhouse,A=StreetAPI,$=s=>document.querySelector(s)
 const historyKey='my-houses-v1',keys=Object.keys(H.fields),titles=['屋型','配色','一楼','二楼']
 const themes=['#f1ded0','#cae6db','#f7dce2','#c9e3ef','#f4e5c4','#e3d9e9']
 const presets=['想住在蓝色的海边别墅，一楼做饭，楼上看书，想念外婆煮的面。','我想和朋友在花园里画画，楼上养一架会做梦的钢琴。','蜂蜜黄的小木屋，一楼读书，二楼睡觉，陪一只小熊过冬。']
 const options=[['front','正面'],['rear','背面'],['split','拆层'],['roof','俯视']]
 let plan,work,state,session=0,view,mode='front',writer=false,wish='',spinner=0,waiting=false,held={},round=0,draft=[],quality='',status='',zoom,versions
 function history(){
  const h=read(historyKey,[])
  return Array.isArray(h)?h.filter(a=>{try{return typeof a.rev==='string'&&!!H.validate(a.plan)}catch{return false}}):[]
 }
 const floorKey=w=>'home-walk:'+w.revision
 function save(f,p){
  const prev=history().filter(v=>v.rev!==f.revision)
  return store(historyKey,[{plan:H.validate(p),rev:f.revision,saved:Date.now()},...prev].slice(0,24))
 }
 function recognize(src){
  if(!src||src.parts.length<10)return null
  const rev=B.revision(src.parts)
  const record=history().find(r=>r.rev===rev),tags=window.HomeIndex?.[rev]
  if(!record&&!tags)return null
  try{
   const p=record?H.validate(record.plan):H.draft(...tags)
   const w=H.make(p)
   if(w.revision!==rev||w.parts.length!==src.parts.length||w.parts.some((q,i)=>['id','color','x','z','y','r'].some(k=>q[k]!==src.parts[i][k])))return null
   return w
  }catch{return null}
 }
 function welcome(w,exit,entry=0,origin=w){
  stamp('resident')
  const k=floorKey(w)
  miniature.enter(origin,exit,{...w,entry,visit:i=>{
   const own=read(k,0)|(1<<i)
   if(own===3)stamp('home')
   store(k,own)
  }})
 }
 function visit(l,entry=0){
  const w=recognize(l)
  if(!w)return false
  welcome({...w,name:l.name},()=>inspect(l),entry,l);return true
 }
 function open(){
  if(blocked())return
  const row=history()[0]
  plan=row?H.validate(row.plan):H.draft(0,0,1,3)
  held={};round=0;mode='front';draft=[];quality=row?'最近的设计':'我的第一间家';wish='';zoom=null;status=''
  render()
 }
 function art(w,cls=''){
  return '<img class="'+cls+'" src="'+game.preview(w.parts)+'" alt="">'
 }
 function change(p,label){
  const target=H.validate(p),w=H.make(target)
  if(JSON.stringify(plan)!==JSON.stringify(target))draft=[...draft.slice(-14),plan]
  plan=target;work=w;quality=label;status='';render()
 }
 function render(){
  if(blocked())return
  work=H.make(plan)
  const color=H.palette.indexOf(plan.palette),by=themes[color]
  const quote=A.estimate(work.parts)
  const visited=read(floorKey(work),0)
  const focus=document.activeElement?.id
  const saved=view?.view()||zoom
  show('我的积木家','<div class="hmRoot" style="--hmPaper:'+by+'">'+
   '<div class="hmBar"><div>'+btn('close','<span>回街上</span>','chevron-left','','title="关闭" aria-label="关闭"')+'<h2>我的积木家</h2></div>'+
   '<div>'+btn('hmUndo','<span>撤回</span>','undo-2','',draft.length?'aria-label="撤回"':'aria-label="撤回" disabled')+
   btn('hmHistory','<span>我的家</span>','shelf','','aria-label="我的家"')+btn('hmPhoto','<span>纪念卡</span>','camera','','aria-label="保存纪念卡"')+'</div></div>'+
   '<div class="hmBase"><div class="hmVisual"><div class="hmLabel"><div><small>'+esc(quality)+'　/　'+esc(plan.house)+'</small><h1>'+esc(plan.title)+'</h1></div>'+
   '<div class="hmFlip">'+options.map(([k,v])=>btn('hmView:'+k,v,'','','aria-pressed="'+(mode===k)+'"')).join('')+'</div></div>'+
   '<div id="hmStage"></div><div class="hmFoot"><div class="hmFloor">'+work.levels.map((v,i)=>btn('hmVisit:'+i,'<span>'+(i+1)+'F</span> '+esc(v.name)+' '+icon(visited&(1<<i)?'circle-check':'chevron-right'))).join('')+'</div><p>'+esc(plan.intro)+'</p></div></div>'+
   '<section class="hmPanel"><div class="hmEdit"><div class="hmPrompt">'+
   '<div><b>'+icon('spark')+'和小砌造一间家</b>'+btn('hmWish','换个灵感','orbit')+'</div>'+
   '<textarea id="hmWish" rows="2" aria-label="你想住什么样的房子" maxlength="180" placeholder="想住什么样的房子？比如，一楼画画、楼上睡觉的森林木屋。">'+esc(wish)+'</textarea>'+
   '<div class="hmThink">'+btn('hmQuick','快速设计','hammer')+btn('hmAsk','本机 AI 设计','spark','hmBlue','disabled')+'</div>'+
   '<small id="hmInfo" role="status"></small></div>'+
   '<div class="hmLine"><h3>我的选择</h3><small>按锁固定，保留到下一版</small></div>'+
   '<div class="hmFields">'+keys.map((key,i)=>field(key,i)).join('')+'</div>'+
   '<div class="hmLine"><h3>家里的两件小事</h3>'+btn('hmWrite','编辑','pencil-ruler')+'</div>'+
   '<div class="hmNotes">'+work.levels.map((l,i)=>btn('hmVisit:'+i,'<span><b>'+(i+1)+'F · '+esc(l.action)+'</b><small>'+esc(work.notes[i])+'</small></span>'+icon('arrow-right'))).join('')+'</div>'+
   '<p>你控制的人仔和互动星光只在屏幕里。两层家具、门窗和屋顶都列入实体用料，实际连接需实拼确认。</p></div>'+
   '<footer class="hmCheckout"><div class="hmLine"><b>'+work.parts.length+' 件　·　'+quote.step_count+' 步</b><small>演示估价 <strong>'+money(quote.unit_cents)+'</strong></small></div>'+
   '<div class="hmTools">'+btn('hmSave',shelf.get(work.revision)?'已收藏':'收藏','shelf')+
   btn('hmGuide','跟拼','boxes')+btn('hmBag','材料篮','shopping-bag')+'</div>'+
   '<div class="hmTools">'+btn('hmPlace','放到街上','map-pin','hmBlue')+btn('hmVisit:0','住进去','door','hmSun')+'</div>'+
   '</footer></section></div></div>','',true)
  $('#pop').classList.add('hmDialog')
  const pose=saved?.current?{...saved,current:{...saved.current,height:work.check.max*.4+(mode==='split'?11.4:0)}}:null
  view=streetSeriesScene($('#hmStage'),{back:by,works:[work]},()=>flip(mode==='front'?'rear':'front'),pose)
  if(mode!=='front'&&!pose)view.set(-1,mode)
  const scroller=$('.hmEdit')
  if(state)scroller.scrollTop=state
  scroller.onscroll=()=>state=scroller.scrollTop
  if(focus==='hmWish')$('#hmWish').focus({preventScroll:true})
  $('#hmWish').oninput=e=>wish=e.target.value
  $('#hmWish').onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!waiting)ask(writer)}}
  waiting=false
  const id=++session
  cleanup(()=>{++session;waiting=false;clearInterval(spinner);if(view){zoom=view.view();view.dispose();view=null}})
  info()
  if(A.selfId)A.writer().then(v=>{if(id===session){writer=v.ready;info()}}).catch(()=>{})
 }
 function field(key,i){
  const arr=H.fields[key]
  const buttons=arr.map((v,j)=>btn('hmPick:'+i+'-'+j,(key==='palette'?'<i>'+D.palettes[j].hex.map(c=>'<i style="background:'+c+'"></i>').join('')+'</i>':'')+v,'','','aria-pressed="'+(plan[key]===v)+'"')).join('')
  return '<div class="hmField f'+i+'">'+btn('hmLock:'+i,titles[i],held[key]?'lock':'lock-open','hmLock','aria-label="锁定'+titles[i]+'" aria-pressed="'+!!held[key]+'"')+'<div>'+buttons+'</div></div>'
 }
 function info(){
  const el=$('#hmInfo')
  if(!el)return
  el.textContent=status||(writer?'本机生成。AI 选房型和故事，程序核对积木与连接。':'快速设计用本地词库。主机启用模型后可选本机 AI。')
  for(const b of document.querySelectorAll('.hmFields button,.hmPrompt button,.hmBar [data-do^="hmUndo"],[data-do="hmWrite"]')){
   b.disabled=waiting||b.dataset.do==='hmUndo'&&!draft.length||b.dataset.do==='hmAsk'&&!writer
  }
  $('#hmWish').disabled=waiting
 }
 function flip(name){
  mode=name;view.set(-1,mode)
  for(const b of document.querySelectorAll('.hmFlip button'))b.setAttribute('aria-pressed',String(b.dataset.do==='hmView:'+mode))
 }
 let suggest=-1
 async function ask(llm){
  if(waiting||!view)return
  const request=wish.trim()||presets[0]
  if(!wish.trim()){wish=request;$('#hmWish').value=wish}
  const id=session
  waiting=true;status=llm?'小砌在本机设计房间和两件小事…':'正在检查图纸…';info()
  const now=Date.now()
  if(llm)spinner=setInterval(()=>{if(id===session){status='小砌在本机设计房间和故事 · '+Math.round((Date.now()-now)/1000)+' 秒';info()}},1000)
  try{
   let proposal
   if(llm){
    const resp=await A.home(request,plan)
    if(id!==session)return
    proposal=H.validate(resp.plan)
   }else{
    const n=++round%6
    const base=H.draft(n%4,(3+n)%6,n,(n+2)%6)
    proposal=Object.keys(H.intent(request)).length?plan:base
   }
   const next=H.adapt(plan,proposal,request,held)
   if(JSON.stringify(plan)===JSON.stringify(next)){
    status='造型已符合这段描述，试试换个灵感或解锁一个选项。';return
   }
   change(next,llm?'本机 AI · 小砌':'本地词库')
   status='已按'+Object.values(held).filter(Boolean).length+' 个锁定项重新校验。保存后才会进入「我的家」。'
   info()
  }catch(e){
   if(id===session)status=e.message||'这次没能完成图纸，请重试。'
  }finally{
   if(id===session){waiting=false;clearInterval(spinner);info()}
  }
 }
 function pick(value){
  const [a,b]=value.split('-').map(Number),key=keys[a]
  if(held[key]){status=titles[a]+'已锁定。再次点锁就能改。';info();return}
  change(H.update(plan,key,H.fields[key][b]),'手动调整')
 }
 function lock(i){
  const key=keys[i];held[key]=!held[key]
  const old=$('.hmField.f'+i)
  old.outerHTML=field(key,i)
  status=titles[i]+(held[key]?'已锁定':'已解锁');info()
 }
 function livePreview(i){
  save(work,plan);welcome(work,render,+i)
 }
 function collect(){
  if(shelf.saveWork(work)&&save(work,plan)){
   stamp('resident');status='图纸已进作品架。你的两段故事保存在这台设备的「我的家」。'
   const b=$('[data-do="hmSave"]');b.lastChild.textContent='已收藏';info()
  }
 }
 function diary(){
  const files=history()
  show('我的家','<p>最近 24 份收藏、入住过或放上街的设计。相同图纸的故事会以最新一次为准，文字保存在本机。</p>'+
   (files.length?'<div class="hmList">'+files.map((f,i)=>{
    try{
     const w=H.make(f.plan)
     if(w.revision!==f.rev)return '<p>这版图纸已更新，请在作品架查看原件。</p>'
     return btn('hmLoad:'+i,art(w)+'<span><b>'+esc(w.name)+'</b><small>'+f.plan.house+' · '+f.plan.lower+' / '+f.plan.upper+'</small></span>'+icon('arrow-right'))
    }catch{return ''}
   }).join('')+'</div>':'<p>还没有保存的家。去选一套喜欢的配色，住进去看看吧。</p>'),
   btn('hmBack','继续设计','chevron-left','primary'))
 }
 function write(){
  show('写两件家里的小事','<div class="hmPoem">'+[['title','家的名字'],['intro','门前的一句话'],['first',work.levels[0].action+'之后'],['second',work.levels[1].action+'之后']].map(([k,v])=>'<label>'+esc(v)+'<textarea data-hm="'+k+'" rows="2" maxlength="'+(k==='title'?12:62)+'">'+esc(plan[k])+'</textarea></label>').join('')+'</div>',
   btn('hmBack','取消')+btn('hmText','应用这一版','check','primary'))
 }
 function publish(){
  const empty=lots.filter(l=>l.parts.length===1)
  versions=new Map(empty.map(l=>[l.key,l.version]))
  show('放上街 · '+work.name,'<div class="peek">'+art(work)+'</div>'+
   '<p>在空地上搭起这间家，朋友可从街上改建。屋名和图纸会同步，两段个人故事只留在本机。</p>'+
   (empty.length?'<div class="grid">'+empty.map(l=>btn('hmSite:'+l.key,esc(l.name),'map-pin')).join('')+'</div>':'<p>这里已经住满了，先收藏屋子，换一条街再来。</p>'),
   btn('hmBack','继续设计','chevron-left'))
 }
 async function locate(k){
  const l=lots[k]
  if(!l||!versions.has(k)||versions.get(k)!==l.version||l.parts.length!==1){publish();return notice('这块空地有变，请重新选一块。')}
  const w=work,recipe=plan
  if(await plant(l,{...l,parts:w.parts,name:w.name})){
   save(w,recipe);stamp('resident')
   notice('「'+w.name+'」已落成。按 R 住进去，X 微缩寻星。')
  }
 }
 function photo(){
  const close=view.exportImage(1296,1134),pic=document.createElement('canvas'),a=pic.getContext('2d')
  pic.width=1440;pic.height=1760
  a.fillStyle='#fffaf0';a.fillRect(0,0,1440,1760)
  a.fillStyle=themes[H.palette.indexOf(plan.palette)];a.fillRect(72,72,1296,1134)
  a.drawImage(close,72,72)
  const font=(size,t,x,y,w,color='#153b45',bold=700)=>{
   a.fillStyle=color;a.font=bold+' '+size+'px -apple-system,"PingFang SC",sans-serif';a.fillText(t,x,y,w)
  }
  font(25,'我的积木家     /     '+plan.house+'     /     '+plan.palette,87,1280,1190,'#58827c')
  font(65,plan.title,83,1373,994);font(26,work.parts.length+' 件   ·   '+work.revision,1045,1370,308)
  let y=1418
  for(const [i,line] of work.notes.entries()){
   font(24,(i+1)+'F   '+work.levels[i].name,90,y+48,195,'#61827d')
   const arr=Array.from(line)
   for(let k=0;k<arr.length;k+=31)font(30,arr.slice(k,k+31).join(''),293,y+48+48*k/31,1048,'#345056',500)
   y+=141
  }
  pic.toBlob(blob=>{
   if(!blob)return
   const a=document.createElement('a');a.download='我的积木家-'+work.revision+'.png';a.href=URL.createObjectURL(blob)
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
  })
 }
 return {open,visit,recognize,keep:save,calls:{homeStudio:open,hmSave:collect,hmBag:()=>market.add(work),hmGuide:()=>guide(work,render),hmPlace:publish,hmSite:locate,hmVisit:livePreview,
  hmView:flip,hmQuick:()=>ask(false),hmAsk:()=>ask(true),hmLock:lock,hmPick:pick,hmWrite:write,hmHistory:diary,hmBack:render,hmPhoto:photo,
  hmLoad:i=>{const v=history()[i];if(!v)return notice('设计记录已变化。');change(v.plan,'我的家')},
  hmWish:()=>{suggest=(suggest+1)%presets.length;wish=presets[suggest];$('#hmWish').value=wish;status='';info()},
  hmUndo:()=>{if(!draft.length)return;plan=draft.pop();quality='上一个方案';render()},
  hmText:()=>{try{const p=H.validate({...plan,...Object.fromEntries(Array.from(document.querySelectorAll('[data-hm]'),el=>[el.dataset.hm,el.value]))});change(p,'我写的家书')}catch(e){notice(e.message)}}}}
}
