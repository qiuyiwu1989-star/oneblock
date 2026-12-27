// A separate blind count. No first pick data or credentials enter this model.
;(function(root){
'use strict'
const check=(ok,msg='这份复核记录格式有误，原记录保持不变。')=>{if(!ok)throw Error(msg)}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const number=n=>Number.isSafeInteger(n)&&n>=0
const keys=(v,names)=>v&&typeof v==='object'&&same(Object.keys(v).sort(),names.split(' ').sort())
const code=k=>typeof k==='string'&&(k==='?'||/^[1-9][0-9]{5,6}$/.test(k))
const total=pairs=>pairs.reduce((n,[,v])=>n+v,0)
const pairs=m=>Array.from(m).sort(([a],[b])=>a<b?-1:a>b?1:0)
const LIMIT=250000
function checkedRows(a){
 check(Array.isArray(a)&&a.length<=4096)
 const seen=new Set()
 for(const r of a){
   check(Array.isArray(r)&&r.length===2&&code(r[0])&&!seen.has(r[0])&&number(r[1])&&r[1]>0&&r[1]<=9999)
   seen.add(r[0])
 }
 check(total(a)<=9999)
 return pairs(new Map(a))
}
function create(plan){
 check(plan.format==='brick-recount-plan/v1'&&/^[A-F0-9]{20}$/.test(plan.batch)&&number(plan.total)&&plan.total>0&&plan.total<=LIMIT)
 const tags=new Set(),catalog=new Map(plan.catalog.map(r=>[r.code,r]))
 let expected=0
 const bags=plan.bags.map(b=>{
   check(/^\d{2}-\d{2}-\d{3,4}$/.test(b.id)&&!tags.has(b.id))
   tags.add(b.id)
   const target=checkedRows(b.target)
   check(target.length&&target.every(([k])=>k!=='?'&&catalog.has(k)))
   expected+=total(target)
   return {...b,target}
 })
 check(expected===plan.total)
 let states=bags.map(()=>({n:0,first:null,last:null,draft:[]}))
 let currentTotal=0,firstTotal=0,lastTotal=0
 const state=i=>{check(number(i)&&states[i],'请核对袋号。');return states[i]}
 const working=i=>{const s=state(i);check(s.draft!==null,'已交卷。请先选择重新清点。');return s}
 function change(i,k,by){
   const s=working(i),rows=new Map(s.draft)
   check(code(k),'输入本单元素号，或将无法识别的件登记到待辨认区。')
   check(Number.isSafeInteger(by)&&by!==0,'每次录入 1 到 9999 件。')
   const next=(rows.get(k)||0)+by
   check(next>=0&&next<=9999&&total(s.draft)+by<=9999,'单袋登记须在 0 至 9999 件之间。')
   check(currentTotal+by<=LIMIT&&firstTotal+(s.n===0?by:0)<=LIMIT,'已达复核台容量，请核对实物数量。')
   if(next)rows.set(k,next);else rows.delete(k)
   check(rows.size<=4096,'请核实本袋的元素号。')
   s.draft=pairs(rows)
   currentTotal+=by
   if(!s.n)firstTotal+=by
 }
 function commit(i){
   const s=working(i)
   const n=lastTotal-total(s.last||[])+total(s.draft)
   check(n<=LIMIT&&s.n<999999,'登记总数超过本机复核范围。请先核对上一次登记。')
   lastTotal=n
   if(!s.n)s.first=s.draft
   s.last=s.draft;s.draft=null;s.n++
   return status(i)
 }
 function reopen(i){
   const s=state(i)
   check(s.draft===null,'请先完成当前清点。')
   currentTotal-=total(s.last)
   s.draft=[]
 }
 function status(i){
   const s=state(i)
   return s.draft!==null?(s.n?'重数中':s.draft.length?'登记中':'未清点'):same(s.last,bags[i].target)?'相符':'有差异'
 }
 function detail(i){
   const s=state(i),target=new Map(bags[i].target),last=new Map(s.last),first=new Map(s.first)
   check(s.draft===null,'交卷后方可查看本袋差异。')
   const ids=new Set([...target.keys(),...last.keys(),...first.keys()])
   return Array.from(ids,key=>{
     const need=target.get(key)||0,got=last.get(key)||0
     return {key,need,first:first.get(key)||0,got,diff:got-need}
   })
 }
 function summary(){
   let counted=0,ok=0,actual=0
   for(let i=0;i<bags.length;i++){
     const s=states[i]
     if(s.draft!==null)continue
     counted++;actual+=total(s.last)
     if(status(i)==='相符')ok++
   }
   return {actual,ok,counted,bad:counted-ok,pending:bags.length-counted}
 }
 // Match within the same element only. Quantities may split between several
 // bags. A same-colour or same-shape substitution is never inferred.
 function settle(){
   check(!summary().pending,'先清点所有袋，再核对错袋与补件。')
   const by=new Map()
   for(let i=0;i<bags.length;i++)for(const {key,diff} of detail(i)){
     if(!diff)continue
     if(!by.has(key))by.set(key,{surplus:[],missing:[]})
     by.get(key)[diff>0?'surplus':'missing'].push({i,n:Math.abs(diff)})
   }
   let move=0,take=0,remove=0,identify=0
   const tasks=[]
   for(const [key,{surplus,missing}] of by){
     let a=0
     for(const dest of missing){
       while(dest.n&&a<surplus.length){
         const src=surplus[a],n=Math.min(src.n,dest.n)
         tasks.push({key,what:'挪回',from:src.i,to:dest.i,n})
         dest.n-=n;src.n-=n;move+=n
         if(!src.n)a++
       }
       if(dest.n){
         tasks.push({key,what:'补拣',from:null,to:dest.i,n:dest.n})
         take+=dest.n
       }
     }
     for(const src of surplus.slice(a)){
       tasks.push({key,what:key==='?'?'辨认':'移出',from:src.i,to:null,n:src.n})
       if(key==='?')identify+=src.n;else remove+=src.n
     }
   }
   const rank={辨认:0,挪回:1,补拣:2,移出:3}
   tasks.sort((a,b)=>rank[a.what]-rank[b.what])
   return {move,take,remove,identify,tasks}
 }
 function snapshot(){
   return JSON.stringify({format:'brick-recount/v1',dry_run:true,batch:plan.batch,
     counts:states.map((s,i)=>[bags[i].id,s.n,s.first,s.last,s.draft])})
 }
 function restore(text){
   check(typeof text==='string'&&text.length<=32*1024*1024,'只支持 32 MB 内的复核记录。')
   let v
   try{v=JSON.parse(text)}catch{throw Error('请选择复核台导出的 JSON 文件。')}
   check(keys(v,'format dry_run batch counts')&&v.dry_run===true&&v.format==='brick-recount/v1','仅接受本机复核台的记录文件。')
   check(v.batch===plan.batch,'批次不符。请确认订单、报价和图纸版本。')
   check(Array.isArray(v.counts)&&v.counts.length===bags.length)
   let nNow=0,nFirst=0,nLast=0
   const restored=v.counts.map((row,i)=>{
     check(Array.isArray(row)&&row.length===5&&row[0]===bags[i].id&&number(row[1])&&row[1]<=999999)
     const [,n,a,b,d]=row
     check(n>0||(a===null&&b===null&&d!==null))
     const first=n?checkedRows(a):null,last=n?checkedRows(b):null,draft=d===null?null:checkedRows(d)
     if(n===1)check(same(first,last))
     nNow+=total(draft||last)
     nFirst+=total(first||draft)
     nLast+=total(last||[])
     return {n,first,last,draft}
   })
   check(nNow<=LIMIT&&nFirst<=LIMIT&&nLast<=LIMIT)
   states=restored;firstTotal=nFirst;currentTotal=nNow;lastTotal=nLast
 }
 const toCSV=rows=>'\uFEFF'+rows.map(r=>r.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
 function csv(tasks=false){
   const m=settle()
   const head=tasks?['模拟批次','动作','取自','放入','元素号','数量','款式','颜色编号']:
     ['模拟批次','袋号','图纸版本','元素号','款式','颜色编号','应有','首盘','最近复核','多出或缺少','次数','袋状态']
   const rows=[head],tag='批次 '+plan.batch
   const ref=key=>[key==='?'?'待辨认':key,catalog.get(key)?.id||'',catalog.get(key)?.color??'']
   if(tasks){
     for(const t of m.tasks)rows.push([tag,t.what,t.from===null?'补拣区':'袋 '+bags[t.from].id,t.to===null?'核实区':'袋 '+bags[t.to].id,ref(t.key)[0],t.n,...ref(t.key).slice(1)])
   }else{
     for(const [i,b] of bags.entries())for(const m of detail(i)){
       rows.push([tag,'袋 '+b.id,'版 '+b.revision,...ref(m.key),m.need,m.first,m.got,m.diff,state(i).n,status(i)])
     }
   }
   return toCSV(rows)
 }
 return {bags,catalog,state,change,commit,reopen,status,detail,summary,settle,snapshot,restore,csv}
}
const api={create}
if(typeof module!=='undefined'&&module.exports)module.exports=api
else root.Recount=api
})(typeof window==='undefined'?globalThis:window)
