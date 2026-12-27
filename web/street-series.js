'use strict'
function streetSeries({btn,show,hide,esc,icon,read,store,game,notice,cleanup,where,blocked,stamp,lots,shelf,market,guide,branch,money,download,text,folio}){
 const C=StreetSeries,A=StreetAPI,$=s=>document.querySelector(s)
 const choice=(s,a)=>'aria-pressed="'+(s===a)+'"'
 const split=(v,max=14)=>Array.from(v).slice(0,max).join('')
 const num=i=>String(i).padStart(2,'0')
 const index=()=>C.options().findIndex(q=>q.id===set.id)
 const shot=(w)=>'<img src="'+game.preview(w.parts)+'" alt="">'
 const stage=()=>$('#scStage')
 const modeNames={front:'正面',rear:'背面',roof:'俯视',split:'拆层'}
 let set,viewer,mode='front',focus=-1,pose=null,quote,pool=[],chosen=[],title='',style=0,mixScope='收藏',page=0,saveMix
 const curator=streetCurator({btn,show,esc,game,cleanup,notice,money,where,blocked,cancel:()=>set?draw():open(),
  accept:c=>{set=c;mode='front';focus=-1;pose=null;stamp('curate');draw()}})
 function leave(){hide()}
 function open(id){
  if(blocked())return
  set=C.curated(id||'tide')
  mode='front';focus=-1;pose=null
  draw()
 }
 function draw(){
  if(blocked())return
  const id=index(),list=C.options(),resume=pose
  show('系列展厅','<div class="scRoot" style="--sc:'+set.color+';--scInk:'+set.ink+';--paper:'+set.back+'">'+
   '<div class="scHead">'+btn('scClose','回街上','chevron-left','scRound')+
   '<div class="scNav">'+btn('scPrev','','chevron-left','scRound','title="上一组" aria-label="上一组"')+
   '<label><select id="scSelect" aria-label="选择系列">'+(id<0?'<option value="custom" selected>我的组合</option>':'')+
    list.map((q,j)=>'<option value="'+q.id+'" '+(j===id?'selected':'')+'>'+num(j+1)+'　'+q.name+'</option>').join('')+'</select></label>'+
    btn('scNext','','chevron-right','scRound','title="下一组" aria-label="下一组"')+'</div>'+
   '<div class="scHeadTools">'+btn('curate','<span>小砌策展</span>','spark','scRound','title="小砌策展" aria-label="小砌策展"')+btn('scPoster','<span>保存海报</span>','camera','scRound','title="保存海报" aria-label="保存海报"')+
    btn('scMix','<span>自选三件</span>','boxes','scDark','title="自选三件" aria-label="自选三件"')+'</div></div>'+
   '<div class="scMain"><div class="scStageWrap"><div id="scStage"></div>'+
    '<span id="scToast" hidden role="status"></span>'+
    '<div class="scCaption"><div><b>积木街景　／　'+(id<0?'我的组合':'系列 '+num(id+1))+'</b><h1>'+esc(set.name)+'</h1><p>'+esc(set.caption)+'</p></div></div>'+
    '<div class="scBottom"><div id="scModes"></div><span>拖动旋转　·　缩放看细节　·　点作品单独看</span></div>'+
   '</div><section id="scSide"></section></div></div>','',true)
  $('#pop').classList.add('scDialog')
  $('#scSelect').onchange=e=>open(e.target.value)
  try{
   quote=C.quote(set)
   viewer=streetSeriesScene(stage(),set,i=>choose(i===focus?-1:i),resume)
  }catch(e){
   console.error(e)
   return show('系列展厅','<p>当前设备暂时无法打开全景，可单独查看三件作品。</p>'+set.works.map((w,i)=>btn('scSee:'+i,esc(w.name),'box')).join(''),btn('close','回街上','chevron-left'))
  }
  cleanup(()=>{if(viewer){pose=viewer.view();viewer.dispose();viewer=null}})
  update()
 }
 function focusWork(){return set.works[focus]}
 function choose(i){
  focus=i
  if(mode==='split'&&!layered())mode='front'
  viewer.set(i,mode);update()
 }
 const layered=()=>focus<0?set.works.some(w=>w.ranges.length>1):focusWork().ranges.length>1
 function update(){
  const single=focusWork(),n=single?single.parts.length:set.count
  $('.scCaption h1').textContent=single?.name||set.name
  $('.scCaption').classList.toggle('compact',mode==='split'||mode==='roof'||mode==='rear')
  $('#scModes').innerHTML=Object.entries(modeNames).filter(([k])=>k!=='split'||layered()).map(([k,v])=>btn('scMode:'+k,v,'','',choice(mode,k))).join('')
  const title=single?.name||'三件连成一条街'
  const amount=single?A.estimate(single.parts).unit_cents:quote.total_cents
  const high=single?single.mm:set.high
  const total=(n,k)=>'<div><b>'+n+'</b><span>'+k+'</span></div>'
  const assay='<div class="scFacts">'+total(n,'积木')+total(single?single.types:set.sku,'配色件种类')+total(single?single.steps:set.steps,'拼搭步骤')+'</div>'
  const long=single?'12.8':'38.4'
  const sw=single?.story||set.arc?.[0]||'从左至右排列，三块底板分开拼装。'
  const catalog='<div class="scWorks">'+set.works.map((w,i)=>btn('scChoose:'+i,shot(w)+'<span><b>'+esc(w.name)+'</b><small>'+w.parts.length+' 件　·　'+w.steps+' 步</small></span>',
   '','',choice(focus,i))).join('')+'</div>'
  $('#scSide').innerHTML='<div class="scPane">'+
   '<div class="scKicker">'+(single?'第 '+(focus+1)+' 件　·　版本 '+single.revision:'本系列　·　3 件独立作品')+'</div>'+
   '<h2>'+esc(title)+'</h2>'+assay+
   (single?'<p class="scProse">'+esc(sw)+'</p>':'')+
   '<div class="scPhysical"><div>'+icon('box')+' <b>'+long+' × 12.8 × '+(high/10).toFixed(1)+' cm</b></div><small>长、宽、最高处按网格估算，未含顶面凸点。</small></div>'+
   (single?'<div class="scTools">'+btn('scAll','看整组','chevron-left')+btn('scGuide','3D 跟拼','boxes')+btn('scSee:'+focus,'图纸与清单','book-open')+btn('scKeep','保存图纸','shelf')+'</div>':catalog)+
   '<div class="scBuy"><div class="scPrice"><span>'+(single?'单件':'三套合单')+'演示估价</span><b>'+money(amount)+'</b></div>'+
   btn('scBag',single?'这一件加入材料篮':'整组核对用料','shopping-bag','scDark')+
   btn('scTown','建成新街去逛逛','map-pin','scGo')+'</div></div>'
  $('#scSide').scrollTop=0
 }
 function poster(){
  if(!viewer)return
  const w=1800,h=1530,canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d'),key=focusWork()
  const title=key?.name||set.name
  const a=viewer.exportImage(w,1120)
  c.fillStyle='#fffaf0';c.fillRect(0,0,w,h)
  c.drawImage(a,0,0)
  c.fillStyle=set.ink
  function line(s,x,y,size,bold=true,max=1410){
   c.font=(bold?'800 ':'500 ')+size+'px -apple-system, "PingFang SC", sans-serif'
   c.fillText(s,x,y,max)
  }
  c.fillStyle=set.ink
  line('我的第一条街　 ／　 '+(key?set.name:'街景系列')+'    '+(index()<0?'✦':num(index()+1)),70,85,32,true,1000)
  c.textAlign='right';line(modeNames[mode]+'   ·   '+(key?key.parts.length:set.count)+' 件积木',w-70,85,30,false,570)
  c.textAlign='left'
  line(title,78,1270,92,true,1220)
  line(key?.story||set.caption,82,1352,39,false,1440)
  c.fillStyle=set.color;c.fillRect(84,1400,1632,2)
  line(key?'图纸版本  '+key.revision:set.works.map((m,i)=>num(i+1)+'  '+m.name).join('       '),84,1472,29,true,1280)
  c.textAlign='right';line('积木工厂  /  设计样片',1716,1472,26,false,300)
  for(let i=0;i<3;i++){
   c.fillStyle=[set.color,'#f0b24e',set.ink][i]
   c.beginPath();c.roundRect(1480+i*86,1216,64,51,6);c.fill()
   for(let j=0;j<2;j++)c.fillRect(1491+j*26+i*86,1206,16,14)
  }
  canvas.toBlob(file=>{
   if(!file)return
   const a=document.createElement('a');a.href=URL.createObjectURL(file)
   a.download='街景系列 · '+title+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
  },'image/png')
 }
 function see(i){
  const w=set.works[+i]
  shelf.showcase(w,draw)
 }
 function town(){
  const seed=C.world(set)
  show('让这组作品成为新街','<div class="scReview">'+set.works.map((w,i)=>'<div>'+shot(w)+'<b>'+esc(w.name)+'</b><small>'+['西门','街心','东门'][i]+'</small></div>').join('')+'</div>'+
   '<p>三件作品会落在「'+esc(set.name)+'」中央，周围五块地留给你和朋友。原来的街区和图纸都会保留。</p>'+
   (seed.story?'<div class="scLetter"><b>寻信故事</b><p>'+esc(seed.story.opening)+'</p>进三间屋子，找到留在窗边的信。</div>':'')+
   '<p>'+(A.selfId?'新街的作品、名称和故事会分享给这个世界里的伙伴。请确认你有权公开这些作品。':'新街将保存在这个浏览器里。')+' 创建街区不会购买零件。</p>',
   btn('scBack','回展厅','chevron-left')+btn('scExport','导出整街','save')+btn('scMake',A.selfId?'共建新街':'创建新街','map-pin','sun'))
 }
 async function make(){
  try{
   if(await branch(C.world(set))){
    stamp('series');hide()
    if(set.arc)notice('沿街寻找三张便笺，去屋里看看吧。')
   }
  }catch(e){notice(e.message)}
 }
 function mix(){
  chosen=set.works.slice()
  title=set.id==='custom'?set.name:'我的橱窗'
  style=set.style
  mixScope=shelf.count()?'收藏':'本街'
  page=0;pick(0)
 }
 function pick(current){
  const part=chosen[current],raw=mixScope==='收藏'?shelf.all():mixScope==='本街'?lots.filter(l=>l.parts.length>1):C.options().flatMap(o=>C.curated(o.id).works)
  const pages=Math.ceil(raw.length/6)||1
  page=Math.min(Math.max(0,page),pages-1);pool=raw.slice(page*6,page*6+6)
  saveMix=current
  show('自选三件　·　拼一条新街',
   '<div class="scEditor"><div class="scName"><input maxlength="12" id="scAlias" aria-label="组合名称" value="'+esc(title)+'" placeholder="组合名称"><select id="scStyle" aria-label="街道环境">'+StreetStory.styles.map((k,i)=>'<option value="'+i+'" '+(style===i?'selected':'')+'>'+k+'</option>').join('')+'</select></div>'+
   '<div class="scReview">'+chosen.map((w,i)=>btn('scAt:'+i,shot(w)+'<span>'+['左','中','右'][i]+' · '+esc(w.name)+'</span>','','',choice(current,i))).join('')+'</div>'+
   '<p>先选一个位置，再从下方挑作品替换。当前选择「'+esc(part.name)+'」。</p>'+
   '<div class="fpTabs">'+['收藏','本街','系列'].map(k=>btn('scPool:'+k,k,'','',choice(mixScope,k))).join('')+'</div>'+
   '<div class="scReview scLib">'+pool.map((w,i)=>btn('scPick:'+i,shot(w)+'<span>'+esc(w.name)+'</span>')).join('')+'</div>'+
   (!pool.length?'<p>这里还没有作品，换一栏看看。</p>':'')+
   (pages>1?'<div class="row">'+btn('scPage:-1','上页','','small',page===0?'disabled':'')+'<small>'+(page+1)+' / '+pages+'</small>'+btn('scPage:1','下页','','small',page>=pages-1?'disabled':'')+'</div>':'')+'</div>',
   btn('scBack','返回','chevron-left')+btn('scSwap','左右互换','rotate-cw')+btn('scDone','放入展厅','boxes','sun'),true)
  $('#scAlias').oninput=e=>{title=e.target.value};$('#scStyle').onchange=e=>{style=+e.target.value}
 }
 function assemble(){
  const name=text(title,12)
  if(!name)return notice('给这条小街起个名字吧。')
  const tone=C.options().find(o=>o.style===style)||C.options()[0]
  try{
   set=C.complete({id:'custom',works:chosen,name,style,ink:tone.ink,color:tone.color,back:tone.back,caption:'来自我的作品架与街区　·　三件作品，自由排列。'})
   pose=null;mode='front';focus=-1;draw()
  }catch(e){notice(e.message)}
 }
 function flip(step){
  const list=C.options()
  const i=index()===-1?(step>0?0:list.length-1):(index()+step+list.length)%list.length
  open(list[i].id)
 }
 const calls={...curator.calls,series:()=>open(),scPrev:()=>flip(-1),scNext:()=>flip(1),scClose:leave,scChoose:i=>choose(+i),scAll:()=>choose(-1),
  scMode:m=>{mode=m;viewer.set(focus,mode);update()},scPoster:poster,scSee:see,scTown:town,scBack:draw,scMake:make,
  scGuide:()=>guide(focusWork(),draw),scKeep:()=>{if(shelf.saveWork(focusWork()))$('#scSide [data-do=scKeep]').textContent='已收藏'},
  scBag:()=>focus<0?market.bundle(set.works,draw):market.add(focusWork()),
  scMix:mix,scPick:i=>{chosen[saveMix]=pool[+i];pick(saveMix)},scAt:i=>pick(+i),scSwap:()=>{chosen.reverse();pick(saveMix)},
  scPool:k=>{mixScope=k;page=0;pick(saveMix)},scPage:step=>{page+=+step;pick(saveMix)},scDone:assemble,
  scExport:()=>{try{download(StreetAlbumCore.encode(B,C.world(set)),set.name+' · 系列街区')}catch(e){notice(e.message)}}}
 return {calls,open,curate:()=>curator.open()}
}
