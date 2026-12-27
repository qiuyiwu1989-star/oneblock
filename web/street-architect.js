// Deterministic, stud-aligned street buildings. Coordinates in studs and plates.
// Each course is emitted directly from the local physical parts catalogue.
;(function () {
  'use strict'
  const {B,LIB}=window
  const white=15,sand=19,timber=70,gold=191,sky=212,lagoon=322,moss=378,pine=288
  const rose=B.swatches.includes(29)?29:white, violet=B.swatches.includes(85)?85:1
  // wall, stringcourse, roof, glazing, paving, ground, secondary roof
  const palettes=[
    [white,lagoon,1,sky,71,sand,lagoon],
    [rose,white,320,lagoon,sand,moss,4],
    [moss,sand,pine,lagoon,28,moss,2],
    [sand,484,25,lagoon,19,484,gold],
    [white,212,72,1,71,white,white],
    [violet,sand,0,191,72,71,violet]
  ]
  const accents=[1,4,2,gold,white,320]
  const table=new Map()
  function key(f,c,w,d){return [f,c,Math.min(w,d),Math.max(w,d)].join('/')}
  for(const id of Object.keys(LIB.cross)){
    const {family,w,l}=B.types[id]
    for(const c of B.swatches)if(B.ids(id,c).length)table.set(key(family,c,w,l),id)
  }
  function build({seed=0,style=0,form=0,levels=1,roof=0,accent=0}={}){
    if(![seed,style,form,levels-1,roof,accent].every((n,i)=>
      Number.isInteger(n)&&n>=0&&n<=[0xffffffff,5,4,2,2,5][i]))throw RangeError('建筑参数超出范围')
    const [wall,trim,slate,glass,stone,ground,ridge]=palettes[style]
    const pop=accents[accent],light=pop===white?sand:white
    // Distinct bits control the handedness, glazing, planters and roof details.
    let bits=Math.imul(seed^0x623e7c15,0x7feb352d)>>>0
    bits=(bits^(bits>>>16))>>>0
    const flip=bits&1, parts=[{id:'91405',color:ground,x:0,y:0,z:0,r:0}]
    const place=f=>function put(c,x,z,y,w=1,d=1){
      const id=table.get(key(f,c,w,d))
      if(id){
        parts.push({id,color:c,x:flip?16-x-w:x,y,z,r:+(d>w)})
      }else if(w>=d&&w>1){
        const n=w>8?6:Math.ceil(w/2)
        put(c,x,z,y,n,d);put(c,x+n,z,y,w-n,d)
      }else if(d>1){
        const n=d>8?6:Math.ceil(d/2)
        put(c,x,z,y,w,n);put(c,x,z+n,y,w,d-n)
      }else throw Error('缺少对应颜色的零件 '+c+'/'+f)
    }
    const b=place('Brick'), p=place('Plate'), t=place('Tile')
    // The pavement is always three studs deep. Keep both 2x2 delivery bays bare.
    for(let x=0;x<16;x+=4)t(stone,x,14,1,4,2)
    for(let x=0;x<16;x+=8)t(trim,x,13,1,8)
    function bed(x,z,h,w,deep=false){
      const d=deep?2:1
      b(bits&16?timber:trim,x,z,h,w,d)
      p(pine,x,z,h+3,w,d)
      for(let i=0;i<w;i++)t((i+(bits>>5))%2?light:pop,x+i,z,h+4)
      if(deep)t(moss,x,z+1,h+4,w)
    }
    // A window plan lists filled apertures. Its complement is the masonry.
    function elevation(x,z,y,w,bays,row){
      let col=0
      for(const [left,n,door] of bays){
        if(left>col)b(row===0?trim:wall,x+col,z,y,left-col)
        const color=door?(row===2?sky:timber):row===0?trim:glass
        b(color,x+left,z,y,n)
        col=left+n
      }
      if(col<w)b(row===0?trim:wall,x+col,z,y,w-col)
    }
    function story(x,z,h,w,f,entry,kind){
      const front=z+7, shop=kind===0, green=kind===1, books=kind===2
      const bays=w===6?[[2,2,entry]]:
        w===8?(entry?[[1,2,1],[4,3]]:[[1,2],[5,2]]):
        !entry?(bits&2?[[1,2],[4,4],[9,2]]:[[1,4],[7,4]]):
        green?[[1,3],[5,2,1],[8,3]]:
        books?[[1,3],[5,2],[8,2,1]]:[[1,2,1],[4,3],[8,3]]
      for(let i=0;i<3;i++){
        const y=h+3*i
        const c=i===0?trim:wall
        // Return joints alternate between rear wall and side piers.
        const lap=i%2
        b(c,x+lap,z,y,w-2*lap)
        for(const u of [x,x+w-1]){
          if(i===1&&(green||bits&4)){
            b(wall,u,z,y,1,3);b(glass,u,z+3,y,1,2);b(wall,u,z+5,y,1,2)
          }else b(c,u,z+1-lap,y,1,6+lap)
        }
        elevation(x,front,y,w,bays,i)
      }
      // Double-depth ring beam. Its front and rear each overlap half the
      // spanning floor plate, so the unsupported middle never exceeds 50%.
      const y=h+9
      for(const u of [z,z+6])b(wall,x,u,y,w,2)
      for(const u of [x,x+w-1])b(wall,u,z+2,y,1,4)
      for(let u=0;u<w;u+=2)p(trim,x+u,z,h+12,2,8)
      const e=h+13
      p(trim,x,z,e,w,6)
      if(entry&&shop){
        // A two-step fabric awning, anchored through the front lintel.
        for(let i=0;i<w;i+=2){
          const c=i%4===0?pop:light
          p(c,x+i,front-1,e,2,4)
          p(c,x+i,front+2,e+1,2,2)
          t(c,x+i,front+3,e+2,2)
        }
      }else{
        for(let u=0;u<w;u+=2)p(trim,x+u,front-1,e,2,3)
        if(f===0&&green){
          for(const a of [1,8])bed(x+a,front+1,1,3,true)
        }
      }
      if(entry){
        const door=bays.find(a=>a[2])[0]
        t(white,x+door,front+1,1,2,12-front)
        if(books){
          // Recessed outdoor book stall, with two shelves of different heights.
          for(const a of [1,4]){
            b(timber,x+a,front+1,1,3)
            for(let j=0;j<3;j++){
              const u=x+a+j
              b([pop,slate,light,trim,484,lagoon][a-1+j],u,front+1,4)
              if((bits+a+j)%3!==0)b([trim,pop,timber][j],u,front+1,7)
            }
            p(sand,x+a,front+1,10,3)
          }
        }else if(shop){
          for(const u of [4,8])bed(x+u,front+1,1,3)
        }
        // Street-side door frame, intentionally kept clear of the threshold.
        for(const a of [door-1,door+2]){
          for(let i=0;i<3;i++)b(i===0?slate:trim,x+a,front+1,h+3*i)
        }
        p(trim,x+door-1,front+1,h+9,4)
        t(trim,x+door-1,front+1,h+10)
        t(pop,x+door,front+1,h+10,2)
        t(trim,x+door+2,front+1,h+10)
      }else if(w>=8){
        // Recessed upper windows with either planted or solid balcony rails.
        for(const [a,n] of bays){
          if(green||bits&8)bed(x+a,front+1,h,n)
          else{
            p(pop,x+a,front+1,h,n);t(light,x+a,front+1,h+1,n)
            if(n>=3&&kind!==4){
              // Two projecting reveals frame the central light.
              for(const u of [a-1,a+n]){
                for(const y of [h,h+3,h+6])b(trim,x+u,front+1,y)
                t(light,x+u,front+1,h+9)
              }
            }
          }
        }
      }
      return h+14
    }
    function crown(x,z,y,w,shape,kind){
      const mid=x+w/2-1
      const green=kind===1
      const edge=green?white:slate
      // Keep a solid ridge wide enough to anchor each shop's silhouette.
      let h=y
      if(shape===0){
        for(let i=0;i<w/2-1;i++,h+=3){
          const width=w-i*2
          for(let u=0;u<width;u+=2){
            const c=green?(u===0||u===width-2?white:glass):i===0?ridge:slate
            b(c,x+i+u,z,h,2,8)
          }
        }
        p(edge,mid,z,h,2,8)
        h++
      }else if(shape===1){
        for(let i=0;i<3;i++){
          const n=w-2*i,d=8-2*i
          for(let u=0;u<n;u+=2){
            const c=green&&u>0&&u<n-2?glass:i===1?ridge:edge
            b(c,x+i+u,z+i,h,2,d)
          }
          h+=3
        }
        p(trim,x+2,z+2,h,w-4,4);h++
      }else{
        // A low balustrade and paired corner flower boxes.
        for(const u of [z,z+7]){
          b(edge,x,u,h,w);t(trim,x,u,h+3,w)
        }
        for(const u of [x,x+w-1]){
          b(edge,u,z+1,h,1,6);t(trim,u,z+1,h+3,1,6)
        }
        if(w>=8)for(const u of [x+1,x+w-3])bed(u,z+1,h,2,true)
        for(const u of [z+2,z+4])b(ridge,mid,u,h,2,2)
        h+=3
      }
      const v=z+3
      if(kind===0){
        // Wrapped parcel and two loops of ribbon.
        p(pop,mid-1,v,h,4,2)
        for(const a of [-1,2])b(pop,mid+a,v,h+1,1,2)
        b(light,mid,v,h+1,2,2)
        p(light,mid-1,v,h+4,4,2)
        for(const a of [-2,1]){
          p(pop,mid+a,v,h+5,3,2)
          for(const u of [a,a+2])p(pop,mid+u,v,h+6,1,2)
          t(pop,mid+a,v,h+7,3,2)
        }
      }else if(green){
        // Stem, paired leaves, then a blossom in three overlapping courses.
        b(pine,mid,v,h,2,2)
        p(2,mid-1,v,h+3,4,2);p(2,mid,v,h+4,2,2)
        const petals=pop===gold?white:pop
        b(petals,mid,v,h+5,2,2)
        p(petals,mid-1,v,h+8,4,2)
        for(const a of [-1,2])b(petals,mid+a,v,h+9,1,2)
        b(gold,mid,v,h+9,2,2)
        p(petals,mid-1,v,h+12,4,2)
        t(petals,mid,v,h+13,2,2)
      }else if(kind===2){
        // Open book. Each leaf cantilevers by one stud from the layer below.
        p(pop,mid-1,v,h,4,2)
        for(const u of [mid-2,mid+1])p(pop,u,v,h+1,3,2)
        for(const u of [mid-3,mid+2]){
          p(pop,u,v,h+2,3,2)
          p(sand,u,v,h+3,3,2)
          p(white,u,v,h+4,3,2)
        }
        t(timber,mid,v,h+2,2,2)
        for(const a of [-3,4])b(pop,mid+a,v,h+5,1,2)
      }else if(kind===3){
        b(pop,mid,v,h,2,2)
        p(gold,mid,v,h+3,2,2)
        b(gold,mid,v,h+4,2);t(light,mid,v,h+7,2)
      }else if(kind===4){
        const back=z+(shape===0?1:2)
        b(484,mid,back,h,2,2);b(484,mid,back,h+3,2,2)
        t(trim,mid,back,h+6,2,2)
      }
    }
    function house(x,z,w,n,kind,shape,entrance=true){
      let h=1
      for(let f=0;f<n;f++)h=story(x,z,h,w,f,!f&&entrance,kind)
      if(kind===3){
        // The tower widens into a lantern gallery with four dark mullions.
        for(let u=x-1;u<=x+w;u+=2)p(slate,u,z,h,2,8)
        h++
        for(let i=0;i<3;i++){
          for(const a of [x,x+5]){
            b(slate,a,z+1,h,1,6)
          }
          for(const u of [z+1,z+5])b(i?14:gold,x+1,u,h,4,2)
          for(const u of [x,x+5])b(slate,u,z+7,h)
          h+=3
        }
        for(let u=x;u<x+w;u+=2)p(trim,u,z,h,2,8)
        h++
      }
      crown(x,z,h,w,shape,kind)
    }
    function tree(x,z,n){
      const leaves=style===1?rose:style===3?25:style===4?white:2
      for(let i=0;i<n;i++)b(timber,x+1,z+1,1+3*i,2,2)
      const y=1+3*n
      p(pine,x,z+1,y,4,2)
      for(const u of [x,x+2])b(leaves,u,z,y+1,2,4)
      b(leaves,x+1,z,y+4,2,4)
      b(leaves,x+1,z+1,y+7,2,2)
      t(style===4?white:moss,x+1,z+1,y+10,2,2)
    }
    if(form===3){
      house(5,2,6,levels,form,roof)
      tree(0,3+(bits>>>7&3),2+(bits>>>9&1))
      tree(12,4+(bits>>>10&3),2+(bits>>>12&1))
      for(const x of [2,12])bed(x,10,1,2,true)
    }else if(form===4){
      house(1,2,8,levels,4,roof)
      house(9,1,6,Math.max(1,levels-1),5,(roof+1)%3,false)
      bed(6,10,1,2,true)
      bed(10,9,1,4,true)
    }else house(2,2,12,levels,form,roof)
    return parts.sort((a,b)=>a.y-b.y)
  }
  window.StreetArchitect={build}
})()
