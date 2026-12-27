// Rebuild only the physical design. Never forward an order, invitation,
// material ticket, player object, room, thumbnail or uploaded photo.
;(function(root){
 'use strict'
 // This pure function also travels with the offline gift. It checks the
 // geometry, the exact step partition, material counts and the revision.
 // This is a consistency check on a snapshot, not a signature of authenticity.
 function unpack(bundle){
   const fail=()=>{throw Error('图纸、分步或材料不一致，请从原作品重新装盒。')}
   const expect=v=>{if(!v)fail()}
   const shape=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.split(' ').sort().join('|')
   const valid=(v,re)=>typeof v==='string'&&re.test(v)
   const safeText=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\u0000-\u001f\u007f<>\u202a-\u202e\u2066-\u2069]/.test(v)&&
     !/(?:[a-z][a-z\d+.-]*:\/\/|www\.|\b(?:token|receipt|session|street|ticket)\s*=|[a-f\d]{24,}|[a-z\d._+-]+@[a-z\d.-]+\.[a-z]{2,})/i.test(v)
   const size=(a,n=2500)=>Array.isArray(a)&&a.length>0&&a.length<=n
   const num=(i,min,max)=>Number.isSafeInteger(i)&&i>=min&&i<=max
   const key=p=>p.id+':'+p.color
   expect(shape(bundle,'format theme to from wish doc catalog')&&bundle.format==='brick-gift/v1'&&['ruby','ink','mint'].includes(bundle.theme))
   expect(safeText(bundle.to,18)&&safeText(bundle.from,18)&&safeText(bundle.wish,108))
   const {doc,catalog}=bundle
   expect(shape(doc,'format module_id revision state units name review_overhang_count parts bom steps')&&doc.format==='brick-world/v1'&&
     doc.module_id==='gift_'+doc.revision&&valid(doc.revision,/^[0-9a-f]{8}$/)&&doc.state==='DRAFT'&&safeText(doc.name,24)&&doc.name.trim()&&
     doc.units==='x,z = stud (8 mm), y = plate (3.2 mm), r = quarter turns, id = LDraw, color = Rebrickable')
   const {parts,bom,steps}=doc
   expect(size(parts)&&parts.length>=2&&size(steps)&&steps.length<=parts.length&&size(bom,1400)&&size(catalog,1400)&&catalog.length===bom.length)
   const rows=[],meta=new Map(),elements=new Set(),families={Brick:'砖块',Plate:'薄板',Tile:'光面板'}
   for(let i=0;i<bom.length;i++){
     const row=bom[i],t=catalog[i]
     expect(shape(row,'id color rb_part element_id design_id qty')&&valid(row.id,/^[\da-z]{1,15}$/i)&&num(row.color,0,999)&&
       valid(row.rb_part,/^[\da-z-]{1,18}$/i)&&valid(row.element_id,/^\d{3,14}$/)&&valid(row.design_id,/^\d{1,14}$/)&&num(row.qty,1,parts.length))
     expect(shape(t,'w l h family shade hex')&&num(t.w,1,16)&&num(t.l,1,16)&&t.l>=t.w&&typeof t.family==='string'&&Object.hasOwn(families,t.family)&&
       t.h===(t.family==='Brick'?3:1)&&valid(t.shade,/^[\u3400-\u9fff]{1,6}$/)&&valid(t.hex,/^#[\da-f]{6}$/i))
     expect(!meta.has(key(row))&&!elements.has(row.element_id))
     const detail={...row,...t,index:i,label:families[t.family],count:0}
     rows.push(detail);meta.set(key(row),detail);elements.add(row.element_id)
   }
   let hash=2166136261
   for(const c of JSON.stringify(parts.map(p=>{
     expect(shape(p,'id color x y z r')&&valid(p.id,/^[\da-z]{1,15}$/i)&&num(p.color,0,999))
     return [p.id,p.color,p.x,p.y,p.z,p.r]
   })))hash=Math.imul(hash^c.charCodeAt(0),16777619)
   expect((hash>>>0).toString(16).padStart(8,'0')===doc.revision)
   const order=parts.map((p,i)=>i).sort((a,b)=>parts[a].y-parts[b].y)
   const stages=[],pieces=[],stack=Array.from({length:256},()=>[])
   let weak=0,max=0
   for(const i of order){
     const p=parts[i],t=meta.get(key(p))
     expect(t&&num(p.x,0,15)&&num(p.z,0,15)&&num(p.r,0,1)&&num(p.y,0,119))
     const w=p.r?t.w:t.l,d=p.r?t.l:t.w,top=p.y+t.h
     expect(p.x+w<=16&&p.z+d<=16&&top<=120)
     if(!pieces.length)expect(p.id==='91405'&&p.y===0&&w===16&&d===16&&t.family==='Plate')
     if(!stages.length||stages.at(-1).y!==p.y||stages.at(-1).parts.length===12)stages.push({y:p.y,parts:[],total:0})
     const s=stages.at(-1),step=stages.length-1
     expect(size(steps[step],12)&&steps[step][s.parts.length]===i)
     const part={...p,i,w,d,t,step,top,n:s.parts.length+1,pins:[],label:String.fromCharCode(65+p.x)+(p.z+1)}
     for(let z=p.z;z<p.z+d;z++)for(let x=p.x;x<p.x+w;x++){
       const k=x+16*z,cell=stack[k],b=cell.at(-1)
       if(b){expect(b.top<=p.y);if(b.top===p.y&&b.t.family!=='Tile')part.pins.push(k)}
       cell.push(part)
     }
     if(pieces.length){expect(part.pins.length);if(part.pins.length*2<w*d)weak++}
     pieces.push(part);s.parts.push(part);s.total=pieces.length;t.count++;max=Math.max(max,top)
   }
   expect(weak===doc.review_overhang_count&&stages.length===steps.length&&stages.every((s,i)=>s.parts.length===steps[i].length))
   expect(rows.every(r=>r.qty===r.count))
   return {rows,stages,pieces,stack,weak,max}
 }
 function clean(v,max,field){
   if(v==null)return ''
   if(typeof v!=='string')throw Error(field+'请使用简短文字。')
   const t=v.replace(/\s+/g,' ').trim()
   if(t.length>max)throw Error(field+'最多 '+max+' 个字符。')
   if(/[\u0000-\u001f\u007f<>\u202a-\u202e\u2066-\u2069]/.test(t)||/(?:[a-z][a-z\d+.-]*:\/\/|www\.|\b(?:token|receipt|session|street|ticket)\s*=|[a-f\d]{24,}|[a-z\d._+-]+@[a-z\d.-]+\.[a-z]{2,})/i.test(t))throw Error(field+'请去掉网址、凭证、邮箱、尖括号或控制符。')
   return t
 }
 function create(B,LIB){
   function design(work){
     const w=work?.doc||work
     if(!Array.isArray(w?.parts)||w.parts.length<2||w.parts.length>2500)throw Error('请选择一件有底板和积木的作品。')
     const parts=w.parts.map(p=>{
       if(!p||typeof p.id!=='string'||!Object.hasOwn(B.types,p.id))throw Error('有零件款式不在可装盒的标准库中。')
       const {id,color,x,y,z,r}=p
       return {id,color,x,y,z,r}
     })
     const doc=B.pack(0,0,parts)
     if(w.revision!=null&&w.revision!==doc.revision)throw Error('作品版本与积木不一致，请从作品架重新选择。')
     let name=''
     try{name=clean(w.name,24,'标题')}catch{}
     doc.name=name||'一件积木小礼物'
     doc.module_id='gift_'+doc.revision
     const catalog=doc.bom.map(({id,color})=>{
       const t=B.types[id]
       return {w:t.w,l:t.l,h:t.plates,family:t.family,shade:B.colors[color],hex:LIB.e.colors[color].hex}
     })
     return {doc,catalog}
   }
   function pack(work,fields={}){
     const {doc,catalog}=design(work)
     doc.name=clean(fields.name??doc.name,24,'标题')
     if(!doc.name)throw Error('请给礼物取一个名字。')
     const theme=fields.theme||'ruby'
     const data={format:'brick-gift/v1',theme,to:clean(fields.to,18,'称呼'),from:clean(fields.from,18,'署名'),
       wish:clean(fields.wish,108,'祝福语'),doc,catalog}
     unpack(data)
     return data
   }
   function lantern(){
     const F=root.StreetFair
     return F.kit({index:0,theme:0,bits:F.motifs[0].bits})
   }
   return {design,pack,lantern,unpack}
 }
 const api={create,unpack}
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 root.StreetGiftCore=api
})(typeof window!=='undefined'?window:globalThis)
