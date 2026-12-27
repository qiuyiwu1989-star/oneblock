// Local exhibit. Switching work or leaving the dialog discards the exercise.
;(function(){
'use strict'
const paths={
 play:'M6 3l14 9-14 9Z',pause:'M7 5v14M17 5v14',
 step:'M4 4l11 8-11 8ZM20 4v16',fast:'M3 5l9 7-9 7ZM12 5l9 7-9 7Z',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2.2 7',chev:'M6 9l6 6 6-6',
 home:'M2 6h5V2M22 6h-5V2M2 18h5v4M22 18h-5v4M8 12l4-3 4 3-4 3Z',
 back:'M14 5l-7 7 7 7',correct:'M5 12l4 4L19 6',
 hint:'M14 19h-4M9 15c0-3-4-3-4-7a7 7 0 0 1 14 0c0 4-4 4-4 7ZM11 22h2',
 zoom:'M20 20l-5-5M3 10a7 7 0 1 1 14 0 7 7 0 0 1-14 0M7 10h6m-3-3v6',
 save:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
 guide:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 5v14',
 bag:'M4 6h16l1 15H3ZM9 8V5a3 3 0 0 1 6 0v3M8 13h8',
 star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?4:2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const btn=(k,label,cls='',extra='')=>'<button type="button" data-factory="'+k+'" class="'+cls+'" '+extra+'>'+label+'</button>'
const pad=n=>String(n).padStart(2,'0')
const put=(el,s)=>{if(el.textContent!==s)el.textContent=s}
function view(hasBack,hasGuide){
 return '<div id="fctLab">'+
  '<section class="fctBench">'+
    '<div class="fctAir">'+
     '<div class="fctSky"><span id="fctSignal"></span><span id="fctMode">拖动看全景</span>'+
       btn('angle',icon('home'),'fctIcon','aria-label="回正视角" title="回正视角"')+'</div>'+
     '<div id="fctScene"></div><div id="fctDisplay" hidden><canvas id="fctBox" width="1024" height="648" aria-label="本作品的模拟样盒封面"></canvas></div>'+
     '<div id="fctStars" hidden>'+Array.from({length:10},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</div>'+
     '<div class="fctLine"><b id="fctDone"></b><div class="fctMeter" role="progressbar" aria-label="装袋进度" id="fctMeter" aria-valuemin="0"><i></i></div><span id="fctRate"></span></div>'+
    '</div>'+
    '<div class="fctTicket"><div id="fctPiece"></div><div id="fctNow"></div>'+
     '<div id="fctInto">'+icon('bag')+'<div><b id="fctTarget"></b><small id="fctInBag"></small></div></div></div>'+
    '<div id="fctQuiz" hidden><div class="fctQuizTop"><b>哪一件能补上？</b><span id="fctTip" role="status"></span></div>'+
      '<div id="fctChoices"></div><div class="fctQuizBottom">'+btn('hint',icon('hint')+'给我提示')+btn('help','请小车代选')+'</div></div>'+
    '<div id="fctControls"><div class="fctRun">'+
      btn('play',icon('play')+'开始分拣','fctGo')+btn('one',icon('step')+'拣一件','','title="只拣一件，完成后暂停"')+
      btn('next',icon('fast')+'装完这袋')+
      '<label class="fctSpeed"><select id="fctSpeed" aria-label="演示速度">'+[1,2,4,8,16,32,64].map(n=>'<option value="'+n+'">'+n+'×</option>').join('')+'</select>'+icon('chev')+'</label>'+
      btn('zoom',icon('zoom')+'放大样盒','fctFinal','aria-pressed="false"')+btn('save',icon('save')+'保存封面','fctFinal','title="保存含作品名称的本机 PNG 图片"')+'</div>'+
      '<div class="fctMore">'+btn('ask',icon('star')+'缺料挑战','fctChallenge')+
       btn('restart',icon('reset')+'重来')+btn('all','快进整套'+icon('fast'))+'</div>'+
      '<div class="fctFinal fctPrinted" id="fctPrinted" role="status"></div></div>'+
    '<div class="fctLegal">积木按格缩放，每步更换料盘。仅演示，不下单、不扣库存、不连接设备。</div>'+
  '</section>'+
  '<section class="fctWork"><div class="fctCover"><img id="fctCover" alt=""></div><div class="fctName"><label for="fctWork">选一件作品</label>'+
    '<div class="fctSelect"><select id="fctWork" aria-label="选择分拣作品"></select>'+icon('chev')+'</div><div id="fctInfo"></div></div></section>'+
  '<aside class="fctManifest"><div class="fctTitle"><div><h3>按步骤装袋</h3><span id="fctSealed"></span></div>'+
   btn('follow','跟随当前袋','','aria-pressed="true"')+'</div>'+
   '<div id="fctList" aria-label="逐袋清单，点开查看零件"></div>'+
   '<div class="fctLegend">展开袋号核对件数与候选元素号</div></aside>'+
   ((hasGuide||hasBack)?'<div class="fctReturn">'+(hasBack?btn('back',icon('back')+'返回作品'):'')+
     (hasGuide?btn('guide',icon('guide')+'3D 跟拼','fctGuide'):'')+'</div>':'')+
 '</div>'
}
window.streetFactory=function({show,hide,notice,cleanup,game,shelf,guide,esc,text,brick,lots=[]}){
 function open(work,back,carry){
   const C=StreetFactoryCore,M=StreetMarketCore
   const near=game?.near?.(),source=work||[near,...lots,...(window.Shops?.list||[])].find(w=>w?.parts?.length>1)
   function prepare(w){
     const plan=C.plan(B,M,w)
     return {plan,work:{name:text(w.name,36)||'我的作品',parts:plan.parts}}
   }
   let initial
   try{initial=prepare(source)}catch(e){notice(e.message);return false}
   show('分拣车间',view(typeof back==='function',typeof guide==='function'),'',true)
   const pop=document.querySelector('#pop')
   pop.classList.add('fctPop')
   const el=k=>pop.querySelector('#fct'+k),act=k=>pop.querySelector('[data-factory="'+k+'"]')
   const controls=el('Controls'),quiz=el('Quiz'),picker=el('Work'),rates=el('Speed'),list=el('List')
   const views=[()=>initial.work],versions=new Set([initial.plan.revision])
   picker.append(new Option(initial.work.name,'0'))
   function group(title,works,stored){
     const g=document.createElement('optgroup');g.label=title
     for(const w of works){
       if(!stored&&!(w?.parts?.length>1))continue
       const v=stored?w.rev:B.revision(w.parts)
       if(!v||versions.has(v))continue
       versions.add(v)
       g.append(new Option(text(w.name,36)||'我的作品',String(views.length)))
       views.push(stored?()=>shelf.get(v):()=>w)
     }
     if(g.children.length)picker.append(g)
   }
   group('街边作品',lots,false);group('作品架',shelf?.list?.()||[],true)
   picker.disabled=views.length<2
   let scene,live=true,running=0,previous=0,plan,kit,sim,selected='0',follow=true,buttons=[]
   let lastPiece,lastMode,lastQueue,lastFinished,lastBag=-1,expanded=-1,quizAt=null,automatic=0
   let boxInfo=null,flatView=false
   const thumbs=new Map()
   function zoom(large){
     el('Scene').style.visibility=large?'hidden':''
     el('Display').hidden=!large
     act('zoom').setAttribute('aria-pressed',String(large))
     act('zoom').innerHTML=large?icon('back')+'看车间':icon('zoom')+'放大样盒'
     put(el('Mode'),large?'模拟样盒':flatView?'平面示意':'拖动看全景')
     act('angle').hidden=large||flatView
   }
   function artwork(){
     if(!boxInfo?.preview||!sim.state.finished)return
     scene.print(el('Box'),boxInfo)
     put(el('Printed'),'模拟样盒 · 图片含作品名称，PNG 仅保存到本机。')
     act('zoom').disabled=act('save').disabled=false
   }
   function save(){
     if(!boxInfo?.preview||!sim.state.finished)return
     const rev=plan.revision
     el('Box').toBlob(blob=>{
       if(!live||rev!==plan.revision)return
       if(!blob)return notice('没能生成封面，请重试。')
       const url=URL.createObjectURL(blob),a=document.createElement('a')
       a.href=url;a.download='模拟样盒-'+rev+'.png'
       document.body.appendChild(a);a.click();a.remove()
       setTimeout(()=>URL.revokeObjectURL(url),15000)
     },'image/png')
   }
   function pic(part){
     if(!thumbs.has(part))thumbs.set(part,brick(B.types[part.id],part.color))
     return thumbs.get(part)
   }
   function label(part){
     return '<b>'+esc(part.name)+'</b><small>件号 '+esc(part.id)+' · 元素 '+esc(part.code)+'</small>'
   }
   const details=(p,n)=>'<div class="fctSku"><span class="fctThumb">'+pic(p)+'</span><div>'+label(p)+'</div><b>× '+n+'</b></div>'
   function closeUp(){
     if(expanded<0)return
     buttons[expanded].setAttribute('aria-expanded','false')
     el('Detail')?.remove();expanded=-1
   }
   function inspect(i){
     const old=expanded
     closeUp()
     if(i===old)return
     setFollow(false)
     expanded=i
     const bag=plan.bags[i]
     buttons[i].setAttribute('aria-expanded','true')
     const box=document.createElement('div')
     box.id='fctDetail'
     box.innerHTML='<strong>第 '+bag.step+' 步 · 袋号 '+esc(bag.id)+'</strong>'+bag.rows.map(r=>details(r.part,r.qty)).join('')
     buttons[i].after(box)
     scrollTo(i,box)
   }
   function scrollTo(i,box){
     const r=buttons[i].getBoundingClientRect(),p=list.getBoundingClientRect(),b=box?box.getBoundingClientRect():r
     if(r.top<p.top||b.bottom>p.bottom){
       list.scrollTop+=r.top-p.top-(!box?Math.max(0,(list.clientHeight-r.height)/2):0)
     }
   }
   function setFollow(next){
     follow=next
     act('follow').setAttribute('aria-pressed',String(next))
     put(act('follow'),next?'跟随当前袋':'回到当前袋')
     if(next&&lastBag>=0){closeUp();scrollTo(lastBag)}
   }
   function rows(f){
     if(f.done===lastQueue&&f.job.bag===lastBag&&f.finished===lastFinished&&f.sealed===Number(list.dataset.sealed))return
     const start=lastBag===-1||lastQueue>f.done||lastBag>f.job.bag?0:lastBag
     const end=start===0&&lastBag!==-1&&f.done<lastQueue?buttons.length-1:Math.max(f.job.bag,lastBag)
     for(let i=start;i<=end;i++){
       const b=buttons[i],row=plan.bags[i],n=C.clamp(f.done-row.first,0,row.qty)
       b.classList.toggle('fctActive',f.job.bag===i&&!f.finished)
       b.classList.toggle('fctPacked',i<f.sealed)
       put(b.querySelector('span'),i<f.sealed?'已封袋':i===f.job.bag?'当前袋':'待分拣')
       put(b.querySelector('strong'),n+' / '+row.qty+' 件')
     }
     list.dataset.sealed=String(f.sealed)
     if(follow&&lastBag!==f.job.bag)scrollTo(f.job.bag)
     lastQueue=f.done;lastBag=f.job.bag
   }
   function challenge(){
     if(quizAt===sim.missing)return
     quizAt=sim.missing
     quiz.hidden=!quizAt;controls.hidden=!!quizAt;picker.disabled=views.length<2||!!quizAt
     if(act('guide'))act('guide').disabled=!!quizAt
     if(!quizAt)return
     el('Tip').textContent='找相同的件号和颜色'
     el('Choices').innerHTML=quizAt.options.map((p,i)=>btn('answer:'+i,
       '<span class="fctThumb">'+pic(p)+'</span><b>'+esc(p.name)+'</b><small>件号 '+esc(p.id)+'</small>','fctOption')).join('')
   }
   function update(){
     if(!live)return
     const f=sim.state,{job,bag,finished}=f,part=job.part,short=!!sim.missing,mode=short?'short':finished?'done':sim.running?'running':sim.t>0?'paused':'ready'
     scene.draw(f,short)
     rows(f);challenge()
     put(el('Signal'),short?'缺料 · 等你来补':finished?'整套封袋完成':sim.running?f.stage:sim.t?'暂停 · '+f.stage:'就绪 · 试试第一件')
     put(el('Done'),'已装 '+f.done+' / '+plan.jobs.length+' 件')
     put(el('Sealed'),'已封 '+f.sealed+' / '+plan.bags.length+' 袋')
     const ratio=f.done/plan.jobs.length
     put(el('Rate'),Math.floor(100*ratio)+'%')
     el('Meter').setAttribute('aria-valuenow',String(f.done))
     el('Meter').firstElementChild.style.transform='scaleX('+ratio+')'
     if(lastPiece?.part!==part||lastPiece?.cell!==job.cell||lastMode!==mode){
       lastPiece=job
       if(finished){
         el('Piece').innerHTML=icon('correct');delete el('Piece').dataset.code
         el('Now').innerHTML='<b>全部装好了！</b><small>'+(sim.matched?'补对 '+(sim.matched-automatic)+' 次'+(automatic?' · 小车代选 '+automatic+' 次':''):'每件都进了对应的袋子')+'</small>'
         put(el('Target'),plan.bags.length+' 袋')
         put(el('InBag'),plan.jobs.length+' 件齐全')
       }else{
         if(lastFinished||el('Piece').dataset.code!==part.code){
           el('Piece').innerHTML=pic(part);el('Piece').dataset.code=part.code
         }
         el('Now').innerHTML='<span>'+(short?'请补':'料格')+' '+f.src.label+'</span>'+label(part)
         put(el('Target'),'第 '+pad(bag.step)+' 袋')
       }
     }
     if(!finished)put(el('InBag'),f.done-bag.first+' / '+bag.qty+' 件')
     if(lastMode!==mode){
       const key=sim.running?'pause':'play',title=sim.running?'暂停':finished?'再来一次':sim.t?'继续分拣':'开始分拣'
       act('play').innerHTML=icon(key)+title
       el('Lab').dataset.mode=mode
       el('Stars').hidden=!finished
       if(finished){
         act('zoom').disabled=act('save').disabled=true
         put(el('Printed'),el('Cover').hidden?'作品缩略图不可用，暂时无法保存封面。':'正在准备作品预览…')
         artwork()
       }else if(lastFinished||!el('Display').hidden)zoom(false)
       for(const k of ['one','next','all'])act(k).disabled=finished
       lastMode=mode
     }
     act('ask').disabled=!sim.canAsk
     act('restart').disabled=!sim.t&&!sim.running
     lastFinished=finished
   }
   function animate(now){
     running=0
     if(!live||!sim.running)return
     const delta=previous?Math.min(.25,(now-previous)/1000):.016
     previous=now
     sim.tick(delta*Number(rates.value))
     update()
     if(sim.running)running=requestAnimationFrame(animate)
   }
   function sync(){
     cancelAnimationFrame(running);running=0;previous=0
     update()
     if(sim.running)running=requestAnimationFrame(animate)
   }
   function use(value,prior){
     kit=value.work;plan=value.plan;sim=new C.Game(plan)
     automatic=0
     if(prior?.rev===plan.revision){
       sim.t=prior.at;sim.matched=prior.matched;sim.tried=prior.tried;sim.lastAsked=prior.lastAsked;automatic=prior.automatic
       rates.value=prior.speed
     }
     thumbs.clear();lastQueue=-1;lastBag=-1;expanded=-1;lastMode=lastFinished=lastPiece=undefined
     el('Info').textContent='1 套 · '+plan.jobs.length+' 件 · '+plan.types.length+' 种款色'
     el('Info').title='图纸版本 '+plan.revision
     el('Meter').setAttribute('aria-valuemax',String(plan.jobs.length))
     const cover=el('Cover')
     const sample={name:kit.name,plan,preview:null}
     boxInfo=sample
     scene.configure(sample)
     cover.onload=()=>{
       if(!live||sample.plan!==plan)return
       cover.hidden=false
       boxInfo={...sample,preview:cover};scene.configure(boxInfo);artwork()
     }
     cover.onerror=()=>{cover.hidden=true;put(el('Printed'),'作品缩略图不可用，暂时无法保存封面。')}
     try{cover.src=game.preview(kit.parts);cover.hidden=false}catch{cover.onerror()}
     list.innerHTML=plan.bags.map((bag,i)=>btn('bag:'+i,'<i>'+pad(bag.step)+'</i><b>第 '+bag.step+' 步</b><span>待分拣</span>'+
       '<strong>0 / '+bag.qty+' 件</strong>'+icon('chev'),'fctRow','aria-expanded="false" title="袋号 '+esc(bag.id)+'"')).join('')
     buttons=Array.from(list.children);list.scrollTop=0
     setFollow(true);sync()
   }
   function answer(i,help=false){
     const missing=sim.missing
     if(!missing)return
     const guess=missing.options[i],p=missing.job.part
     if(!guess)return
     if(sim.answer(guess.code)){
       if(help)automatic++
       sync()
       act('play').focus({preventScroll:true})
     }else{
       act('answer:'+i).classList.add('fctTryAgain')
       put(el('Tip'),guess.id!==p.id?'件号不同，再比一比':'颜色不同，再看一眼')
     }
   }
   function click(e){
     const b=e.target.closest('[data-factory]')
     if(!b||b.disabled||!live)return
     const [k,num]=b.dataset.factory.split(':')
     if(k==='back')return typeof back==='function'?back():hide()
     if(k==='angle')return scene.reset()
     if(k==='zoom')return zoom(el('Display').hidden)
     if(k==='save')return save()
     if(k==='bag')return inspect(Number(num))
     if(k==='follow')return setFollow(!follow)
     if(k==='guide'){
       if(sim.missing)return
       sim.pause();sync()
       const restore={rev:plan.revision,at:sim.t,matched:sim.matched,tried:sim.tried,lastAsked:sim.lastAsked,automatic,speed:rates.value}
       return guide(kit,()=>open(kit,back,restore))
     }
     if(sim.missing){
       const idx=sim.missing.options.indexOf(sim.missing.job.part)
       if(k==='answer')return answer(Number(num))
       if(k==='help')return answer(idx,true)
       if(k==='hint'){
         act('answer:'+idx).classList.add('fctHinted')
         put(el('Tip'),'看绿色边框里的那一件')
       }
       return
     }
     if(k==='play'){
       if(sim.t>=plan.seconds)automatic=0
       sim.running?sim.pause():sim.play()
     }
     if(k==='restart'){sim.reset();automatic=0;setFollow(true)}
     if(k==='one')sim.one()
     if(k==='next'||k==='all'){sim.skip(k==='all');setFollow(true)}
     if(k==='ask'){sim.ask();setFollow(true)}
     sync()
     if(k==='ask'&&sim.missing)act('answer:0').focus({preventScroll:true})
   }
   const visibility=()=>{if(document.hidden&&sim?.running){sim.pause();sync()}}
   const unlock=()=>{if(follow)setFollow(false)}
   function dispose(){
     live=false;cancelAnimationFrame(running)
     document.removeEventListener('visibilitychange',visibility)
     pop.removeEventListener('click',click)
     el('Cover').onload=el('Cover').onerror=null
     scene?.dispose()
     thumbs.clear()
   }
   cleanup(dispose)
   try{
     scene=streetFactoryScene(el('Scene'),flat=>{
       flatView=flat;zoom(!el('Display').hidden)
     })
     use(initial,carry)
   }catch(e){hide();notice('暂时无法打开分拣车间。'+e.message);return false}
   pop.addEventListener('click',click)
   document.addEventListener('visibilitychange',visibility)
   list.addEventListener('wheel',unlock,{passive:true})
   list.addEventListener('touchmove',unlock,{passive:true})
   picker.onchange=()=>{
     try{
       const w=prepare(views[Number(picker.value)]())
       use(w);selected=picker.value
     }catch(e){picker.value=selected;notice(e.message)}
   }
   return true
 }
 return {open,calls:{factory:()=>open()}}
}
})()
