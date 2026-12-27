const $=s=>document.querySelector(s)
if($('#search')){
 let group='全部'
 function apply(){
   const term=$('#search').value.trim().toLowerCase()
   let n=0
   for(const card of document.querySelectorAll('.deck a')){
     card.hidden=!(group==='全部'||card.dataset.group===group)||!(card.textContent+card.dataset.words).toLowerCase().includes(term)
     if(!card.hidden)n++
   }
   $('#result').textContent=n?'找到 '+n+' 篇':'没有找到。试试「合砖」「照片」或选择全部分类。'
 }
 $('#search').oninput=apply
 for(const b of document.querySelectorAll('#topics button'))b.onclick=()=>{
    group=b.textContent
    for(const x of document.querySelectorAll('#topics button'))x.setAttribute('aria-pressed',String(x===b))
    apply()
 }
 apply()
}
if($('#refresh')){
 $('#refresh').onclick=async()=>{
   $('#refresh').disabled=true
   $('#issues').textContent='正在读取公开议题…'
   try{
    const r=await fetch('https://api.github.com/repos/qiuyiwu1989-star/oneblock/issues?state=open&sort=updated&per_page=25',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)})
    if(!r.ok)throw Error()
    const issues=(await r.json()).filter(x=>!x.pull_request&&Number.isInteger(x.number)).slice(0,8)
    $('#issues').textContent=issues.length?'':'当前未读到开放议题，完整列表请看 GitHub。'
    for(const m of issues){
      const a=document.createElement('a')
      a.href='https://github.com/qiuyiwu1989-star/oneblock/issues/'+m.number
      a.textContent='#'+m.number+'　'+m.title+'　·　'+m.comments+' 条回复'
      $('#issues').appendChild(a)
    }
   }catch{$('#issues').textContent='暂时无法读取公开议题，可直接打开 GitHub 查看。'}
   finally{$('#refresh').disabled=false}
 }
}
