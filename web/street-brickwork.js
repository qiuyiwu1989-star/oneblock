// Rectangular wall compiler. A slice is either covered with a single catalog
// part or split along a stud line. Costs prefer long runs and fewer joints.
;(function(root){
'use strict'
function workspace(B,base=378){
 const byType=new Map(),cache=new Map(),parts=[{id:'91405',color:base,x:0,y:0,z:0,r:0}]
 for(const id of Object.keys(LIB.cross)){
  const t=B.types[id]
  if(t)byType.set([t.family,t.l,t.w].join(),id)
 }
 function split(family,color,w,d){
  const k=[family,color,w,d].join()
  if(cache.has(k))return cache.get(k)
  const id=byType.get([family,Math.max(w,d),Math.min(w,d)].join())
  let best
  if(id&&B.ids(id,color).length)best={cost:1+(w*d===1?.95:w*d===2?.2:0),list:[{id,x:0,z:0,r:+(w<d)}]}
  else{
   best={cost:Infinity}
   for(const axis of [0,1]){
    const n=axis?d:w
    for(let cut=Math.ceil(n/2);cut<n;cut++){
     const a=split(family,color,axis?w:cut,axis?cut:d),b=split(family,color,axis?w:n-cut,axis?n-cut:d)
     const cost=a.cost+b.cost+.01*Math.abs(n-2*cut)
     if(cost<best.cost)best={cost,list:[...a.list,...b.list.map(p=>({...p,x:p.x+(axis?0:cut),z:p.z+(axis?cut:0)}))]}
    }
   }
  }
  cache.set(k,best);return best
 }
 function place(family){
  return (color,x,z,y,w=1,d=1,flip=false)=>{
   if(![x,z,w,d,y].every(Number.isInteger)||w<1||d<1||x<0||z<0||x+w>16||z+d>16)throw Error('矩形超出底板范围')
   const solution=split(family,color,w,d)
   if(!solution.list)throw Error('无可用配色 '+color+' · '+family)
   for(const p of solution.list){
    const [u,v]=B.footprint(p)
    parts.push({id:p.id,color,x:x+(flip?w-u-p.x:p.x),z:z+(flip?d-v-p.z:p.z),y,r:p.r})
   }
  }
 }
 const brick=place('Brick'),plate=place('Plate'),tile=place('Tile')
 function strip(colors,x,z,y,depth=1,type='Brick',flip=false){
  const put=type==='Brick'?brick:type==='Plate'?plate:tile
  for(let i=0,j=0;i<colors.length;i=j){
   j=i+1;while(j<colors.length&&colors[i]===colors[j])j++
   put(colors[i],x+i,z,y,j-i,depth,flip)
  }
 }
 function finish(){
  parts.sort((a,b)=>a.y-b.y)
  B.check(parts)
  return parts
 }
 return {brick,plate,tile,parts,strip,finish}
}
root.brickwork=workspace
if(typeof module!=='undefined')module.exports=workspace
})(typeof window==='undefined'?globalThis:window)
