// Series 01. Designs are authored in local plate coordinates above the deck.
// All four rooms have an open rear arch, including their physical furnishings.
;(function(){
'use strict'
const cream=19,white=15,walnut=70,iron=0,slate=72,gray=71,gold=191,red=4,wine=320,
      pine=288,mint=378,leaf=2,glass=212,sea=322,rose=29
function shell({b,p},wall,edge){
 for(let i=0;i<5;i++){
  const y=i*3,c=i===0||i===4?edge:wall
  // Recessed rear arch with a single beam across the opening.
  if(i<4){
   const w=Math.max(2,i+1)
   b(c,2,2,y,w,2);b(c,14-w,2,y,w,2)
  }else{
   b(edge,2,2,y,2,2);b(edge,12,2,y,2,2);b(white,4,2,y,8,2)
  }
  for(const x of [2,13]){
   if(i===1||i===2){
    b(wall,x,4,y);b(glass,x,5,y,1,2);b(wall,x,7,y)
   }else b(c,x,4,y,1,4)
  }
 }
 // Each front beam ties the front piers together. Transverse plates tie
 // the rear beam to the front, followed by the standard tiled socket.
 b(edge,2,8,12,6,2);b(edge,8,8,12,6,2)
 for(let x=2;x<14;x+=2)p(white,x,2,15,2,8)
}
function shop(k,post){
 const {b,p,t}=k, trim=post?pine:wine,wall=post?mint:cream
 shell(k,wall,trim)
 for(let x=0;x<16;x+=4)t(gray,x,14,0,4,2)
 for(let x=0;x<16;x+=8)t(white,x,13,0,8)
 // Glazed double door and two recessed shop windows.
 for(let i=0;i<4;i++){
  const y=i*3
  for(const x of [2,6,9,13])b(i===0?trim:wall,x,8,y,1,2)
  for(const x of [3,10]){
   b(i===0?trim:i===3?sea:glass,x,8,y,3,2)
   if(i<3)b(i===0?cream:trim,x+1,10,y)
  }
  b(i===2?glass:i===3?gold:walnut,7,8,y,2,2)
 }
 for(const x of [2,6,9,13]){
  for(const y of [0,3,6])b(y===0?slate:white,x,10,y)
 }
 for(const x of [2,10])b(white,x,10,9,4)
 b(trim,6,10,9,4)
 p(trim,7,10,0,2);t(cream,7,10,1,2);t(gray,7,11,0,2,2)
 // Distinct striped canopies, with the valance hanging over the threshold.
 for(let i=0;i<6;i++){
  const x=2+2*i,c=(i%2?white:trim)
  p(white,x,10,12,2,2);p(c,x,10,13,2,3);t(c,x,10,14,2,2);t(c,x,12,14,2)
 }
 // A full street-width lamp at one edge and a planted foot at the other.
 for(const x of [0,14]){
  b(slate,x,8,0,2,2)
  p(cream,x,8,3,2,2)
  if(x===0){
   for(const j of [4,7])b(iron,0,8,j,2,2)
   p(gold,0,8,10,2,2);b(14,0,8,11,2,2);p(iron,0,8,14,2,2);t(iron,0,8,15,2,2)
  }else{
   for(const j of [4,7])b(pine,x,8,j,2,2)
   p(leaf,x,8,10,2,2);t(rose,x,8,11,2)
  }
 }
 // Two framed sample prints or a red pillar box and a bench.
 if(post){
  for(const y of [0,3])b(red,3,11,y,2,2)
  p(iron,3,11,6,2,2);p(red,3,11,7,2,2);t(red,3,11,8,2,2)
  for(const x of [10,12])b(iron,x,11,0,1,2)
  t(walnut,10,11,3,3,2)
 }else{
  for(const x of [3,10]){
   b(walnut,x,11,0,3);p(pine,x,11,3,3)
   for(let i=0;i<3;i++)t(i%2?gold:white,x+i,11,4)
  }
 }
 // A real counter, a cash register and two parcels inside the rear opening.
 for(const x of [4,8])b(walnut,x,5,0,2,2)
 p(cream,4,5,3,6,2)
 b(iron,4,5,4,2,2);p(slate,4,5,7,2,2);t(gold,4,5,8,2)
 if(post){
  b(cream,7,5,4,2,2);p(red,7,5,7,2,2);t(cream,7,5,8,2,2)
 }else{
  b(iron,7,5,4,2,2);p(white,7,5,7,2,2);t(iron,7,5,8,2)
 }
 b(walnut,11,5,0,2,2);t(trim,11,5,3,2,2)
}
function upstairs(k,library){
 const {b,p,t}=k,wall=library?wine:mint,trim=library?cream:pine
 shell(k,wall,trim)
 for(let i=0;i<4;i++){
  const y=3*i
  for(const x of [2,7,12])b(!i?white:wall,x,8,y,2,2)
  for(const x of [4,9]){
   if(i===0){p(cream,x,8,1,3,2);p(cream,x,8,2,3,2)}
   else if(i===3)b(white,x,8,y,3,2)
   else{
    b(glass,x,8,y,3)
    b(i===2?sea:glass,x,9,y);b(trim,x+1,9,y);b(i===2?sea:glass,x+2,9,y)
   }
  }
 }
 for(const x of [4,9]){
  // Bracket under each balcony reaches the studs inside the building.
  for(let j=0;j<3;j++)p(cream,x+j,8,0,1,4)
  p(walnut,x,10,1,3,2);p(pine,x,10,2,3,2)
  for(let j=0;j<3;j++){
   p(j%2?leaf:pine,x+j,10,3,1,2)
   t(j%2?gold:library?white:rose,x+j,11,4)
  }
 }
 // A long writing table by the window and a stool. Shelves flank the arch.
 for(const x of [5,9])b(walnut,x,6,0,2,2)
 p(walnut,5,6,3,6,2)
 t(white,7,6,4,2,2)
 b(wine,7,4,0,2,2);t(cream,7,4,3,2,2)
 b(gold,9,6,4,1,2);t(white,9,6,7,1,2)
 if(library){
  for(const h of [0,4,8]){
   for(let i=0;i<3;i++)b([pine,gold,wine][(h+i)%3],3,4+i,h)
   p(walnut,3,4,h+3,1,3)
  }
 }else{
  b(walnut,3,5,0,2,2);b(walnut,3,5,3,2,2)
  p(pine,3,5,6,2,2);b(leaf,3,5,7,2,2);t(rose,3,5,10,2)
 }
}
for(const [id,name,story,c] of [
 ['portrait','红绒橱窗','从背面找到取件柜台，来取昨天冲好的合照。',wine],
 ['post','松绿邮局','把门口红邮筒里的信带到背面的分拣台。',pine]
])StreetKits.add({kind:'shop',id,version:1,name,story,c,make:k=>shop(k,id==='post')})
for(const [id,name,story,c] of [
 ['atelier','花窗画室','在花窗下画一张街景，藏在书桌上。',mint],
 ['reading','阁楼书房','沿着书架找一找，谁把信留在了台灯旁？',wine]
])StreetKits.add({kind:'floor',id,version:1,name,story,c,make:k=>upstairs(k,id==='reading')})
})()
