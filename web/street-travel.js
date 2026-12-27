function streetTravel({game,player,lots,read,store,show,hide,notice,icon,btn,esc,text,travel,plant,where,inspect,start,atlas,blocked}){
 const W=StreetWorld,$=s=>document.querySelector(s)
 const origin=()=>{
  const token=StreetAPI.invite()
  if(!token)return 'offline'
  let key=1
  for(const c of token)key=Math.imul(key,31)+c.charCodeAt(0)|0
  return key.toString(36)
 }
 const book=()=>('passport:'+origin())
 const field=()=>'visit:'+ (StreetAPI.roomId||where().id)
 let save={},stamp={},goal=null,message,round=0,prompt='',versions=[],picked=0,chosenLot,lotVersion,cap=14,side=14,stampTimer
 const forms=W.forms
 const stampNames=['潮水','花瓣','苔藓','枫叶','冰晶','星光']
 const mark=(s,code)=>'<span style="--sw:'+W.hues[s]+'" class="pinColor">'+code+'</span>'
 function card(head,detail,ms=3200){
  const el=$('#welcome')
  clearTimeout(message)
  el.innerHTML='<b>'+esc(head)+'</b><span>'+esc(detail)+'</span>';el.hidden=false
  message=setTimeout(()=>el.hidden=true,ms)
 }
 function arrival(changed=false){
  const at=where()
  prompt='';round=0;versions=[];goal=null;clearTimeout(stampTimer)
  save=read(book(),{recent:[],gems:[],done:[]})
  stamp=read(field(),{})
  save.recent=[at.id,...save.recent.filter(k=>k!==at.id)].slice(0,12)
  save.labels={...(save.labels||{}),[at.id]:at.name}
  save.labels=Object.fromEntries(save.recent.map(id=>[id,save.labels[id]]).filter(([,v])=>v))
  store(book(),save)
  $('#areaName').textContent=at.name
  $('#coordinates').textContent=at.id
  $('#beyond').title=at.name+' · '+at.id+' · 探索世界 (M)'
  $('#welcome').hidden=true
  if(!at.home&&!stamp.gift)goal=at.seed%2?25:-26
  game.helper.place(goal)
  if(changed)card(at.name,at.title+'　/　'+at.id+(goal!=null?'　·　找一块发光的灵感砖':''),2700)
  updateMission()
 }
 function updateMission(){
  const at=where()
  if(at.home)return
  const t=goal!=null?(goal>player.x?'向东':'向西')+' '+Math.round(Math.abs(goal-player.x))+' 格 · 灵感砖':
   stamp.built?'作品 · '+stamp.built.name:'小砌想搭一座'+forms[at.quest]
  if($('#mission span').textContent!==t)$('#mission span').textContent=t
 }
 function tick(){
  const at=where(),side=game.border()
  if(side){
   if(W.legal(at.x+side,at.z))travel(W.region(at.x+side,at.z),side)
   else {game.teleport(side>0?lots[7]:lots[6]);notice('已到坐标上限，请换个方向探索。')}
   return
  }
  if(at.home)return
  if(goal!=null&&Math.hypot(player.x-goal,player.z-15)<2.45){
   game.helper.celebrate(goal);goal=null;game.helper.place(null)
   stamp.gift=true
   if(!save.gems.includes(at.style))save.gems.push(at.style)
   store(field(),stamp);store(book(),save)
   card('收到了'+stampNames[at.style]+'灵感砖','已解锁双色花台 · 按 G 选「单栋设计」',4000)
  }
  updateMission()
 }
 function walkGift(){
  if(blocked())return
  if(goal!=null){
   game.teleport({cx:player.x})
   game.approach(goal);return
  }
  if(stamp.built){
   const l=lots[stamp.built.key]
   if(l&&l.parts.length>1){game.teleport(l);return inspect(l)}
  }
  forge()
 }
 function sprout(key){
  if(blocked())return
  const lot=lots[+key]
  if(!lot||lot.parts.length<2)return notice('先搭一件作品再出发。')
  const children=W.branches(lot.parts)
  const sig=children[0].motif
  const options=children.map((dest,i)=>{
   const next=W.generate(dest)[0]
   return btn('to:'+dest.id,'<img src="'+game.preview(next.parts)+'" alt="中心店预览"><div><b>'+esc(dest.name)+'</b><em>'+dest.title+' · '+(i?'换种风景':'沿用主色')+'</em><small>'+dest.id+'</small></div>')
  }).join('')
  show('从这栋房子长出一条街',
   '<div class="worldLead"><img class="branchSeed" src="'+game.preview(lot.parts)+'" alt="作为灵感的作品"><div><strong>'+esc(lot.name)+'　·　'+B.revision(lot.parts)+'</strong><span>小砌读了它的砖色和轮廓，给新街的中心店设计了 '+sig.levels+' 层、'+W.roofs[sig.roof]+'和'+W.accents[sig.accent]+'点缀。你来选目的地。</span></div></div>'+
   '<p>同一版作品可以沿同一条路回来。改变一块砖，再来看看会通往哪里。</p><div class="ideas branches">'+options+'</div>'+
   '<p>图中是首次生成时的中心店。已到访的坐标保留大家后来的改动，出发不会搬走原作。</p>',
   btn('see:'+key,'回到原作','chevron-left')+btn('beyond','看世界地图','orbit','primary'),true)
 }
 function go(id){
  const target=W.parse(id)
  if(!target)return notice('请输入 −10 亿至 10 亿内的两个整数')
  if(!blocked())travel(W.region(target.x,target.z))
 }
 function map(){
  if(blocked())return
  const at=where(),cells=[]
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
   const x=at.x+u,z=at.z+v
   if(!W.legal(x,z)){cells.push('<div></div>');continue}
   const a=W.region(x,z),here=a.id===at.id
   cells.push(btn('to:'+a.id,'<b>'+esc(save.labels?.[a.id]||a.name)+'</b><small>'+(here?'你在这里':a.title)+' · '+a.id+'</small>','','worldCell'+(here?' here':''),'style="--sw:'+a.hue+'"'))
  }
  const recent=save.recent?.filter(id=>id!==at.id&&id!=='0,0').slice(0,4)||[]
  show('探索世界','<div class="worldLead">'+icon('orbit')+'<div><strong>'+esc(at.name)+'　'+at.id+'</strong><span>向东或西走过街尾会进入下一条街。点地图可向任意方向出发。</span></div></div>'+
   '<div class="worldGrid">'+cells.join('')+'</div>'+
   '<div class="dest"><b>去坐标</b><input id="coordX" type="number" aria-label="东西坐标" step="1" value="'+at.x+'"><input id="coordZ" type="number" aria-label="南北坐标" step="1" value="'+at.z+'">'+btn('goCoord','出发','','primary')+'</div>'+
   (recent.length?'<div class="recent"><b>最近去过</b>'+recent.map(id=>{const pos=W.parse(id);return pos?btn('to:'+id,esc(save.labels?.[id]||W.region(pos.x,pos.z).name)+' · '+id):''}).join('')+'</div>':'')+
   '<div class="pass"><div class="split"><b>灵感砖　'+save.gems.length+' / 6</b><small>共创过 '+save.done.length+' 种风景</small></div><div>'+W.styles.map((name,i)=>'<div class="'+(save.gems.includes(i)?'lit':'')+'">'+mark(i,icon('spark'))+'<span>'+name+(save.done.includes(i)?' ✓':'')+'</span></div>').join('')+'</div></div>'+
   '<p>每个新街区藏着一块发光的砖，靠近即可收集，能为这里的共创作品添一对花台。已保存的建筑和布置会留在原来的坐标。</p>',
   btn('amOpen','群岛航图','orbit')+btn('to:0,0','回第一条街','map-pin')+btn('surprise','随机远行','orbit')+btn('partner','AI 共创','spark','sun'),true)
 }
 function surprise(){
  const x=Math.floor(Math.random()*200001)-100000,z=Math.floor(Math.random()*200001)-100000
  go(x+','+z)
 }
 const hints=['樱花街的三层书屋','雪原上的尖顶旅舍','星夜的穹顶灯塔','森林里带露台的花房','海边的咖啡店','秋天的两层书店']
 function forge(){
  if(blocked())return
  const at=where(),empty=lots.filter(l=>l.parts.length===1)
  if(!empty.length)return show('这条街已经住满了','<p>小砌只在空地上开工。可以去下一条街，也可以直接编辑自己的作品。</p>',btn('beyond','探索世界','orbit','primary')+btn('localPlan','编辑地块','hammer'))
  chosenLot=empty.find(l=>l.key===game.near().key)||empty[0]
  lotVersion=chosenLot.version
  prompt=prompt||W.styles[at.style]+'的'+forms[at.quest]
  renderIdeas()
 }
 function renderIdeas(){
  const at=where(),w=read('architect:taste',[])
  try{versions=W.ideas(at,prompt,round,w)}
  catch(e){return notice('小砌没有找到能拼好的结构。'+e.message)}
  const known=Object.keys(W.parseWish(prompt)).length
  show('和小砌一起造','<div class="worldLead co">'+icon('spark')+'<div><strong>'+esc(at.name)+'的心愿</strong><span>'+esc(at.dream)+'</span></div></div>'+
   '<div class="ideaInput"><input id="wish" aria-label="想建什么" placeholder="比如，森林里的三层书屋，带露台" maxlength="80" value="'+esc(prompt)+'">'+btn('dream','生成方案','','primary')+'</div>'+
   '<div class="examples">'+[hints[at.seed%6],hints[(at.seed+2)%6],hints[(at.seed+4)%6]].map(h=>btn('idea:'+h,h)).join('')+'</div>'+
   '<p class="ideaInfo">'+(known?'按你指定的 '+known+' 个条件选出方案':'从这条街的风景里寻找灵感')+' · 点喜欢的一座，最后一处细节由你来放</p>'+
   '<div class="ideas">'+versions.map((v,i)=>btn('decide:'+i,'<img src="'+game.preview(v.parts)+'" alt="'+v.name+'"><div><b>'+v.name+'</b><em>'+W.styles[v.spec.style]+' · '+v.spec.levels+' 层 · '+W.roofs[v.spec.roof]+'</em><small>'+v.parts.length+' 件　'+W.accents[v.spec.accent]+'点缀</small></div>')).join('')+'</div>'+
   '<details class="how"><summary>小砌能听懂什么？</summary><p>本机按关键词识别风景、用途、层数、屋顶和点缀色。支持咖啡店、花房、书屋、灯塔、旅舍，1 至 3 层，双坡顶、穹顶或露台。没识别到的细节按这里的风格补齐。</p><p>模型从 18 段示范街景学习排列，每轮比较 64 组参数。只在你选定并保存后，从同批方案的差异学习偏好。文字不发给云端，也不会自动改建已有作品。</p>'+btn('forgetTaste','清除本机设计偏好')+'</details>',
   btn('storyStudio','AI 故事街','book-open')+btn('buddy','伙伴工坊','paw')+btn('again','再想一批','bulb','primary'),true)
 }
 function dream(wish){
  const next=text(wish||$('#wish').value,80)
  round=next===prompt?round+1:0;prompt=next
  renderIdeas()
 }
 function decide(i){
  picked=+i
  const d=versions[picked]
  if(!d)return
  const empty=lots.filter(l=>l.parts.length===1)
  if(!empty.length)return forge()
  if(!empty.includes(chosenLot)){chosenLot=empty[0];lotVersion=chosenLot.version}
  cap=14;side=14
  show('最后，亲手种下门前的花','<div class="finishSet"><div><img id="finalPic" alt="共创方案预览"></div><section><h3>'+esc(d.name)+'</h3><p id="measure"></p><b>选一处空地</b><div class="finishOptions">'+empty.map(l=>btn('site:'+l.key,esc(l.name),'','','data-site="'+l.key+'"')).join('')+'</div>'+
  '<b>花的颜色</b><div class="finishOptions">'+[14,4,15].map(c=>btn('petal:'+c,'<i style="background:'+LIB.e.colors[c].hex+'"></i>'+B.colors[c],'','','data-cap="'+c+'"')).join('')+'</div>'+
  '<b>花台位置</b><div class="finishOptions">'+[[0,'左侧'],[14,'右侧'],...(stamp.gift?[[2,'两侧']]:[])].map(([n,label])=>btn('planGarden:'+n,label,'','','data-side="'+n+'"')).join('')+'</div></section></div>'+
  '<p>开工会保存到所选空地，'+(StreetAPI.selfId?'同街伙伴能看到。':'仅本机可见。')+'完成后可用搭建台逐砖修改、撤销或查看价格。</p>',
  btn('plans','换个方案','chevron-left')+btn('construct','一起开工','hammer','sun'),true)
  finishUI()
 }
 function parts(){
  const extra=side===2?[...Shops.flower(0,11,cap),...Shops.flower(14,11,cap===4?15:4)]:Shops.flower(side,11,cap)
  return versions[picked].parts.concat(extra)
 }
 function finishUI(){
  const p=parts()
  $('#finalPic').src=game.preview(p)
  $('#measure').textContent=p.length+' 件 · '+B.pack(0,0,p).steps.length+' 步'
  for(const [k,v] of Object.entries({cap,side,site:chosenLot.key}))for(const el of document.querySelectorAll('[data-'+k+']'))el.setAttribute('aria-pressed',String(el.dataset[k]===String(v)))
 }
 async function construct(){
  const v=versions[picked],at=where(),l=chosenLot
  if(!l||l.version!==lotVersion||l.parts.length>1)return show('地块已更新','<p>伙伴刚刚动过这里，你的方案还在。请再挑一块空地。</p>',btn('reselect','重选空地','map','primary'))
  const name=v.name
  const ok=await plant(l,{...l,name,parts:parts(),version:lotVersion})
  if(!ok)return
  store('architect:taste',W.learn(read('architect:taste',[]),v.spec,versions.map(item=>item.spec)))
  stamp.built={key:l.key,name};store(field(),stamp)
  if(!save.done.includes(at.style))save.done.push(at.style)
  store(book(),save);round++;prompt=''
  const helped=v.spec.form===at.quest
  card(helped?'心愿完成 · '+name:name+' 落成了','你和小砌的作品　·　B 改建　R 进屋　E 核价',4600)
  stampTimer=setTimeout(()=>{if(at===where()&&!blocked())game.helper.celebrate(l.cx)},1800)
 }
 return {arrive:arrival,tick,walkGift,forge,calls:{sprout,beyond:map,partner:forge,goCoord:()=>go($('#coordX').value+','+$('#coordZ').value),to:go,surprise,dream:()=>dream(),again:()=>dream(),idea:dream,decide,plans:renderIdeas,reselect:()=>decide(picked),site:k=>{chosenLot=lots[k];lotVersion=chosenLot.version;finishUI()},petal:k=>{cap=+k;finishUI()},planGarden:k=>{side=+k;finishUI()},construct,localPlan:()=>atlas(true),forgetTaste:()=>{store('architect:taste',[]);renderIdeas()}}}
}
