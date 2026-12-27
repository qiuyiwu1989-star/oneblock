// Opt-in local export. The editor intentionally has no player, room, storage,
// invitation or order dependency, and never adds a default signature.
;(function(){
 'use strict'
 window.streetGift=function({show,hide,notice,lots,esc,icon}){
   const core=StreetGiftCore.create(B,LIB),view=StreetGiftView
   const get=id=>document.getElementById(id)
   const previewData=work=>core.pack(work)
   const templates=[
     ['ruby','石榴红','把晚风、花和街灯，悄悄藏在积木里。愿你拆开时，也收到今天的好心情。'],
     ['ink','星夜蓝','希望每次抬头，都有一片属于你的星空。'],
     ['mint','薄荷绿','送你一座小小的春天。等下一朵花开，我们再一起去散步。']
   ]
   const button=(id,value,cls='')=>'<button type="button" class="'+cls+'" id="gift'+id+'">'+value+'</button>'
   function pick(back){
     const sample=core.lantern(),options=[sample,...lots.filter(l=>l.parts?.length>1)]
     const exit=typeof back==='function'?back:hide
     const cards=options.map((w,i)=>'<button type="button" data-wrap="'+i+'"><canvas id="giftModel'+i+'" width="430" height="310"></canvas>'+
       '<div><b>'+esc(w.name)+'</b><small>'+(i?'这条街':'示例图纸')+' · '+w.parts.length+' 件</small></div></button>').join('')
     show('把作品装进礼盒','<section class="giftMaker"><div class="giftHeading">'+icon('heart')+'<div><b>送一份能拼出来的心意</b><small>选一件作品试试。其他收藏可从作品架打开。</small></div></div>'+
       '<div class="giftOptions" id="giftPicks">'+cards+'</div><p>收礼人用浏览器打开单个 HTML 文件，就能拆礼物、环看、跟拼、打印图册和导出图纸。</p></section>',
       button('Back','返回')+button('Sample','试试花灯　→','giftPrimary'),true)
     get('giftBack').onclick=exit
     const choose=i=>edit(options[i],()=>pick(exit))
     get('giftSample').onclick=()=>choose(0)
     get('giftPicks').onclick=e=>{
       const b=e.target.closest('button[data-wrap]')
       if(b)choose(Number(b.dataset.wrap))
     }
     options.forEach((w,i)=>{
       const c=get('giftModel'+i)
       try{view.paint(c,core.unpack(previewData(w)))}
       catch{c.parentElement.disabled=true;c.parentElement.querySelector('small').textContent='图纸待检查'}
     })
   }
   function edit(work,back){
     try{
       const initial=previewData(work),model=core.unpack(initial),{doc}=initial
       const exit=typeof back==='function'?back:hide
       const n=doc.parts.length,steps=doc.steps.length
       const style=templates.map(([id,name])=>'<button type="button" data-theme="'+id+'" aria-pressed="'+(id==='ruby')+'"><i></i>'+name+'</button>').join('')
       show('把作品装进礼盒','<section class="giftMaker"><div id="giftEditor" data-t="ruby"><div class="giftPaper">'+
         '<div class="giftCap"><b>心意邮局</b><span>'+doc.revision+'</span></div><canvas id="giftPreview" width="740" height="580"></canvas>'+
         '<div class="giftLabel"><b id="giftHeading"></b><small>'+n+' 件 · '+doc.bom.length+' 种 · '+steps+' 步</small></div></div>'+
         '<div class="giftForm"><label>礼物标题<input id="giftName" value="'+esc(doc.name)+'" maxlength="24" autocomplete="off"></label>'+
         '<div class="giftNames"><label>送给<input id="giftTo" placeholder="称呼，可留空" maxlength="18" autocomplete="off"></label>'+
         '<label>署名<input id="giftFrom" placeholder="昵称，可留空" maxlength="18" autocomplete="off"></label></div>'+
         '<div><label>祝福语<textarea id="giftWish" maxlength="108" rows="3" placeholder="留一句想对朋友说的话"></textarea></label>'+
         '<div class="giftCount"><button type="button" id="giftWrite">换句祝福</button><small id="giftLength"></small></div></div>'+
         '<div class="giftThemes" id="giftThemes">'+style+'</div></div></div>'+
         '<p class="giftPrivacy">文件含完整图纸、打印图册和以上文字，收礼人可另存并改建。请勿填写真实姓名、地址、联系方式或凭证。不会附带个人照片或自动发送。</p>'+
         '<div id="giftFeedback" role="status"></div></section>',button('Back','返回')+
         button('Try','拆盒预览')+button('Download',icon('download')+'保存礼盒','giftPrimary'),true)
       let theme='ruby',phrase=0
       view.paint(get('giftPreview'),model)
       get('giftWish').value=templates[0][2]
       function refresh(){
         get('giftHeading').textContent=get('giftName').value.trim()||'请写标题'
         get('giftLength').textContent=get('giftWish').value.length+' / 108'
         const feedback=get('giftFeedback')
         feedback.className='';feedback.textContent=''
       }
       get('giftEditor').oninput=refresh
       refresh()
       get('giftBack').onclick=exit
       get('giftWrite').onclick=()=>{
         phrase=(phrase+1)%templates.length
         get('giftWish').value=templates[phrase][2]
         refresh()
       }
       get('giftThemes').onclick=e=>{
         const b=e.target.closest('button[data-theme]')
         if(!b)return
         theme=get('giftEditor').dataset.t=b.dataset.theme
         get('giftThemes').querySelectorAll('button').forEach(v=>v.setAttribute('aria-pressed',v===b?'true':'false'))
         refresh()
       }
       function output(save){
         const hint=get('giftFeedback')
         try{
           const gift=core.pack(doc,{theme,name:get('giftName').value,to:get('giftTo').value,from:get('giftFrom').value,wish:get('giftWish').value})
           const blob=new Blob([view.build(gift)],{type:'text/html;charset=utf-8'})
           const url=URL.createObjectURL(blob),a=document.createElement('a')
           a.href=url
           if(save)a.download='积木礼盒-'+doc.revision+'.html'
           else{a.target='_blank';a.rel='noopener noreferrer'}
           a.click();setTimeout(()=>URL.revokeObjectURL(url),90000)
           hint.className='ok'
           hint.textContent=save?'已请求保存 '+Math.ceil(blob.size/1024)+' KB 的离线 HTML。请先在浏览器中打开核对，再自行交给朋友。':'已请求在新页预览。如浏览器拦截，请点「保存礼盒」，再双击文件打开。'
         }catch(e){hint.className='bad';hint.textContent=e.message||'未能装盒，请检查输入。'}
         hint.scrollIntoView({block:'nearest'})
       }
       get('giftTry').onclick=()=>output(false)
       get('giftDownload').onclick=()=>output(true)
     }catch(e){notice(e.message||'请选择一份可用的作品图纸。')}
   }
   function open(work,back){return work?edit(work,back):pick(back)}
   return {open,calls:{}}
 }
})()
