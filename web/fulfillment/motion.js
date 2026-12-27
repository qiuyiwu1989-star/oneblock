// Read-only virtual gantry. None of these display coordinates describe equipment.
;(function(){
 'use strict'
 const floor=.75,top=3.12
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const blend=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
 const cell=(i,right=false)=>({x:(right?1.32:-8.22)+(i%4)*2.3,z:-2.52+Math.floor(i/4)*2.52})
 const label=i=>'ABCD'[i%4]+(1+Math.floor(i/4))
 const atRest={x:0,z:0}
 function size(p){
   // Parts fit a virtual cell. Each item keeps its own stud aspect ratio.
   const w=Math.max(p.w,p.l),l=Math.min(p.w,p.l),u=Math.min(.78,1.72/w)
   return {w,l,u,width:w*u,depth:l*u,height:u*(p.family==='Brick'?1.2:.4),stud:p.family==='Tile'?0:u*.19}
 }
 function plan(order){
   if(!order?.simulation||!order.bags?.length)throw Error('此单没有可预演的供货件。')
   const keys=Object.keys(order.parts).sort((a,b)=>String(order.parts[a].bin||a).localeCompare(String(order.parts[b].bin||b)))
   const preferred=new Map(keys.map((k,i)=>[k,i%12]))
   const dims=new Map(keys.map(k=>[k,size(order.parts[k])]))
   const jobs=[],bags=[]
   let last=atRest,seconds=0
   // Each tray contains at most 12 supply positions from a single manual step.
   // Current elements retain their preferred cell unless the cell is occupied.
   for(let b=0;b<order.bags.length;b++){
     const bag=order.bags[b]
     if(!bag.pieces.length||bag.pieces.length>12)throw Error('装配步骤超出备料盘容量。')
     const slots=Array(12).fill(null),byId=new Map()
     function reserve(k){
       if(byId.has(k))return
       let s=preferred.get(k)
       if(s==null)throw Error('缺少供货件。')
       if(slots[s])s=slots.indexOf(null)
       if(s>=0){byId.set(k,s);slots[s]=k}
     }
     for(const [code] of bag.pieces)reserve(code)
     for(const k of keys){if(byId.size>=12)break;reserve(k)}
     bags.push({start:seconds,first:jobs.length,slots})
     for(let i=0;i<bag.pieces.length;i++){
       const [code,index]=bag.pieces[i],slot=byId.get(code),shape=dims.get(code)
       const src=cell(slot),dst=cell(i,true)
       const contact=floor+shape.height+shape.stud+.045,drop=.14+(top-contact)*.17
       const move=(a,b)=>.26+Math.hypot(a.x-b.x,a.z-b.z)/9
       const durations=[move(last,src),drop,.25,drop,move(src,dst),drop,.25,drop,.18]
       const start=seconds
       for(const t of durations)seconds+=t
       jobs.push({start,end:seconds,code,index,slot,shape,src,dst,contact,prev:last,bag:b,place:i,durations})
       last=dst
     }
   }
   if(jobs.length!==order.total)throw Error('供货数量与分袋记录不一致。')
   return {jobs,bags,seconds}
 }
 const stages=['移向料格','下降对位','夹住积木','提起积木','移至袋位','下降放置','松开夹爪','夹爪回升','本件就位']
 function frame(route,time){
   time=clamp(time,0,route.seconds)
   let lo=0,hi=route.jobs.length-1
   while(lo<hi){
     const mid=(lo+hi)>>1
     if(route.jobs[mid].end<=time)lo=mid+1
     else hi=mid
   }
   const job=route.jobs[lo],{src,dst,prev,contact,durations}=job
   let t=time-job.start,phase=0
   while(phase<durations.length-1&&t>=durations[phase]){t-=durations[phase];phase++}
   const u=clamp(t/durations[phase],0,1)
   let x=src.x,z=src.z,y=top,closed=0
   if(phase===0){x=blend(prev.x,src.x,u);z=blend(prev.z,src.z,u)}
   if(phase===1)y=blend(top,contact,u)
   if(phase===2){y=contact;closed=blend(0,1,u)}
   if(phase===3){closed=1;y=blend(contact,top,u)}
   if(phase===4){x=blend(src.x,dst.x,u);z=blend(src.z,dst.z,u);closed=1}
   if(phase>=5){x=dst.x;z=dst.z}
   if(phase===5){closed=1;y=blend(top,contact,u)}
   if(phase===6){y=contact;closed=blend(1,0,u)}
   if(phase===7)y=blend(contact,top,u)
   const held=phase>=3&&phase<=5,released=phase>=6
   const piece=held?{x,z,y:y-contact+floor}:{...(released?dst:src),y:floor}
   let tool=job.shape
   if(phase===0&&lo>0){
     tool={}
     for(const key of ['width','depth','height','stud'])tool[key]=blend(route.jobs[lo-1].shape[key],job.shape[key],u)
   }
   return {number:lo,job,x,z,y,closed,phase,stage:stages[phase],piece,tool,held,released,done:lo+Number(released)}
 }
 const api={size,frame,plan,cell,label,floor,top,clamp}
 if(typeof module==='object'&&module.exports)module.exports=api
 else window.WarehouseMotion=api
})()
