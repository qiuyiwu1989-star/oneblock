// The storefront faces +Z. All heights are in plates from the roof deck.
;StreetKits.add({
  kind:'roof',id:'camera',version:1,name:'胶片相机',title:'时光照相馆',c:72,
  story:'听到一声咔嚓，全街的邻居都对着蓝镜头笑了。',
  make({b,p,t}){
    const silver=71,coal=0,graphite=72,ivory=15,sand=19,red=4,wine=320,sky=212,blue=1
    // Overlapping cornice courses. Only the central 12 × 8 is on the deck.
    for(const x of [2,8]){
      p(sand,x,1,0,6,2);p(sand,x,9,0,6,2)
    }
    for(const x of [1,7,13])p(sand,x,3,0,2,6)
    for(const x of [3,9])p(sand,x,3,0,4,6)
    for(const z of [1,9]){
      p(ivory,1,z,1,4,2);p(ivory,5,z,1,6,2);p(ivory,11,z,1,4,2)
    }
    for(const x of [1,9])p(ivory,x,3,1,x===1?8:6,6)
    // Red enamel coping and four capped corner posts.
    for(const x of [1,13]){
      for(const z of [1,9]){
        b(wine,x,z,2,2,2)
        t(sand,x,z,5,2,2)
      }
      for(const z of [3,6])t(wine,x,z,2,2,3)
    }
    for(const x of [3,6,10])t(wine,x,1,2,x===6?4:3,2)
    for(const x of [3,11])t(wine,x,8,2,2,3)
    // The lower silver line continues around the back.
    for(const x of [3,9]){
      const w=x===3?6:4
      p(ivory,x,3,2,w,4);p(ivory,x,7,2,w)
    }
    for(const x of [3,5,7,9,11]){
      p(silver,x,3,3,2,3);p(silver,x,6,3,2,2)
    }
    // Lens lies across three rows of the roof. The black middle course ties
    // the barrel into the body with long bricks, underneath the highlight.
    for(const y of [2,3]){
      p(y===2?graphite:silver,6,8,y,4,2)
      p(silver,6,10,y,4)
    }
    for(const x of [5,8]){
      p(graphite,x,8,4,3,2);p(silver,x,10,4,3)
    }
    for(const y of [4,7,10]){
      if(y===7){
        b(coal,3,3,y,2,4);b(coal,11,3,y,2,4)
        for(const x of [5,7,9])b(coal,x,3,y,2,6)
        for(const x of [3,11])b(coal,x,7,y,2)
      }else{
        for(const z of [3,5,7]){
          const d=z===7?1:2
          b(coal,3,z,y,6,d);b(coal,9,z,y,4,d)
        }
        if(y===10){
          for(const x of [5,8])b(coal,x,8,y,3)
        }
      }
    }
    for(const x of [5,8])p(coal,x,8,5,3); // below the through-bricks
    for(const x of [5,8])p(coal,x,8,6,3)
    for(const y of [5,8,11]){
      for(const x of [5,10])b(silver,x,9,y,1,2)
      if(y===5){
        b(coal,6,9,y,4,2)
      }else if(y===8){
        b(coal,6,9,y,1,2);b(blue,7,9,y,2,2);b(coal,9,9,y,1,2)
      }else{
        b(coal,6,9,y,1,2);b(sky,7,9,y,1,2);b(coal,8,9,y,2,2)
      }
    }
    p(graphite,5,8,13,6)
    p(graphite,5,8,14,6,2);p(silver,5,10,14,6)
    p(silver,6,8,15,4,2);p(silver,6,10,15,4)
    t(graphite,6,8,16,4,2);t(silver,6,10,16,4)
    // Ivory cap, red shutter on the left and rewind dial on the right.
    for(const x of [3,7]){
      const w=x===3?4:6
      p(silver,x,3,13,w,4);p(silver,x,7,13,w)
    }
    for(const x of [3,9]){
      const w=x===3?6:4
      for(const z of [3,5])b(ivory,x,z,14,w,2)
    }
    b(ivory,3,7,14,2);b(graphite,5,7,14,6);b(ivory,11,7,14,2)
    for(const x of [3,7]){
      const w=x===3?4:6
      p(silver,x,3,17,w,4);p(silver,x,7,17,w)
    }
    for(const x of [3,11]){
      p(coal,x,4,18,2,2);p(x===3?red:silver,x,4,19,2,2)
      t(x===3?red:graphite,x,4,20,2,2)
    }
    for(const x of [5,8])p(ivory,x,3,18,3,4)
    b(ivory,6,3,19,4,2)
    b(ivory,6,5,19,1,2);b(sky,7,5,19,2,2);b(ivory,9,5,19,1,2)
    for(const z of [3,5])t(ivory,6,z,22,4,2)
  }
})
