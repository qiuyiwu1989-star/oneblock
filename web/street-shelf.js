// A shelf follows the player between districts and only stores immutable brick data.
// Invitations, locations, photos, order receipts and credentials are not exported.
;(function(){
'use strict'
const format='brick-shelf/1',key='works-v1'
const compact=p=>[p.id,p.color,p.x,p.y,p.z,p.r]
function expand(w){
 if(typeof w?.name!=='string'||!Array.isArray(w.rows)||w.rows.length<2||w.rows.length>2500)throw Error('作品格式有误')
 const parts=w.rows.map(([id,color,x,y,z,r])=>({id,color,x,y,z,r}))
 B.check(parts)
 const revision=B.revision(parts)
 if(w.rev!==revision)throw Error('版本与零件不一致，请重新导出原文件')
 return {name:w.name,parts,revision,source:w.source}
}
window.streetShelf=function({btn,icon,read,store,game,lots,where,blocked,show,hide,esc,text,safe,plant,guide,print,notice,download,money,share,add,change,cleanup,stamp,relay,stock,offer,clinic,mini,gift,ride,factory,tryOn,city,portal}){
 const entries=()=>read(key,[])
 let filter='',page=0,current,back
 const row=(w,source='街区收藏')=>{
  const parts=safe(w.parts)
  if(parts.length<2)throw Error('至少需要在底板上搭一件积木')
  return {name:text(w.name,24)||'未命名作品',source:text(w.source,22)||source,rev:B.revision(parts),rows:parts.map(compact),saved:Date.now()}
 }
 const find=(list,w)=>list.find(e=>e.rev===w.rev&&JSON.stringify(e.rows)===JSON.stringify(w.rows))
 const get=rev=>{const e=entries().find(w=>w.rev===rev);return e&&expand(e)}
 function merge(rows){
  const all=entries(),batch=[]
  for(const r of rows)if(!find(all,r)&&!find(batch,r)){
   if([...all,...batch].some(a=>a.rev===r.rev))throw Error('两份设计版本号相同，无法一起收入')
   batch.push(r)
  }
  if(!batch.length)return 0
  if(batch.length+all.length>120)throw Error('最多可收藏 120 件作品，请先导出备份并整理作品架')
  if(!store(key,[...batch,...all]))throw Error('本机存储已满，请先备份作品')
  stamp?.('shelf');change?.(batch.length+all.length);return batch.length
 }
 function saveWork(work){
  try{merge([row(work)]);return true}catch(e){notice(e.message);return false}
 }
 function open(reset=true){
  if(reset){filter='';page=0}
  const collection=entries()
  show('我的作品架',
   '<div class="shelf-filter"><label>'+icon('search')+'<input id="shelfFilter" placeholder="按名称、来源或版本找作品" maxlength="32" value="'+esc(filter)+'"></label>'+btn('shelfImport','导入','upload','small')+(collection.length?btn('shelfBackup','备份','download','small'):'')+'</div><div id="shelfGrid"></div><input type="file" id="shelfFile" accept=".json,application/json" hidden>',
   btn('folio','回手册','chevron-left')+btn('map','去街上挑作品','map','primary'),true)
  const input=document.querySelector('#shelfFilter')
  function fill(){
   const list=collection.filter(w=>[w.name,w.source,w.rev].join(' ').toLowerCase().includes(filter.toLowerCase()))
   const pages=Math.ceil(list.length/6)
   page=Math.min(page,Math.max(0,pages-1))
   const view=list.slice(page*6,page*6+6)
   document.querySelector('#shelfGrid').innerHTML=
    (view.length?'<div class="shelf-grid">'+view.map(r=>{
     const doc=expand(r),progress=read('manual:'+r.rev,{}),origin=r.source||'收藏'
     return btn('shelfView:'+r.rev,'<div><img src="'+game.preview(doc.parts)+'" alt=""><small>'+esc(progress.done?'已完工':origin)+'</small></div><b>'+esc(r.name)+'</b><small>'+doc.parts.length+' 件 · '+(Number.isInteger(progress.step)&&!progress.done?'拼到第 '+(progress.step+1)+' 步':r.rev)+'</small>')
    }).join('')+'</div><div class="split"><small>本机收藏 '+collection.length+' 件　·　保留原版拼法</small><div class="row">'+(pages>1?btn('shelfPrev','','chevron-left','small','aria-label="上一页" '+(!page?'disabled':''))+(page+1)+' / '+pages+btn('shelfNext','','chevron-right','small','aria-label="下一页" '+(page+1===pages?'disabled':'')):'')+'</div></div>':
    filter?'<p class="note">换个词再试试。</p>':'<div class="shelf-empty"><div>'+lots.filter(l=>l.parts.length>1).slice(0,3).map(l=>btn('see:'+l.key,'<img src="'+game.preview(l.parts)+'" alt="'+esc(l.name)+'">')).join('')+'</div><h2>把喜欢的那一版留下来</h2><p>点一间小店，再选「收藏」。也能收下朋友的图纸和冒险奖品。<br>带到其他街区复刻，原作会一直留在架上。</p></div>')
  }
  input.oninput=()=>{filter=input.value;page=0;fill()}
  document.querySelector('#shelfFile').onchange=load
  fill()
 }
 async function load(e){
  const file=e.target.files[0];if(!file)return
  e.target.value=''
  try{
   if(file.size>9*1024*1024)throw Error('请选小于 9 MB 的作品文件')
   const raw=JSON.parse(await file.text())
   if(!e.target.isConnected)return
   let rows
   if(raw?.format===format){
    if(!Array.isArray(raw.works)||raw.works.length>120||!raw.works.length)throw Error('无效的作品架备份')
    rows=raw.works.map(r=>row(expand(r),'导入'))
   }else if(raw?.format==='brick-world/v1'){
    const w=row(raw,'导入图纸')
    if(raw.revision&&w.rev!==raw.revision)throw Error('版本与零件不符')
    rows=[w]
   }else throw Error('请选择作品架备份或 brick-world/v1 模组')
   const n=merge(rows)
   open();notice(n?'已收入 '+n+' 份新图纸，重复的版本已跳过。':'这些版本已在架上。')
  }catch(err){notice('导入失败 · '+(err instanceof SyntaxError?'文件不是完整的 JSON':err.message))}
 }
 function snapshot(work){
  const p=row(work)
  return {...expand(p),source:p.source}
 }
 function showcase(item,exit){
  if(!item)return open()
  current=snapshot(item);back=exit||(()=>open(false))
  const {parts,name,revision,source}=current,quote=StreetAPI.estimate(parts),on=!!get(revision),progress=read('manual:'+revision,{})
  show(name,'<div class="peek"><img alt="'+esc(name)+'" src="'+game.preview(parts)+'"><span class="tag">'+esc(source)+'　·　'+revision+'</span></div>'+
   '<div class="line"><div><h3>'+parts.length+' 件　·　'+B.bom(parts).length+' 种配色件　·　'+B.steps(parts).length+' 步</h3><small>16 × 16 底板 · 本机演示估价</small></div><strong class="price">'+money(quote.unit_cents)+'</strong></div>'+
   '<div class="shelf-tools">'+(window.StreetPortal?.recognize(parts)?btn('shelfPortal','打开传送门','door','shelf-bright'):'')+(PostRide.recognize(parts)?btn('shelfRide','玩这趟邮路','mail','shelf-bright'):'')+btn('shelfGuide',progress.done?'重温跟拼':progress.step?'继续跟拼':'3D 跟拼','boxes')+btn('shelfMini','微缩探险','spark')+btn('shelfCity','围绕它造街','flag')+btn('shelfPrint','纸质图册','printer')+btn('shelfTryOn','桌面试摆','camera')+btn('shelfFactory','分拣车间','package-check')+btn('shelfGift','装进礼盒','gift')+btn('shelfShare','寄给朋友','mail')+btn('shelfRelay','合力拼搭','users')+btn('shelfClinic','试拼检查','scan')+btn('shelfRetail','小店上架','shop')+btn('shelfJson','导出模组','download')+btn('shelfLdr','LDraw 文件','box')+btn('shelfStock','家庭零件箱','library-big')+
    btn('shelfAdd','加入材料篮','shopping-bag','shelf-bright')+(on?btn('shelfRemove','移出作品架','trash-2'):btn('shelfStore','收入作品架','save'))+'</div>'+
    '<p>作品架保存在本机。复刻后可以在街上继续改建，互不影响。</p>',
    btn('shelfBack','返回','chevron-left')+btn('shelfPlant','放到街上','map-pin','sun'))
 }
 function put(){
  if(blocked())return notice('请先结束编辑或回到街上。')
  const empty=lots.filter(l=>l.parts.length===1)
  const versions=new Map(empty.map(l=>[l.key,l.version]))
  show('选择空地 · '+current.name,
   '<p>在「'+esc(where().name||'我的第一条街')+'」放入独立副本，街坊可以一起改建。</p>'+
   (empty.length?'<div class="stack">'+empty.map(l=>btn('shelfPlace:'+l.key,esc(l.name)+'　·　'+(l.cx<0?'西':'东')+Math.abs(l.cx)+' 格','square-plus')).join('')+'</div>':
   '<p class="note">这里已经住满啦。去另一条街，再从作品架取出这份图纸。'+(!get(current.revision)?'请先收藏它。':'')+'</p>'),
   btn('shelfReturn','返回','chevron-left')+(empty.length?'':btn('beyond','探索世界','orbit','primary')))
  expected=versions
 }
 let expected
 async function place(k){
  const l=lots[k]
  if(!l||l.parts.length>1||l.version!==expected?.get(k)){put();return notice('空地刚有变化，请重新选择')}
  if(await plant(l,{...l,parts:safe(current.parts),name:current.name}))notice('「'+current.name+'」已在街上。点它就能改建和查看用料。')
 }
 const toDoc=()=>({...B.pack(0,0,current.parts),name:current.name})
 const ret=()=>showcase(current,back)
 const calls={
  shelf:()=>open(),shelfNext:()=>{page++;open(false)},shelfPrev:()=>{page--;open(false)},
  shelfPortal:()=>portal(current),shelfRide:()=>ride(current,ret),shelfView:rev=>showcase(get(rev)),shelfJson:()=>download(toDoc(),current.name+'-'+current.revision),shelfPrint:()=>print(toDoc()),
  shelfRetail:()=>offer(current),shelfClinic:()=>clinic(current,ret),shelfStock:()=>stock(current,ret),shelfRelay:()=>relay(current),shelfLdr:()=>StreetLDraw.show(toDoc(),{show,btn,esc,cleanup,notice,back:ret}),
  shelfGuide:()=>guide(current,ret),shelfShare:()=>share(current),shelfAdd:()=>add(current),
  shelfCity:()=>city(current),shelfFactory:()=>{const w=current,b=back;factory(w,()=>showcase(w,b))},shelfTryOn:()=>{const w=current,b=back;tryOn(w,()=>showcase(w,b))},shelfGift:()=>{const w=current,b=back;gift(w,()=>showcase(w,b))},shelfMini:()=>{const w=current,b=back;mini(w,()=>showcase(w,b))},shelfPlant:put,shelfPlace:place,shelfBack:()=>back(),shelfReturn:ret,shelfStore:()=>{if(saveWork(current))ret()},
  shelfBackup:()=>download({format,works:entries()},'积木工厂-作品架-'+new Date().toISOString().slice(0,10)),
  shelfImport:()=>document.querySelector('#shelfFile')?.click(),
  shelfRemove:()=>show('移出作品架','<p>从本机移除「'+esc(current.name)+'」的 '+current.revision+' 版图纸？街上的作品、材料篮与历史订单会保留。</p>',
   btn('shelfReturn','保留')+btn('shelfJson','先导出','download')+btn('shelfDelete','确认移除','trash-2')),
  shelfDelete:()=>{const next=entries().filter(w=>w.rev!==current.revision);if(store(key,next)){open(false);change?.(next.length)}}
 }
 return {calls,open,saveWork,get,showcase,all:()=>entries().map(expand),list:()=>entries().map(({rev,name,source,saved})=>({rev,name,source,saved})),count:()=>entries().length}
}
})()
