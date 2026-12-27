// Public tables are separate designs. Both the browser and the LAN host
// calculate an edit from the user's selected stud, never from a replacement lot.
;(function(root){
'use strict'
const limit=48,windowSize=96,base='91405'
const isObject=p=>p&&typeof p==='object'&&!Array.isArray(p)
const need=(ok,msg,code='CB_INPUT',status=400)=>{if(!ok)throw Object.assign(Error(msg),{code,status})}
const keys=(p,ok)=>need(isObject(p)&&Object.keys(p).every(k=>ok.includes(k)),'操作里有未识别的字段。')
const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const validId=id=>integer(id,1,limit)
const cell=(x,z)=>String.fromCharCode(65+x)+(z+1)
const point=p=>integer(p?.x,0,15)&&integer(p.z,0,15)&&integer(p.y,0,119)
const coord=p=>({x:p.x,z:p.z,y:p.y})
const clean=({id,color,x,y,z,r})=>({id,color,x,y,z,r})
const same=(p,q)=>p&&q&&p.id===q.id&&p.color===q.color&&p.x===q.x&&p.y===q.y&&p.z===q.z&&p.r===q.r
const entire=p=>p.before||p.after
const flip=changes=>changes.slice().reverse().map(({i,before,after})=>({i,before:after,after:before}))
const conflict=(msg='这几格刚刚被改过。已保留伙伴的作品，请重新选择位置。')=>need(false,msg,'CB_CHANGED',409)
const titles={add:'放上',paint:'换色',erase:'拆下',undo:'撤销'}
const tags={lot:'街上副本',desk:'同搭副本',blank:'空地起步'}
function text(s,n=18){
 need(typeof s==='string'&&s.length<=2*n&&Array.from(s.trim()).length<=n&&s.trim().length&&
  !/[\x00-\x1f\x7f-\x9f<>\u200b\u202a-\u202e\u2066-\u2069\ufeff]/.test(s)&&
  !/(?:https?:|file:|blob:|data:|javascript:|(?:street|token|session)=|[a-f0-9]{32})/i.test(s),
  '请用 1 至 '+n+' 个字命名，避开链接与特殊符号。')
 return s.trim().normalize('NFC')
}
function catalog(B){
 return Object.keys(B.types).filter(id=>id!==base&&B.swatches.some(c=>B.ids(id,c).length))
  .sort((a,b)=>{const u=B.types[a],v=B.types[b];return u.w-v.w||u.l-v.l})
}
function create(B){
 const ids=catalog(B)
 function empty(){
  const parts=[{id:base,x:0,z:0,y:0,r:0,color:378}]
  return {schema:1,desks:[{id:1,name:'第一张同搭台',origin:'blank',parts,revision:B.revision(parts),version:0,entries:[]}]}
 }
 function checked(parts){
  try{return B.check(parts)}catch(e){need(false,e.message||'请检查拼搭位置。','CB_RULE',422)}
 }
 function partAt(parts,p){
  return parts.find(v=>{
   if(p.y!==v.y)return false
   const [w,d]=B.footprint(v)
   return p.x>=v.x&&p.x<v.x+w&&p.z>=v.z&&p.z<v.z+d
  })
 }
 function apply(parts,changes){
  const out=parts.slice()
  for(const {i,before,after} of changes){
   need(integer(i,0,out.length)&&(!before||same(before,out[i]))&&(after||before),'需要重新同步同搭台。','CB_SYNC',409)
   if(!before)out.splice(i,0,after)
   else if(!after)out.splice(i,1)
   else out[i]=after
  }
  return out
 }
 function editSpec(e){
  keys(e,['mode','mirror','x','z','y',...(e?.mode==='add'?['id','color','r']:e?.mode==='paint'?['color']:[])])
  need(point(e)&&['add','paint','erase'].includes(e.mode)&&['off','x','z'].includes(e.mirror),'请点选底板或积木。')
  const op={mode:e.mode,mirror:e.mirror,...coord(e)}
  if(e.mode!=='erase'){
   need(B.swatches.includes(e.color),'请选择可用的积木颜色。')
   op.color=e.color
  }
  if(e.mode==='add'){
   need(ids.includes(e.id)&&integer(e.r,0,1),'请选择可用的积木和方向。')
   need(B.ids(e.id,e.color).length,'这块积木没有当前颜色。')
   op.id=e.id;op.r=e.r
  }
  return op
 }
 function reflected(p,axis){
  const [w,d]=B.footprint(p),q={...p}
  if(axis==='x')q.x=16-p.x-w
  if(axis==='z')q.z=16-p.z-d
  return q
 }
 function exposed(check,p){
  let yes=true
  B.cells(p,(x,z)=>{if(check.last[z*16+x].part!==p)yes=false})
  return yes
 }
 function cells(changes){
  const touched=new Set()
  for(const c of changes)B.cells(entire(c),(x,z)=>touched.add(z*16+x))
  return touched
 }
 function intersects(target,changes){
  let yes=false
  for(const c of changes)B.cells(entire(c),(x,z)=>{if(target.has(z*16+x))yes=true})
  return yes
 }
 // Mirror edits are indivisible. Never "help" by guessing a different length,
 // selecting an adjacent stud or deleting only one of the two pieces.
 function plan(parts,raw,view){
  const e=editSpec(raw),at=partAt(parts,e)
  if(!at)conflict('这一块已经移走，请重新选位置。')
  const changes=[],preview=[]
  try{
   const support=view||checked(parts)
   if(e.mode==='add'){
    const [w,d]=B.footprint(e)
    const p={id:e.id,color:e.color,r:e.r,x:Math.min(e.x,16-w),z:Math.min(e.z,16-d),y:at.y+B.types[at.id].plates}
    const q=reflected(p,e.mirror)
    preview.push(p)
    if(!same(p,q))preview.push(q)
    need(support.last[e.z*16+e.x].part===at,'上面还有积木，请点更高的凸点。')
    need(B.types[at.id].family!=='Tile','光面板没有凸点，请选择有凸点的位置。')
    if(preview.length===2)need(!intersects(cells([{after:p}]),[{after:q}]),'两块镜像砖重叠了。换个位置试试。')
    for(const a of preview){
     let clear=true
     B.cells(a,(x,z)=>{if(support.last[z*16+x].top>a.y)clear=false})
     need(clear,'这里有更高的积木。请选择一片空位或更高的凸点。')
     changes.push({i:parts.length+changes.length,before:null,after:a})
    }
   }else{
    need(at.y!==0,'请保留起始板，点选上面的积木。')
    preview.push(at)
    const q=reflected(at,e.mirror)
    if(!same(q,at)){
     const other=partAt(parts,q)
     need(other&&other.id===q.id&&other.x===q.x&&other.z===q.z&&B.footprint(other)[0]===B.footprint(q)[0],
       '对面没有同样形状和方向的砖。可以先关掉镜像。')
     preview.push(other)
    }
    for(const p of preview){
     const i=parts.indexOf(p)
     if(e.mode==='paint'){
      need(B.ids(p.id,e.color).length,'这块积木没有当前颜色。重新选色试试。')
      if(p.color!==e.color)changes.push({i,before:p,after:{...p,color:e.color}})
     }else{
      need(exposed(support,p),'上面还有积木。请从最上层开始拆。')
      changes.push({i,before:p,after:null})
     }
    }
    need(changes.length,'已经是这个颜色。')
    if(e.mode==='erase')changes.sort((a,b)=>b.i-a.i)
   }
   const result=apply(parts,changes),check=checked(result)
   if(e.mode==='add')need(!preview.some(p=>check.weak.includes(p)),'支撑不足一半。换个位置或先在下方垫砖。')
   return {parts:result,changes,preview,check}
  }catch(e){throw Object.assign(e,{preview})}
 }
 function undoable(d,me){
  const undone=new Set()
  for(let i=d.entries.length-1;i>=0;i--){
   const e=d.entries[i]
   if(e.author!==me.id)continue
   if(e.mode==='undo')undone.add(e.undoOf)
   else if(!undone.has(e.version))return e
  }
 }
 function reverse(d,entry){
  const target=cells(entry.changes)
  if(d.entries.some(e=>e.version>entry.version&&e.author!==entry.author&&intersects(target,e.changes)))
   conflict('朋友后来动过这些格。保留伙伴的积木，暂时不能撤销这一步。')
  // Redetermine indices: other builders can remove pieces elsewhere.
  const parts=d.parts.slice(),changes=[]
  for(const c of flip(entry.changes)){
   const i=c.before?parts.findIndex(p=>same(p,c.before)):Math.min(c.i,parts.length)
   if(i<0)conflict()
   const change={...c,i}
   changes.push(change)
   if(c.before&&!c.after)parts.splice(i,1)
   else if(!c.before)parts.splice(i,0,c.after)
   else parts[i]=c.after
  }
  checked(parts)
  return {parts,changes}
 }
 function restore(d,id){
  need(d?.id===id&&validId(id)&&Object.hasOwn(tags,d.origin)&&integer(d.version,0)&&Array.isArray(d.entries)&&
    d.entries.length===Math.min(windowSize,d.version),'同搭台存档缺失。')
  text(d.name)
  checked(d.parts)
  need(B.revision(d.parts)===d.revision,'同搭台图纸有误。')
  let current=d.parts
  for(let i=0;i<d.entries.length;i++){
   const row=d.entries.at(-i-1)
   need(typeof row.author==='string'&&typeof row.request==='string'&&row.version===d.version-i&&
    Array.isArray(row.changes)&&integer(row.changes.length,1,2)&&Object.hasOwn(titles,row.mode)&&point(row.at),'同搭台改动记录有误。')
   text(row.actor,20)
   current=apply(current,flip(row.changes))
  }
  checked(current)
  return d
 }
 function patch(current,data){
  if(data.same)return current
  const parts=data.parts||(current?.id===data.id&&current.version===data.base&&Array.isArray(data.changes)&&apply(current.parts,data.changes))
  need(Array.isArray(parts)&&B.revision(parts)===data.revision,'需要重新同步同搭台。','CB_SYNC',409)
  checked(parts)
  const out={...data,parts}
  for(const k of ['base','changes','guests','again','accepted','moved'])delete out[k]
  return out
 }
 function dispatch({state,me,lots=[],action,payload:p={},sign=s=>s,commit}){
  const desks=state?.desks
  need(state?.schema===1&&Array.isArray(desks)&&validId(desks.length)&&desks.at(-1).id===desks.length,
   '同搭台存档无法读取。','CB_STORAGE',503)
  need(typeof me?.id==='string'&&me.id.length&&isObject(p),'请先加入当前街区。')
  function find(id){
   const desk=validId(id)&&desks[id-1]
   need(desk&&desk.id===id,'没有这张同搭台。','CB_MISSING',404)
   return desk
  }
  function receipt(id){
   need(typeof id==='string'&&/^[a-f0-9]{24}$/.test(id),'请重新提交这次操作。')
   return sign(me.id+'/'+id)
  }
  function save(d){
   const next={schema:1,desks:desks.slice()}
   next.desks[d.id-1]=d
   let ok=false
   try{ok=commit(next,d)===true}catch{}
   need(ok,'同搭台未能保存，请检查存储空间后重试。','CB_STORAGE',503)
  }
  function summary(d){
   return {id:d.id,name:d.name,version:d.version,revision:d.revision,origin:d.origin,count:d.parts.length}
  }
  function view(d,seen,extra={}){
   const last=d.entries.at(-1),own=undoable(d,me)
   const out={...summary(d),...extra,undo:own?.version||0,last:last?{...last.at,actor:last.actor,mode:last.mode,mine:last.author===me.id}:null}
   if(integer(seen,0,d.version)&&d.version-seen<=12){
    out.base=seen
    out.changes=d.entries.filter(e=>e.version>seen).flatMap(e=>e.changes)
   }else out.parts=d.parts
   return out
  }
  if(action==='desks'){
   keys(p,[])
   return {list:desks.map(summary).reverse()}
  }
  if(action==='watch'){
   keys(p,['id','version','pending'])
   if(p.pending!==undefined){
    const request=receipt(p.pending)
    const opened=desks.find(d=>d.opened===request)
    if(opened)return view(opened,undefined,{accepted:true,again:true})
    const t=find(p.id),sent=t.entries.find(e=>e.request===request&&e.author===me.id)
    if(sent)return view(t,p.version,{accepted:true,again:true})
   }
   const d=p.id===undefined?desks.at(-1):find(p.id)
   need(p.version===undefined||integer(p.version,0),'请重新载入同搭台。')
   if(p.version===d.version&&p.id===d.id)return {id:d.id,same:true}
   return view(d,p.id===undefined?undefined:p.version)
  }
  if(action==='open'){
   keys(p,['requestId','name','source'])
   const request=receipt(p.requestId),name=text(p.name),s=p.source
   keys(s,s?.type==='desk'?['type','id','version']:s?.type==='lot'?['type','key','version']:['type'])
   need(typeof s.type==='string'&&Object.hasOwn(tags,s.type),'请选择起点。')
   const spec=JSON.stringify([name,s.type,s.key,s.id,s.version])
   const prior=desks.find(d=>d.opened===request)
   if(prior){
    need(prior.spec===spec,'同一请求不能创建另一张台。','CB_REPLAY',409)
    return view(prior,undefined,{again:true,accepted:true})
   }
   need(desks.length<limit,'本街同搭台已满。可以到另一条街开台。','CB_LIMIT',409)
   let parts
   if(s.type==='blank')parts=empty().desks[0].parts
   else{
    if(s.type==='lot')need(typeof s.key==='string'&&/^[0-7]$/.test(s.key),'请选择街上的地块。')
    const src=s.type==='lot'?lots.find(l=>l.key===s.key):find(s.id)
    if(!src||!integer(s.version,0)||src.version!==s.version)conflict('原作刚有更新，请重新查看后再复制。')
    parts=src.parts.map(clean)
   }
   checked(parts)
   const d={id:desks.length+1,name,origin:s.type,parts,version:0,revision:B.revision(parts),opened:request,spec,entries:[]}
   save(d)
   return view(d,undefined,{accepted:true})
  }
  const undo=action==='undo'
  need(undo||action==='move','不支持此同搭操作。')
  keys(p,['id','requestId','seen',undo?'step':'edit'])
  const d=find(p.id),request=receipt(p.requestId)
  need(integer(p.seen,0,d.version),'请先重新同步同搭台。','CB_CHANGED',409)
  if(undo)need(integer(p.step,1,p.seen),'请检查要撤销的步骤。')
  const edit=undo?null:editSpec(p.edit),spec=JSON.stringify([action,p.seen,undo?p.step:edit])
  const prior=d.entries.find(e=>e.author===me.id&&e.request===request)
  if(prior){
   need(prior.spec===spec,'同一请求不能修改另一块砖。','CB_REPLAY',409)
   return view(d,p.seen,{again:true,accepted:true})
  }
  if(d.version-p.seen>windowSize)conflict('伙伴已经搭了很多。请重新选位置。')
  let changes,parts,at
  if(undo){
   const entry=undoable(d,me)
   if(!entry||entry.version!==p.step)conflict('只能撤销自己最近的一步。')
   at=entry.at
   ;({changes,parts}=reverse(d,entry))
  }else{
   const later=d.entries.filter(e=>e.version>p.seen)
   if(later.some(e=>intersects(new Set([edit.z*16+edit.x]),e.changes)))conflict()
   ;({changes,parts}=plan(d.parts,edit))
   if(later.length){
    const target=cells(changes)
    if(later.some(e=>intersects(target,e.changes)))conflict()
   }
   at=coord(edit)
  }
  const entry={version:d.version+1,author:me.id,actor:text(me.name,20),request,spec,changes,mode:undo?'undo':edit.mode,at}
  if(undo)entry.undoOf=p.step
  const updated={...d,parts,version:entry.version,revision:B.revision(parts),entries:[...d.entries,entry].slice(-windowSize)}
  save(updated)
  return view(updated,p.seen,{accepted:true,moved:d.version-p.seen})
 }
 return {ids,empty,checked,partAt,editSpec,plan,apply,cells,intersects,restore,patch,dispatch}
}
const api={create,cell,validId,point,coord,text,limit,windowSize,tags,titles,base}
if(typeof module==='object'&&module.exports)module.exports=api
else root.StreetCobuildCore=api
})(typeof window==='undefined'?globalThis:window)
