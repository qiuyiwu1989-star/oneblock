// Street-wide planning stays separate from the playable world. Even a saved
// sketch only lives here until the player explicitly branches into a new area.
'use strict'
function streetCityStudio({show,hide,btn,icon,esc,read,store,stamp,where,blocked,game,player,lots,branch,shelf,market,cleanup,money,notice,download}){
 const C=StreetCity,A=StreetAPI,storeKey='city-studio-v1'
 const label=(cmd,text='',ic='',cls='',title='',off=false)=>'<button type="button" data-town="'+esc(cmd)+'"'+(title?' aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+(cls?' class="'+cls+'"':'')+(off?' disabled':'')+'>'+(ic?icon(ic):'')+text+'</button>'
 const tags=['海风生日会','江南春雨','森林来信','面包飘香','初雪回家','星空送信']
 const controls=[['compose','构思','spark'],['site','排街','grid-2x2'],['letter','写信','mail'],['cost','预算','list-checks']]
 const mini=(title,cmd,glyph)=>label(cmd,'',glyph,'ctIcon',title)
 const fmt=n=>n.toLocaleString('zh-CN')
 const loc=i=>C.order.indexOf(i)+1
 const spot=i=>String(loc(i)).padStart(2,'0')
 const chars=s=>Array.from(s).slice(0,8).join('')
 const variants=['摩天轮','旋转木马','海盗船','可入住的家','滑行邮局','飞机',...C.categories[1].slice(1),...C.categories[2].slice(1)]
 let studio=null,history=[],future=[],origin='',question=C.examples[0],chosen=0,previousAsk=[],startPrompt=0
 const images=new WeakMap()
 function picture(w){
  if(!w)return icon('plus')
  if(!images.has(w.parts))images.set(w.parts,game.preview(w.parts))
  return '<img alt="" draggable="false" src="'+images.get(w.parts)+'">'
 }
 const pictureRow=(w,t='')=>picture(w)+'<span><b>'+esc(w.name)+'</b><small>'+esc(t||w.parts.length+' 件')+'</small></span>'
 function open(fresh,piece){
  if(blocked())return notice('请先回到街上，再来设计新街。')
  if(!studio){
   try{const saved=read(storeKey);if(saved)studio=C.restore(saved)}catch{}
   origin=studio?'已保存的草稿':'灵感样板'
   if(!studio)studio=C.compile(C.initial)
   startPrompt=studio.seed.style
   question=C.examples[startPrompt]
   previousAsk=studio.keep
  }
  let tab='compose',stage,closed=false,waiting=false,ready=false,mode='center',sort=false,group=-1,msg='',selectMode='',canTrim=false,busy=false
  let animation=0,token=0,draftLetters={},inputs={},pool=[],timer
  const $=s=>document.querySelector(s)
  const now=()=>studio.tiles[chosen],key=()=>C.roles[chosen],kind=()=>studio.plan[key()],locked=(i=chosen)=>studio.locks.includes(i)
  const snapshot=()=>({studio,origin,question,chosen,previousAsk,startPrompt})
  function restore(s){
   ;({studio,origin,question,chosen,previousAsk,startPrompt}=s)
   selectMode='';msg='';draftLetters={};inputs={};tab='compose';draw()
  }
  function apply(next,source,hint='',details){
   history=[...history.slice(-19),snapshot()];future=[]
   studio=next;origin=source;msg=hint;selectMode='';draftLetters={};inputs={}
   if(details){previousAsk=details.asked;startPrompt=studio.seed.style}
   draw()
  }
  function edit(plan,fixed,source,options={},prompt=''){
   const next=C.compile(plan,{variants:studio.variants,locks:studio.locks,fixed,caps:studio.caps,keep:previousAsk,optimize:false,...options})
   apply(next,source,prompt)
  }
  function insert(w){
   const plan={...studio.plan,[key()]:C.custom},fixed=studio.tiles.slice();fixed[chosen]=w
   edit(plan,fixed,'从作品出发',{locks:[...studio.locks,chosen]},'已放入并锁定。告诉小砌，想在它身边搭什么？')
  }
  function capsText(){
   const {pieces,fen}=studio.caps
   return [pieces?fmt(pieces)+' 件':'',fen?money(fen):''].filter(Boolean).join(' / ')
  }
  function noticeHere(note,danger=false){
   const elm=$('#ctStatus')
   if(!elm)return
   elm.textContent=note;elm.classList.toggle('ctDanger',danger)
   elm.hidden=!note
  }
  function mapHeader(){
   const w=now(),p=studio.plan
   $('#ctStageTitle').innerHTML='<button data-town="name" type="button" title="改街名和故事"><span>'+esc(p.name)+'</span>'+icon('pencil-ruler')+'</button>'+
    '<p>'+p.style+'　·　'+studio.works.length+' 件作品　/　'+(8-studio.works.length)+' 块空地</p>'
   $('#ctFace').innerHTML=label('undo','','undo-2','ctIcon','撤销一步',!history.length)+label('redo','','redo-2','ctIcon','恢复一步',!future.length)+mini('保存本机草稿','save','save')+mini('保存沙盘照片','photo','camera')
   $('#ctPlaces').innerHTML=C.order.map(i=>{
    const r=studio.tiles[i],name=r?r.name:'留给朋友'
    return label('select:'+i,'<span>'+picture(r)+'</span><small>'+esc(r?studio.plan[C.roles[i]]===C.custom?chars(r.name):studio.plan[C.roles[i]]:'空地')+'</small>'+
     (locked(i)?'<i>'+icon('lock')+'</i>':'')+(i<3?'<em>'+icon('mail')+'</em>':''),'',(i===chosen?'ctSelected ':'')+(!r?'ctEmpty':''),spot(i)+' · '+name+(locked(i)?' 已锁定':''))
   }).join('')
   $('#ctMenu').innerHTML=label('view',mode==='wide'?'回街心':'看全街',mode==='wide'?'target':'expand')+label('focus','近看','scan')+
    label('lock',locked()?'已锁定':'锁定',locked()?'lock':'lock-open',locked()?'ctLocked':'',(locked()?'解锁':'保留')+(w?w.name:'空地'))
   $('#ctStageNote').textContent=selectMode?'点另一块地，与第 '+spot(chosen)+' 块交换位置':'拖动环看 · 点选地块'
  }
  function scene(){
   stage?.set(studio.seed.lots,studio.seed.style,chosen)
   mapHeader()
  }
  function draw(){if(closed)return;scene();panels()}
  function limitsInfo(){
   const q=studio.quote,{pieces,fen}=studio.caps
   const add=[pieces&&pieces<q.part_count?'多 '+fmt(q.part_count-pieces)+' 件':'',fen&&fen<q.total_cents?'超 '+money(q.total_cents-fen):''].filter(Boolean).join(' · ')
   return add||capsText()
  }
  function footer(){
   const q=studio.quote
   $('#ctFooter').innerHTML='<div class="ctTotals">'+label('tab:cost','<b>'+fmt(q.part_count)+' 件</b><span>'+q.items.length+' 种配色件</span>','boxes','ctTally','查看用量与预算')+
    '<div>演示合单 <strong>'+money(q.total_cents)+'</strong></div></div>'+
    (!studio.fits?label('tab:cost',esc(limitsInfo())+'，点此调整','info','ctOver'):'')+
    '<div class="ctButtons">'+label('basket','材料篮','shopping-bag','ctBag','核对全街材料清单',!studio.fits)+
    (tab==='publish'?label('go','开街出发','arrow-right','ctGold','确认在新坐标建街',!studio.fits):label('publish','建成新街','flag','ctGold','在新坐标开街',!studio.fits))+'</div>'
  }
  function inspirations(){
   return '<div class="ctLine"><h3>一起搭一条怎样的街？</h3>'+label('sample','换灵感','dice-5','ctLink')+'</div>'+
    '<div class="ctComposer"><textarea id="ctBrief" aria-label="想建怎样的小城" rows="3" maxlength="200" placeholder="比如，做一条看得到星星的老街，给朋友留两块地，控制在 2000 件内。">'+esc(question)+'</textarea>'+
    '<div class="ctLine">'+label('fast',ready?'快速搭配':'按愿望搭配','boxes',ready?'ctLink':'ctMain')+(ready?label('ai','请小砌设计','spark','ctMain'):'<small>离线词库</small>')+'</div></div>'+
    '<p id="ctTip">'+(ready?'本机 Qwen3-4B 构思街景与三封信，只读取文字与选项。':'快速搭配使用本地词库。安装模型并从主机打开可用 AI。')+'</p>'+
    '<div class="ctLine ctStyleHead"><h3>换个季节或地点</h3><small>保留锁定的作品</small></div>'+
    '<div class="ctStyles">'+C.styles.map((n,i)=>label('style:'+i,'<i class="ctSky ctSky'+i+'">'+icon(['sail','flower','paw','sun','spark','moon'][i])+'</i>'+n,'',i===studio.seed.style?'ctActive':'',tags[i])).join('')+'</div>'+
    '<div class="ctStoryCard">'+icon('mail')+'<div><b>'+esc(studio.plan.name)+' · 故事开场</b><p>'+esc(studio.plan.opening)+'</p></div>'+mini('改街名和三封信','tab:letter','chevron-right')+'</div>'+
    '<div class="ctLine ctQuick">'+label('add','用我的作品','shelf')+label('tab:cost',esc(capsText()||'设预算'),'settings-2')+'</div>'+
    '<div class="ctMore">'+btn('wishStudio','伙伴造街','paw')+btn('partner','单栋设计','hammer')+label('file','整街存档','download')+'</div>'
  }
  function site(){
   const w=now(),lock=locked()
   const top='<div class="ctLine"><h3>'+spot(chosen)+'　'+esc(w?.name||'待建空地')+'</h3>'+label('lock',lock?'解锁':'锁定',lock?'lock':'lock-open','ctLink')+'</div>'
   const desc=w?'<div class="ctProduct">'+picture(w)+'<div><b>'+w.parts.length+' 件 · '+w.steps+' 步</b><p>单件演示 '+money(A.estimate(w.parts).unit_cents)+'</p></div>'+label('see','看图纸','boxes')+'</div>':'<p class="ctHelp">留给朋友自由搭建，也可以选一款模型搬过来。</p>'
   const tools='<div class="ctSiteTools">'+label('variant','换一版','dice-5','','',lock||!variants.includes(kind()))+label('swap',selectMode?'取消':'换位置','move',selectMode?'ctActive':'','',lock)+label('clear','留空','minus','','',lock||!w||chosen<3)+'</div>'
   if(lock)return top+desc+tools+'<p class="ctHelp">这块地已锁定，小砌会围绕它设计新街。先解锁再换位置或替换作品。</p>'+label('tab:compose','围绕它设计','spark','ctMain ctFull')
   if(selectMode)return top+desc+tools+'<p class="ctHelp">从底部选另一座作品，交换两者的位置。中间三块地要留给藏信的作品。</p>'
   const header='<div class="ctLine ctRack"><h3>替换地块</h3>'+label('add','我的街与作品架','shelf','ctLink')+'</div>'
   const rows=C.categories.map(([n,...names],j)=>{
    const expanded=j===group
    return '<div class="ctOptions">'+label('group:'+j,n,expanded?'minus':'plus','ctFold')+(expanded?'<div class="ctChoices">'+names.map(k=>label('kind:'+C.kinds.indexOf(k),k,'',kind()===k?'ctActive':'')).join('')+'</div>':'')+'</div>'
   }).join('')
   return top+desc+tools+header+rows
  }
  function pick(){
   const local=shelf.list()
   pool=[]
   function card(w,title){
    const idx=pool.push(w)-1
    return label('take:'+idx,pictureRow(w,title),'','ctPick')
   }
   const street=C.order.map(i=>lots[i]).filter(w=>w?.parts.length>1)
   return '<div class="ctLine"><h3>带到第 '+spot(chosen)+' 块地</h3>'+label('tab:site','返回','chevron-left','ctLink')+'</div>'+
    '<p class="ctHelp">会自动锁定这份图纸，原作保留在原处。</p><h4>来自'+esc(where().name||'我的街')+'</h4><div class="ctGrid">'+street.map(w=>card(w)).join('')+'</div>'+
    '<h4>来自作品架 · '+local.length+'</h4>'+(local.length?'<div class="ctShelfList">'+local.map((r,j)=>label('shelf:'+j,'<span><b>'+esc(r.name)+'</b><small>'+esc(r.source)+'</small></span>','shelf','ctPick')).join('')+'</div>':'<p class="ctHelp">在街上选作品收藏，或在相片街角设计自己的家。</p>')+btn('facade','从照片造一栋楼','camera','ctFull')
  }
  function letters(){
   const names=['街名','开场白',...C.main.map((i,j)=>'第'+'一二三'[j]+'封 · '+studio.tiles[i].name)]
   return '<div class="ctLine"><h3>给来访的朋友</h3>'+label('apply','保存故事','check','ctMain')+'</div><p class="ctHelp">三封信分藏在街心的三件作品里。开街后从寻信手账进入，读完领取纪念品。</p>'+
    Object.entries(C.words).map(([key,n],j)=>'<label class="ctField">'+esc(names[j])+(j===0?'<input data-note="'+key+'" maxlength="'+n+'" value="'+esc(draftLetters[key]??studio.plan[key])+'">':
    '<textarea data-note="'+key+'" maxlength="'+n+'" rows="'+(j===1?2:3)+'">'+esc(draftLetters[key]??studio.plan[key])+'</textarea>')+'</label>').join('')+
    label('apply','保存街名和信件','check','ctMain ctFull')
  }
  function cost(){
   const {caps,changes,quote:q,before}=studio
   const delta=before.part_count-q.part_count,cut=before.total_cents-q.total_cents
   return '<div class="ctLine"><h3>整条街的上限</h3>'+label('release','清除上限','','ctLink')+'</div>'+
    '<div class="ctLimits"><label>总件数<input id="ctPieces" inputmode="numeric" maxlength="5" value="'+esc(inputs.pieces??(caps.pieces||''))+'" placeholder="不限"></label>'+
    '<label>合单预算（元）<input id="ctFen" inputmode="decimal" maxlength="8" value="'+esc(inputs.fen??(caps.fen?caps.fen/100:''))+'" placeholder="不限"></label></div>'+
    '<label class="ctTrim"><input type="checkbox" id="ctTrim" '+(canTrim?'checked':'')+'>必要时留空次要地块，保留点名与锁定作品</label>'+
    label('fit','按预算调整方案','settings-2','ctMain ctFull')+
    (changes.length?'<div class="ctDelta"><b>比调整前节省 '+fmt(delta)+' 件 · '+money(cut)+'</b><p>'+changes.map(c=>spot(c.i)+' '+esc(c.name)+(c.removed?' 留空':c.replacement?' → '+c.replacement:' 换版')+'　−'+c.saved+' 件').join('<br>')+'</p></div>':'')+
    (studio.fits?'':'<p class="ctWarning">现有备选还超预算。可解锁地块、把边上的作品留空，或调整上限。</p>')+
    '<div class="ctLine ctRack"><h3>用料明细</h3><small>点作品查图纸</small></div>'+
    C.order.filter(i=>studio.tiles[i]).map(i=>{
     const w=studio.tiles[i]
     return label('single:'+i,'<small>'+spot(i)+'</small><b>'+esc(w.name)+'</b><span>'+w.parts.length+' 件</span>'+(locked(i)?icon('lock'):icon('chevron-right')),'','ctLineItem')
    }).join('')+
    '<p class="ctHelp">每件按 ¥0.50 试算，合计另含分袋、印刷、包装、运费与服务费等。沙盘环境、人物和空地不计。进材料篮可核对明细或抵扣自备件。</p>'
  }
  function publish(){
   const {works,seed}=studio
   return '<div class="ctLine"><h3>开街前看一眼</h3>'+label('tab:compose','再改改','chevron-left','ctLink')+'</div>'+
    '<div class="ctSeal">'+icon('flag')+'<h2>'+esc(seed.name)+'</h2><p>'+studio.plan.style+' · '+works.length+' 件作品 · '+(8-works.length)+' 块空地</p></div>'+
    '<h4>街心藏着三封信</h4><p class="ctHelp">'+esc(studio.plan.opening)+'</p><div class="ctGrid ctThree">'+C.main.map(i=>label('select:'+i,pictureRow(studio.tiles[i]),'','ctPick')).join('')+'</div>'+
    '<ol class="ctNext"><li>去一个全新坐标，原街与草稿保留。</li><li>开街后打开寻信手账，找齐三封信。</li><li>'+(A.selfId?'同一邀请世界的朋友可以来逛街和改建，请检查文字中没有私人信息。':'当前为离线模式，设计只保存在此浏览器。下载街区存档可交给朋友。')+'</li></ol>'+
    '<p class="ctHelp">开街不会下单。实物交付还需核价、备料和试拼。</p>'+label('shadow','预览街心纪念品','gift','ctFull')+label('file','下载街区存档','download','ctFull')
  }
  function panels(keep=false){
   if(closed)return
   const pos=$('#ctPanel').scrollTop
   $('#ctBrand').innerHTML='<span>'+icon('boxes')+'</span><h2>小砌造城</h2><small>'+esc(origin)+'</small>'
   $('#ctTabs').innerHTML=controls.map(([k,t,i])=>label('tab:'+k,t,i,(tab===k||tab==='add'&&k==='site')?'ctActive':'')).join('')
   $('#ctPanel').innerHTML=waiting?'<div class="ctWaiting"><div>'+icon('boxes')+'</div><h3>小砌正在设计新街</h3><p id="ctTime">挑选作品、安排地块、写三封信…</p>'+label('cancel','放弃这次结果','x')+'</div>':
    ({compose:inspirations,site,add:pick,letter:letters,cost,publish})[tab]()
   $('#ctPanel').scrollTop=keep?pos:0
   footer()
   noticeHere(msg)
   if(waiting||busy)for(const b of document.querySelectorAll('.ctRoot button:not([data-town="cancel"]):not([data-do="close"])'))b.disabled=true
  }
  function goTab(name,keep=false){
   tab=name;msg='';selectMode=''
   if(tab==='site')group=Math.max(0,C.categories.findIndex(g=>g.includes(kind())))
   panels(keep);mapHeader()
  }
  function budget(){
   const p=String($('#ctPieces').value).trim(),y=String($('#ctFen').value).trim()
   if(p&&(!/^\d+$/.test(p)||+p>20000||+p<1))throw Error('总件数填 1 到 20000，或留空。')
   if(y&&(!/^\d{1,5}(?:\.\d{1,2})?$/.test(y)||+y<=0))throw Error('填入正数金额，最多两位小数，或留空。')
   return {pieces:+p,fen:Math.round(+y*100)}
  }
  function dirty(){return Object.keys(draftLetters).some(k=>draftLetters[k]!==studio.plan[k])}
  function protect(budgetSafe=false){
   if(!budgetSafe&&Object.keys(inputs).length){
    tab='cost';panels();throw Error('请先按预算调整方案，或清除上限。')
   }
   if(dirty()){tab='letter';panels();throw Error('先保存写好的文字，或点撤销放弃改动。')}
  }
  function choose(i){
   if(closed||waiting||busy)return
   if(selectMode){
    if(i!==chosen){
     if(locked(i))throw Error('目标地块已锁定。')
     if(i<3&&!now()||chosen<3&&!studio.tiles[i])throw Error('中间三块地留给藏信的作品。')
     const fixed=studio.tiles.slice(),variants=studio.variants.slice(),k=C.roles[i],plan={...studio.plan,[k]:kind(),[key()]:studio.plan[k]}
     ;[fixed[i],fixed[chosen]]=[fixed[chosen],fixed[i]]
     ;[variants[i],variants[chosen]]=[variants[chosen],variants[i]]
     edit(plan,fixed,'调整位置',{variants})
    }
    selectMode=''
   }
   chosen=i;goTab('site');stage.set(studio.seed.lots,studio.seed.style,chosen);stage.focus(chosen);mode='focus';mapHeader()
  }
  async function generate(ai){
   protect()
   const brief=question.trim()
   if(!brief)throw Error('给小砌一句提示，或者换个灵感吧。')
   const n=++token
   let model=null
   try{
    waiting=true;msg='';panels()
    const start=Date.now()
    timer=setInterval(()=>{if($('#ctTime'))$('#ctTime').textContent='本机模型正在构思 · '+Math.floor((Date.now()-start)/1000)+' 秒'},1000)
    if(ai){
     const previous={...C.initial,...Object.fromEntries(studio.locks.map(i=>[C.roles[i],studio.plan[C.roles[i]]]))}
     const result=await A.city(C.wordsOf(brief,200),previous,studio.locks)
     model=result.plan
    }else await new Promise(requestAnimationFrame)
    if(closed||n!==token)return
    const req=C.propose(brief,studio.plan,studio.locks,model)
    const fixed=Object.fromEntries(studio.locks.map(i=>[i,studio.tiles[i]]))
    const variants=studio.variants.map((v,i)=>locked(i)?v:StreetStory.mix(brief+' '+i)%900+1)
    const prune=req.count==null
    const r=C.compile(req.plan,{fixed,variants,locks:studio.locks,caps:{...studio.caps,...req.caps},prune,keep:req.asked,suggest:true,ban:req.ban})
    const changed=r.tiles.filter((v,i)=>v?.revision!==studio.tiles[i]?.revision).length
    const by=ai?'本机 Qwen3-4B':'快速搭配'
    const lines=[changed?'更新 '+changed+' 块地':'街景保留',studio.locks.length?'锁住 '+studio.locks.length+' 块':'',...req.notes]
    if(r.changes.length)lines.push('按预算减了 '+fmt(r.before.part_count-r.quote.part_count)+' 件')
    if(!r.fits)lines.push('预算还需调整')
    tab=!r.fits||r.changes.length?'cost':'compose'
    clearInterval(timer);waiting=false;canTrim=prune
    apply(r,by,lines.filter(Boolean).join(' · '),req)
    stage.reset();mode='center';mapHeader();stamp('cityPlan')
   }catch(e){
    if(!closed&&n===token){waiting=false;draw();noticeHere(e.message,true)}
   }finally{if(n===token)clearInterval(timer)}
  }
  function replace(newKind,variant=false){
   if(locked())throw Error('请先解锁地块。')
   const plan={...studio.plan,[key()]:newKind}
   const fixed=studio.tiles.slice(),seeds=studio.variants.slice()
   delete fixed[chosen]
   if(variant||newKind===kind())seeds[chosen]++
   edit(plan,fixed,'手动编辑',{variants:seeds},'已更新第 '+spot(chosen)+' 块地')
   stage.focus(chosen);mode='focus';mapHeader()
  }
  async function action(cmd,arg){
   if(closed||waiting&&cmd!=='cancel'||busy)return
   const idx=Number(arg)
   if(cmd==='cancel'){waiting=false;token++;clearInterval(timer);draw();return}
   if(cmd==='tab')return goTab(arg)
   if(cmd==='name')return goTab('letter')
   if(cmd==='focus'){stage.focus(chosen);mode='focus';mapHeader();return}
   if(cmd==='view'){mode=mode==='wide'?'center':'wide';if(mode==='wide')stage.overview();else stage.reset();mapHeader();return}
   if(cmd==='photo'){
    const a=document.createElement('a')
    a.href=stage.image();a.download=studio.plan.name+'-沙盘.jpg';a.click();return
   }
   if(cmd==='undo'&&Object.keys(inputs).length){inputs={};panels();return}
   if(cmd==='undo'&&dirty()){draftLetters={};panels();return}
   if(cmd==='apply'){
    const savedInputs=inputs
    const plan=C.validate({...studio.plan,...draftLetters});edit(plan,studio.tiles,'手写故事',{},'当朋友来做客，就能读到这三封信。');inputs=savedInputs;return
   }
   if(cmd==='select')return choose(idx)
   if(cmd==='single'){shelf.showcase(studio.tiles[idx],()=>{open('cost')});return}
   if(cmd==='see'){shelf.showcase(now(),()=>open('site'));return}
   if(cmd==='group'){group=group===idx?-1:idx;panels(true);$('#ctPanel .ctChoices')?.scrollIntoView({block:'nearest'});return}
   if(cmd==='swap'){selectMode=!selectMode;panels();mapHeader();return}
   if(cmd==='add'){
    if(locked()){
     const next=[...C.order,0].filter(i=>!locked(i)).sort((a,b)=>Number(!!studio.tiles[a])-Number(!!studio.tiles[b]))[0]
     if(next===undefined)throw Error('先解锁一个地块，就能放入其他作品。')
     chosen=next;scene()
    }
    goTab('add');return
   }
   if(cmd==='sample'){startPrompt=(startPrompt+1)%6;question=C.examples[startPrompt];$('#ctBrief').value=question;return}
   if(cmd==='fast'||cmd==='ai')return generate(cmd==='ai')
   protect(cmd==='fit'||cmd==='release')
   if(cmd==='kind')return replace(C.kinds[idx])
   if(cmd==='clear')return replace(C.blank)
   if(cmd==='variant')return replace(kind(),true)
   if(cmd==='take'||cmd==='shelf'){
    const w=cmd==='take'?pool[idx]:shelf.get(shelf.list()[idx].rev)
    if(!w)throw Error('这件作品已移走。')
    tab='compose';insert(w);stage.focus(chosen);mode='focus';mapHeader();return
   }
   if(cmd==='lock'){
    const locks=locked()?studio.locks.filter(i=>i!==chosen):[...studio.locks,chosen]
    apply({...studio,locks},origin,locked()?'已解锁':'换方案时会留住第 '+spot(chosen)+' 块地。')
    return
   }
   if(cmd==='style'){
    const fixed=Object.fromEntries(studio.locks.map(i=>[i,studio.tiles[i]]))
    const base=C.preset(idx),plan={...base},used=Object.keys(fixed).map(i=>studio.plan[C.roles[i]])
    for(const i of C.order){
     const k=C.roles[i]
     if(locked(i))plan[k]=studio.plan[k]
     else if(plan[k]!==C.blank&&used.includes(plan[k])){plan[k]=C.kinds.find(n=>!used.includes(n)&&!Object.values(plan).includes(n));used.push(plan[k])}
    }
    const next=C.compile(plan,{fixed,locks:studio.locks,caps:studio.caps,prune:canTrim})
    startPrompt=idx
    apply(next,'灵感样板',next.fits?'':'超出预算，可以在预算里继续调整。',{asked:[]})
    $('#ctBrief').value=question=C.examples[idx]
    stage.reset();mode='center';mapHeader();return
   }
   if(cmd==='fit'||cmd==='release'){
    const caps=cmd==='fit'?budget():{}
    const next=C.compile(studio.plan,{caps,fixed:studio.tiles,variants:studio.variants,locks:studio.locks,prune:canTrim,keep:previousAsk})
    apply(next,origin,cmd==='release'?'已清除两项上限。':next.fits?'在预算内，图纸与合单明细一致。':'当前备选无法同时满足所有条件。')
    if(cmd==='fit'&&(caps.pieces||caps.fen)&&next.fits)stamp('cityFit')
    return
   }
   if(cmd==='undo'&&history.length){future.push(snapshot());restore(history.pop());return}
   if(cmd==='redo'&&future.length){history.push(snapshot());restore(future.pop());return}
   if(cmd==='save'){if(store(storeKey,C.snapshot(studio)))noticeHere('当前方案已保存在这台设备，下次进入可继续。');else noticeHere('本机保存失败，请下载整街存档。',true);return}
   if(cmd==='shadow'){shelf.showcase(StreetSilhouette.build(studio.seed.lots,studio.plan.name),()=>open('publish'));return}
   if(cmd==='file'){download(StreetAlbumCore.encode(B,studio.seed),studio.plan.name+'-街区明信片');noticeHere('已导出八块地和故事，可从街区明信片导入。');return}
   if(!studio.fits){goTab('cost');return}
   if(cmd==='basket'){market.bundle(studio.works,()=>open('cost'));return}
   if(cmd==='publish'){goTab('publish');mode='wide';stage.overview();mapHeader();return}
   if(cmd==='go'&&tab==='publish'){
    busy=true;panels();noticeHere('寻找空白坐标…')
    try{
     if(!await branch(studio.seed))throw Error('当前街区尚在同步，请稍后再试。')
     store(storeKey,C.snapshot(studio))
     stamp('city');if(!closed)hide();notice('欢迎来到'+studio.plan.name+'！打开寻信手账找三封信，也可以邀请朋友。')
    }finally{busy=false;if(!closed)draw()}
   }
  }
  show('小砌造城','<div class="ctRoot"><div class="ctWorld">'+
   '<div id="ctStage" aria-label="三维街道沙盘，拖动环看，点选一块地"></div>'+
   '<div class="ctTop"><div>'+btn('close','','chevron-left','ctBack','title="回街上" aria-label="回街上"')+'<div id="ctStageTitle"></div></div><div id="ctFace"></div></div>'+
   '<div class="ctDock"><div class="ctLine"><span id="ctStageNote"></span><div id="ctMenu"></div></div><div id="ctPlaces" aria-label="从西到东的八块地"></div></div></div>'+
   '<aside class="ctSheet"><header id="ctBrand"></header><div id="ctTabs"></div><div id="ctPanel"></div>'+
   '<div role="status" id="ctStatus" hidden></div><div id="ctFooter"></div></aside></div>','',true)
  const root=$('.ctRoot'),modal=$('#pop')
  modal.classList.add('ctDialog')
  cleanup(()=>{closed=true;token++;clearInterval(timer);cancelAnimationFrame(animation);stage?.dispose()})
  function report(e){if(!closed)noticeHere(e.message||'请再试一次。',true)}
  stage=streetCityScene($('#ctStage'),{avatar:player.avatar,select:i=>{try{choose(i)}catch(e){report(e)}}})
  root.onclick=e=>{
   const b=e.target.closest('[data-town]')
   if(!b||b.disabled)return
   e.stopPropagation()
   const [cmd,arg]=b.dataset.town.split(':')
   action(cmd,arg).catch(report)
  }
  root.oninput=e=>{
   const t=e.target
   if(t.id==='ctBrief')question=t.value
   if(t.dataset.note)draftLetters[t.dataset.note]=t.value
   if(t.id==='ctPieces')inputs.pieces=t.value
   if(t.id==='ctFen')inputs.fen=t.value
   if(t.id==='ctTrim')canTrim=t.checked
   if(t.dataset.note||t.id==='ctPieces'||t.id==='ctFen')$('#ctFace button').disabled=false
  }
  root.onkeydown=e=>{
   if(e.isComposing||e.target.matches('input,textarea,select'))return
   if(e.key==='z'&&(e.metaKey||e.ctrlKey)){e.preventDefault();action(e.shiftKey?'redo':'undo').catch(report)}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();action('select',String(C.order[(C.order.indexOf(chosen)+(e.key==='ArrowLeft'?7:1))%8])).catch(report)}
  }
  if(['site','cost','letter','publish'].includes(fresh))tab=fresh
  if(tab==='site')group=Math.max(0,C.categories.findIndex(g=>g.includes(kind())))
  draw()
  if(piece){
   try{
    chosen=[0,2,1,4,3,5,6,7].find(i=>!locked(i))??chosen
    if(locked())throw Error('八块地都已锁定，请先解锁其中一块。')
    insert(piece)
   }catch(e){report(e)}
  }
  if(A.selfId)A.writer().then(info=>{
   if(closed||waiting)return
   ready=!!info.ready
   if(tab==='compose'&&ready){
    const t=$('#ctBrief'),focus=document.activeElement===t,x=t.selectionStart,y=t.selectionEnd
    panels(true)
    if(focus){$('#ctBrief').focus({preventScroll:true});$('#ctBrief').setSelectionRange(x,y)}
   }
  }).catch(()=>{})
 }
 return {open,calls:{buildCity:()=>open(),cityCosts:()=>open('cost')}}
}
