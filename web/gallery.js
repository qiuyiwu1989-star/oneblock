// Local snapshots contain a copy of the selected brick list and assembly order.
function openShelf(){
 const active=currentDoc(), existing=storage('shelf')
 const list=Array.isArray(existing)?existing:[]
 let from=0
 function render(message=''){
  const done=list.some(v=>v.revision===active.revision&&v.name===active.name&&v.module_id===active.module_id)
  let body='<p class="smalltext">保存作品当前的布局、零件表与拼搭步骤。以后可以用旧版本询价，或复制到另一个地块继续创作。原照片不会存入作品集。</p>'
  body+='<div class="split note"><div><h3>'+esc(active.name)+'</h3>'+active.parts.length+' 件　·　版本 '+esc(active.revision)+'</div><button class="primary" id="record" '+(done?'disabled':'')+'>'+(done?'已保存':'保存当前版本')+'</button></div>'
  if(message)body+='<p class="smalltext">'+esc(message)+'</p>'
  if(!list.length)body+='<p class="smalltext">这里还没有作品。数据保存在本浏览器，重要版本请另外下载到本机。</p>'
  for(let i=from;i<Math.min(list.length,from+4);i++){
   const d=list[i]
   const img=encodeURIComponent(shelfImage(d.parts))
   body+='<article class="shelf-item"><img alt="作品预览" src="data:image/svg+xml;charset=utf-8,'+img+'"><div><h3>'+esc(d.name)+'</h3><small>'+d.parts.length+' 件 · '+d.steps.length+' 步 · 版本 '+esc(d.revision)+'</small><div class="shelf-actions" data-entry="'+i+'"><button data-choice="copy">复制搭建</button><button data-choice="quote">试算</button><button data-choice="manual">图册</button><button data-choice="export">下载</button><button data-choice="remove">移除</button></div></div></article>'
  }
  if(list.length>4)body+='<div class="split"><button id="older" '+(!from?'disabled':'')+'>上一页</button><small>共 '+list.length+' 份</small><button id="newer" '+(from+4>=list.length?'disabled':'')+'>下一页</button></div>'
  dialog('本地作品集',body,'',true)
  const commit=(next)=>{
   try{localStorage.setItem('bw1:shelf',JSON.stringify(next));openShelf()}
   catch{render('当前浏览器可用存储不足，请先下载作品或清理已备份的版本。')}
  }
  $('#record').onclick=()=>commit([active,...list])
  if($('#older')){$('#older').onclick=()=>{from-=4;render()};$('#newer').onclick=()=>{from+=4;render()}}
  for(const choice of $$('.shelf-actions button'))choice.onclick=()=>{
   const i=Number(choice.parentElement.dataset.entry),d=list[i]
   switch(choice.dataset.choice){
    case 'copy':placeNew(d);break
    case 'quote':showQuote(d);break
    case 'manual':openManual(d);break
    case 'export':download('积木作品_'+d.revision+'.json',JSON.stringify(d,null,2),'application/json');break
    case 'remove':choice.textContent='确认移除';choice.dataset.choice='confirm';break
    case 'confirm':commit(list.filter((_,n)=>i!==n));break
   }
  }
 }
 render()
}
