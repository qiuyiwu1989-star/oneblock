// Each model uses the same indexed parts and integer plate coordinates as the editor.
(function () {
  'use strict'
  const {types, ids, check} = window.B
  const white=15, vanilla=19, caramel=191, amber=25, coral=4, wine=320, wood=70, terra=484
  const teal=322, sky=212, blue=1, mint=378, lime=27, leaf=2, pine=288
  const stone=71, slate=72, charcoal=0, yellow=14
  const blank=()=>[{id:'91405',color:mint,x:0,y:0,z:0,r:0}]
  const shapes=Object.keys(window.LIB.cross).map(id=>types[id])
  const list=[]

  function build(id,name,story,base,design) {
    const parts=blank()
    parts[0].color=base
    // Match the requested rectangles to physical part + colour pairs.
    function make(family) {
      function place(c,x,z,y,w=1,d=1) {
        const shape=shapes.find(t=>t.family===family && t.w===Math.min(w,d) &&
          t.l===Math.max(w,d) && ids(t.id,c).length)
        if(shape){
          parts.push({id:shape.id,color:c,x,z,y,r:+(w<d)})
        }else if(w>=d && w>1){
          const n=w>8?8:Math.ceil(w/2)
          place(c,x,z,y,n,d);place(c,x+n,z,y,w-n,d)
        }else if(d>1){
          const n=d>8?8:Math.ceil(d/2)
          place(c,x,z,y,w,n);place(c,x,z+n,y,w,d-n)
        }else throw Error('不可用的零件配色 '+family+'/'+c)
      }
      return place
    }
    const b=make('Brick'),p=make('Plate'),t=make('Tile')
    // Side and rear elevations. Shift the corner joint every other brick course.
    function shell(x,z,y,w,wall,trim,glass,i) {
      const right=x+w-1
      if(i===1||i===2){
        b(wall,x,z,y,2); b(glass,x+2,z,y,2)
        if(w>8)b(wall,x+4,z,y,w-8)
        b(glass,right-3,z,y,2); b(wall,right-1,z,y,2)
        for(const u of [x,right]){
          b(wall,u,z+1,y,1,2);b(glass,u,z+3,y,1,2);b(wall,u,z+5,y,1,2)
        }
      }else{
        b(i===4?trim:wall,x+1,z,y,w-2)
        for(const u of [x,right]) b(i===4?trim:wall,u,z,y,1,7)
      }
    }
    function pavement(c=stone,band=white) {
      for(let x=0;x<16;x+=4)t(c,x,14,1,4,2)
      for(let x=0;x<16;x+=8)t(band,x,13,1,8)
    }
    function flowers(x,z,y,n,box,blooms) {
      p(box,x,z,y,n)
      p(leaf,x,z,y+1,n)
      for(let i=0;i<n;i++) t(blooms[i%blooms.length],x+i,z,y+2)
    }
    // A side-by-side pair of 2 x 6 beams above the shop windows.
    function shopfront(wall,trim,frame,glass,stripes,door,display=false) {
      for(let i=0;i<5;i++) {
        const h=1+i*3
        shell(2,2,h,12,wall,trim,glass,i)
        if(i===4){
          b(trim,2,9,h,6,2);b(trim,8,9,h,6,2)
        }else{
          b(wall,2,9,h);b(wall,13,9,h)
          b(i===0?frame:glass,3,9,h,3);b(i===0?frame:glass,10,9,h,3)
          b(frame,6,9,h); b(frame,9,9,h)
          b(i<2?door:i===2?sky:frame,7,9,h,2)
          for(const u of (i===3?[6,9]:[2,6,9,13]))b(i===0?trim:frame,u,10,h)
          if(i===0)for(const u of [3,10])b(trim,u,10,h,3)
          if(display&&i===1){
            for(const [u,c] of [[3,coral],[4,caramel],[5,teal],[10,blue],[11,leaf],[12,amber]])b(c,u,10,h)
          }else if(i===1||i===2)for(const u of [4,11])b(trim,u,10,h)
          if(i===3)for(const u of [2,10])b(frame,u,10,h,4)
        }
      }
      for(const y of [16,17]){
        p(trim,2,2,y,12); p(trim,2,3,y,1,6);p(trim,13,3,y,1,6)
      }
      for(let i=0;i<6;i++){
        const c=stripes[i%stripes.length],x=2+i*2
        p(c,x,9,16,2,4);p(c,x,9,17,2,3)
        t(c,x,12,17,2)
      }
      for(const x of [3,10])flowers(x,11,1,3,wood,[amber,white,coral])
      t(stone,7,10,1,2,3)
      for(const x of [2,10])t(wall,x,12,1,4)
    }
    function upper(y,wall,trim,frame,glass,box,bloom) {
      for(let i=0;i<4;i++){
        let h=y+3*i
        shell(2,2,h,12,wall,trim,glass,i)
        if(i===3){
          for(let u of [2,13])b(wall,u,9,h,1,2)
          for(let u of [3,9])b(frame,u,9,h,4,2)
          b(wall,7,9,h,2,2)
          continue
        }
        for(let x of [2,7,12]){
          if(i)b(wall,x,9,h,2,2)
          else {b(wall,x,9,h,2);b(trim,x,10,h,2)}
        }
        for(let x of [4,9]){
          b(i===0?frame:glass,x,9,h,3)
          if(i===0)b(trim,x,10,h,3)
          else b(frame,x+1,10,h)
        }
      }
      for(let x of [4,9])flowers(x,11,y,3,box,bloom)
    }
    function ceiling(y,trim,roof){
      for(let u of [2,8]){
        b(trim,u,2,y,6,2);b(trim,u,8,y,6,2)
      }
      for(let u of [2,13])b(trim,u,4,y,1,4)
      for(let u=2;u<=12;u+=2)p(roof,u,2,y+3,2,8)
      // Shallow eaves, supported along their entire inner edge.
      for(let u of [2,8]){
        p(roof,u,1,y+4,6,2);p(roof,u,9,y+4,6,2)
      }
      for(let u of [1,13])p(roof,u,3,y+4,2,6)
    }
    function rail(y,body,top) {
      for(let x of [2,8]){
        b(body,x,2,y,6);b(body,x,9,y,6)
        t(top,x,2,y+3,6);t(top,x,9,y+3,6)
      }
      for(let x of [2,13]){
        b(body,x,3,y,1,6);t(top,x,3,y+3,1,6)
      }
    }
    function pot(x,z,y,colour){
      b(terra,x,z,y,2,2);p(pine,x,z,y+3,2,2)
      t(colour,x,z,y+4); t(white,x+1,z+1,y+4)
    }
    design({b,p,t,shell,pavement,flowers,shopfront,upper,ceiling,rail,pot})
    parts.sort((a,b)=>a.y-b.y)
    try{check(parts)}catch(e){
      let n=1
      while(n<parts.length){try{check(parts.slice(0,n+1));n++}catch{break}}
      throw Error(id+' #'+n+' '+JSON.stringify(parts[n])+' '+e.message)
    }
    list.push({id,name,story,parts})
  }

  build('cafe','晨光咖啡','第一杯咖啡出炉时，屋顶的小白杯也冒起了热气。',vanilla,
    ({b,p,t,shopfront,pavement,upper,ceiling,rail,pot})=>{
      pavement(stone,terra)
      shopfront(vanilla,white,teal,blue,[coral,white],wood)
      upper(18,vanilla,white,teal,blue,terra,[coral,white,amber])
      ceiling(30,vanilla,teal);rail(35,mint,white)
      pot(3,6,34,coral);pot(11,6,34,yellow)
      // A porcelain cup, a saucer, coffee and a square loop handle.
      p(white,5,4,34,6,4)
      b(white,6,4,35,4,2);b(white,6,6,35,4,2)
      b(white,5,4,38,6,2)
      b(white,5,6,38,2,2);b(coral,7,6,38,2,2);b(white,9,6,38,2,2)
      p(white,9,5,41,4,2)
      p(white,5,5,41,4,2);p(white,5,4,41,6)
      p(white,5,7,41);p(coral,6,7,41,4);p(white,10,7,41)
      b(white,5,4,42,6,2)
      for(const x of [5,6,9,10])b(x===6||x===9?coral:white,x,6,42,1,2)
      p(coral,7,6,42,2,2);p(white,7,6,43,2,2);p(white,7,6,44,2,2)
      b(white,12,5,42,1,2)
      p(white,10,5,45,3,2)
      p(white,5,4,45,5,4);p(white,10,4,45);p(white,10,7,45)
      for(let u of [4,7])t(white,5,u,46,6)
      for(let u of [5,10])t(white,u,5,46,1,2)
      p(wood,6,5,46,4,2)
      b(white,6,5,47);b(white,8,5,47)
      p(white,6,5,50,2);p(white,8,5,50,2)
      b(white,7,5,51);t(white,9,5,51)
    })

  build('florist','晴天花房','屋顶的大向日葵为迷路的蜜蜂指路。',mint,
    ({b,p,t,shopfront,pavement,flowers,shell,ceiling,pot})=>{
      pavement(vanilla,pine)
      shopfront(mint,white,pine,teal,[yellow,white],terra)
      for(const i of [0,1]){
        const y=18+i*3
        shell(2,2,y,12,mint,pine,sky,i)
        for(let x=2;x<=11;x+=3){
          b(white,x,9,y)
          b(teal,x+1,9,y,2)
        }
        for(let x=2;x<=13;x++)if((x-2)%3===0||x===13)b(white,x,10,y)
      }
      for(let x of [2,6,10])flowers(x,11,18,4,pine,[coral,amber,white,coral])
      ceiling(24,mint,pine)
      for(let x=3;x<=11;x+=2)p(mint,x,3,28,2,6)
      // Skylights alternate with white glazing bars on a stepped greenhouse roof.
      for(const [y,start,n,depth] of [[29,3,10,6],[32,4,8,4]]){
        for(let x=start;x<start+n;x++)b(x===start||x===start+n-1||x===7?white:teal,x,start,y,1,depth)
      }
      b(leaf,6,5,35,4,2)
      b(lime,4,5,38,4,2);b(leaf,8,5,38,4,2)
      b(leaf,6,5,41,4,2)
      for(const u of [4,10])t(lime,u,5,41,2,2)
      // Rounded petal silhouette with a two-course seed head.
      p(yellow,6,5,44,4,2);b(yellow,5,5,45,6,2)
      for(const y of [48,51]){
        for(const x of [4,10])b(yellow,x,5,y,2,2)
        b(terra,6,5,y,4,2)
      }
      b(yellow,5,5,54,6,2);b(yellow,6,5,57,4,2)
      pot(0,10,1,coral);pot(14,10,1,yellow)
      for(let u of [2,8])t(white,u,9,29,6)
    })

  build('books','晚风书局','书脊排成彩色天际线，楼上的窗边总留着一盏灯。',stone,
    ({b,p,t,shopfront,pavement,upper,ceiling,pot})=>{
      pavement(vanilla,wood)
      shopfront(terra,vanilla,pine,sky,[wine,coral,wine],wood,true)
      upper(18,terra,white,vanilla,teal,wood,[lime,white,lime])
      ceiling(30,wine,wood)
      for(let z of [3,5,7]){
        p(wood,3,z,34,4,2);p(wood,7,z,34,6,2)
      }
      // Large coloured bindings run from the spine round both covers.
      const books=[[3,3,coral],[5,5,teal],[7,4,caramel],[9,6,pine],[11,4,wine]]
      for(const [x,n,cover] of books){
        for(let i=0;i<n;i++){
          const y=35+i*3
          if(i!==n-2&&i!==0)b(cover,x,3,y,2,6)
          else {b(cover,x,4,y,2,4);b(i?vanilla:caramel,x,8,y,2)}
        }
        const h=35+n*3
        p(cover,x,4,h,2,4)
        t(vanilla,x,4,h+1,2,3)
        t(cover,x,7,h+1,2)
        t(cover,x,8,h,2)
      }
      for(let x of [2,8]){
        b(wine,x,9,35,6);t(vanilla,x,9,38,6)
        t(vanilla,x,2,35,6)
      }
      for(let x of [2,13])t(wine,x,3,35,1,6)
      for(let x of [0,14])pot(x,9,1,amber)
    })

  build('clock','海风钟楼','每天整点，钟楼上方的金色风标就替小街报时。',stone,
    ({b,p,t,shell,flowers,pavement,pot})=>{
      pavement(vanilla,slate)
      for(let i=0;i<10;i++){
        const y=1+3*i,trim=i===0||i===4||i===9
        shell(4,3,y,8,trim?white:caramel,white,blue,i%5)
        for(const u of [4,10]){
          b(trim?white:vanilla,u,10,y,2,2)
        }
        if(i===3||i===4||i===9){
          b(i===3?vanilla:white,6,10,y,4,2)
        }else{
          b(i<3?wood:blue,6,10,y,4)
          if(i<3){
            b(vanilla,6,11,y);b(vanilla,9,11,y)
          }else{
            b(i===5?white:teal,6,11,y);b(i===5?white:teal,9,11,y)
          }
        }
      }
      t(white,6,12,1,4)
      for(let x of [1,12]){
        for(let i=0;i<4;i++){
          const y=1+i*3
          b(i===0?slate:vanilla,x,5,y,3,4)
          b(i===1||i===2?teal:white,x,9,y,3)
        }
        p(blue,x,5,13,3,6)
        b(teal,x,6,14,3,3);t(blue,x,7,17,3)
        flowers(x,10,1,3,wood,[leaf,coral,leaf])
      }
      // A recessed clock dial. The minute hand points up and the hour hand to the right.
      for(let i=0;i<5;i++){
        let y=31+i*3
        shell(4,3,y,8,vanilla,white,teal,i)
        b(terra,4,10,y,8)
        for(const x of [4,11])b(wood,x,11,y)
        if(i===0||i===4){
          b(wood,5,11,y);b(white,6,11,y,4);b(wood,10,11,y)
        }else if(i===1)b(white,5,11,y,6)
        else{
          b(white,5,11,y,2)
          b(charcoal,7,11,y,i===2?3:1)
          b(white,i===2?10:8,11,y,i===2?1:3)
        }
      }
      // Tie the four sides together before the tiered spire.
      for(let x of [4,8]){
        b(blue,x,3,46,4,2);b(blue,x,10,46,4,2)
      }
      for(let x of [4,10])b(blue,x,5,46,2,5)
      for(let z of [3,5,7,9])p(blue,4,z,49,8,2)
      p(blue,4,11,49,8)
      for(let z of [3,7])p(blue,4,z,50,8,4)
      for(let x of [3,11])p(blue,x,3,51,2,8)
      for(let z of [2,10])p(blue,5,z,51,6,2)
      p(blue,5,4,51,6,6)
      for(let x of [5,7,9])b(teal,x,4,52,2,6)
      for(let x of [6,8])b(blue,x,5,55,2,4)
      b(caramel,7,6,58,2,2);t(yellow,7,6,61,2,2)
      for(let x of [2,12])pot(x,11,1,coral)
    })

  build('villa','灯塔旅舍','屋顶晒着海风，红白相间的灯塔守着最后一班渡船。',sky,
    ({b,p,t,shell,pavement,pot,flowers})=>{
      pavement(vanilla,white)
      // The west wing of this guesthouse is a square harbour beacon.
      for(let i=0;i<12;i++){
        const y=1+3*i,c=Math.floor(i/2)%2?coral:white
        if(i%2){
          for(const x of [1,6])b(c,x,3,y,1,6)
          b(c,2,3,y,4);b(c,2,8,y,4)
        }else{
          for(const x of [1,6])b(c,x,4,y,1,4)
          b(c,1,3,y,6)
          if(i===0||i===4||i===8){
            b(c,1,8,y,2);b(blue,3,8,y,2);b(c,5,8,y,2)
          }else b(c,1,8,y,6)
        }
      }
      for(let z of [3,7])b(slate,1,z,37,6,2)
      for(let x of [1,5])b(slate,x,5,37,2,2)
      p(slate,1,3,40,6,6)
      for(let x of [0,6])p(white,x,3,41,2,6)
      for(let z of [2,8])p(white,2,z,41,4,2)
      p(white,2,4,41,4,4)
      for(let y of [42,45]){
        for(let x of [2,5]){
          b(charcoal,x,4,y);b(caramel,x,5,y,1,2);b(charcoal,x,7,y)
        }
        b(yellow,3,4,y,2,4)
      }
      p(coral,1,4,48,6,4)
      b(coral,2,4,49,4,2);b(coral,2,6,49,4,2)
      b(wine,3,5,52,2,2);t(caramel,3,5,55,2,2)
      // East wing, two vaulted bays opening onto a planted balcony.
      for(let floor of [0,1]){
        for(let i=0;i<4;i++){
          const y=1+floor*14+3*i
          shell(7,3,y,8,white,blue,teal,i)
          if(i===3){
            b(white,7,10,y,8)
          }else{
            for(let x of [7,10,13]){
              b(white,x,10,y,x===13?2:1)
              b(i?white:blue,x,11,y)
            }
            for(let x of [8,11])b(!floor&&x===8?wood:teal,x,10,y,2)
          }
        }
      }
      for(let h of [13,14]){
        p(blue,7,3,h,8);p(blue,7,4,h,1,6);p(blue,14,4,h,1,6)
        for(let x of [7,9,11,13])p(blue,x,10,h,2,2)
      }
      for(let x of [8,11])flowers(x,11,15,2,vanilla,[coral,yellow])
      for(let z of [3,9])b(white,7,z,27,8,2)
      for(let x of [7,14])b(white,x,5,27,1,4)
      for(let x of [7,9,11,13])p(blue,x,3,30,2,8)
      for(let z of [2,10])p(blue,7,z,31,8,2)
      p(blue,7,4,31,8,6)
      for(let n=0;n<3;n++){
        const y=32+n*3,x=8+n
        for(let u=x;u<=13-n;u+=2)b(n===1?teal:blue,u,3,y,2,8)
      }
      t(blue,10,3,41,2,4);t(blue,10,7,41,2,4)
      t(white,8,11,1,2,2)
      pot(1,10,1,coral);pot(5,10,1,yellow)
      for(let x of [0,3])t(white,x,9,1,3)
    })
  window.Shops={list,blank}
})()

// An optional street errand. The carried pot and the six additions to the physical order share a layout.
window.Shops.flower=(x,z,c)=>[
 ['3003',484,0,1,0],['3022',2,0,4,0],['3024',27,0,5,0],['3024',27,1,5,1],
 ['3024',c,0,6,0],['3024',c,1,6,1]
].map(([id,color,dx,y,dz])=>({id,color,x:x+dx,y,z:z+dz,r:0}))
