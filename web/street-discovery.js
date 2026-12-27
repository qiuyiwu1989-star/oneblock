// Shared between the robot, help, / and the illustrated handbook.
function streetDiscovery({read,store,btn,game,player,blocked,passport,show,esc,icon}){
 const $=s=>document.querySelector(s),{trails,find,progress}=StreetPaths,bubble=$('#smallGuide')
 const book=()=>read('game-stamps-v1',{}),pin=()=>read('walk-route',-1)
 const catalog=()=>[...passport.index(),['controls','走路和操作','键盘快捷键、搭建、视角','circle-help'],['invite','邀请好友','一起建设同一条街','users'],['streetShot','街景相机','定格一张街头照','camera'],['stamps','造物护照','打开印章册，领取小砌图纸','flag'],['climate','街区时刻','昼夜和天气','sun']].filter((v,i,arr)=>i===arr.findIndex(u=>u[0]===v[0]))
 let until=0,awaiting=false,prompt=false
 function dismiss(){
  until=0;prompt=false;bubble.hidden=true
 }
 function say(html){
  bubble.innerHTML=html+icon('chevron-right')
  prompt=true;until=0
 }
 function welcome(){
  if(!read('path-greeted')&&Object.keys(book()).length===0){
   awaiting=true;say('嗨，今天想玩什么？')
  }else if(Number.isInteger(pin())&&trails[pin()])remind(pin())
 }
 function remind(i){
  const r=progress(i,book())
  if(r.next===-1){say('走完了！去看看护照');return}
  say('<b>'+('0'+(r.next+1)).slice(-2)+'</b> '+r.steps[r.next][2])
 }
 function completed(id){
  const i=pin()
  if(Number.isInteger(i)&&trails[i]?.[3].some(s=>s[0]===id))remind(i)
 }
 function tick(project,bird){
  if(!prompt)return
  if(blocked()||bird||$('#pop').open||document.body.className.match(/\b\S+-open\b/)){
   bubble.hidden=true
   if(until)dismiss()
   return
  }
  const now=performance.now()
  if(until&&(now>until||player.walking)){dismiss();return}
  const {x,z}=game.helper.bot.position,q=project(x,player.y+6.27,z)
  if(!q.visible||q.y<158||q.y>innerHeight-128||player.walking){bubble.hidden=true;return}
  if(!until){
   until=now+15000
   if(awaiting){store('path-greeted',true);awaiting=false}
  }
  bubble.hidden=false
  const center=Math.max(93,Math.min(innerWidth-93,q.x))
  bubble.style.left=Math.round(center)+'px';bubble.style.top=Math.round(q.y-9)+'px'
  bubble.style.setProperty('--twig',Math.round(q.x-center)+'px')
 }
 function route(i,persist=true){
  i=+i
  if(!Number.isInteger(i)||!trails[i])return open()
  if(persist)store('walk-route',i)
  const state=book(),{title,img,steps,count,next}=progress(i,state)
  const banner='<div class="dcBanner" style="background-image:linear-gradient(90deg,#102d42ed,transparent),url(web/scenes/'+img+'.jpg)"><small>小砌带路　／　'+count+' · 4</small><h2>'+title+'</h2></div>'
  show('我的路线',banner+'<div class="dcSteps">'+steps.map(([id,act,n,desc],j)=>
   btn(act,'<b>'+(state[id]?icon('check'):'0'+(j+1))+'</b><span>'+n+'<small>'+desc+'</small></span>'+icon('chevron-right'),'','dcStep '+(state[id]?'taken':j===next?'go':''))).join('')+'</div><p class="dcHint">'+(next<0?'四枚印章已集齐，可以去护照领小砌的图纸了。':'顺序随你。按 / 或从造物手册的「搜玩法」回来接着玩。')+'</p>',
   btn('pathMenu','换路线','chevron-left')+btn('stamps','护照','flag',next<0?'sun':'')+(next<0?'':btn(steps[next][1],count?'继续':'出发','arrow-right','sun')))
  $('#pop').classList.add('dcDialog')
 }
 function open(focus=false){
  dismiss()
  const state=book(),idx=pin(),data=catalog()
  const grid=trails.map((_,i)=>{
   const {img,title,desc,count,next,steps}=progress(i,state)
   return btn('pathGo:'+i,'<img alt="" src="web/scenes/'+img+'.jpg"><span><em>'+((i===idx&&count<4)?'继续 · ':'')+count+' / 4 '+icon(count===4?'circle-check':'chevron-right')+'</em>'+title+'<small>'+(count===4?'已集齐四枚印章':count||idx===i?'下一站 · '+steps[next][2]:desc)+'</small></span>','','dcCard')
  }).join('')
  const more=[['buildCity','小砌造城'],['wishStudio','许愿造街'],['person','照片人仔'],['cobuild','一起搭'],['postRide','玩桌游'],['guideNear','说明书']]
  show('小砌带路','<label class="dcFind">'+icon('search')+'<input type="search" id="dcQuery" aria-label="按想做的事找玩法" placeholder="想做什么？试试「做房子」「送礼物」" maxlength="36" autocomplete="off"></label><div id="dcMain"><div class="dcQuick">'+more.map(([a,n])=>btn(a,n)).join('')+'</div><div class="dcGrid">'+grid+'</div><p class="dcHint">挑一条路线，或自由探索。集齐任意四枚印章，带小砌回家。</p></div><div id="dcResults" hidden></div>',btn('controls','操作说明','circle-help')+btn('folio','手册','book-open')+btn('stamps','看护照','flag','sun'),true)
  $('#pop').classList.add('dcDialog')
  const input=$('#dcQuery'),results=$('#dcResults')
  let current=0
  function render(){
   const q=input.value.trim(),hits=find(data,q)
   $('#dcMain').hidden=!!q;results.hidden=!q;current=0
   results.innerHTML=hits.map(([act,title,description,glyph],i)=>btn(act,'<span>'+esc(title)+'<small>'+esc(description)+'</small></span>'+icon('chevron-right'),glyph,'dcHit','aria-current="'+(i===0)+'"')).join('')||'<p>换个短一点的说法试试。也能直接从这里开始。</p>'+btn('folio','翻翻全部玩法','book-open')
   results.scrollTop=0
  }
  input.oninput=render
  input.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229||!input.value.trim())return
   const list=[...results.querySelectorAll('button')]
   if(e.key==='Enter'){e.preventDefault();list[current]?.click()}
   if(e.key==='Escape'){e.preventDefault();input.value='';render()}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    current=(current+list.length+(e.key==='ArrowDown'?1:-1))%list.length
    list.forEach((b,i)=>b.setAttribute('aria-current',i===current?'true':'false'));list[current]?.scrollIntoView({block:'nearest'})
   }
  }
  if(focus||!matchMedia('(pointer: coarse)').matches&&innerWidth>=750)input.focus({preventScroll:true})
 }
 function resume(){dismiss();const i=pin();if(Number.isInteger(i)&&trails[i])route(i,false);else open()}
 return {tick,welcome,completed,open,calls:{pathMenu:()=>open(),pathGo:route,smallGuide:resume}}
}
