// 星海天文港 · three independent 16 × 16 harbour models.
// All windows, guide lights, reflections, furniture and vehicles are bricks.
// One stud in X and Z. Y is in plates. The promenade faces +Z.
;(function(root){
'use strict'
const white=15,ink=0,stone=71,slate=72,indigo=85,blue=1,light=322,gold=191
const observatory=0,station=1,port=2

function buildPlot(kind,name,story,draw){
 const k=root.brickwork(root.B,slate)
 const {plate:p,brick:b,tile:t}=k
 const band=(colors,x,z,y,d=1,type='Plate',flip=false)=>k.strip(colors,x,z,y,d,type,flip)
 const kit={b,p,t,band,kind}
 quays(kit)
 supports(kit)
 rail(kit)
 terrace(kit)
 draw(kit)
 if(kind===station)ferry(kit)
 else{controlRoom(kit);entrance(kit)}
 const parts=k.finish()
 const ranges=[parts.filter(q=>q.y<22),parts.filter(q=>q.y>=22)]
 return {name,story,parts,ranges}
}
function quays({p,t,band,kind}){
 // The three walks align without a part crossing any plot boundary.
 t(stone,0,14,1,16,2)
 band([blue,blue,light,light,white,white,gold,gold,gold,gold,white,white,light,light,blue,blue],0,13,1,1,'Tile')
 t(slate,0,12,1,16)
 const dock=kind===station
 p(dock?blue:slate,0,0,1,16,8)
 p(dock?blue:slate,0,8,1,16,4)
 for(const x of [0,12]){
  p(stone,x,0,2,4,8)
  if(!dock)p(stone,x,8,2,4,4)
  else{
   p(stone,x,8,2,4)
   p(stone,x?14:0,9,2,2,3)
   t(light,x?12:2,9,2,2,2)
   t(blue,x?12:2,11,2,2)
  }
 }
 if(!dock){
  p(stone,4,0,2,8,6)
  p(slate,4,6,2,8,3)
  for(const x of [4,10])p(slate,x,9,2,2,3)
  t(stone,6,9,2,4,2);t(white,6,11,2,4)
 }else{
  p(blue,4,0,2,2,6);p(blue,10,0,2,2,6)
  for(const [z,shade] of [light,blue,light,blue,light,light].entries()){
   t(shade,6,z,2,2)
   t(z===1?white:z===4?light:blue,8,z,2,2)
  }
  t(blue,4,6,2,8);t(light,4,7,2,4);t(blue,8,7,2,4)
  p(blue,4,8,2,8,4)
 }
}

// The launch hall and observatory have a clear doorway. A wider
// through arch at the station admits a little water taxi under the train.
function supports({p,b,t,band,kind}){
 const dock=kind===station
 const watch=kind===observatory
 for(const s of [-1,1]){
  const side=w=>s<0?0:16-w
  const x=side(2),f=side(dock?4:6),bt=side(4)
  b(slate,x,1,3,2,6)
  if(!dock&&!x){p(white,0,1,6,2,4);p(white,0,5,6,4,2)}
  else p(white,x,1,6,2,6)
  b(ink,x,1,7,2,2);b(ink,x,5,7,2,2)
  b(light,x,3,7,2,2)
  p(gold,x,1,10,2,2);p(ink,x,3,10,2,6)
  b(white,x,1,11,2,2)
  b(indigo,x,5,11,2,2)
  p(white,side(3),1,14,3,2)
  p(white,x,4,14,2,3);b(white,x,3,15,2,4)
  p(blue,bt,1,15,4,2)
  p(ink,side(5),1,16,5,2)
  p(ink,side(6),1,17,6,2)
  if(dock){
   b(slate,f,7,3,4,2)
   p(ink,s<0?2:12,7,6,2,2)
   b(white,f,7,7,4,2)
   p(blue,s<0?2:12,7,10,2,2)
   b(ink,f,7,11,4,2)
   p(gold,f,7,14,4,2)
   p(blue,side(5),7,15,5,2)
   p(blue,side(6),7,16,6,2)
   p(ink,side(6),7,17,6,2)
  }else{
   b(indigo,f,7,3,4,2);b(indigo,f+4,7,3,2,2)
   p(gold,s<0?2:10,7,6,4,2)
   const frame=watch?[white,white,light,light,white,white]:[indigo,indigo,ink,ink,indigo,indigo]
   band(frame,f,7,7,2,'Brick')
   p(watch?ink:blue,s<0?2:10,7,10,4,2)
   band(watch?[blue,blue,light,light,blue,blue]:[white,white,light,light,white,white],f,7,11,2,'Brick')
   p(blue,f,7,14,6,2)
   b(white,f,7,15,6,2)
  }
  // Tie each projecting rail pier back into the adjacent front wall.
  b(slate,x,9,3,2,3)
  p(ink,x,7,6,2,4);p(ink,x,11,6,2)
  b(white,x,9,7,2,3)
  p(gold,x,9,10,2,3)
  b(white,x,9,11,2,3)
  p(white,side(3),10,14,3,2)
  p(ink,bt,10,15,4,2)
  p(indigo,side(5),10,16,5,2)
  for(const v of [0,3])p(indigo,side(6)+v,10,17,3,2)
 }
 for(const z of [1,7,10]){
  if(z===7){for(const x of [2,12])p(ink,x,z,18,2,2)}
  else for(const x of [0,12])p(ink,x,z,18,4,2)
  p(ink,4,z,18,8,2)
 }
 for(const z of [1,7]){
  p(white,0,z,19,16,2)
  p(ink,0,z,20,16,2)
  for(const x of [0,14])p(blue,x,z,21,2)
  p(blue,6,z,21,4)
  for(const x of [2,10])t(ink,x,z,21,4)
  t(ink,0,z+1,21,16)
 }
 for(const x of [0,14]){
  p(ink,x,3,18,2,6)
  p(blue,x,3,19,2,4)
  p(ink,x,3,20,2,4)
  t(ink,x,3,21,2,4)
 }
}
function rail({p,t,band,kind}){
 for(const x of [0,4,8,12])p(indigo,x,10,19,4,2)
 band([light,light,light,light,light,light,gold,gold,gold,gold,light,light,light,light,light,light],0,10,20,2)
 if(kind===station){
  t(ink,0,10,21,4,2);p(ink,4,10,21,8,2);t(ink,12,10,21,4,2)
 }else t(ink,0,10,21,16,2)
}

function terrace({p,kind}){
 for(const z of [1,7]){
  for(const x of [0,6,8,14])p(blue,x,z,22,2,2)
  p(white,0,z,23,16,2)
 }
 for(let x=0;x<16;x+=2)p(ink,x,1,24,2,8)
 if(kind!==station)p(blue,0,1,25,16,8)
 else{
  p(ink,4,10,22,8,2)
  for(let x=4;x<12;x+=2){
   p(slate,x,9,23,2,3)
   p(white,x,9,24,2,3)
   p(blue,x,7,25,2,4)
  }
  p(ink,4,11,25,8)
  p(blue,0,1,25,16,6)
  for(const x of [0,12])p(blue,x,7,25,4,2)
 }
}
function ferry({b,p,t,band}){
 // Moored launch with a stepped bow and a suitcase on the stern.
 p(ink,5,9,3,6,2);p(blue,4,9,4,8,2)
 p(white,3,9,5,10,2)
 for(let x=3;x<13;x+=2)p(white,x,9,6,2,3)
 p(blue,3,9,7,10,3)
 for(const x of [3,7])t(white,x,11,8,4)
 p(white,11,9,8,3,2);p(white,11,11,8,3)
 p(white,11,9,9,3,3)
 t(white,12,9,10,2,3)
 b(gold,3,9,8,2,2);t(ink,3,9,11,2,2)
 band([ink,ink,blue,light,light,blue],5,9,8,2,'Brick')
 p(white,5,9,11,5,2)
 p(white,5,9,12,4,2)
 t(ink,5,9,13,4,2)
 // Lantern and luggage waiting on opposite banks of the canal.
 for(const x of [2,10]){
  p(slate,x,0,3,4,4);p(white,x,0,4,4,4)
  for(const z of [0,3])t(ink,x,z,5,4)
 }
 p(ink,4,1,5,2,2);p(blue,4,1,6,2,2)
 b(gold,4,1,7,2,2);p(ink,4,1,10,2,2);t(white,4,1,11,2,2)
 b(gold,10,1,5,4,2);p(gold,10,1,8,4,2)
 t(ink,11,1,9,2,2)
}

function entrance({b,p,t,band,kind}){
 for(const x of [2,10]){
  p(ink,x,9,3,4,3)
  p(white,x,9,4,4,3)
 }
 if(kind===observatory){
  // A low book stall and reading light, with a brass bearing dial opposite.
  b(indigo,2,10,5,4,2)
  p(ink,2,10,8,4,2)
  p(white,2,10,9,2,2);t(light,2,10,10,2,2)
  b(gold,4,10,9,2,2);t(ink,4,10,12,2,2)
  b(ink,11,10,5,2,2)
  p(indigo,10,10,8,4,2)
  p(white,10,10,9,4,2)
  p(gold,11,10,10,2,2);t(gold,11,10,11,2,2)
 }else{
  // Loading lockers with steel straps and a paired fuel station.
  band([indigo,gold,indigo,indigo],2,10,5,2,'Brick')
  p(ink,2,10,8,4,2);b(gold,4,10,9,2,2)
  t(white,4,10,12,2,2)
  t(light,2,10,9,2,2)
  b(indigo,10,10,5,4,2)
  p(ink,10,10,8,4,2)
  band([gold,blue,light],10,10,9,2,'Brick')
  p(ink,10,10,12,4,2);t(white,10,10,13,4,2)
 }
}

function controlRoom({b,p,t,band,kind}){
 const watch=kind===observatory
 // The central three studs remain open between the two working bays.
 b(ink,2,4,3,5,3)
 p(slate,2,3,6,5,2);p(slate,4,5,6,3,2)
 t(light,2,3,7,2)
 t(ink,4,3,7,3)
 b(blue,3,0,3,3,2);t(gold,3,0,6,2,2);t(blue,5,0,6,1,2)
 if(watch){
  // The observer has plotted the same beacon that crowns the portal.
  const map=[
   'bbgbb','bbgbb','bgggb','ggwgg','bgggb','bbgbb','bbgbb'
  ]
  for(const [j,row] of map.entries())band([...row].map(c=>({b:indigo,g:gold,w:white})[c]),2,4,7+j,2)
  t(ink,2,4,14,5,2)
  // Bench-mounted model of the ringed planet, and a stack of journals.
  p(ink,10,3,3,4,4);p(white,10,3,4,4,4)
  p(blue,10,3,5,4,4);b(ink,11,4,6,2,2)
  p(blue,11,4,9,2,2);p(gold,10,4,10,4,2)
  p(blue,11,4,11,2,2);t(blue,11,4,12,2,2)
  for(const [j,c] of [indigo,white,blue].entries())p(c,11,0,3+j,3,2)
  t(ink,11,0,6,3,2)
 }else{
  // Three illuminated switches and the operator's deep-blue flight chair.
  p(white,2,4,7,5,2)
  p(ink,2,4,8,5,2)
  band([gold,ink,light,ink,white],2,4,9,2,'Brick')
  p(ink,2,4,12,5,2);t(slate,2,4,13,5,2)
  // A miniature pressure suit. The two feet, belt, visor and oxygen
  // cylinder are fixed furnishings on the same bill as the vehicle.
  p(ink,10,3,3,4,4)
  for(const x of [10,13]){
   p(white,x,3,4,1,2);p(white,x,3,5,1,2)
  }
  p(indigo,10,3,6,4,2)
  band([white,blue,blue,white],10,3,7,2)
  p(white,10,3,8,4,2)
  p(white,10,3,9,4,2)
  band([white,ink,light,white],10,3,10,2,'Brick')
  t(white,10,3,13,4,2)
  b(slate,11,5,4,2,2);b(gold,11,5,7,2,2)
  t(ink,11,5,10,2,2)
  p(blue,10,0,3,4,2)
  t(light,11,0,4,2,2)
 }
}

function telescope(k){
 const {p,t,b,band}=k
 // Round drum, with a dark band of observation windows on both faces.
 p(ink,0,1,26,12,8)
 for(let x=0;x<12;x+=2){
  const near=x===0||x===10
  p(white,x,near?1:0,27,2,near?8:4)
  if(!near)p(white,x,4,27,2,6)
 }
 p(blue,0,1,28,12,8)
 for(const z of [0,9])p(white,2,z,28,8)
 for(const z of [0,8]){
  p(ink,2,z,29,8,2)
  band([white,blue,light,light,light,light,blue,white],2,z,30,2,'Brick')
  p(ink,2,z,33,8,2)
  p(gold,2,z,34,4,2);p(gold,6,z,34,4,2)
 }
 for(const x of [0,10]){
  p(ink,x,1,29,2,8)
  for(const z of [1,7])b(indigo,x,z,30,2,2)
  b(light,x,3,30,2,4)
  p(ink,x,1,33,2,8)
  for(const z of [1,5])p(gold,x,z,34,2,4)
 }
 // A pair of cross-braces carry the hemisphere over the light well.
 for(let x=2;x<10;x+=2){
  p(white,x,0,35,2,3)
  p(white,x,7,35,2,3)
 }
 for(const x of [0,10])p(white,x,1,35,2,8)
 for(let x=0;x<12;x+=2)p(white,x,1,36,2,8)
 for(let x=4;x<8;x+=2){
  p(blue,x,0,37,2,6);p(blue,x,6,37,2,4)
 }
 for(const x of [0,8])p(blue,x,1,37,4,8)
 // The dark meridian on the dome follows the raised telescope.
 for(const z of [0,8])band([white,white,white,ink,ink,white,white,white],2,z,38,2,'Brick')
 b(white,0,2,38,12,6)
 p(white,0,2,41,12,6)
 for(const z of [0,8])band([white,white,white,ink,ink,white,white,white],2,z,41,2)
 b(white,1,2,42,10,6)
 for(const z of [0,8])band([white,white,ink,ink,white,white],3,z,42,2,'Brick')
 p(white,1,2,45,10,6)
 for(const z of [1,8])band([white,white,ink,ink,white,white],3,z,45)
 for(const y of [46,47])band([white,white,white,ink,ink,white,white,white],2,1,y,8)
 p(white,2,2,48,8,6)
 p(white,3,2,49,6,6)
 p(white,3,2,50,6,6)
 p(ink,3,2,51,6,6)
 p(ink,3,3,52,6,4)
 // One step right every one or two plates. Uniform brass courses use
 // full-width plates to lock the angled barrel together.
 function tube(c,x,y){
  for(const z of [3,5]){
   if(c===gold)p(c,x,z,y,6,2)
   else{p(c,x,z,y,3,2);p(c,x+3,z,y,3,2)}
  }
 }
 p(ink,4,3,53,6,4)
 tube(indigo,4,54)
 for(const [i,x] of [5,5,6,6,7,7,8,8].entries())tube(gold,x,55+i)
 p(ink,9,3,63,6,4);p(ink,9,3,64,6,4)
 for(let x=9;x<15;x++)p(ink,x,2,65,1,6)
 p(ink,10,2,66,6,6)
 for(const z of [2,6])p(gold,10,z,67,6,2)
 p(ink,10,4,67,6,2)
 b(ink,11,2,68,3,6)
 b(light,14,3,68,2,4)
 p(ink,11,2,71,5,6)
 p(ink,12,2,72,4,6)
 t(light,13,3,73,2,4)
 // Auxiliary radio dish on the gallery, separate from the optical instrument.
 p(ink,12,2,26,4,6);p(white,12,2,27,4,6)
 for(const z of [2,6])t(blue,12,z,28,4,2)
 p(slate,13,4,28,2,2)
 b(indigo,13,4,29,2,2);p(ink,13,4,32,2,2)
 p(white,12,4,33,4,2)
 p(white,12,3,34,4,4)
 for(const x of [12,15])t(white,x,3,35,1,4)
 for(const z of [3,6])t(white,13,z,35,2)
 p(gold,13,4,35,2,2);p(gold,13,4,36,2,2)
 t(gold,13,4,37,2,2)
}
function planet(k){
 const {p,t,b,band}=k
 // An orbital express is tied to the boarding platform behind it.
 p(ink,3,9,26,10,3)
 p(white,2,9,27,12,3)
 p(white,1,9,28,14,3)
 band([ink,light,light,white,blue,light,light,blue,light,light,blue,white],2,10,29,2,'Brick')
 b(white,2,9,29,12)
 p(blue,3,9,32,10,3);t(white,4,9,33,8,3)
 const y=26
 p(ink,5,3,y,6,4)
 p(blue,4,3,y+1,8,4)
 p(white,3,3,y+2,10,4)
 p(white,3,3,y+3,10,4)
 p(blue,2,3,y+4,12,4)
 p(blue,2,3,y+5,12,4)
 for(const s of [-1,1]){
  const side=(x,w=1)=>s<0?x:16-x-w
  function arc(x,w,h,c){
   for(const z of [3,5])p(c,side(x,w),z,y+h,w,2)
  }
  function ribs(x,h,block=false){
   const put=block?b:p
   put(white,side(x),3,y+h,1,4)
   put(indigo,side(x+1),3,y+h,1,4)
   put(gold,side(x+2),3,y+h,1,4)
  }
  arc(2,4,6,gold)
  arc(2,3,7,gold)
  arc(1,3,8,white);p(gold,side(4),3,y+8,1,4)
  ribs(1,9,true)
  arc(1,3,12,white)
  p(white,side(0,2),3,y+13,2,4);p(gold,side(2),3,y+13,1,4)
  ribs(0,14,true)
  arc(0,3,17,light)
  arc(0,3,18,indigo)
  for(let i=0;i<3;i++)p(light,side(i),2,y+19,1,6)
  for(const z of [1,5])p(blue,side(0,3),z,y+20,3,4)
  for(let i=0;i<3;i++)p(light,side(i),2,y+21,1,6)
  ribs(0,22,true)
  arc(0,3,25,white)
  p(white,side(0,2),3,y+26,2,4);p(gold,side(2,2),3,y+26,2,4)
  ribs(1,27)
  ribs(1,28,true)
  arc(1,4,31,white)
  arc(2,4,32,gold)
  arc(2,4,33,gold)
 }
 for(const x of [2,12])p(white,x,3,y+34,2,4)
 p(blue,4,3,y+34,8,4)
 p(blue,2,3,y+35,12,4)
 p(white,3,3,y+36,10,4)
 p(white,3,3,y+37,10,4)
 p(white,4,3,y+38,8,4)
 p(white,5,3,y+39,6,4)
 // The planet sits on a 2 × 2 spindle. The gold rim extends to the
 // portal sides, leaving the openings above and below it clear.
 b(ink,7,4,y+6,2,2)
 p(ink,7,4,y+9,2,2)
 p(ink,6,4,y+10,4,2)
 p(blue,6,3,y+11,4,4)
 p(blue,5,3,y+12,6,4)
 p(blue,5,3,y+13,6,4)
 for(const z of [2,5])p(blue,6,z,y+14,4,3)
 for(const x of [5,10])p(blue,x,3,y+14,1,4)
 for(const z of [2,7])p(light,6,z,y+15,4)
 p(blue,5,3,y+15,6,4)
 p(blue,5,2,y+16,6,6)
 for(const z of [1,7])p(gold,5,z,y+17,6,2)
 for(const z of [3,5])for(const x of [4,8])p(gold,x,z,y+17,4,2)
 for(const z of [1,7])for(const x of [4,8])p(gold,x,z,y+18,4,2)
 for(const z of [3,5]){
  p(gold,3,z,y+18,4,2);p(gold,7,z,y+18,2,2);p(gold,9,z,y+18,4,2)
 }
 p(white,5,2,y+19,6,6)
 for(const z of [3,5])band([indigo,blue,blue,blue,blue,indigo],5,z,y+20,2,'Brick')
 for(const z of [2,7])band([blue,blue,light,light],6,z,y+20,1,'Brick')
 p(blue,5,3,y+23,6,4)
 for(const z of [2,7])p(blue,6,z,y+23,4)
 for(const z of [2,4,6])p(indigo,6,z,y+24,4,2)
 p(blue,6,3,y+25,4,4)
 p(blue,6,3,y+26,4,4)
 t(light,7,4,y+27,2,2)
 // Four-point beacon crowning the arch.
 b(gold,7,4,y+40,2,2)
 p(gold,6,4,y+43,4,2);p(gold,5,4,y+44,6,2)
 p(gold,6,4,y+45,4,2);b(gold,7,4,y+46,2,2)
 t(gold,7,4,y+49,2,2)
}
function shuttle(k){
 const {p,b,t,band}=k
 // The launch exhaust is load-bearing. Two outer boosters have their own
 // supports until the transverse locking plate joins all three motors.
 p(ink,4,1,26,12,8)
 p(white,4,2,27,12,6)
 p(white,4,8,27,12)
 // Exhaust spreading into vapour at the edge of the launch pad.
 for(const x of [4,12]){
  p(light,x,7,28,4,2)
  p(white,x,7,29,4,2)
  p(white,x===4?4:13,7,30,3,2)
  p(white,x===4?4:14,7,31,2,2)
  t(white,x===4?4:14,7,32,2,2)
 }
 p(light,8,7,29,4,2)
 t(white,8,7,30,4,2)
 p(slate,7,2,28,6,4)
 p(slate,7,6,28,6);p(slate,8,7,28,4)
 p(ink,8,3,29,4,4)
 p(gold,9,4,30,2,2)
 b(gold,9,4,31,2,2)
 p(gold,8,4,34,4,2)
 for(const z of [3,5])p(gold,8,z,35,4,2)
 p(ink,8,3,36,4,4)
 b(slate,8,3,37,4,4)
 p(ink,7,3,40,6,4)
 for(const x of [5,13]){
  p(ink,x,3,28,2,4);p(slate,x,3,29,2,4)
  b(light,x,4,30,2,2);b(gold,x,4,33,2,2)
  p(ink,x,3,36,2,4);b(indigo,x,3,37,2,4)
  p(ink,x,3,40,2,4)
 }
 p(blue,5,3,41,10,4)
 p(white,7,2,42,6,6)
 for(const x of [5,13])p(white,x,3,42,2,4)
 b(white,7,2,43,6,6)
 p(ink,7,2,46,6,6)
 p(white,7,2,47,6,6)
 p(blue,5,3,48,10,4,true)
 for(const z of [2,7])p(blue,7,z,48,6)
 for(const x of [5,13]){
  const edge=x===5?4:15
  const left=Math.min(x,edge)
  b(indigo,x,3,43,2,4)
  for(const z of [3,5])p(indigo,left,z,46,3,2)
  for(const z of [3,5])p(blue,left,z,47,3,2)
  p(ink,edge,3,48,1,4)
  b(indigo,edge,4,49,1,2);t(white,edge,4,52,1,2)
  b(white,x,3,49,2,4)
  p(blue,x,3,52,2,4)
  b(indigo,x,4,53,2,2)
  t(white,x,4,56,2,2)
 }
 // A lightly chamfered capsule with matching portholes fore and aft.
 // A four-point star on the fuselage matches the observer's map.
 for(const y of [49,53]){
  b(white,7,3,y,6,3)
  b(white,8,2,y,4)
  p(white,7,2,y+3,6,4)
 }
 for(const y of [49,54])band([white,blue,blue,white],8,6,y,2,'Brick')
 for(const y of [52,53])band([blue,gold,gold,blue],8,6,y,2)
 for(const z of [2,7])p(ink,8,z,57,4)
 p(white,7,3,57,6,4)
 b(white,7,3,58,6,4)
 for(const z of [1,7]){
  p(ink,8,z,58,4,2)
  p(ink,7,z,59,6,2)
  band([ink,blue,light,light,blue,ink],7,z,60,2,'Brick')
  p(ink,7,z,63,6,2)
  p(ink,8,z,64,4,2)
  p(white,8,z,65,4,2)
 }
 p(white,7,3,61,6,4)
 b(white,7,3,62,6,4)
 p(white,7,3,65,6,4)
 p(white,7,2,66,6,6)
 b(white,7,3,67,6,4)
 for(const z of [2,7])b(white,8,z,67,4)
 p(white,7,2,70,6,6)
 p(blue,7,2,71,6,6)
 p(gold,8,2,72,4,2);p(gold,8,6,72,4,2);p(gold,7,4,72,6,2)
 p(white,8,2,73,4,6)
 b(white,8,3,74,4,4)
 p(blue,8,3,77,4,4)
 p(indigo,8,4,78,4,2)
 b(indigo,9,4,79,2,2)
 p(indigo,9,4,82,2,2)
 b(gold,9,4,83,2,2)
 t(gold,9,4,86,2,2)
 tower(k)
}
function tower({b,p,t}){
 p(ink,0,1,26,4,8);p(white,0,1,27,4,8)
 p(ink,0,2,28,4,6)
 for(let j=0;j<3;j++){
  const h=29+9*j
  for(const z of [2,6]){
   for(const x of [0,3]){
    b(ink,x,z,h,1,2)
    b(indigo,x,z,h+3,1,2)
   }
   p(ink,0,z,h+6,4,2)
  }
  p(ink,0,2,h+7,4,6)
  for(const z of [2,4,6])p(indigo,0,z,h+8,4,2)
 }
 p(white,0,2,56,4,6)
 for(const z of [2,6])p(ink,0,z,57,4,2)
 p(white,1,4,57,4,2)
 p(white,2,4,58,4,2)
 p(ink,0,2,58,4,2);p(ink,0,6,58,4,2)
 p(ink,3,4,59,4,2)
 t(gold,3,4,60,4,2)
 for(const z of [2,6])t(light,2,z,59,2,2)
 p(white,0,2,59,2,6)
 b(white,0,3,60,2,4)
 p(ink,0,3,63,2,4)
 b(light,0,4,64,2,2)
 t(gold,0,4,67,2,2)
}
function build(){
 return [
  buildPlot(observatory,'拾星天文台','白色圆顶的缝隙间，一架黄铜望远镜指向星环。值班员摊开了记录昨夜信号的星图。',telescope),
  buildPlot(station,'星环渡站','水面的倒影里多了一颗星。末班列车在环下等着，摆渡艇送来一位带着金色行李的旅客。',planet),
  buildPlot(port,'逐光发射港','升空前的最后一次点名。指挥台上的三盏灯一起亮起，白色飞船的尾焰照亮了轨道。',shuttle)
 ]
}
root.StreetStarlight={build}
})(window)
