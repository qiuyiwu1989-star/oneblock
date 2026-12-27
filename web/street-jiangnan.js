// 江南雨巷 · a continuous 48-stud scene made of three independent bills.
// All scenery, signs, furnishings and roofs are catalogued physical parts.
// Z points towards the street. Y is measured in plates, starting at the base.
;(function(root){
'use strict'
const white=15,ink=0,stone=71,slate=72,taupe=28,sand=19,wood=70,clay=484
const gold=191,orange=25,red=4,seal=320,pink=29,celadon=378,jade=288,grass=2,water=322,sky=212,blue=1
function project(name,story,levels,draw,base=stone){
 const kit=root.brickwork(root.B,base)
 const b=kit.brick,p=kit.plate,t=kit.tile
 const band=(colors,x,z,y,depth=1,family='Plate',flip=false)=>kit.strip(colors,x,z,y,depth,family,flip)
 // A continuous light granite walk, separated from the canal by one darker course.
 t(stone,0,14,1,16,2)
 for(const x of [0,8])t(taupe,x,13,1,8)
 draw({b,p,t,band})
 const parts=kit.finish()
 const ranges=levels.map((y,i)=>parts.filter(a=>a.y>=y&&a.y<(levels[i+1]??Infinity)))
 return {name,story,parts,ranges}
}
// A four-pad lintel along each wall. The transverse ties engage both beams
// and leave the interior open for furniture without a central supporting post.
function storey({p,t},y,left,width,pads){
 for(const z of [2,8]){
  let x=left
  for(const a of pads){
   if(x<a)t(wood,x,z,y-1,a-x,2)
   p(wood,a,z,y-1,2);t(wood,a,z+1,y-1,2)
   p(white,a,z,y,2,2)
   x=a+2
  }
  if(x<left+width)t(wood,x,z,y-1,left+width-x,2)
  const split=width===14?8:4
  p(white,left,z,y+1,split,2);p(white,left+split,z,y+1,width-split,2)
 }
 for(let x=left;x<left+width;x+=2)p(sand,x,2,y+2,2,8)
}
function lantern({b,p},x,z,y){
 if(y===27)p(ink,x,z-2,y,2,4)
 else p(ink,x,z,y,2,2)
 p(gold,x,z,y+1,2,2)
 if(z===10){
  p(seal,x,z,y+2,2,3);b(red,x,z,y+3,2,3)
  p(red,x,z,y+6,2,3);p(seal,x,z,y+7,2,3)
 }else{b(seal,x,z,y+2,2,2);b(red,x,z,y+5,2,2)}
 p(gold,y===27&&x===13?12:x,z,y+8,y===27?3:2,2);p(ink,x,z,y+9,2,2)
}
function footing({p,t},x,width){
 p(slate,x,2,1,width,8);p(taupe,x,2,2,width,8,true)
 t(stone,x,0,1,width,2)
}
function tea({b,p,t,band}){
 const k={b,p,t,band}
 footing(k,1,14)
 for(const x of [0,15])t(stone,x,0,1,1,13)
 for(const x of [1,12]){
  p(slate,x,10,1,3,2);p(stone,x,10,2,3,2)
  t(stone,x,12,1,3)
  const u=x===1?1:13
  b(slate,u,10,3,2,2);p(wood,u,10,7,2,2)
  lantern(k,u,10,8)
  const vase=x===1?3:12
  p(white,vase,10,3,1,2);p(celadon,vase,10,4,1,2)
  p(jade,vase,10,5,1,2);p(grass,vase,10,6,1,2);t(pink,vase,11,7)
 }
 p(taupe,4,10,1,8,2);t(stone,4,12,1,8)
 t(stone,4,11,2,8);t(sand,4,10,2,8)
 // Ground floor, 4 × 15 plate clear entrance between amber paper screens.
 for(const x of [1,10]){
  b(slate,x,8,3,5,2);p(wood,x===1?1:13,8,6,2,4);p(wood,x===1?3:10,8,6,3,2)
  for(const y of [7,11]){
   band([wood,sand,y===7?wood:gold,sand,wood],x,8,y,2,'Brick')
   p(wood,x,8,y+3,5,2)
  }
  b(wood,x,8,15,5,2)
 }
 // The open rear is corbelled inward to support the beams above.
 function walls(y,up){
  for(const x of [1,13]){
   for(let j=0;j<2;j++){
    const v=y+j*3
    if(j===1&&!up){
     if(x===1){p(white,x,2,v,2);p(white,x,7,v,2)}
     else{p(white,x,2,v,2,3);p(white,x,7,v,2)}
     p(white,x,2,v+1,2,6);p(white,x,2,v+2,2,6)
    }else b(j===0&&!up?slate:white,x,2,v,2,6,!!(j%2))
   }
   const side=x===1?1:12
   b(white,side,2,y+9,3,2)
   b(white,x,2,y+6,2,2)
   p(wood,x,4,y+6,2,4)
   for(const z of [4,7])p(wood,x,z,y+7,2)
   p(sand,x,5,y+7,2,2);p(wood,x,4,y+8,2,4)
   for(const z of [4,7])b(wood,x,z,y+9,2)
   b(sand,x,5,y+9,2,2)
   p(wood,x,4,y+12,2,4);p(white,x,2,y+13,2,6);p(white,x,4,y+14,2,4)
   p(white,x===1?1:11,2,y+12,4,2)
   p(white,x===1?3:10,2,y+13,3,2)
   p(wood,x===1?1:9,2,y+14,6,2)
  }
  p(wood,1,2,y+15,3,2);p(wood,4,2,y+15,8,2);p(wood,12,2,y+15,3,2)
  p(wood,4,8,y+15,8,2)
  for(const x of [3,12])p(wood,x,8,y+15,1,2)
  for(const x of [1,13])p(wood,x,4,y+15,2,up?6:8)
  p(wood,1,2,y+16,14,2,true)
  for(let x=1;x<15;x+=2)p(wood,x,8,y+16,2,3)
  for(const x of [1,13])p(white,x,4,y+16,2,4)
  p(wood,1,2,y+17,14,2)
  p(ink,1,8,y+17,14,4)
  for(const x of [1,13])t(ink,x,4,y+17,2,4)
 }
 walls(3,false)
 // Two ends of the back bar. Stacks of cups, an iron kettle, a pair of
 // tea caddies and a carved stool all sit on the lower floor.
 b(wood,3,3,3,3,4);p(clay,1,3,6,5,4)
 p(ink,3,5,7,2,2);b(slate,3,5,8,2,2);p(ink,3,5,11,2,2);t(gold,3,5,12,2)
 for(const z of [3,4]){
  p(white,3,z,7,2);p(celadon,3,z,8,2);t(white,3,z,9,2)
 }
 p(white,5,5,7,1,2);t(celadon,5,5,8,1,2)
 b(wood,8,5,3,5,2);p(clay,8,5,6,7,2);p(sand,8,5,7,5,2)
 for(const x of [8,11]){
  b(x===8?jade:seal,x,5,8,2,2);p(gold,x,5,11,2,2);t(wood,x,5,12,2,2)
 }
 t(white,10,5,8,1,2)
 b(wood,10,2,3,2,2);t(seal,10,2,6,2,2)
 // Cantilevered lower eave and balcony.
 t(slate,1,10,21,14);t(ink,1,11,21,14)
 storey(k,22,1,14,[1,5,9,13])
 for(let x=1;x<15;x+=2)p(wood,x,8,25,2,3)
 p(ink,1,8,26,14,4)
 for(let x=3;x<13;x+=2)p(white,x,8,27,2,2)
 for(let x=1;x<15;x+=2)p(white,x,8,28,2,2)
 p(wood,1,8,29,14,2,true)
 const panes=[white,wood,sand,gold,wood,white,white,white,white,wood,gold,sand,wood,white]
 for(const y of [30,34]){
  band(panes,1,8,y,2,'Brick')
  if(y===34){for(const x of [1,13])p(wood,x,8,y+3,2,4);p(wood,3,8,y+3,10,2)}
  else p(wood,1,8,y+3,14,2)
 }
 p(white,1,8,38,14,2);p(white,1,8,39,14,2,true)
 // Side and rear piers start two plates lower than the front window sill.
 walls(25,true)
 for(const x of [1,13])lantern(k,x,10,27)
 for(const x of [3,12]){
  b(wood,x,10,27,1,2)
  p(gold,x,10,30,1,2)
  b(wood,x,10,31,1,2);p(wood,x,10,34,1,2);p(wood,x,10,36,1,2)
  p(gold,x,10,37,1,2);p(wood,x,10,38,1,2);p(wood,x,10,39,1,2)
 }
 // The plaque is plate lettering, no printed decal or texture.
 p(wood,4,10,27,8,2)
 const sign=['00100100','11111111','00100100','00011000','00100100','01000010','10010001','01111110','00010000','00111000','01010100','10010010']
 for(let r=0;r<sign.length;r++)band([...sign[r]].map(i=>i==='1'?gold:ink),4,10,28+sign.length-1-r,2)
 p(wood,3,10,40,10,2)
 t(slate,1,10,43,14);t(ink,1,11,43,14)
 // Upstairs go board and opposing red cushions.
 for(const x of [3,11]){
  p(wood,x,4,25,2,3);p(seal,x,4,26,2,3);t(red,x,4,27,2,3)
 }
 for(const x of [5,9])b(wood,x,4,25,2,3)
 p(clay,5,4,28,6,3);p(wood,5,4,29,6,3)
 for(const [z,row] of [[4,[sand,ink,sand,sand,white,sand]],[5,[sand,white,ink,white,ink,sand]],[6,[sand,sand,ink,sand,white,sand]]])
  band(row,5,z,30,1,'Tile')
 storey(k,44,1,14,[1,5,9,13])
 roof(k)
}
function roof({p,b,t}){
 p(white,1,2,47,14,8)
 for(let x=1;x<=13;x+=2){
  p(slate,x,1,48,2,6);p(slate,x,7,48,2,4)
 }
 for(const x of [0,14]){
  p(ink,x,1,49,2,6);p(ink,x,7,49,2,4)
  p(white,x,0,50,2,6);p(white,x,6,50,2,6)
  b(white,x,0,51,2,6);b(white,x,6,51,2,6)
  for(const z of [0,9]){
   p(ink,x,z,54,2,3)
   p(ink,x,z,55,2,3)
   const end=z===0?0:11
   p(ink,x,end,56,2);t(slate,x,end,57,2)
  }
  b(white,x,3,54,2,6)
  for(const z of [3,8])t(ink,x,z,57,2)
  b(white,x,4,57,2,4)
  p(ink,x,4,60,2);p(ink,x,7,60,2);p(ink,x,4,61,2,4);p(ink,x,5,62,2,2);t(slate,x,5,63,2,2)
 }
 for(let x=2;x<14;x+=2){p(ink,x,0,49,2,6);p(ink,x,6,49,2,6)}
 // Draw each pair of descending tiles with real plates. Narrow dark
 // strips under the ridges turn into small streams on both faces.
 p(ink,2,2,50,12,8)
 p(ink,2,2,51,12,8)
 p(ink,2,4,52,12,4);p(ink,2,4,53,2,4);p(ink,4,4,53,8,4);p(ink,12,4,53,2,4)
 b(ink,2,5,54,12,2)
 for(const [z,y] of [[0,50],[10,50],[2,52],[8,52]]){
  for(const x of [2,4,6,9,11,13]){
   t(slate,x<8?x+1:x-1,z,y,1,2)
   p(ink,x,z,y,1,2)
   t(ink,x,z,y+1,1,2)
  }
 }
 for(const z of [4,7])t(ink,2,z,54,12)
 p(slate,2,5,57,12,2)
 p(ink,2,5,58,12,2)
 p(ink,2,5,59,12,2)
 p(ink,0,5,60,16,2);t(slate,2,5,61,12,2)
}
// A rising arch in four courses, backed by a round opening in the garden wall.
// The central 8 × 4 slab engages two columns on BOTH sides of the opening.
function bridge(k){
 const {b,p,t,band}=k
 p(water,0,0,1,16,12);p(water,0,12,1,16)
 p(stone,0,0,2,6,3)
 t(sky,6,0,2,1,3);p(stone,7,0,2,9,2);t(celadon,7,2,2,9)
 for(const x of [0,13])p(stone,x,3,2,3,4)
 for(let x=3;x<13;x+=2)t(x===5||x===11?water:sky,x,3,2,2,4)
 // Reflection fragments alternate with the studs under the moored skiff.
 p(stone,0,7,2,2,2)
 band([celadon,celadon,water,water,water,sky,sky,water,water,water,water,water,sky,sky],2,7,2,1,'Tile')
 band([water,water,sky,sky,sky,water,water,water,water,sky,sky,sky,water,water],2,8,2,1,'Tile')
 p(jade,0,9,2,2,2);t(water,2,9,2,2,2);p(water,4,9,2,9,2);t(sky,13,9,2,3,2)
 band([water,water,celadon,celadon,white,white,sky,sky,water,water,water,water,sky,sky,water,water],0,11,2,1,'Tile')
 band([sky,sky,sky,water,water,water,water,sky,sky,water,water,white,white,water,water,water],0,12,2,1,'Tile')
 // The near and far rows of railings are separated by a tiled footway.
 for(const side of [-1,1]){
  const pos=(x,w)=>side===-1?x:16-x-w
  const arm=(fn,c,x,y,w)=>fn(c,pos(x,w),3,y,w,4)
  arm(b,slate,0,3,3)
  if(side===-1){p(stone,0,3,6,2,6);p(stone,2,3,6,2,4)}
  else arm(p,stone,0,6,4)
  arm(b,stone,1,7,3)
  arm(p,white,2,10,3);arm(p,stone,2,11,3);arm(p,stone,2,12,3)
  arm(p,white,3,13,3);arm(p,stone,4,14,2)
 }
 p(white,4,3,15,8,4);p(stone,5,3,16,6,4);p(stone,6,3,17,4,4)
 for(const [x,y] of [7,10,13,14,16,17].entries()){
  t(taupe,x,4,y,1,2);t(taupe,15-x,4,y,1,2)
 }
 t(taupe,6,4,18,4,2)
 for(const z of [3,6]){
  for(const side of [-1,1]){
   const pos=i=>side===-1?i:15-i
   for(const [i,y] of [[0,7],[2,13],[4,16]]){
    const col=pos(i),step=pos(i+1)
    if(i===0)b(white,col,z,y)
    else p(white,col,z,y)
    const top=i===0?y+3:y+1
    p(white,Math.min(col,step),z,top,2)
    t(white,step,z,top+1)
    p(white,col,z,top+1);t(stone,col,z,top+2)
   }
  }
  p(white,6,z,18,4);p(white,6,z,19,4)
  t(stone,7,z,20,2)
  for(const x of [6,9]){p(white,x,z,20);t(stone,x,z,21)}
 }
 // The river lamp is built up from a separate stone quay.
 b(slate,0,7,3,2,2)
 b(wood,0,7,7,2,2);b(wood,0,7,10,2,2)
 lantern(k,0,7,13);p(ink,0,7,23,3,2);t(slate,0,7,24,2,2)
 p(grass,0,9,3,2,2);p(white,0,9,4,2);t(pink,0,9,5,2)
 skiff(k);canalTree(k);moon(k)
}
function skiff({b,p,t}){
 // Local waterline. Two gradual one-stud extensions lift the ends of the bow.
 p(wood,4,9,3,9,2)
 p(clay,3,9,4,3,2)
 for(const x of [6,8])p(clay,x,9,4,2,3)
 p(clay,10,9,4,4,2)
 p(wood,5,11,5,6);t(sand,5,11,6,6)
 for(const x of [3,5,7,9,11])p(wood,x,8,5,2,3)
 p(wood,13,8,5,1,3)
 p(wood,2,8,6,4,3);p(wood,6,8,6,8,3)
 p(ink,2,8,7,3,3);p(wood,2,9,8,3,2)
 p(wood,1,9,9,4,2);t(ink,1,9,10,4)
 p(seal,1,10,10,3);p(gold,1,10,11,3);t(wood,1,10,12,2)
 for(const z of [8,10]){
  t(wood,5,z,7,5)
  p(ink,10,z,7,4)
 }
 t(sand,5,9,7,3);p(wood,10,9,7,4)
 b(seal,8,9,7,2);p(red,8,9,10,2);t(gold,8,9,11,2)
 for(const x of [10,13])b(ink,x,8,8,1,3)
 t(seal,11,8,8,2,3)
 p(ink,10,8,11,4,3)
 p(ink,10,7,12,4,4);p(ink,10,8,13,4,2)
 for(const x of [10,13])t(slate,x,8,14,1,2)
 t(ink,11,8,14,2,2)
 t(ink,10,7,13,4);t(ink,10,10,13,4)
}
function canalTree({b,p,t}){
 // A forked trunk with three separate blossom clusters. Stagger the branch
 // courses so that every offset leaf still sits on two or more studs.
 b(slate,0,0,3,6,2)
 for(const x of [0,2,4])p(stone,x,0,6,2,3)
 for(const x of [0,4])t(celadon,x,1,7,2,2)
 b(wood,2,0,7,2,3);b(wood,2,0,10,2,2)
 p(wood,1,0,13,4,2)
 b(wood,1,0,14,2,2);b(wood,3,0,14,2,2)
 p(wood,0,0,17,3,2);p(wood,3,0,17,3,2)
 b(wood,0,0,18,2,2);b(wood,4,0,18,2,2)
 p(wood,0,0,21,3,2)
 for(const x of [0,1,2])p(jade,x,0,22,1,3)
 p(grass,0,0,23,4,3)
 p(celadon,0,0,24,4,4)
 p(grass,0,1,25,4,4)
 p(grass,0,1,26,2,4);p(pink,2,2,26,2,3)
 p(pink,0,2,27,3,2);p(white,1,4,27,2)
 p(white,0,2,28,2,2);p(pink,0,2,29,2);p(gold,1,3,29);p(pink,2,3,28)
 p(wood,4,0,21,3,2)
 b(wood,5,0,22,2,2)
 p(wood,4,0,25,3,2)
 b(wood,4,0,26,2,2)
 p(wood,3,0,29,4,2)
 for(const x of [3,5])p(wood,x,0,30,2,3)
 b(wood,3,0,31,2,2)
 p(grass,5,0,31,2,4)
 p(jade,5,1,32,2,4)
 for(const z of [2,3,4])p(celadon,5,z,33,3)
 p(grass,5,2,34,4,3)
 p(pink,5,3,35,4,2)
 p(white,6,3,36,2,2);p(pink,6,3,37,2);p(gold,6,4,37);t(red,8,3,36)
 p(wood,2,0,34,3,2)
 for(const x of [2,3,4])p(jade,x,0,35,1,3)
 p(grass,1,0,36,4,3)
 p(grass,0,0,37,3,3);p(grass,3,0,37,2,3)
 p(celadon,0,0,38,4,4);p(celadon,4,0,38,2,3)
 p(grass,0,0,39,6,4)
 p(pink,1,0,40,4,4)
 p(white,1,0,41,2,3);p(pink,3,1,41,2,3)
 p(pink,1,1,42,2,2);t(white,3,1,42,2);p(gold,3,2,42);p(pink,4,2,42)
}
function moon({b,p,t,band}){
 // The lower masonry is staggered. The dark trim meets a real hollow aperture.
 for(let i=0;i<2;i++)b(i===0?slate:stone,7,0,3+3*i,9,2,!!(i%2))
 // Mist, ridgelines and a sunrise, seen on the back of the garden wall.
 const landscape=['.........','......rr.','..m...rr.','..m......','.mmm...m.','.mhm..mm.','mmhhmmmhm','hh.hhmhhh','.......hh']
 const pigments={'.':white,m:celadon,h:stone,r:clay}
 for(let n=0;n<landscape.length;n++)band([...landscape[n]].map(i=>pigments[i]),7,0,17-n,2)
 b(white,7,0,18,9,2)
 p(white,7,0,21,9,2)
 band([white,white,white,ink,ink,ink,white,white,white],7,0,22,2)
 for(const x of [7,13]){
  band(x===7?[white,white,ink]:[ink,white,white],x,0,23,2)
  band(x===7?[white,white,ink]:[ink,white,white],x,0,24,2)
 }
 for(const x of [7,14]){
  band(x===7?[white,ink]:[ink,white],x,0,25,2,'Brick')
  band(x===7?[white,ink]:[ink,white],x,0,28,2,'Brick')
 }
 for(const x of [7,13]){
  p(ink,x,0,31,3,2)
  band(x===7?[white,white,ink]:[ink,white,white],x,0,32,2)
 }
 p(ink,8,0,33,8,2)
 p(white,7,0,33,1,2)
 b(white,7,0,34,9,2)
 p(ink,7,0,37,9,2);for(const x of [7,9,11,13])p(slate,x,0,38,2,3)
 p(slate,15,0,38,1,3)
 for(const x of [7,14])p(ink,x,0,39,2,3)
 t(ink,9,0,39,5,2)
}
function workshop(k){
 const {b,p,t,band}=k
 footing(k,0,10)
 for(const x of [0,7]){
  p(stone,x,10,1,3,2);p(wood,x,10,2,3,2)
  b(wood,x,10,3,3,2)
  t(stone,x,12,1,3)
  b(slate,x,8,3,3,2);p(wood,x,8,6,2,4);p(wood,x+2,8,6,1,4)
  for(const y of [7,11]){
   band([wood,sand,wood],x,8,y,2,'Brick')
   p(wood,x,8,y+3,3,2)
  }
  p(wood,x,8,15,3,2);p(wood,x,8,16,3,2);p(wood,x===0?0:6,8,17,4,2)
 }
 p(taupe,3,10,1,4,2);t(stone,3,12,1,4)
 t(stone,3,11,2,4);t(sand,3,10,2,4)
 // Rolled oil paper, each pair of tips showing the matching handle colour.
 for(const [x,c] of [[0,red],[1,celadon],[2,sky],[7,seal],[8,gold],[9,jade]]){
  const y=x%2===0?10:13
  b(c,x,10,7,1,2)
  if(y===13)b(c,x,10,10,1,2)
  p(sand,x,10,y,1,2);t(wood,x,10,y+1,1,2)
 }
 function frame(y){
  for(const x of [0,8]){
   for(let i=0;i<4;i++){
    if(x===8&&i===1&&y===3){
     b(white,x,4,6,2,4);p(white,x,2,7,2,2);p(white,x,2,8,2,2)
    }else if(x===8&&i===1&&y===25){
     b(white,x,2,28,2,2);p(white,x,4,29,2,4);p(white,x,4,30,2,4)
    }else if(i===2||i===3){
     const v=y+3*i
     b(white,x,2,v,2,2)
     if(i===2){
      p(wood,x,4,v,2,4)
      for(const z of [4,7])p(wood,x,z,v+1,2)
      p(sand,x,5,v+1,2,2);p(wood,x,4,v+2,2,4)
     }else{
      for(const z of [4,7])b(wood,x,z,v,2)
      b(sand,x,5,v,2,2)
     }
    }else b(i===0&&y===3?slate:white,x,2,y+3*i,2,6)
   }
   const x0=x===0?0:7
   p(white,x0,2,y+12,3,2);p(white,x0,2,y+13,3,2);p(white,x===0?0:6,2,y+14,4,2)
   b(white,x,4,y+12,2,4)
   p(wood,x,2,y+15,2,8)
   p(white,x,4,y+16,2,4);t(ink,x,4,y+17,2,4)
  }
  for(const z of [2,8]){
   p(wood,2,z,y+15,6,2)
   if(z===8){
    for(let x=0;x<10;x+=2)p(wood,x,z,y+16,2,3)
    p(ink,0,z,y+17,10,4)
    t(slate,0,10,y+18,10);t(ink,0,11,y+18,10)
   }else{
    p(wood,0,z,y+16,10,2)
    p(ink,0,z,y+17,10,2,true)
   }
  }
 }
 frame(3)
 // The overhanging umbrella canopy and rear bamboo court belong to this plot.
 courtyard(k)
 // Back shop. A sheaf of paper, three pigment pots and a roll of fresh silk.
 b(wood,2,5,3,6,2);p(clay,2,5,6,6,2)
 for(const [x,c] of [[2,red],[3,grass],[4,blue]]){
  p(white,x,5,7,1,2);p(c,x,5,8,1,2);t(white,x,5,9,1,2)
 }
 for(const [y,c] of [[7,white],[8,celadon],[9,sand],[10,white]])p(c,5,5,y,3,2)
 t(sand,5,5,11,3,2)
 b(wood,2,2,3,2,2);t(celadon,2,2,6,2,2)
 for(const x of [6,7])b(x===6?jade:seal,x,2,3,1,2)
 p(taupe,6,2,6,2,2);t(wood,6,2,7,2,2)
 storey(k,22,0,10,[0,3,6,8])
 frame(25)
 // Circular plum lattice made from two-stud-deep plates. The white plaster
 // fills the outer corners of the round opening without a printed image.
 const rose=[
  '...####...','..#oooo#..','.#oo++oo#.','.#o++++o#.',
  '#ooo++ooo#','#o+o++o+o#','#+++**+++#','#+++**+++#',
  '#o+o++o+o#','#oo++++oo#','.#o+oo+o#.','.#++oo++#.',
  '..#oooo#..','...####...'
 ]
 const colors={'.':white,'#':wood,'o':sand,'+':seal,'*':gold}
 for(let n=0;n<rose.length;n++)band([...rose[n]].map(v=>colors[v]),0,8,25+rose.length-1-n,2)
 p(white,0,8,39,10,2)
 // The drawing on the upstairs work table is a boat with a red canopy.
 for(const x of [2,6])b(wood,x,4,25,2,4)
 p(wood,2,4,28,8,4)
 p(sand,2,4,29,6,4)
 for(const [j,row] of [[4,[white,red,red,white]],[5,[white,seal,white,white]],[6,[ink,ink,ink,ink]],[7,[white,sky,sky,white]]])
  band(row,2,j,30,1,'Tile')
 b(celadon,6,4,30,2,2);p(white,6,4,33,2,2)
 b(wood,6,4,34,1,2);t(ink,6,4,37,1,2)
 t(jade,6,6,30,2,2)
 storey(k,44,0,10,[0,3,6,8])
 steppedGable(k)
}
function steppedGable({b,p,t}){
 for(let x=0;x<10;x+=2){
  p(ink,x,1,47,2,6);p(ink,x,7,47,2,4)
 }
 p(slate,0,1,48,10,10)
 for(const z of [1,9]){
  b(white,0,z,49,10,2)
  b(white,2,z,52,6,2)
  b(white,4,z===1?1:10,55,2)
  for(const x of [0,8]){
   p(ink,x,z===1?0:9,52,2,3);p(ink,x,z===1?0:9,53,2,3)
   t(slate,x,z,54,2,2);p(ink,x,z===1?0:11,54,2)
  }
  for(const x of [2,6]){
   p(ink,x,z===1?0:9,55,2,3);t(slate,x,z,56,2,2)
  }
  p(ink,4,z,58,2,2);p(ink,4,z===1?0:9,59,2,3);p(slate,4,z,60,2,2)
 }
 p(ink,0,3,49,10,6)
 p(slate,1,3,50,8,6)
 b(ink,2,3,51,6,6)
 p(slate,3,3,54,4,6)
 b(ink,4,2,55,2,8)
 for(const [x,y] of [[0,50],[1,51],[2,54],[3,55],[6,55],[7,54],[8,51],[9,50]])t(ink,x,3,y,1,6)
 t(slate,4,3,58,2,6)
}
function courtyard({p,t,b,band}){
 p(taupe,10,0,1,6,12);p(stone,10,12,1,6)
 t(stone,10,5,2,6,2)
 p(stone,10,7,2,6,6)
 // Bamboo in a stone planter. Offset courses tie the separate stems together.
 b(slate,10,0,2,6,2);p(stone,10,0,5,6,2)
 p(sand,8,2,6,3,2);p(sand,10,0,6,1,2)
 p(sand,11,0,6,2,4);p(sand,13,0,6,2,4);p(sand,15,0,6,1,4)
 // Two heights of bamboo with a lower branch leading to the door.
 for(const x of [10,14]){
  b(jade,x,0,7,2,2);b(jade,x,0,10,2,2)
 }
 p(grass,10,0,13,6,2)
 p(jade,10,0,14,3,2);p(jade,13,0,14,3,2)
 p(grass,10,0,15,2,2);p(grass,10,0,16,3,2)
 p(celadon,10,0,17,2,2)
 b(jade,14,0,15,2,2)
 p(grass,13,0,18,3,2);p(jade,14,0,19,2,2)
 p(grass,13,0,20,3,2)
 p(celadon,12,0,21,3,2)
 p(wood,10,2,2,6,3)
 for(const [x,c] of [[10,celadon],[12,red],[14,sky]]){
  b(c,x,2,3,2,2)
  b(c,x,2,7,2,2);p(wood,x,2,10,2,2)
 }
 p(wood,10,2,11,6,2)
 t(ink,10,2,12,6,2)
 t(stone,10,4,3,6)
 // A parasol on a narrow three-stud stem. The red octagonal
 // canopy spreads by one stud per course before stepping back to a gilt top.
 p(slate,11,8,3,4,4)
 for(const x of [11,14])t(stone,x,8,4,1,4)
 t(stone,12,8,4,2)
 p(stone,12,9,4,2,3);p(gold,12,9,5,2,3)
 b(wood,12,9,6,1,3);b(wood,12,9,9,1,3)
 p(wood,12,9,12,1,3);p(gold,12,9,13,2,3)
 p(wood,11,9,14,4,2)
 p(seal,11,8,15,4,4)
 p(seal,11,7,16,4,6)
 p(red,10,8,17,6,4)
 for(const z of [7,12])p(red,11,z,17,4)
 for(const x of [10,15])t(red,x,8,18,1,4)
 for(const z of [7,12])t(red,11,z,18,4)
 p(red,11,8,18,4,4)
 for(const z of [8,11])band([seal,red,red,seal],11,z,19)
 p(red,11,9,19,4,2)
 for(const x of [11,14]){
  t(red,x,9,20,1,2);t(seal,x,8,20);t(seal,x,11,20)
 }
 for(const z of [8,11])t(red,12,z,20,2)
 p(gold,12,9,20,2,2);t(wood,12,9,21,2,2)
}
function build(){
 return [
  project('听雨茶楼','雨丝打在黛瓦上。掌柜给撑伞的客人留了一壶新茶，楼上还有一盘下到一半的棋。',[0,22,44],tea),
  project('拱月石桥','一艘乌篷船停在石桥边。船上的朱红坐垫还暖着，月洞门旁留着半张画了小舟的伞样。',[0],bridge,water),
  project('花窗伞坊','伞师把一朵梅花嵌进窗里。院子里的朱红纸伞正在晾晒，等老船家回来取。',[0,22,44],workshop)
 ]
}
root.StreetJiangnan={build}
})(window)
