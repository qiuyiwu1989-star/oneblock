// Local, deterministic cover search. Dimensions are studs horizontally and plates vertically.
// Only whole original pieces can be consumed, so an existing bridge is never cut.
;(function(){
'use strict'
const {B}=window
const variants=[]
for(const id of Object.keys(LIB.cross)){
 const t=B.types[id]
 if(id==='91405'||t.l*t.w===1)continue
 for(const r of (t.l===t.w?[0]:[0,1])){
  const [w,d]=B.footprint({id,r})
  variants.push({id,r,w,d,h:t.plates,f:t.family})
 }
}
variants.sort((a,b)=>b.w*b.d-a.w*a.d||b.w-a.w)
const area=p=>B.types[p.id].l*B.types[p.id].w
const pos=p=>16*p.z+p.x
const copy=p=>({...p})
const maxHeight=120
// Orthographic +Z elevation. One sample is a stud wide and a plate high.
// Count a seam only between different coplanar front surfaces.
function elevation(parts){
 const grid=Array(16*maxHeight)
 for(const p of parts){
  const [w,d]=B.footprint(p),z=p.z+d
  for(let y=p.y;y<p.y+B.types[p.id].plates;y++)
   for(let x=p.x;x<p.x+w;x++){
    const i=y*16+x
    if(!grid[i]||grid[i].z<z)grid[i]={p,z}
   }
 }
 return grid
}
function projection(parts){
 const small=[],seams=[]
 const grid=elevation(parts),seen=new Set()
 let regions=0,mm10=0,edge10=0,islets=0,visible=0
 for(let i=0;i<grid.length;i++){
  if(!grid[i])continue
  const {p,z}=grid[i];visible++
  for(const j of [i%16?i-1:-1,i-16]){
   const a=grid[j]
   if(!a||a.p===p)continue
   const len=j===i-1?32:80
   if(a.z===z){mm10+=len;seams.push([i,j])}
   if(a.p.color!==p.color)edge10+=len
  }
  if(seen.has(i))continue
  regions++
  const stack=[i];seen.add(i)
  let patch=[]
  while(stack.length){
   let j=stack.pop();patch.push(j)
   for(const k of [j%16?j-1:-1,j%16!==15?j+1:-1,j-16,j+16]){
    if(!seen.has(k)&&grid[k]?.p.color===p.color){stack.push(k);seen.add(k)}
   }
  }
  if(patch.length<=3){islets++;small.push(...patch)}
 }
 return {grid,small,seams,regions,islets,visible,seamMM:mm10/10,colorEdgeMM:edge10/10}
}
function metrics(parts){
 const {regions,islets,visible,seamMM,colorEdgeMM}=projection(parts)
 const review=streetReview(parts)
 return {count:parts.length,ones:parts.filter(p=>area(p)===1).length,colors:new Set(parts.map(p=>p.color)).size,
   sku:B.bom(parts).length,steps:B.steps(parts).length,regions,islets,visible,seamMM,colorEdgeMM,
   checks:review.checks.length,crossed:review.crossed,flat:review.flat,revision:B.revision(parts)}
}
// A candidate is a rectangle made of entire, same-finish old pieces at the same elevation.
// Its area must be exactly the sum of the covered pieces. Empty cells and spill are forbidden.
function candidates(group,studs,front){
 const cells=Array(256).fill(-1),rows=group.map(()=>[])
 group.forEach((p,i)=>B.cells(p,(x,z)=>cells[z*16+x]=i))
 const t=B.types[group[0].id],color=group[0].color
 const stock=variants.filter(v=>v.h===t.plates&&v.f===t.family&&B.ids(v.id,color).length)
 for(let i=0;i<group.length;i++){
  const p=group[i],{x,z,y}=p,[pw,pd]=B.footprint(p)
  const single={members:[i],part:p,score:100+(pw*pd===1?30:0)}
  rows[i].push(single)
  for(const v of stock){
   if(v.w<pw||v.d<pd||v.w*v.d===pw*pd||x+v.w>16||z+v.d>16)continue
   const set=new Set()
   let contacts=0,gain=0,valid=true
   for(let dz=z;dz<z+v.d&&valid;dz++)for(let dx=x;dx<x+v.w;dx++){
    const k=dz*16+dx,j=cells[k]
    if(j<0){valid=false;break}
    set.add(j)
    if(studs[k]===y)contacts++
   }
   if(!valid||contacts<2||2*contacts<v.w*v.d)continue
   const members=Array.from(set)
   if(members.reduce((s,j)=>s+area(group[j]),0)!==v.w*v.d)continue
   // Same-height unions can remove vertical front seams; never penalize a colour change by hiding it.
   for(let h=0;h<v.h;h++)for(let dx=x+1;dx<x+v.w;dx++){
    const n=(y+h)*16+dx,a=front[n-1],b=front[n]
    if(a?.z===z+v.d&&b?.z===a.z&&a.p!==b.p)gain+=3
   }
   rows[i].push({members,part:{id:v.id,r:v.r,color,x,z,y},score:100-gain})
  }
  rows[i].sort((a,b)=>b.members.length-a.members.length||a.score-b.score)
 }
 return rows
}
// Find the first still-uncovered top-left corner. Any admissible remaining rectangle covering
// that corner must start there. Keep a complete feasible cover even when the state limit is hit.
function solve(group,rows,budget){
 const n=group.length
 if(rows.every(row=>row.length===1))return group
 const bits=group.map((_,i)=>1n<<BigInt(i))
 for(const row of rows)for(const a of row)a.mask=a.members.reduce((m,i)=>m|bits[i],0n)
 const memo=new Map(),done={score:0,count:0}
 function search(mask,index){
  if(!mask)return done
  if(memo.has(mask))return memo.get(mask)
  while(!(mask&bits[index]))index++
  const greedy=budget.states>=budget.limit
  if(greedy)budget.bounded=true
  else budget.states++
  let best
  for(const a of rows[index]){
   if((a.mask&mask)!==a.mask)continue
   const next=search(mask^a.mask,index+1),score=next.score+a.score
   if(!best||score<best.score||score===best.score&&1+next.count<best.count)
     best={score,part:a.part,next,count:1+next.count}
   if(greedy||best.count===1||budget.states>=budget.limit){if(budget.states>=budget.limit)budget.bounded=true;break}
  }
  if(!greedy)memo.set(mask,best)
  return best
 }
 const out=[]
 for(let a=search((1n<<BigInt(n))-1n,0);a.part;a=a.next)out.push(a.part)
 return out
}
function plan(parts,{limit=18000,region=()=>'',guard=true}={}){
 const {history}=B.check(parts),front=elevation(parts)
 const budget={states:0,limit,bounded:false},out=[],studs=new Int16Array(256)
 for(let i=0;i<history.length;){
  const y=history[i].y,groups=new Map()
  while(i<history.length&&history[i].y===y){
   const p=history[i++],t=B.types[p.id]
   const k=[p.color,t.family,t.plates,region(p)].join('/')
   if(!groups.has(k))groups.set(k,[])
   groups.get(k).push(p)
  }
  for(const group of groups.values()){
   const chosen=group.length===1||y===0?group:solve(group.sort((a,b)=>pos(a)-pos(b)),candidates(group,studs,front),budget)
   for(const p of chosen){
    const t=B.types[p.id]
    B.cells(p,(x,z)=>studs[x+z*16]=t.family==='Tile'?-1:p.y+t.plates)
    out.push(copy(p))
   }
  }
 }
 B.check(out)
 // No gratuitous revision change when nothing merged.
 const result=guard&&out.length<parts.length?protect(history,out):{parts:out,reverted:0,restored:0}
 B.check(result.parts)
 if(result.parts.length===parts.length)result.parts=parts.map(copy)
 return {...result,...budget}
}
function compact(parts,opts){return plan(parts,opts).parts}
// Connectivity diagnostic only. If one part were missing, how many occupied
// stud × plate cells would lose all paths to the base through stud contacts?
function cuts(parts){
 const {history}=B.check(parts),n=history.length,at=Array(256).fill(-1)
 const graph=history.map(()=>new Set()),volume=history.map(p=>area(p)*B.types[p.id].plates)
 history.forEach((p,i)=>B.cells(p,(x,z)=>{
  const k=x+z*16,j=at[k],q=history[j]
  if(q&&q.y+B.types[q.id].plates===p.y&&B.types[q.id].family!=='Tile'){
   graph[i].add(j);graph[j].add(i)
  }
  at[k]=i
 }))
 // Iterative depth-first traversal, rooted at the base. Paths through upper
 // bricks count too. A detached branch may contain the entire rooftop sign.
 const order=Array(n).fill(0),low=[],parent=[-1],lost=Array(n).fill(0)
 const stack=[0],edges=graph.map(g=>[...g])
 let time=1
 order[0]=low[0]=time
 while(stack.length){
  const i=stack.at(-1),p=parent[i]
  if(edges[i].length){
   const j=edges[i].pop()
   if(j===p)continue
   if(order[j])low[i]=Math.min(low[i],order[j])
   else {parent[j]=i;order[j]=low[j]=++time;stack.push(j)}
  }else{
   stack.pop()
   if(p>=0){
    if(low[i]>=order[p])lost[p]+=volume[i]
    low[p]=Math.min(low[p],low[i]);volume[p]+=volume[i]
   }
  }
 }
 return history.map((part,i)=>({part,lost:lost[i]})).slice(1).filter(v=>v.lost).sort((a,b)=>b.lost-a.lost)
}
// Revert a whole union if it would become a new large articulation or increase
// the largest detached branch of its constituents. Recheck after each pass.
function protect(input,proposed){
 const old=new Map(cuts(input).map(e=>[e.part,e.lost]))
 const start=new Map(input.map(p=>[p.y*256+pos(p),p]))
 let pass=proposed,reverted=0,restored=0
 for(;;){
  const bad=new Map()
  for(const {part,lost} of cuts(pass)){
   if(lost<12)continue
   const originals=[]
   B.cells(part,(x,z)=>{
    const p=start.get(256*part.y+16*z+x)
    if(p)originals.push(p)
   })
   if(originals.length>1&&originals.every(p=>(old.get(p)||0)<lost)){
    bad.set(part,originals);reverted++;restored+=originals.length-1
   }
  }
  if(!bad.size)return {parts:pass.map(copy),reverted,restored}
  pass=pass.flatMap(p=>bad.get(p)||[p])
 }
}
window.Cohesion={cuts,plan,compact,metrics,elevation,projection}
})()
