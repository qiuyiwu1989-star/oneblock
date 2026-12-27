// Only local image pixels enter this module. No image files, face boxes or crop coordinates are persisted.
(function(){
 const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n))
 const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
 const keys=['hair','face','shirt','pants']
 function locate(source){
  try{
   const scale=320/Math.max(source.width,source.height)
   const w=Math.round(source.width*scale),h=Math.round(source.height*scale)
   const c=canvas(w,h),ctx=c.getContext('2d')
   ctx.drawImage(source,0,0,w,h)
   const J=window.jsfeat,g=new J.matrix_t(w,h,J.U8_t|J.C1_t)
   J.imgproc.grayscale(ctx.getImageData(0,0,w,h).data,w,h,g)
   J.imgproc.equalize_histogram(g,g)
   const sum=new Int32Array((w+1)*(h+1)),sq=new Float64Array(sum.length)
   J.imgproc.compute_integral_image(g,sum,sq,null)
   const hits=J.haar.detect_multi_scale(sum,sq,null,null,w,h,J.haar.frontalface,1.14,1.05)
   const found=J.haar.group_rectangles(hits,2).filter(r=>r.width>w*.08&&r.height>h*.066).sort((a,b)=>b.width-a.width)
   if(!found.length)return null
   const rect=found[0],center=(rect.x+.5*rect.width)/w
   return [[0,-.11],[.15,.69],[0,2.05],[-.25,3.92]].map(([dx,dy])=>[clamp(center+dx*rect.width/w,.03,.97),clamp((rect.y+dy*rect.height)/h,.04,.96)])
  }catch{return null}
 }
 function med(src,u,v){
  const w=src.width,h=src.height,r=Math.max(1,Math.round(Math.min(w,h)*.023))
  const pixels=src.getContext('2d',{willReadFrequently:true}).getImageData(clamp(Math.floor(w*u)-r,0,w-r*2),clamp(Math.floor(h*v)-r,0,h-r*2),2*r,2*r).data
  return [0,1,2].map(k=>{const a=[];for(let i=k;i<pixels.length;i+=4)a.push(pixels[i]);return a.sort((j,l)=>j-l)[a.length>>1]})
 }
 const palettes={hair:[0,72,70,28,19,14,484,320,15],face:[19,28,70,484,14],shirt:B.swatches,pants:B.swatches}
 function sample(src,point,key){return PhotoEngine.nearest(med(src,...point),palettes[key])}
 function crop(src,zoom,u,v){
  const size=Math.min(src.width,src.height)/zoom
  return [(src.width-size)*u,(src.height-size)*v,size,size]
 }
 function grid(src,rect){
  const c=canvas(128,128),ctx=c.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(src,...rect,0,0,128,128)
  const data=ctx.getImageData(0,0,128,128).data
  return Array.from({length:256},(_,k)=>{
   let rgb=[0,0,0]
   for(let x=0;x<8;x++)for(let y=0;y<8;y++){
    const j=4*((k%16)*8+x+((k>>4)*8+y)*128)
    for(let i=0;i<3;i++)rgb[i]+=data[j+i]/64
   }
   return rgb
  })
 }
 async function read(file){
  if(!/^image\/(?:jpeg|png|webp)$/.test(file.type)||file.size>20*1024*1024)throw Error('请选择 20 MB 以内的 JPEG、PNG 或 WebP 图片')
  const url=URL.createObjectURL(file)
  try{
   const image=new Image();image.src=url
   try{await image.decode()}
   catch{throw Error('这张图片无法读取。请确认文件完整，或重新导出为 JPEG、PNG 或 WebP 后再试。')}
   const w=image.naturalWidth,h=image.naturalHeight
   if(Math.min(w,h)<16||Math.max(w,h)/Math.min(w,h)>12)throw Error('请使用短边至少 16 像素、长宽比不超过 12 的图片')
   const f=Math.min(1,1440/Math.max(w,h)),s=canvas(Math.round(w*f),Math.round(h*f))
   const ctx=s.getContext('2d',{willReadFrequently:true})
   ctx.fillStyle='white';ctx.fillRect(0,0,s.width,s.height);ctx.drawImage(image,0,0,s.width,s.height)
   return s
  }finally{URL.revokeObjectURL(url)}
 }
 // Original schematic for demonstrating the four sample handles without requiring a personal photo.
 function example(){
  const a=canvas(520,600),c=a.getContext('2d',{willReadFrequently:true})
  function round(x,y,w,h,r,col){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  function disk(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  const bg=c.createLinearGradient(0,0,410,530)
  bg.addColorStop(0,'#ffedc4');bg.addColorStop(1,'#ffe4cd')
  round(0,0,520,600,0,bg)
  disk(265,265,195,'#fffbec')
  round(0,483,520,122,0,'#f3c597')
  const skin='#ecc694',hair='#582f24',coat='#d73720',jeans='#104db3',ink='#182737'
  for(const x of [174,271]){
   round(x,400,75,133,24,jeans)
   round(x-8,512,91,38,17,'#fffcf4')
   round(x-8,540,91,11,5,ink)
  }
  round(116,266,288,159,44,coat)
  disk(154,422,33,skin);disk(366,422,33,skin)
  round(160,254,200,187,38,coat);round(160,298,200,26,1,'#fff9e8')
  round(223,207,74,72,27,skin)
  round(131,46,257,208,93,hair)
  disk(151,192,28,skin);disk(369,192,28,skin);round(154,95,212,167,70,skin)
  for(const x of [203,317]){disk(x,186,10,ink);disk(x+2,182,3,'white');disk(x,213,9,'#e29d78')}
  c.lineWidth=6;c.strokeStyle=hair;c.beginPath();c.arc(260,205,18,.15*Math.PI,.85*Math.PI);c.stroke()
  c.fillStyle=hair;c.beginPath();c.moveTo(140,175);c.bezierCurveTo(225,163,243,100,280,110);c.quadraticCurveTo(340,158,381,151);c.lineTo(340,81);c.lineTo(192,69);c.fill()
  return a
 }
 window.PhotoInput={keys,locate,sample,crop,grid,read,example,palettes}
})()
