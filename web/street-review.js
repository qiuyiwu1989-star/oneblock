// Project-specific checks. A stud contact count is not a mechanical strength calculation.
;(function(){
window.streetReview=parts=>{
 const {last,weak}=B.check(parts),top=Array(256).fill(null),checks=[]
 let crossed=0,flat=0
 B.steps(parts).forEach(({items},i)=>{
  for(const p of items){
   const parents=new Set(),[w,d]=B.footprint(p),area=w*d
   let count=0
   B.cells(p,(x,z)=>{
    const n=x+16*z,a=top[n]
    if(a&&a.y+B.types[a.id].plates===p.y&&B.types[a.id].family!=='Tile'){
     parents.add(a);count++
    }
    top[n]=p
   })
   if(parents.size>=2)crossed++
   if(p.y&&(count*2<area||count===1&&area>1))
    checks.push({step:i+1,cell:String.fromCharCode(65+p.x)+(p.z+1),id:p.id,color:p.color,count,area})
  }
 })
 for(let i=13*16;i<256;i++){
  const v=last[i]
  if(v?.top===2&&B.types[v.part.id].family==='Tile')flat++
 }
 return {flat,crossed,weak:weak.length,checks}
}
})()
