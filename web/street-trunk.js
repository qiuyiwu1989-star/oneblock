// Unlocked by landscape. A player chooses one miniature per place. Back and
// front tiers share a footprint and a finish, regardless of the display order.
;(function(root){
'use strict'
const shades=[
 [[4,0],[1,4],[25,72],[2,70],[320,0],[0,4]],
 [[4,0],[320,72],[70,0],[4,15],[320,1],[85,0]],
 [[4,191],[25,4],[2,25],[1,191],[85,29],[29,4]],
 [[4,191],[2,15],[1,19],[25,14],[70,15],[320,191]],
 [[322,15],[1,322],[85,15],[29,15],[322,1],[15,191]],
 [[191,15],[15,322],[14,25],[29,191],[322,15],[25,14]]
]
function build(picks){
 if(!Array.isArray(picks)||picks.length!==6||picks.some(k=>!Number.isInteger(k)||k< -1||k>5))throw Error('旅行匣每层有三个展位。')
 const {brick:b,plate:p,tile:t,finish}=root.brickwork(root.B,0)
 const gold=191,ink=0,trim=70,w=15
 t(72,0,14,1,16,2)
 p(ink,0,0,1,16,14)
 p(trim,0,0,2,16,14,true)
 // Blocks cross the joints on successive courses of the stepped cabinet.
 for(let i=0;i<3;i++){
  if(i===1){b(trim,0,0,6,16,4,true);b(ink,0,4,6,16,2,true)}
  else{b(ink,0,0,3+i*3,16,2);b(trim,0,2,3+i*3,16,4)}
 }
 p(ink,0,0,12,16,6,true)
 p(ink,0,6,3,16,8)
 t(trim,0,6,4,16)
 t(trim,0,13,4,16)
 for(const [z,y] of [[0,13],[7,4]]){
  t(ink,0,z,y,16)
  for(const x of [0,5,10,15])t(ink,x,z+1,y,1,4)
  t(ink,0,z+5,y,16)
 }
 const seats=[]
 for(let i=0;i<6;i++){
  const k=picks[i],[c,u]=shades[i][k]||[],x=1+i%3*5,z=i<3?1:8,s=i<3?14:5
  const row=(c1,y,xx=0,zz=0,width=4,d=4,f=p)=>f(c1,x+xx,z+zz,s+y,width,d)
  const center=(c1,y,f=p)=>row(c1,y,1,1,2,2,f)
  const band=(c1,y,f=p)=>row(c1,y,0,1,4,2,f)
  // Each miniature has a single 4 x 4 foot. Two tiled rows leave eight
  // centre studs for clutch. Physical fit and pull force still need testing.
  row(ink,-1,0,0,4,1,t);band(ink,-1);row(ink,-1,0,3,4,1,t)
  seats.push({i,x,z,s})
  if(k<0){
   row(72,0);row(71,1,0,0,4,4,t)
   continue
  }
  row(gold,0)
  if(i===0){
   row(322,1);row(w,2,0,1,4,2);row(w,3,1,0,2,4)
   center(w,4,b);center(c,7,b);center(w,10,b);center(c,13,b)
   center(ink,16);center(gold,17,b);center(u,20);center(u,21,t)
  }else if(i===1){
   row(378,1);row(19,2,0,2,4,2,t)
   for(const a of [0,3]){
    row(ink,2,a,0,1,2,b)
    row(c,5,a,0,1,2,b)
    row(c,8,a,0,1,2,b)
   }
   row(c,11,0,0,4,2);row(u,12,0,0,4,2);row(k===5?15:29,13,0,0,4,2,b)
   row(u,16,0,0,4,2,t)
  }else if(i===2){
   row(378,1);row(u,2,1,3,2,1);center(19,2,b);center(w,5,b)
   band(c,8);row(c,9,0,1,4,2)
   for(const a of [0,1,2,3])row(a===0||a===3?c:w,10,a,1,1,2)
   center(c,11);center(c,12,t)
  }else if(i===3){
   row(19,1);row(w,2,1,0,2,4,b);row(w,5,1,0,2,4,b)
   // A cross sail on a structural two-stud spine.
   row(c,8,1,0,2,2,b);row(u,8,1,2,2,2,b)
   row(u,11,0,2,4,2);row(u,12,0,2,4,2)
   row(c,11,1,0,2,2,b);row(70,13,1,2,2,2);row(u,14,1,2,2,2,b)
   row(u,17,1,2,2,2,t)
  }else if(i===4){
   row(w,1)
   for(const a of [0,3]){
    row(c,2,a,1,1,2,b);row(w,5,a,1,1,2,b);row(c,8,a,1,1,2,b);row(u,11,a,1,1,2,t)
   }
   center(c,2,b);center(gold,5,b);center(w,8,b);center(c,11,b);center(w,14,b);center(u,17,t)
  }else{
   row(85,1);band(c,2);band(c,3)
   for(const y of [4,7,10])row(c,y,0,1,2,2,b)
   row(u,4,3,1,1,2,b)
   band(c,13);band(c,14,t)
  }
 }
 const parts=finish()
 return {name:'六境旅行匣',source:'地标寻星',parts,seats,revision:root.B.revision(parts)}
}
root.StreetTrunk={build}
})(globalThis)
