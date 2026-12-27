function streetFairUI({stamp,show,hide,esc,btn,read,store,game,where,player,notice,blocked,shelf,cleanup,icon}){
 const F=StreetFair,env=game.ambience,API=StreetAPI,$=s=>document.querySelector(s)
 let state=F.round(F.day()),draft=null,posting=false,lastCheck=0
 const tag=()=> 'lanterns:'+where().id
 const result=i=>state.items.find(v=>v.index===i)
 const hex=c=>LIB.e.colors[c].hex
 const keys=['day','dusk','night','cycle']
 const effectNames={clear:'晴空',petals:'花瓣',leaves:'落叶',snow:'初雪'}
 env.effect(read('street-season','clear'))
 const buttons=['明亮晴日','杏色黄昏','蓝莓星夜','昼夜循环']
 const markers=F.makers.map((m,i)=>{
  const el=document.createElement('button')
  el.dataset.do='outMeet:'+i
  el.className='streetPerson'
  el.setAttribute('aria-label','和'+m.name+'聊聊')
  el.hidden=true
  $('#residents').append(el)
  return el
 })
 function weatherLabel(){
  $('#climate').innerHTML=icon(env.mode==='night'?'moon':env.mode==='cycle'?'rotate-cw':'sun')
  $('#climate').title=buttons[keys.indexOf(env.mode)]+' · 选择街区时刻'
 }
 function climate(){
  show('街区时刻','<div class="timeGrid">'+keys.map((k,i)=>btn('lightTime:'+k,buttons[i]+(env.mode===k?icon('check'):''),i===2?'moon':i===3?'rotate-cw':'sun',k)).join('')+
    '</div><h3>街边风景</h3><div class="fpTabs">'+Object.entries(effectNames).map(([k,v])=>btn('falling:'+k,v,'','','aria-pressed="'+(env.season===k)+'"')).join('')+'</div><p>光线和飘落效果只在本机可见。选择循环后，每 15 分钟经历一次白天、黄昏和星夜。室内灯光由每间房单独设置。</p>',btn('close','回到街上','chevron-left'))
 }
 function setTime(mode){env.time(mode);store('light-setting',mode);weatherLabel();hide()}
 function showtime(){
  hide();env.time('night');weatherLabel();env.play();game.reset()
  notice('灯会开场 · 拖动环视，点街区时刻可以切回白天')
 }
 function apply(s,animate=false){
  state=s
  markers.forEach((el,i)=>{
   const item=result(i)
   el.classList.toggle('finished',!!item)
   el.innerHTML=(item?icon('check'):icon('lantern'))+F.makers[i].name
  })
  $('#litCount').textContent=state.items.length+' / 3'
  $('#fair').classList.toggle('allLit',state.items.length===3)
  env.festival(state.items,animate)
 }
 function arrive(shared){
  draft=null;const now=F.day()
  let saved=shared||(!API.selfId&&read(tag()))
  if(!saved||(!API.selfId&&saved.day!==now))saved=F.round(now,where())
  apply(saved)
  env.time(read('light-setting','day'));weatherLabel()
 }
 function receive(next){
  if(!next||next.day===state.day&&next.version<=state.version)return
  const inc=next.day===state.day?next.items.find(v=>!result(v.index)):null
  apply(next,!!inc)
  if(inc&&!posting&&!$('#pop').open&&!player.room&&!blocked()){
   if(next.items.length===3){env.time('night');weatherLabel()}
   notice(inc.name+'点亮了'+F.makers[inc.index].name+'的花灯 · '+next.items.length+' / 3')
  }
  if($('#fairDesk'))open()
 }
 function tick({project,editing,bird}){
  if(performance.now()-lastCheck>15000){
   lastCheck=performance.now()
   if(!API.selfId&&F.day()!==state.day)arrive()
  }
  const points=editing||player.room||bird?[]:env.markers(project)
  markers.forEach((el,i)=>{
   const p=points.find(p=>p.id===i)
   el.hidden=!p?.visible||p.x<42||p.x>innerWidth-42||p.y<165||p.y>innerHeight-120
   if(!el.hidden)el.style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px) translate(-50%,-100%)'
  })
 }
 function face(i){return '<img alt="" src="'+game.preview({...PhotoEngine.defaults,...F.makers[i].avatar},true)+'">'}
 function open(){
  const completed=state.items.length===3
  const kit=i=>F.kit(result(i))
  show('沿海灯会',
   '<section id="fairDesk"><div class="fairBanner"><div><small>街坊合力　·　每日委托</small><h2>'+(completed?'三盏齐了，去看星雨吧':'今晚，一起点亮小镇')+'</h2><p>为三位邻居设计花灯，拼法可以带回家。</p></div><b>'+state.items.length+'<span> / 3</span></b></div>'+
   '<div class="fairCards">'+F.makers.map((m,i)=>{
    const v=result(i),pattern=F.motifs[state.pattern[i]]
    return btn('resident:'+i,'<div>'+(v?'<img src="'+game.preview(kit(i).parts)+'" alt="">':face(i))+'</div><b>'+esc(m.name)+' · '+pattern.name+'</b><small>'+(v?esc(v.name)+' 点亮':m.trade)+'</small><span>'+(v?icon('check')+'取图纸':'聊一聊'+icon('arrow-right'))+'</span>','','fc'+i+(v?' lit':''))
   }).join('')+'</div><p>独自或邀请街坊接力。每条街每天各有三盏灯，按'+(API.selfId?'主机':'本机')+'日期更新。挂出的图案和署名会展示给这条街的伙伴。保存在作品架的图纸可以一直用。</p></section>',
   btn('climate','换个时刻','sun')+(completed?btn('fairPlay','看灯会','lantern','sun'):btn('resident:'+F.makers.findIndex((m,i)=>!result(i)),'接下一个委托','arrow-right','sun')),true)
 }
 function visit(i){
  if(blocked()||!F.makers[i])return
  if(result(i))return shelf.showcase(F.kit(result(i)),open)
  const m=F.makers[i],motif=F.motifs[state.pattern[i]]
  const g=env.residents[i]
  const east=g.x>player.x,close=Math.abs(g.x-player.x)<7&&Math.abs(g.z-player.z)<8
  const example=F.kit({index:i,bits:motif.bits,theme:i})
  show(m.name+' · '+m.trade,
   '<div class="fairTalk">'+face(i)+'<p>'+m.wish+'</p></div>'+
   '<div class="peek"><img src="'+game.preview(example.parts)+'" alt="示例花灯"><span class="tag">'+motif.name+' · '+example.parts.length+' 件示例</span></div>'+
   '<p>'+m.lines[(state.day+i)%2]+'</p>',
   btn('fair','灯会','lantern')+(close?'':btn('fairMeet:'+i,'往'+(east?'东':'西')+'找我','map-pin'))+btn('fairDraw:'+i,'画盏灯','brush','sun'))
 }
 function draw(i,keep=false){
  if(result(i)&&!keep)return visit(i)
  const motif=F.motifs[state.pattern[i]]
  if(!keep||!draft||i!==draft.index||draft.day!==state.day){
   draft={day:state.day,index:i,theme:i,bits:'0'.repeat(56)}
  }
  const bits=draft.bits.split(''),target=motif.bits,goal=target.split('1').length-1
  const colours=F.themes.map(({name,wall,lit},k)=>'<button data-ink="'+k+'" title="'+name+'" aria-label="'+name+'" style="--wc:'+hex(wall)+';--lc:'+hex(lit)+'"></button>').join('')
  show('画一盏「'+motif.name+'」灯',
   '<div class="fairEditor"><div id="lanternFace">'+bits.map((_,j)=>'<button aria-label="灯格 '+(j+1)+'" data-cell="'+j+'" class="'+(target[j]==='1'?'need':'')+'"></button>').join('')+'</div>'+
   '<div class="fairInk"><h3>沿着白色描边点灯</h3><p>点击或按住拖动，再点一次熄灭。还可以自由添加 8 个装饰格。</p><div class="inkRow">'+colours+'</div><div id="fairScore"></div>'+
   '<div class="row">'+btn('fairClear','清空','rotate-ccw','small')+btn('fairHint','提示一格','bulb','small')+'</div></div></div>',
   btn('resident:'+i,'返回','chevron-left')+btn('fairModel','看立体效果','boxes','sun'),true)
  const host=$('#lanternFace')
  let color=F.themes[draft.theme],paint,visited,dragId
  function update(){
   let score=0,extra=0
   Object.assign(draft,{bits:bits.join('')})
   host.style.setProperty('--wall',hex(color.wall));host.style.setProperty('--lit',hex(color.lit))
   host.classList.toggle('paper',color.wall===15||color.wall===29)
   host.querySelectorAll('button').forEach((el,j)=>{
    const on=bits[j]==='1';el.classList.toggle('on',on)
    el.setAttribute('aria-pressed',on)
    if(on){if(target[j]==='1')score++;else extra++}
   })
   document.querySelectorAll('[data-ink]').forEach((b,j)=>b.setAttribute('aria-pressed',j===draft.theme))
   $('#fairScore').innerHTML='<b>'+score+' / '+goal+' 个图案格</b><small>装饰 '+extra+' / 8</small>'
   $('[data-do="fairModel"]').disabled=score<goal||extra>8
  }
  function mark(j,set){
   if(bits[j]===set)return
   if(set==='1'&&target[j]==='0'&&bits.filter((b,n)=>b==='1'&&target[n]==='0').length>=8){
    $('#fairScore').innerHTML='<b>装饰格已满</b><small>再点一下熄灭</small>';return
   }
   bits[j]=set;update()
  }
  host.onpointerdown=e=>{
   const el=e.target.closest('[data-cell]');if(!el||dragId!=null)return
   const j=+el.dataset.cell;paint=bits[j]==='1'?'0':'1';visited=new Set([j]);dragId=e.pointerId
   host.setPointerCapture(e.pointerId);mark(j,paint)
  }
  host.onpointermove=e=>{
   if(e.pointerId!==dragId)return
   const s=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]')
   if(s&&!visited.has(+s.dataset.cell)){mark(+s.dataset.cell,paint);visited.add(+s.dataset.cell)}
  }
  host.onlostpointercapture=()=>{dragId=null}
  host.onclick=e=>{
   const s=e.target.closest('[data-cell]');if(e.detail!==0||!s)return
   const j=+s.dataset.cell;mark(j,bits[j]==='1'?'0':'1')
  }
  document.querySelectorAll('[data-ink]').forEach((b,j)=>b.onclick=()=>{draft.theme=j;color=F.themes[j];update()})
  $('[data-do=fairClear]').onclick=()=>{bits.fill('0');update()}
  $('[data-do=fairHint]').onclick=()=>{const j=bits.findIndex((v,j)=>target[j]==='1'&&v==='0');if(j>=0)mark(j,'1')}
  update()
 }
 function review(){
  if(!draft)return open()
  const work=F.kit(draft),info=streetReview(work.parts)
  show(work.name,'<div class="peek"><img alt="花灯立体图" src="'+game.preview(work.parts)+'"><span class="tag">'+work.parts.length+' 件 · '+B.steps(work.parts).length+' 步</span></div>'+
   '<div class="line"><b>'+F.themes[draft.theme].name+' · '+F.makers[draft.index].name+'</b><small>版本 '+B.revision(work.parts)+'</small></div>'+
   '<p>横向相邻的同色格已合成整砖。'+(info.checks.length?'有 '+info.checks.length+' 处需重点试拼。':'数字支撑检查通过，生产前仍需实拼。')+'灯光为街景特效。挂灯时会将图纸收入作品架。</p>',
   btn('fairEdit','再画画','brush')+btn('fairKeep','只收藏','shelf')+btn('fairHang','挂上街','lantern','sun'))
 }
 function keep(){
  const work=F.kit(draft)
  if(shelf.saveWork(work))shelf.showcase(work,review)
 }
 async function submit(){
  if(posting||!draft||blocked())return
  const original=draft,work=F.kit(draft),el=$('[data-do=fairHang]')
  if(!shelf.saveWork(work))return
  posting=true;el.disabled=true
  try{
   if(API.selfId)receive(await API.hang(original))
   else{
    const next=F.submit(state,original,player.name)
    if(!store(tag(),next))return
    apply(next,true)
   }
   stamp?.('fair')
   if(!el.isConnected)return
   hide();env.time('night');weatherLabel();env.play()
   game.teleport({cx:[0,-16,-32][original.index]})
   notice((state.items.length===3?'三盏灯齐了 · 星雨来啦！':'花灯已挂好 · '+state.items.length+' / 3')+'　图纸已收入作品架')
  }catch(err){if(el.isConnected)notice(err.message+' 图纸已收入作品架。')}
  finally{posting=false;el.disabled=false}
 }
 const calls={fair:open,climate,falling:k=>{env.effect(k);store('street-season',k);hide()},lightTime:setTime,fairPlay:showtime,resident:i=>visit(+i),fairMeet:i=>{hide();game.approach(env.residents[+i].x);notice('走近后点名字对话')},fairDraw:i=>draw(+i),fairEdit:()=>draw(draft.index,true),fairKeep:keep,fairModel:review,fairHang:submit}
 return {calls,visit,arrive,tick,receive,open}
}
