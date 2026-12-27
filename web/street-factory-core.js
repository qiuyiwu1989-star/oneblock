// One local, full kit. The clock and locations below are for a tabletop toy
// animation only. All state lives in the currently open viewer.
;(function(){
'use strict'
const check=(ok,why)=>{if(!ok)throw Error(why)}
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const mix=(a,b,t)=>a+(b-a)*t
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const sweep=(a,b,x)=>ease((x-a)/(b-a))
const slot=i=>({x:-7.76+i%4*2.37,z:-2.46+Math.floor(i/4)*2.46,label:'ABCD'[i%4]+(1+Math.floor(i/4))})
const mouth={x:3.15,z:.25},deck=1.03,rim=3.04,cruise=3.72
const trip=2.64,seal=.88,grasp=.36,drop=.77,land=.91,hover=.21
function shape(t){
 const w=Math.max(t.w,t.l),d=Math.min(t.w,t.l)
 // The same compartment must show a 1x1 brick and a 16x16 plate clearly.
 const scale=Math.min(.89,1.91/w),pin=t.family==='Tile'?0:scale*.2
 return {w,d,scale,width:w*scale,depth:d*scale,height:t.plates*.4*scale,pin}
}
function plan(B,M,work){
 check(Array.isArray(work?.parts)&&work.parts.length>=2&&work.parts.length<=2500,'请选一份在 16 × 16 底板上搭好的作品。')
 const parts=work.parts.map(p=>({id:p?.id,color:p?.color,x:p?.x,y:p?.y,z:p?.z,r:p?.r}))
 const doc=B.pack(0,0,parts)
 const lines=[{doc,quantity:1}]
 const full=M.plan(lines,'full'),kit=M.allocation({...full,pack:{lines}})
 check(kit.supply_count===parts.length&&kit.bag_count===doc.steps.length,'图纸与全套清单数量不符。')
 const types=[],index=new Map(),byPart=Array(parts.length),jobs=[]
 const bags=doc.steps.map((indices,i)=>({step:i+1,id:null,qty:indices.length,first:0,rows:[]}))
 for(const row of kit.items){
   const t=B.types[row.id]
   const part={id:row.id,color:row.color,code:String(row.element_id),qty:row.supply,shape:shape(t),
     name:B.colors[row.color]+' '+t.w+'×'+t.l+' '+B.names[t.family],uses:[]}
   check(!index.has(part.code),'元素编号对应了不同的款色。')
   types.push(part);index.set(part.code,part)
   let qty=0
   for(const bin of row.bags){
     const bag=bags[bin.step-1]
     check(bag&&bin.supply===bin.part_indices.length&&(!bag.id||bag.id===bin.bag),'袋号与材料清单不一致。')
     bag.id=bin.bag
     for(const n of bin.part_indices){
       const p=parts[n]
       check(!byPart[n]&&p?.id===part.id&&p.color===part.color&&doc.steps[bin.step-1].includes(n),'有零件错袋、重复或款色不符。')
       byPart[n]=part;qty++
     }
   }
   check(qty===part.qty,'分袋合计与物料数量不符。')
 }
 let seconds=0
 for(const [i,ids] of doc.steps.entries()){
   const bag=bags[i],group=new Map()
   check(bag.id&&ids.length>0&&ids.length<=12,'无法把这一步放进 12 格料盘。')
   for(const n of ids){
     const part=byPart[n]
     check(part,'清单遗漏了积木。')
     if(!group.has(part))group.set(part,[])
     group.get(part).push(n)
   }
   bag.first=jobs.length
   for(const [part,indices] of group){
     bag.rows.push({part,first:jobs.length,qty:indices.length})
     for(const n of indices){
       const last=jobs.length+1===bag.first+bag.qty
       part.uses.push(jobs.length)
       const start=seconds
       seconds+=trip+(last?seal:0)
       jobs.push({part,n,bag:i,index:jobs.length,last,start,end:seconds})
     }
   }
   bag.end=seconds
 }
 check(jobs.length===parts.length&&byPart.filter(Boolean).length===parts.length,'单件任务没有覆盖全部图纸。')
 // A twelve-cell carousel. Preserve locations where possible, then fill
 // unused spots with the next distinct parts in true assembly order.
 let prior=Array(12).fill(null)
 for(const bag of bags){
   const bins=Array(12).fill(null),active=new Set(bag.rows.map(r=>r.part))
   for(let i=bag.first;i<jobs.length&&active.size<12;i++)active.add(jobs[i].part)
   for(const p of active)if(prior.includes(p))bins[prior.indexOf(p)]=p
   for(const p of active)if(!bins.includes(p))bins[bins.indexOf(null)]=p
   bag.bins=bins
   for(let k=bag.first;k<bag.first+bag.qty;k++){
     jobs[k].cell=bins.indexOf(jobs[k].part)
     check(jobs[k].cell>=0,'料格缺少本步款色。')
   }
   prior=bins
 }
 return {revision:doc.revision,parts,types,bags,jobs,seconds}
}
function at(plan,t){
 let a=0,b=plan.jobs.length-1
 while(a<b){
   const m=(a+b)>>1
   if(t>=plan.jobs[m].end)a=m+1
   else b=m
 }
 return plan.jobs[a]
}
function frame(plan,t){
 t=clamp(t,0,plan.seconds)
 const job=at(plan,t),bag=plan.bags[job.bag],src=slot(job.cell),sh=job.part.shape
 const u=(t-job.start)/trip,done=t>=job.start+land*trip
 const finished=t>=plan.seconds,sealing=job.last?clamp((u-land)/(1+seal/trip-land),0,1):0
 const reach=sweep(0,hover,u),carry=sweep(.49,.718,u)
 const prev=job.index?mouth:{x:-1.6,z:-.65}
 const x=mix(mix(prev.x,src.x,reach),mouth.x,carry),z=mix(mix(prev.z,src.z,reach),mouth.z,carry)
 // Horizontal travel only starts once the claw and piece clear the lip.
 const rise=sweep(grasp,.49,u),lower=sweep(hover,.313,u)
 const closed=sweep(.313,grasp,u)-sweep(drop,drop+.056,u)
 const h=cruise+(deck-cruise)*(lower-rise)-.29*(sweep(.718,drop,u)-sweep(.84,.97,u))
 const held=u>=grasp&&u<drop
 const old=plan.jobs[job.index-1]?.part.shape||sh
 const jaw=mix(old.depth,sh.depth,reach)*.5+.048+(1-closed)*.14
 const lift=mix(old.height+old.pin,sh.height+sh.pin,reach)
 const y=h+lift
 let piece
 if(!done){
   if(held)piece={x,y:h,z}
   else if(u<drop)piece={x:src.x,y:deck,z:src.z}
   else piece={x:mouth.x,y:cruise-.29-(sh.height+sh.pin+.62)*Math.pow((u-drop)/(land-drop),2),z:mouth.z}
 }
 const stage=finished?'全部装好':u<hover?'寻找料格':u<grasp?'对准积木':u<.49?'夹起积木':u<.718?'送往袋口':
   u<drop?'对准袋口':u<land?'放入袋中':job.last?(sealing<.48?'合上袋口':'传送装好的袋子'):'准备下一件'
 return {job,bag,src,t,u,x,y,z,jaw,closed,held,piece,sealing,finished,stage,
   done:job.index+Number(done),sealed:job.bag+Number(sealing>=.48)}
}
// Deterministic matching exercise. Each choice is an actual type in this kit.
function choices(plan,job){
 const target=job.part
 const score=p=>Number(p.id===target.id)*4+Number(p.color===target.color)*2+
   Number(p.shape.w===target.shape.w&&p.shape.d===target.shape.d)
 const rows=plan.types.filter(p=>p!==target).sort((a,b)=>score(b)-score(a)).slice(0,2)
 rows.splice((parseInt(plan.revision,16)+job.index)%(rows.length+1),0,target)
 return rows
}
class Game{
 constructor(plan){this.plan=plan;this.reset()}
 reset(){
   this.t=0;this.running=false;this.stopAt=this.plan.seconds;this.missing=null
   this.matched=0;this.tried=0;this.lastAsked=-1
 }
 get state(){return frame(this.plan,this.t)}
 get canAsk(){
   if(this.missing)return false
   const job=at(this.plan,this.t)
   return (job.index!==this.lastAsked&&this.t<job.start+grasp*trip)||job.index+1<this.plan.jobs.length
 }
 play(){
   if(this.missing)return
   if(this.t>=this.plan.seconds)this.reset()
   this.stopAt=this.plan.seconds;this.running=true
 }
 pause(){this.running=false}
 tick(seconds){
   if(!this.running||this.missing||!Number.isFinite(seconds)||seconds<=0)return
   this.t=Math.min(this.stopAt,this.t+seconds)
   if(this.t>=this.stopAt)this.pause()
 }
 one(){
   if(this.missing||this.t>=this.plan.seconds)return
   const job=this.plan.jobs[this.state.done]
   this.stopAt=job?.end??this.plan.seconds
   this.running=true
 }
 skip(all=false){
   if(this.missing)return
   const state=this.state
   this.pause()
   this.t=all?this.plan.seconds:this.plan.bags[state.sealed]?.end??this.plan.seconds
 }
 ask(){
   if(!this.canAsk)return
   let job=at(this.plan,this.t)
   if(this.t>=job.start+grasp*trip||this.lastAsked===job.index)job=this.plan.jobs[job.index+1]
   const resume=this.running?Math.max(job.end,this.stopAt):job.end
   this.pause();this.t=Math.max(this.t,job.start+hover*trip);this.lastAsked=job.index
   this.missing={job,resume,options:choices(this.plan,job)}
 }
 answer(code){
   const quiz=this.missing
   if(!quiz||!quiz.options.some(p=>p.code===code))return false
   this.tried++
   if(quiz.job.part.code!==code)return false
   this.stopAt=quiz.resume;this.matched++;this.missing=null;this.running=true
   return true
 }
}
const api={plan,frame,Game,slot,clamp,mouth,cruise,deck,rim,trip,seal,grasp,drop,land,hover}
if(typeof module==='object'&&module.exports)module.exports=api
else window.StreetFactoryCore=api
})()
