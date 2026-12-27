// Two orthographic masks define an approximate visual hull. The same compiler
// builds procedural examples, photographic silhouettes and hand-drawn shapes.
;(function(root){
'use strict'
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
const examples=[
 {name:'团子企鹅',size:12,colors:5,base:322},
 {name:'海风陶瓶',size:12,colors:5,base:19,openTop:true},
 {name:'邮差火箭',size:14,colors:5,base:72}
]
const area=16*16
const key=(x,z)=>x+16*z
function raster(width,height,data=new Uint8ClampedArray(width*height*4)){
 need(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=512&&height<=512&&data?.length===width*height*4,'照片取景无效。')
 return {width,height,data}
}
const rgb=(image,i)=>[image.data[4*i],image.data[4*i+1],image.data[4*i+2]]
function range(image,crop){
 const {width:w,height:h}=image
 if(!crop)return [0,0,w,h]
 const [l,t,r,b]=crop
 need([l,t,r,b].every(Number.isInteger)&&l>=0&&t>=0&&r<=w&&b<=h&&l<r&&t<b,'请重新框选物体。')
 return crop
}
function distance(a,b){return .27*(a[0]-b[0])**2+.52*(a[1]-b[1])**2+.21*(a[2]-b[2])**2}
function background(image,border){
 // Sample a dense cluster along the boundary. One shadowed corner or an edge
 // touching the subject must not determine the whole background.
 const samples=[],step=Math.max(1,Math.ceil(border.length/80))
 for(let i=0;i<border.length;i+=step)if(image.data[4*border[i]+3]>100)samples.push(rgb(image,border[i]))
 if(!samples.length)return null
 let best,score=-1
 for(const x of samples){
  const group=samples.filter(y=>distance(x,y)<30**2)
  if(group.length>score){
   best=x.map((_,k)=>Math.round(group.reduce((n,v)=>n+v[k],0)/group.length))
   score=group.length
  }
 }
 return best
}
function segment(image,{threshold=38,crop=null,seed=null,edits=null,ink,retainIslands=false}={}){
 const {width:w,height:h,data}=raster(image.width,image.height,image.data)
 need(Number.isFinite(threshold)&&threshold>=0&&threshold<=160,'请检查去背景强度。')
 const count=w*h
 if(edits)need(edits.length===count,'画笔记录尺寸不符。')
 const [l,t,r,b]=range(image,crop)
 const border=[]
 for(let x=l;x<r;x++){
  border.push(x+t*w,x+(b-1)*w)
 }
 for(let y=t+1;y<b-1;y++)border.push(l+y*w,r-1+y*w)
 const hasAlpha=border.filter(i=>data[4*i+3]<80).length>border.length/3
 const bg=seed==null?hasAlpha?null:background(image,border):rgb(image,seed)
 const mask=new Uint8Array(count),visited=new Uint8Array(count),queue=new Int32Array(count)
 let head=0,tail=0
 for(let y=t;y<b;y++)mask.fill(1,l+y*w,r+y*w)
 const pixel=bg?i=>.27*(data[4*i]-bg[0])**2+.52*(data[4*i+1]-bg[1])**2+.21*(data[4*i+2]-bg[2])**2:()=>Infinity
 function push(i){
  if(!mask[i]||visited[i])return
  visited[i]=1
  if(data[4*i+3]<80||threshold>0&&pixel(i)<=threshold*threshold){
   mask[i]=0;queue[tail++]=i
  }
 }
 function around(i,visit){
  if(i%w>l)visit(i-1)
  if(i%w<r-1)visit(i+1)
  if(i>=w*(t+1))visit(i-w)
  if(i<w*(b-1))visit(i+w)
 }
 for(const i of border)push(i)
 if(seed!=null&&seed>=0&&seed<count)push(seed)
 while(head<tail)around(queue[head++],push)
 for(let i=0;i<count;i++)if(data[4*i+3]<80)mask[i]=0
 // Remove tiny isolated clusters before restoring intentional brush strokes.
 visited.fill(0)
 const blobs=[]
 function connect(i){
  if(!mask[i]||visited[i])return
  visited[i]=1;queue[tail++]=i
 }
 head=tail=0
 let largest=0
 for(let i=0;i<count;i++)if(mask[i]&&!visited[i]){
  const start=tail
  connect(i);while(head<tail)around(queue[head++],connect)
  largest=Math.max(largest,tail-start)
  blobs.push([start,tail])
 }
 if(!retainIslands)for(const [a,end] of blobs)if(end-a<Math.max(2,largest*.018))for(let j=a;j<end;j++)mask[queue[j]]=0
 const painted=edits?new Uint8ClampedArray(data):data
 let left=w,top=h,right=0,bottom=0,n=0
 for(let y=t;y<b;y++)for(let x=l;x<r;x++){
  const i=x+y*w
  if(edits?.[i]){
   const e=edits[i]
   mask[i]=e===-1?0:e===-2&&data[4*i+3]<80?0:1
   if(e>0){
    const color=ink?.(e-1)
    need(color?.length===3,'画笔颜色无效。')
    painted.set([...color,255],4*i)
   }
  }
  if(mask[i]){
   left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1)
   n++
  }
 }
 return {width:w,height:h,data:painted,mask,bg,box:n?[left,top,right,bottom]:null,count:n}
}
function stroke(edits,w,h,from,to,radius,value){
 need(edits?.length===w*h&&radius>0&&radius<=512,'画笔范围无效。')
 const [x,y]=from,[u,v]=to
 const n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)))
 need(Number.isFinite(n)&&n<=2048,'请在图片区域内绘制。')
 for(let j=0;j<=n;j++){
  const cx=x+(u-x)*j/n,cy=y+(v-y)*j/n
  for(let yy=Math.max(0,Math.floor(cy-radius));yy<=Math.min(h-1,Math.ceil(cy+radius));yy++)
   for(let xx=Math.max(0,Math.floor(cx-radius));xx<=Math.min(w-1,Math.ceil(cx+radius));xx++)
    if((xx-cx)**2+(yy-cy)**2<=radius**2)edits[xx+yy*w]=value
 }
}
// These original drawings are rasterised first. The examples have no privileged
// access to the final bricks, plates, colour labels or support choices.
function sample(index,side,ink){
 need(examples[index],'找不到这套示例。')
 const image=raster(192,192),colors=new Map()
 const color=c=>{if(!colors.has(c))colors.set(c,ink(c));return colors.get(c)}
 for(let y=0;y<192;y++)for(let x=0;x<192;x++){
  const u=(x-95.5)/152,t=(y-20)/152,v=Math.abs(u)
  const oval=(a,b,p,q)=>((a-u)/p)**2+((b-t)/q)**2<=1
  let c=null
  if(index===0){
   if(oval(.19,.946,.165,.058)||oval(-.19,.946,.165,.058))c=191
   if(side&&oval(-.092,.947,.24,.057))c=191
   if(!side&&oval(0,.61,.399,.237))c=1
   const body=oval(0,.584,side?.309:.349,.348)||oval(.003,.286,side?.264:.314,.29)
   if(body){
    c=1
    if(!side&&(oval(0,.625,.247,.284)||oval(.107,.345,.149,.188)||oval(-.107,.345,.149,.188)))c=15
    if(!side&&(oval(.138,.322,.056,.058)||oval(-.138,.322,.056,.058)))c=0
    if(!side&&oval(0,.447,.113,.061))c=191
    if(t>.518&&t<.584)c=4
   }
   if(side&&oval(-.26,.443,.129,.069))c=191
   if(side&&oval(.243,.807,.133,.086))c=1
  }else if(index===1){
   const radius=t<.105?.161:t<.301?.158:t<.485?.158+(t-.301)*1.098:t<.83?.36-.37*(t-.64)**2:Math.max(.21,.347-(t-.83)*.95)
   if(t>=0&&t<1&&v<=radius*(side?.82:1)){
    c=t<.105?1:t<.32?322:t<.406?15:t<.57?1:t<.745?15:t<.84?322:t<.91?14:1
    if(!side&&t>.588&&t<.72&&Math.abs(v-.133)<.043)c=1
   }
  }else{
   if(t>=0&&t<.95&&v<Math.min(.236,.045+t*.63))c=t<.258||t>.832?4:15
   if(!side&&t>.61&&t<.956&&v<.23+(t-.61)*.58&&v>.17)c=4
   if(side&&t>.64&&t<.95&&u>.19&&u<.23+(t-.61)*.24)c=4
   if(t>.927&&t<=1&&v<.217)c=191
   if(!side&&oval(0,.48,.162,.162))c=1
   if(!side&&oval(0,.48,.096,.096))c=322
  }
  const j=(x+y*192)*4
  image.data.set(c==null?[196,164,198,255]:[...color(c),255],j)
 }
 return image
}
function bands(mask,width,height,flip=false){
 const {box,mask:used,data}=mask
 need(box,'还没有轮廓。请调整取景或画出轮廓。')
 const [l,t,r,b]=box
 // Rows are indexed from bottom to top, like the actual building sequence.
 return Array.from({length:height},(_,row)=>{
  const y0=t+Math.floor((height-row-1)*(b-t)/height),y1=Math.min(b,t+Math.ceil((height-row)*(b-t)/height))
  return Array.from({length:width},(_,j)=>{
   const i=flip?width-1-j:j
   const x0=l+Math.floor(i*(r-l)/width),x1=Math.min(r,l+Math.ceil((i+1)*(r-l)/width))
   const list=[]
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const k=x+y*mask.width
    if(used[k])list.push(k*4)
   }
   if(list.length<.31*(x1-x0)*(y1-y0))return null
   // A component-wise median preserves crisp painted eyes against white fur.
   return [0,1,2].map(q=>{
    const group=list.map(k=>data[k+q]).sort((a,b)=>a-b)
    return group[group.length>>1]
   })
  })
 })
}
function lab(v){
 const [r,g,b]=v.map(t=>t<=10.31475?t/3294.6:((t/255+.055)/1.055)**2.4)
 const l=Math.cbrt(.41222147*r+.53633254*g+.05144599*b)
 const m=Math.cbrt(.21190350*r+.68069955*g+.10739696*b)
 const s=Math.cbrt(.08830246*r+.28171884*g+.62997870*b)
 return [.21045426*l+.79361779*m-.00407205*s,1.9779985*l-2.4285922*m+.4505937*s,.02590404*l+.78277177*m-.80867577*s]
}
const delta=(a,b)=>(a[0]-b[0])**2+1.7*((a[1]-b[1])**2+(a[2]-b[2])**2)
function dominant(row){
 const votes=new Map()
 let best=-1,c=null
 for(const value of row)if(value!=null){
  const n=1+(votes.get(value)||0)
  if(n>best){c=value;best=n}
  votes.set(value,n)
 }
 return c
}
function quantize(rows,palette,limit,smooth){
 const pixels=rows.flat().map(v=>v&&lab(v))
 const costs=pixels.map(p=>p&&palette.map(c=>delta(p,c.lab)))
 const cover=costs.map(p=>p?Infinity:0),picked=[]
 for(let j=0;j<limit;j++){
  let best=Infinity,k=-1
  for(let i=0;i<palette.length;i++)if(!picked.includes(i)){
   let score=0
   for(let n=0;n<pixels.length;n++)if(pixels[n])score+=Math.min(cover[n],costs[n][i])
   if(score<best){best=score;k=i}
  }
  if(k<0||costs.every((c,n)=>!c||cover[n]<=c[k]))break
  picked.push(k)
  costs.forEach((c,n)=>{if(c)cover[n]=Math.min(cover[n],c[k])})
 }
 // Swap out early compromise colours after finer labels become available.
 // Flat-colour drawings should keep their original catalogue swatches.
 for(let pass=0;pass<2;pass++)for(let j=0;j<picked.length;j++){
  const alt=costs.map(p=>p?Math.min(...picked.map((k,q)=>j===q?Infinity:p[k])):0)
  let best=Infinity,index=picked[j]
  for(let k=0;k<palette.length;k++){
   if(k!==picked[j]&&picked.includes(k))continue
   let cost=0
   for(let i=0;i<costs.length;i++)if(costs[i])cost+=Math.min(costs[i][k],alt[i])
   if(cost<best){best=cost;index=k}
  }
  picked[j]=index
 }
 costs.forEach((p,i)=>{if(p)cover[i]=Math.min(...picked.map(k=>p[k]))})
 const w=rows[0].length
 let values=costs.map((p,n)=>p?picked.find(i=>cover[n]===p[i]):null)
 for(let pass=0;pass<2;pass++)values=values.map((value,n)=>{
  if(value==null)return null
  const x=n%w,y=n-x
  const peak=dominant(values.slice(y,y+w))
  const neighbors=[n+w,n-w,x?n-1:-1,x<w-1?n+1:-1].filter(i=>pixels[i])
  let best=Infinity,index=value
  for(const i of picked){
   let loss=costs[n][i]+(peak!==i?(smooth?.012:.0025):0)
   for(const m of neighbors)if(values[m]!==i)loss+=(smooth?.026:.009)/(1+26*delta(pixels[m],pixels[n]))
   if(loss<best){best=loss;index=i}
  }
  return index
 })
 return rows.map((r,y)=>r.map((_,x)=>{
  const k=values[y*w+x]
  return k==null?null:palette[k].code
 }))
}
function spans(row){
 const out=[]
 for(let i=0,j;i<row.length;i=j){
  j=i+1
  if(row[i]==null)continue
  while(j<row.length&&row[j]!=null)j++
  out.push([i,j])
 }
 return out
}
function hull(front,side,depth,round){
 const width=front[0].length,x0=Math.floor((16-width)/2),z0=Math.ceil((13-depth)/2)
 const layers=[],colors=[]
 for(let y=0;y<front.length;y++){
  const row=front[y],xs=spans(row),plane=Array(area).fill(null)
  const edge=xs.length?row[xs[0][0]]:null
  const primary=edge!=null&&edge===row[xs.at(-1)[1]-1]?edge:dominant(row)
  colors.push(primary)
  const bulk=xs.reduce((n,[a,b])=>n+b-a,0)
  const approx=clamp(Math.round(depth*bulk/width),Math.min(3,depth),depth)
  const margin=Math.floor((depth-approx)/2)
  const zs=side?spans(side[y]):[[margin,margin+approx]]
  for(const [a,b] of xs)for(const [p,q] of zs){
   const w=b-a,d=q-p
   for(let z=p;z<q;z++){
    const v=Math.abs((2*(z-p)+1)/d-1)
    const cut=round&&d>2&&w>2?Math.min(Math.floor((w-1)/2),Math.round(w*(1-(1-v**2.3)**(1/2.3))/2)):0
    for(let x=a+cut;x<b-cut;x++)plane[key(x+x0,z+z0)]=primary
   }
   // Keep front details two studs deep. Back material follows a single band
   // instead of extruding every change of colour into a long vertical seam.
   for(let x=a;x<b;x++){
    let painted=0
    for(let z=q-1;z>=p&&painted<2;z--){
     const i=key(x+x0,z+z0)
     if(plane[i]!=null){plane[i]=row[x];painted++}
    }
   }
  }
  layers.push(plane)
 }
 return {layers,colors,x0,z0}
}
function inventory(B,palette){
 const catalog=new Map()
 for(const c of palette){
  const choices=[]
  for(const id of Object.keys(B.types)){
   const t=B.types[id]
   if(t.family!=='Brick'||t.plates!==3||!B.ids(id,c).length)continue
   for(const r of t.w===t.l?[0]:[0,1]){
    const [w,d]=B.footprint({id,r}),offset=[]
    for(let z=0;z<d;z++)for(let x=0;x<w;x++)offset.push(key(x,z))
    choices.push({id,r,w,d,offset,n:w*d})
   }
  }
  catalog.set(c,choices.sort((a,b)=>b.n-a.n))
 }
 return catalog
}
// Infer no hidden cavities by default. For a player-requested opening, keep
// the full silhouette walls and one solid floor. The recess can only narrow
// as it goes down, so the solver never has to support a hidden ceiling.
function recess(layers,enabled){
 let high=layers.length-1
 while(high>=0&&!sizeOf(layers[high]))high--
 let count=0,depth=0,rim=0
 const depths=new Uint8Array(area)
 for(let y=high;y>=1;y--){
  const plane=layers[y]
  let open=0
  for(let z=1;z<12;z++)for(let x=1;x<15;x++){
   const i=key(x,z)
   if(depths[i]!==high-y||plane[i]==null)continue
   if([-17,-16,-15,-1,1,15,16,17].some(o=>plane[i+o]==null))continue
   depths[i]++;open++
  }
  if(!open)break
  if(y===high)rim=open
  count+=open;depth++
 }
 const possible=depth>=2&&rim>=2
 if(!possible||!enabled)return {possible,depth:0,count:0}
 for(let i=0;i<area;i++)for(let r=0;r<depths[i];r++)layers[high-r][i]=null
 return {possible,depth,count}
}
const sizeOf=plane=>plane.reduce((n,c)=>n+(c!=null),0)
function seat(layers,colors,catalog,front,x0){
 // Plan downward. Reserve real spanning bricks before adding material to the
 // level below. An ordinary brick needs at least half its area and two studs.
 const locks=layers.map(()=>[]),extra=layers.map(()=>[])
 for(let y=layers.length-1;y>0;y--){
  const plane=layers[y],below=layers[y-1],used=new Uint8Array(area)
  const foot=colors[y-1]??dominant(below)??colors[y]??dominant(plane)
  const pending=new Map()
  for(let i=0;i<area;i++)if(plane[i]!=null&&below[i]==null)pending.set(i,[])
  if(!pending.size)continue
  for(let i=0;i<area;i++){
   const c=plane[i],x=i%16,z=i>>4
   if(c==null)continue
   for(const t of catalog.get(c)){
    if(t.n<3||x+t.w>16||z+t.d>13)continue
    let count=0,loX=16,hiX=-1,loZ=16,hiZ=-1,fit=true
    for(const o of t.offset){
     const k=i+o
     if(plane[k]!==c){fit=false;break}
     if(below[k]==null)continue
     const u=k%16,v=k>>4
     count++;loX=Math.min(loX,u);loZ=Math.min(loZ,v)
     hiX=Math.max(hiX,u);hiZ=Math.max(hiZ,v)
    }
    if(!fit||count===t.n||count<2||count*2<t.n)continue
    const reach=Math.max(loX-x,loZ-z,x+t.w-1-hiX,z+t.d-1-hiZ)
    if(reach>2)continue
    const candidate={i,t,score:(t.n-count)*14+t.n+2*count/t.n-(reach>1?2:0)}
    for(const o of t.offset)pending.get(i+o)?.push(candidate)
   }
  }
  // The most constrained cells get first choice of a bridge. Reservations
  // remain valid when a later cell also needs additional support below.
  for(const [cell,options] of [...pending].sort((a,b)=>a[1].length-b[1].length)){
   if(used[cell])continue
   let best=null
   for(const option of options){
    if(best&&best.score>=option.score)continue
    if(option.t.offset.some(o=>used[option.i+o]))continue
    best=option
   }
   if(!best){
    const x=cell%16,z=cell>>4
    let exposed=true
    for(let r=z+1;r<13;r++)if(below[key(x,r)]!=null){exposed=false;break}
    below[cell]=exposed?(front[y-1][x-x0]??foot):foot
    extra[y-1].push(cell)
    continue
   }
   locks[y].push(best)
   for(const o of best.t.offset)used[best.i+o]=1
  }
 }
 return {locks,extra}
}
function cover(layers,locks,catalog){
 // With the bridges fixed, compare eight directed sweeps of each layer.
 // Minimise part count and small fragments; prefer joints across old seams.
 const levels=[]
 let support=new Int16Array(area)
 const order=Array.from({length:8},(_,mode)=>Array.from({length:area},(_,j)=>{
  const x=mode&4?j>>4:j%16,z=mode&4?j%16:j>>4
  return key(mode&1?15-x:x,mode&2?15-z:z)
 }))
 for(let y=0;y<layers.length;y++){
  const colors=layers[y]
  let top=null
  for(let mode=0;mode<8;mode++){
   const owners=new Int16Array(area),parts=[]
   let cost=0
   function put(i,t){
    parts.push({id:t.id,color:colors[i],x:i%16,z:i>>4,y:2+3*y,r:t.r})
    let tie=false
    for(const o of t.offset){
     if(support[i+o]&&support[i]&&support[i+o]!==support[i])tie=true
     owners[i+o]=parts.length
    }
    cost+=10+(t.n===1?9:t.n===2?2:0)-(tie?2.8:0)
    if((y%2?t.d:t.w)>1)cost-=.1
   }
   for(const locked of locks[y])put(locked.i,locked.t)
   for(const k of order[mode]){
    const c=colors[k]
    if(c==null||owners[k])continue
    const x=k%16,z=k>>4
    let select=null,best=-Infinity
    for(const t of catalog.get(c)){
     const u=mode&1?x-t.w+1:x,v=mode&2?z-t.d+1:z
     if(u<0||v<0||u+t.w>16||v+t.d>13)continue
     const i=key(u,v)
     let ok=true,mixed=false
     for(const o of t.offset){
      if(colors[i+o]!==c||owners[i+o]){ok=false;break}
      if(support[i+o]!==support[i])mixed=true
     }
     if(!ok)continue
     const ax=mode&1?u-1:u+t.w,az=mode&2?v-1:v+t.d
     const isolated=(x,z)=>x>=0&&z>=0&&x<16&&z<13&&colors[key(x,z)]===c&&!owners[key(x,z)]
     const end=Number(isolated(ax,z)&&!isolated(ax+(mode&1?-1:1),z))+
      Number(isolated(x,az)&&!isolated(x,az+(mode&2?-1:1)))
     let score=t.n*7+Number(mixed)*6-end*5+Number(y%2?t.d>t.w:t.w>t.d)*1.1
     if(score>best){best=score;select={i,t}}
    }
    need(select,'找不到完整的配色件，请减少颜色。')
    put(select.i,select.t)
   }
   if(!top||cost<top.cost)top={cost,owners,parts}
  }
  support=top.owners;levels.push(top.parts)
 }
 return levels
}
function footprint(plane){
 const cells=plane.map((c,i)=>c==null?-1:i).filter(i=>i>=0)
 need(cells.length,'两幅轮廓没有重合，请检查底部和侧面的取景。')
 const u=cells.map(i=>i%16),v=cells.map(i=>i>>4)
 const left=Math.max(0,Math.min(...u)-1),back=Math.max(0,Math.min(...v)-1)
 const width=Math.min(16,Math.max(...u)+2)-left,depth=Math.min(13,Math.max(...v)+2)-back
 return {left,back,width,depth}
}
function compare(target,layers,start,side){
 let same=0,total=0
 const added=[]
 for(let y=0;y<target.length;y++){
  const line=[]
  for(let j=0;j<target[y].length;j++){
   const wanted=target[y][j]!=null
   let present=false
   for(let i=0;i<16;i++)if(layers[y][side?key(i,j+start):key(j+start,i)]!=null){present=true;break}
   if(wanted&&present)same++
   if(wanted||present)total++
   if(present&&!wanted)line.push(j)
  }
  added.push(line)
 }
 return {percent:Math.round(same*100/Math.max(1,total)),added}
}
function create({B,PhotoEngine,brickwork,KitCheck}){
 const ink=c=>PhotoEngine.rgb(c),palette=B.swatches.map(code=>({code,lab:lab(ink(code))}))
 const catalog=inventory(B,B.swatches)
 function build(a,b,opts={}){
  const {colors=5,size=12,depth=0,base=322,reverse=false,smooth=true,round=true,openTop=false}=opts
  need(Number.isInteger(size)&&size>=6&&size<=14&&Number.isInteger(colors)&&colors>=2&&colors<=8&&
   Number.isInteger(depth)&&(depth===0||depth>=3&&depth<=12)&&B.swatches.includes(base)&&B.ids('91405',base).length,'请检查尺寸和配色选项。')
  const aspect=(view,name)=>{
   need(view?.box&&view.count>=8,name+'轮廓太小。请降低去背景强度或补画。')
   const [x,y,r,d]=view.box
   need(r-x>=2&&d-y>=2,name+'物体太窄，请加宽轮廓。')
   return (r-x)/(d-y)
  }
  const ratio=aspect(a,'正面')
  // The pitch is 8 mm per stud and 9.6 mm per brick, not cubic voxels.
  const h=clamp(Math.round(size/(1.2*ratio)),4,18)
  const w=clamp(Math.round(h*1.2*ratio),3,size)
  const naturalDepth=clamp(Math.round(b?1.2*h*aspect(b,'侧面'):w*.66),3,12)
  const d=depth||naturalDepth
  const front=quantize(bands(a,w,h),palette,colors,smooth)
  const side=b?bands(b,d,h,!reverse):null
  const {layers,colors:tones,x0,z0}=hull(front,side,d,round)
  const opening=recess(layers,openTop)
  const voxels=layers.reduce((n,p)=>n+sizeOf(p),0)
  need(voxels>=6,'轮廓太细，试试加粗笔画或暂时关闭侧面。')
  const {locks,extra}=seat(layers,tones,catalog,front,x0)
  const levels=cover(layers,locks,catalog)
  while(levels.length&&!levels.at(-1).length)levels.pop()
  const {left,back,width,depth:floorDepth}=footprint(layers[0])
  const board=brickwork(B,base)
  board.tile(15,0,13,1,16,2)
  board.tile(base===72?71:72,0,15,1,16,1)
  board.plate(base===72?71:15,left,back,1,width,floorDepth)
  const baseParts=board.finish(),body=levels.flat(),parts=baseParts.concat(body)
  need(parts.length<=2500,'零件超过地块上限，请减少宽度或颜色。')
  const check=B.check(parts)
  const review=KitCheck.run(parts,[0])
  need(review.ok&&!review.checks.length&&!check.weak.length,'没有找到合适的支撑，请加粗形状后重试。')
  const singles=body.filter(p=>p.id==='3005').length
  const count=[...new Set(body.map(p=>p.color))]
  return {parts,check,review,levels,w,d,h,naturalDepth,baseParts,colors:count,voxels,singles,opening,
   support:extra.reduce((n,a)=>n+a.length,0),bridges:locks.reduce((n,a)=>n+a.length,0),
   front:compare(front,layers,x0,false),side:side&&compare(side,layers,z0,true)}
 }
 return {build,sample:(index,side=false)=>sample(index,side,ink),segment:(image,options)=>segment(image,{...options,ink})}
}
const api={create,examples,raster,segment,stroke}
if(typeof module==='object'&&module.exports)module.exports=api
else root.StreetVolumeCore=api
})(typeof window==='undefined'?globalThis:window)
