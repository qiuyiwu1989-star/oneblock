// Independent reference-only LDraw model writer. No part meshes or logos are embedded.
// Bounds are measurements from data/ldraw.jsonl, identifiers and credits in data/ldraw/credits.tsv.
// Colour crosswalk is checked against the local palette and LDConfig.ldr. See docs/实体模型导出.md.
;(function(){
 'use strict'
 const source='5aa29ab0e89f8956922eb3ccee8bdc98b99c1b51f2766ca3419315b9ad210241'
 const release='2026-11'
 // For each exact filename, [minX,minY,minZ,maxX,maxY,maxZ] in LDU.
 const bounds={
   "10202":[-60,0,-60,60,8,60],"11212":[-30,-4,-30,30,8,30],"14716":[-10,-4,-10,10,72,10],
   "1751":[-40,0,-40,40,8,40],"210":[-220,-4,-160,220,4,160],"22886":[-20,-4,-10,20,72,10],
   "2356":[-60,-4,-40,60,24,40],"2431":[-40,0,-10,40,8,10],"2445":[-120,-4,-20,120,8,20],
   "2453a":[-10,-4,-10,10,120,10],"2453b":[-10,-4,-10,10,120,10],"2456":[-60,-4,-20,60,24,20],
   "2465":[-160,-4,-10,160,24,10],"26603":[-30,0,-20,30,8,20],"3001":[-40,-4,-20,40,24,20],
   "3002":[-30,-4,-20,30,24,20],"3003":[-20,-4,-20,20,24,20],"3004":[-20,-4,-10,20,24,10],
   "3005":[-10,-4,-10,10,24,10],"3006":[-100,-4,-20,100,24,20],"3007":[-80,-4,-20,80,24,20],
   "30072":[-240,-4,-120,240,24,120],"3008":[-80,-4,-10,80,24,10],"3009":[-60,-4,-10,60,24,10],
   "3010":[-40,-4,-10,40,24,10],"30144":[-40,-4,-20,40,72,20],"30145":[-20,-4,-20,20,72,20],
   "3020":[-40,-4,-20,40,8,20],"3021":[-30,-4,-20,30,8,20],"3022":[-20,-4,-20,20,8,20],
   "3023a":[-20,-4,-10,20,8,10],"3023b":[-20,-4,-10,20,8,10],"3024":[-10,-4,-10,10,8,10],
   "3026":[-240,-4,-60,240,8,60],"3027":[-160,-4,-60,160,8,60],"3028":[-120,-4,-60,120,8,60],
   "3029":[-120,-4,-40,120,8,40],"3030":[-100,-4,-40,100,8,40],"3031":[-40,-4,-40,40,8,40],
   "3032":[-60,-4,-40,60,8,40],"3033":[-100,-4,-60,100,8,60],"3034":[-80,-4,-20,80,8,20],
   "3035":[-80,-4,-40,80,8,40],"3036":[-80,-4,-60,80,8,60],"30400":[-180,-4,-40,180,24,40],
   "3065":[-20,-4,-10,20,24,10],"3066":[-40,-4,-10,40,24,10],"3067a":[-60,-4,-10,60,24,10],
   "3067b":[-60,-4,-10,60,24,10],"3068a":[-20,0,-20,20,8,20],"3068b":[-20,0,-20,20,8,20],
   "3069a":[-20,0,-10,20,8,10],"3069b":[-20,0,-10,20,8,10],"3070a":[-10,0,-10,10,8,10],
   "3070b":[-10,0,-10,10,8,10],"3245a":[-20,-4,-10,20,48,10],"3245c":[-20,-4,-10,20,48,10],
   "3334":[-240,-4,-160,240,4,160],"3456":[-140,-4,-60,140,8,60],"3460":[-80,-4,-10,80,8,10],
   "3497":[-240,-4,-80,240,4,80],"3622":[-30,-4,-10,30,24,10],"3623":[-30,-4,-10,30,8,10],
   "3645":[-400,-4,-240,400,4,240],"3666":[-60,-4,-10,60,8,10],"3710":[-40,-4,-10,40,8,10],
   "3754":[-60,-4,-10,60,120,10],"3795":[-60,-4,-20,60,8,20],"3811":[-320,-4,-320,320,4,320],
   "3832":[-100,-4,-20,100,8,20],"3865":[-160,-4,-80,160,4,80],"3867":[-160,-4,-160,160,4,160],
   "39266":[-50,-4,-10,50,48,10],"3958":[-60,-4,-60,60,8,60],"397":[-160,-4,-100,160,4,100],
   "41539":[-80,-4,-80,80,8,80],"4162":[-80,0,-10,80,8,10],"4186":[-480,-4,-480,480,4,480],
   "4187":[-320,-4,-80,320,4,80],"4201":[-80,-4,-80,80,24,80],"4202":[-120,-4,-40,120,24,40],
   "4204":[-160,-4,-80,160,24,80],"4282":[-160,-4,-20,160,8,20],"43802":[-80,-4,-80,80,24,80],
   "44041":[-160,-4,-80,160,24,80],"44042":[-60,-4,-40,60,24,40],"4477":[-100,-4,-10,100,8,10],
   "48288":[-160,0,-80,160,8,80],"49311":[-40,-4,-10,40,72,10],"60033":[-120,-4,-40,120,24,40],
   "60479":[-120,-4,-10,120,8,10],"6111":[-100,-4,-10,100,24,10],"6112":[-120,-4,-10,120,24,10],
   "6212":[-100,-4,-40,100,24,40],"6213":[-60,-4,-20,60,72,20],"6320":[-80,0,-60,80,8,60],
   "63864":[-30,0,-10,30,8,10],"6636":[-60,0,-10,60,8,10],"6850":[-180,-4,-160,180,4,160],
   "6881a":[-60,0,-60,60,8,60],"6881b":[-60,0,-60,60,8,60],"6934":[-60,0,-30,60,8,30],
   "69729":[-60,0,-20,60,8,20],"700a":[-200,-4,-100,200,24,100],"700b":[-200,-4,-100,200,24,100],
   "728":[-110,-4,-80,110,8,80],"733":[-100,-4,-100,100,24,100],"772":[-20,-4,-10,20,48,10],
   "782":[-500,-4,-500,500,4,500],"78329":[-50,-4,-10,50,8,10],"8165":[-80,0,-40,80,8,40],
   "819":[-120,-4,-80,120,4,80],"86996":[-10,-4,-10,10,16,10],"87079":[-40,0,-20,40,8,20],
   "88393":[-20,-4,-10,20,120,10],"90498":[-160,0,-80,160,8,80],"91405":[-160,-4,-160,160,8,160],
   "91988":[-140,-4,-20,140,8,20],"92438":[-160,-4,-80,160,8,80],"925":[-80,-4,-10,80,24,10],
   "925a":[-80,-4,-10,80,24,10],"u1193":[-240,-4,-240,240,4,240],"u1454":[-200,-4,-140,200,4,140],
   "u568":[-220,-4,-80,220,4,80],"2454a":[-20,-4,-10,20,120,10],"2454b":[-20,-4,-10,20,120,10],
   "3755a":[-30,-4,-10,30,120,10],"3755b":[-30,-4,-10,30,120,10],"46212a":[-20,-4,-10,20,120,10],
   "4216":[-20,-4,-10,20,24,10],"4217":[-140,-4,-10,140,24,10],"2653":[-40,-4,-10,40,24,10],
   "6056":[-20,-4,-20,20,144,20],
 }
 const cross={"2431":"2431","2456":"2456","3001":"3001","3002":"3002","3003":"3003","3004":"3004","3005":"3005","3007":"3007","3008":"3008","3009":"3009","3010":"3010","3020":"3020","3021":"3021","3022":"3022","3024":"3024","3031":"3031","3032":"3032","3034":"3034","3035":"3035","3036":"3036","3460":"3460","3622":"3622","3623":"3623","3666":"3666","3710":"3710","3795":"3795","3958":"3958","4162":"4162","6636":"6636","26603":"26603","41539":"41539","63864":"63864","87079":"87079","91405":"91405","3023b":"3023","3070b":"3070b","3069b":"3069b","3068b":"3068b"}
 // Rebrickable code -> [Rebrickable name, LDraw code, LDConfig label, display value].
 const palette={
   0:["Black",0,"Black","#1B2A34"],
   1:["Blue",1,"Blue","#1E5AA8"],
   2:["Green",2,"Green","#00852B"],
   4:["Red",4,"Red","#B40000"],
   14:["Yellow",14,"Yellow","#FAC80A"],
   15:["White",15,"White","#F4F4F4"],
   19:["Tan",19,"Tan","#D7BA8C"],
   25:["Orange",25,"Orange","#D67923"],
   27:["Lime",27,"Lime","#A5CA18"],
   28:["Dark Tan",28,"Dark_Tan","#897D62"],
   29:["Bright Pink",29,"Bright_Pink","#FF9ECD"],
   70:["Reddish Brown",70,"Reddish_Brown","#5F3109"],
   71:["Light Bluish Gray",71,"Light_Bluish_Grey","#969696"],
   72:["Dark Bluish Gray",72,"Dark_Bluish_Grey","#646464"],
   85:["Dark Purple",85,"Medium_Lilac","#441A91"],
   191:["Bright Light Orange",191,"Bright_Light_Orange","#FCAC00"],
   212:["Bright Light Blue",212,"Bright_Light_Blue","#9DC3F7"],
   288:["Dark Green",288,"Dark_Green","#00451A"],
   320:["Dark Red",320,"Dark_Red","#720012"],
   322:["Medium Azure",322,"Medium_Azure","#68C3E2"],
   378:["Sand Green",378,"Sand_Green","#708E7C"],
   484:["Dark Orange",484,"Dark_Orange","#91501C"],
 }
 const rot=[[1,0,0,0,1,0,0,0,1],[0,0,1,0,1,0,-1,0,0]]
 const has=(o,k)=>Object.hasOwn(o,k)
 const obj=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)
 const requireOk=(condition,code,message)=>{if(!condition)throw Object.assign(Error(message),{code})}
 const clean=(s,max=64)=>typeof s==='string'?Array.from(s.replace(/[\x00-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069\uFEFF]/g,' ').replace(/\s+/g,' ').trim()).slice(0,max).join(''):''
 const pieceKey=p=>p.id+'_'+p.color
 function create(B,LIB){
   function geometry(id){
     requireOk(typeof id==='string'&&has(bounds,id)&&has(B.types,id),'PART','缺少已核对的 LDraw 文件编号。请使用带版本后缀的编号，例如 3023b。')
     const t=B.types[id],[x0,y0,z0,x1,y1,z1]=bounds[id]
     const body=t.family==='Baseplate'?4:t.plates*8
     requireOk(t.id===id&&x0===-x1&&z0===-z1&&x1===10*t.l&&z1===10*t.w&&y1===body&&y0===(t.family==='Tile'?0:-4)&&
       [x1-x0,y1-y0,z1-z0].every((v,i)=>Math.abs(v*.4-t.cad[i])<.00001),'GEOMETRY',id+' 的原点、轴向或层高与测量快照不符。')
     return {id,file:id+'.dat',family:t.family,min:[x0,y0,z0],max:[x1,y1,z1],body_ldu:y1,stud_ldu:-y0||0,
       native_x_studs:x1/10,native_z_studs:z1/10,buildable:has(cross,id)}
   }
   function colour(c){
     requireOk(Number.isInteger(c)&&has(palette,c)&&B.swatches.includes(c),'COLOUR','缺少已核对的色号，请使用街区调色板。')
     const [rb_name,ldraw_code,ldraw_name,display]=palette[c],rb=LIB.e.colors[c]
     requireOk(rb?.name===rb_name&&rb.transparent===false,'COLOUR','色号 '+c+' 的名称或材质与记录不符。')
     return {rb_code:c,rb_name,ldraw_code,ldraw_name,display}
   }
   function placement(p){
     const {id,r,x,y,z}=p,g=geometry(id)
     requireOk([0,1].includes(r)&&[x,z].every(Number.isSafeInteger)&&Number.isSafeInteger(y*2)&&typeof y==='number','POSE','坐标或朝向无效。')
     const a=r?g.native_z_studs:g.native_x_studs,b=r?g.native_x_studs:g.native_z_studs
     // Three.js -> LDraw is a half-turn around X. Preserve handedness by
     // reversing both Y and Z. +X of an r=1 part points to LDraw -Z.
     const position=[20*x+10*a-160,-8*y-g.body_ldu,160-20*z-10*b]
     const matrix=rot[r].slice()
     const min=[20*x-160,position[1]-g.stud_ldu,160-20*(z+b)]
     const max=[20*(x+a)-160,-8*y||0,160-20*z]
     return {file:g.file,position,matrix,min,max}
   }
   function candidates(p){
     const g=geometry(p.id)
     requireOk(g.buildable&&cross[p.id]===LIB.cross[p.id],'UNMAPPED',p.id+' 有几何记录，但没有经过核对的街区零件映射。')
     colour(p.color)
     const list=B.ids(p.id,p.color)
     requireOk(list.length>0&&list.every(v=>typeof v==='string'&&/^\d+$/.test(v)),'ELEMENT',p.id+' 与色号 '+p.color+' 缺少候选元素号。')
     return list
   }
   function verifyCode(p,list,full=false){
     if(full||has(p,'rb_part'))requireOk(p.rb_part===cross[p.id],'RB_PART',p.id+' 的 Rebrickable 零件编号不符。')
     if(full||has(p,'element_id'))requireOk(list.includes(p.element_id),'ELEMENT',p.id+' 的候选元素号与颜色或零件版本不符。')
     const element=p.element_id??list[0],design=LIB.e.designs[element]
     requireOk(typeof design==='string'&&design.length&&(!(full||has(p,'design_id'))||p.design_id===design),'DESIGN',p.id+' 缺少对应设计号或设计号有误。')
   }
   function convert(input){
     const issues=[]
     const name=clean(input?.name)||'我的积木作品'
     const report={format:'brick-ldraw-check/v1',name,ok:false,release,source_sha256:source,issues,part_count:0,step_count:0,
       units:'LDU',basis:'X = X, Y = -Y, Z = -Z',origin:'bottom centre of the 16 x 16 root plate',colours:[],items:[],placements:[]}
     const fail=(e,index)=>{
       const prefix=index==null?'':'第 '+(index+1)+' 件 · '
       issues.push({code:e.code||'INVALID',index:index??null,message:prefix+e.message})
     }
     const blocked=()=>({ok:false,text:'',report,filename:'',issues})
     try{
       requireOk(LIB.meta?.release===release&&LIB.meta?.sha256===source,'LIBRARY','零件库快照已变化，请先重新核对原点与版本。')
       requireOk(obj(input)&&(!has(input,'format')||input.format==='brick-world/v1'),'FORMAT','请使用单件积木作品。合单请先选中其中一款图纸。')
       const full=input.format==='brick-world/v1'
       requireOk(Array.isArray(input.parts)&&input.parts.length>0&&input.parts.length<=2500,'PARTS','图纸需包含 1 至 2500 件。')
       const parts=[]
       report.part_count=input.parts.length
       for(let i=0;i<input.parts.length;i++){
         try{
           const p=input.parts[i]
           requireOk(obj(p),'PART','缺少零件数据。')
           const {id,color,x,y,z,r}=p
           const list=candidates(p)
           verifyCode(p,list)
           requireOk([x,y,z].every(Number.isInteger)&&[0,1].includes(r),'POSE','需使用整数格坐标、整数板层与朝向 0 或 1。')
           parts.push({id,color,x,y,z,r})
         }catch(e){fail(e,i)}
       }
       if(issues.length)return blocked()
       let canonical
       try{canonical=B.pack(0,0,parts)}
       catch(e){fail({code:'LAYOUT',message:e.message});return blocked()}
       const {revision,steps,bom,review_overhang_count}=canonical
       Object.assign(report,{revision,step_count:steps.length,review_overhang_count})
       if(full||has(input,'revision'))requireOk(input.revision===revision,'REVISION','版本号与零件坐标不一致。请重新导出原始图纸。')
       if(full||has(input,'steps'))requireOk(JSON.stringify(input.steps)===JSON.stringify(steps),'STEPS','步骤与当前版本的装配索引不一致。请检查遗漏、重复或顺序变化。')
       const selected=new Map()
       if(full||has(input,'bom')){
         requireOk(Array.isArray(input.bom)&&input.bom.length===bom.length,'BOM','材料表种类数与模型不一致。')
         const needed=new Map(bom.map(r=>[pieceKey(r),r.qty]))
         for(const row of input.bom){
           requireOk(obj(row)&&needed.has(pieceKey(row))&&row.qty===needed.get(pieceKey(row)),'BOM','材料表有漏件、重复、数量或颜色不符。')
           verifyCode(row,candidates(row),true)
           needed.delete(pieceKey(row));selected.set(pieceKey(row),row.element_id)
         }
       }
       for(const p of input.parts)if(has(p,'element_id')){
         const key=pieceKey(p)
         requireOk(!selected.has(key)||selected.get(key)===p.element_id,'ELEMENT','同一款式和颜色出现了不同候选元素号。')
         selected.set(key,p.element_id)
       }
       const paletteUsed=new Map()
       report.items=bom.map(p=>{
         const element_id=selected.get(pieceKey(p))||p.element_id
         const design_id=LIB.e.designs[element_id],c=colour(p.color)
         paletteUsed.set(p.color,c)
         return {...p,element_id,design_id,file:p.id+'.dat',ldraw_colour:c.ldraw_code,candidate_count:B.ids(p.id,p.color).length}
       })
       report.colours=[...paletteUsed.values()].sort((a,b)=>a.rb_code-b.rb_code)
       const filename='brick-'+revision+'.ldr'
       const lines=['0 Brick Workshop - '+name,'0 Name: '+filename,'0 // Local design '+revision,
         '0 // LDraw references only. Model origin: centre of bottom face. Front: -Z.']
       const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity]
       for(let s=0;s<steps.length;s++){
         if(s)lines.push('0 STEP')
         for(const index of steps[s]){
           const p=parts[index],item=placement(p),code=paletteUsed.get(p.color).ldraw_code
           lines.push([1,code,...item.position,...item.matrix,item.file].join(' '))
           for(let i=0;i<3;i++){min[i]=Math.min(min[i],item.min[i]);max[i]=Math.max(max[i],item.max[i])}
           report.placements.push({index,step:s+1,source:[p.x,p.y,p.z,p.r],ldraw_colour:code,...item})
         }
       }
       const size=max.map((v,i)=>v-min[i])
       report.bounds={min,max,size,approx_mm:size.map(n=>Number((n*.4).toFixed(2)))}
       Object.assign(report,{ok:true,filename})
       return {ok:true,text:lines.join('\r\n')+'\r\n',filename,report,issues}
     }catch(e){fail(e);return blocked()}
   }
   function present(doc,{show,btn,esc,cleanup,notice,back}){
     const result=convert(doc),{report:r,issues}=result
     let html
     if(result.ok){
       const [w,h,d]=r.bounds.approx_mm
       const weak=r.review_overhang_count?'<div class="warnbox">'+r.review_overhang_count+' 件支撑偏少，需实物试拼。</div>':''
       html='<h3>'+esc(r.name)+'　·　'+esc(r.revision)+'</h3><p>已核对零件号、颜色、原点、朝向和装配步骤。模型供设计师复建，尚未在 Studio 中试导入。</p>'+
         '<div class="facts"><small><b>'+r.part_count+'</b>积木</small><small><b>'+r.step_count+'</b>步骤</small><small><b>'+r.colours.length+'</b>颜色</small></div>'+
         '<div class="note">CAD 外廓约 '+w+' × '+d+' × '+h+' 毫米，按宽、深、高排列。地板底面中心为原点，正面朝 −Z。色号按标准名称核对，屏幕色可能有差异。</div>'+weak+
         '<details><summary>核对 '+r.items.length+' 种零件与颜色</summary><table><tr><th>LDraw 文件</th><th>色号</th><th>候选元素</th><th>数量</th></tr>'+
         r.items.map(p=>'<tr><td>'+esc(p.file)+'</td><td>'+p.ldraw_colour+'</td><td>'+esc(p.element_id)+'</td><td>'+p.qty+'</td></tr>').join('')+'</table></details>'+
         '<details><summary>核对颜色名称</summary><table><tr><th>街区颜色</th><th>LDraw 色号及名称</th></tr>'+r.colours.map(c=>'<tr><td>'+esc(c.rb_name)+'</td><td><i class="circle" style="background:'+c.display+'"></i>'+c.ldraw_code+' · '+esc(c.ldraw_name)+'</td></tr>').join('')+'</table></details>'+
         '<p>使用设计软件打开 .ldr 文件后，检查是否缺少带后缀的零件，复核步数、连接与颜色。原图纸 JSON 请另行保留。</p>'
     }else{
       html='<div class="warnbox">未生成模型。请先修正以下问题。</div>'+issues.slice(0,12).map(e=>'<p>'+esc(e.message)+'</p>').join('')+
         (issues.length>12?'<p>其余 '+(issues.length-12)+' 项见报告。</p>':'')
     }
     const foot=btn('ldBack','返回','','','id="ldBack"')+btn('ldReport','核对报告','','','id="ldReport"')+
       (result.ok?btn('ldSave','下载 .ldr','download','sun','id="ldSave"'):'')
     show('实体模型导出',html,foot,true)
     const listeners=[]
     function bind(id,act){
       const node=document.getElementById(id)
       node.addEventListener('click',act);listeners.push(()=>node.removeEventListener('click',act))
     }
     function save(filename,text,type){
       try{
         const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}))
         a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
       }catch(e){notice?.('下载失败，请检查浏览器下载权限。')}
     }
     bind('ldBack',()=>back?back():document.querySelector('#pop [data-do="close"]')?.click())
     bind('ldReport',()=>save('LDraw核对-'+(r.revision||'待修正')+'.json',JSON.stringify(r,null,2),'application/json;charset=utf-8'))
     if(result.ok)bind('ldSave',()=>save(result.filename,result.text,'text/plain;charset=utf-8'))
     cleanup?.(()=>listeners.forEach(f=>f()))
     return result
   }
   return {convert,show:present,geometry,placement,colour}
 }
 if(typeof module==='object'&&module.exports)module.exports={create}
 else window.StreetLDraw=create(window.B,window.LIB)
})()
