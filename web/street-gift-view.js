// Original, dependency-free gift renderer. The exported page reuses only the
// functions below, the stylesheet and a whitelisted physical design snapshot.
;(function(root){
 'use strict'
 // Orthographic camera over real 3D cells. Traverse rear columns first and
 // each column bottom to top. Faces belonging to the same brick share a
 // continuous plane, with seams drawn only along the outer edges of the part.
 function paint(canvas,m,opt={}){
   const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height
   const yaw=opt.yaw??.38,tilt=opt.tilt??.415,cs=Math.cos(yaw),sn=Math.sin(yaw),up=Math.sin(tilt),flat=Math.cos(tilt)
   const fx=sn>=0?1:-1,fz=cs>=0?1:-1,stop=opt.step??m.stages.length-1
   const split=(opt.gap||0)*Math.min(2,24/(stop||1))
   let left=Infinity,right=-Infinity,low=Infinity,high=-Infinity
   const U=(x,z)=>cs*(x-8)-sn*(z-8)
   const V=(x,z,y)=>up*(sn*(x-8)+cs*(z-8))-flat*y
   for(const p of m.pieces){
     if(p.step>stop)break
     for(const x of [p.x,p.x+p.w])for(const z of [p.z,p.z+p.d]){
       const u=U(x,z)
       left=Math.min(left,u);right=Math.max(right,u)
       low=Math.min(low,V(x,z,p.top*.4+p.step*split+(p.t.family==='Tile'?0:.218)))
       high=Math.max(high,V(x,z,p.y*.4+p.step*split))
     }
   }
   const scale=Math.min(W/(9+Math.max(14,right-left)*.68),H/(2+Math.max(high-low,3)*1.04))*(opt.zoom||1)
   const S=Math.min(scale, Math.min(W,H)*.22)
   const cx=W/2-(left+right)*S/2,cy=H/2-(low+high)*S/2
   const point=(x,z,h)=>[cx+U(x,z)*S,cy+V(x,z,h)*S]
   ctx.clearRect(0,0,W,H)
   ctx.lineCap='round';ctx.lineJoin='round'
   const shadow=(x,y,w,h,a)=>{
     ctx.save();ctx.translate(x,y);ctx.scale(w,h)
     const shade=ctx.createRadialGradient(0,0,0,0,0,1)
     shade.addColorStop(0,'rgba(45,20,8,'+a+')');shade.addColorStop(.64,'rgba(45,20,8,'+a*.61+')');shade.addColorStop(1,'rgba(45,20,8,0)')
     ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
   }
   shadow(cx,cy+.16*S,12*S,(11*up+.42)*S,.23)
   function face(a,b,c,d,color){
     ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.lineTo(...d);ctx.closePath()
     ctx.fillStyle=color;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();ctx.fill()
   }
   function line(a,b,c,w){
     ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=c;ctx.lineWidth=Math.max(.6,w*S);ctx.stroke()
   }
   function peg(p,t){
     const x=p[0],y=p[1],h=.214*S*flat,r=.3*S,ry=Math.max(.2,up*r)
     if(S<3.6)return
     ctx.beginPath();ctx.ellipse(x,y,r*1.1,ry+.026*S,0,0,2*Math.PI);ctx.fillStyle=t.dusk;ctx.fill()
     if(h>.32){
       ctx.beginPath();ctx.ellipse(x,y,r,ry,0,0,Math.PI);ctx.lineTo(x-r,y-h)
       ctx.ellipse(x,y-h,r,ry,0,Math.PI,0);ctx.closePath();ctx.fillStyle=t.shade;ctx.fill()
       if(S>=10){
         ctx.beginPath();ctx.ellipse(x,y,r,ry,0,1.13,2.5);ctx.ellipse(x,y-h,r,ry,0,2.5,1.13,true);ctx.closePath()
         ctx.fillStyle=t.gloss;ctx.fill()
       }
     }
     ctx.beginPath();ctx.ellipse(x,y-h,r*.962,ry*.975,0,0,2*Math.PI)
     ctx.fillStyle=t.peg;ctx.fill()
     if(S>=9){
       ctx.beginPath();ctx.ellipse(x,y-h,r*.885,ry*.91,0,3,5)
       ctx.lineWidth=.035*S;ctx.strokeStyle=t.high;ctx.stroke()
     }
   }
   const paints=new Map()
   function colors(p){
     const focus=!opt.mark||p.step===stop&&(!opt.item||p.n===opt.item)
     const key=p.t.hex+(focus?'1':'0')
     if(paints.has(key))return paints.get(key)
     const n=parseInt(p.t.hex.slice(1),16)
     const c=[16,8,0].map(k=>{
       const a=n>>k&255
       return focus?a:201+a*.17
     })
     const tint=k=>'rgb('+c.map(a=>Math.round(k<0?a*(1+k):a+(255-a)*k)).join(',')+')'
     const pal={top:tint(.08),peg:tint(.19),high:tint(.52),shade:tint(-.31),gloss:tint(.02),dusk:tint(-.17),
       x:tint(-.24+.1*Math.abs(sn)),z:tint(-.02-.1*Math.abs(sn)),edge:focus&&opt.mark?'#5c3426':tint(-.4)}
     paints.set(key,pal);return pal
   }
   const direction=(i,sign)=>sign>0?i:15-i
   for(let j=0;j<16;j++)for(let i=0;i<16;i++){
     const x=direction(i,fx),z=direction(j,fz),a=x+(fx<0?1:0),b=z+(fz<0?1:0)
     const column=m.stack[z*16+x]
     for(let k=0;k<column.length;k++){
       const p=column[k]
       if(p.step>stop)break
       const next=column[k+1],upper=!next||next.step>stop||next.y!==p.top||split>0&&next.step!==p.step
       const l=a===p.x+(fx<0?p.w:0),r=a+fx===p.x+(fx>0?p.w:0),back=b===p.z+(fz<0?p.d:0),front=b+fz===p.z+(fz>0?p.d:0)
       if(!front&&!r&&!upper)continue
       const bottom=p.y*.4+p.step*split,h=bottom+p.t.h*.4,t=colors(p)
       const A=point(a,b,h),B=point(a+fx,b,h),C=point(a+fx,b+fz,h),D=point(a,b+fz,h)
       const E=point(a+fx,b+fz,bottom)
       if(r){
         const F=point(a+fx,b,bottom)
         face(B,C,E,F,t.x);line(F,E,t.edge,.034)
         if(back)line(B,F,t.edge,.022)
       }
       if(front){
         const G=point(a,b+fz,bottom)
         face(D,C,E,G,t.z);line(G,E,t.edge,.04)
         if(l)line(D,G,t.edge,.026)
         if(r)line(C,E,t.edge,.026)
       }
       if(upper){
         face(A,B,C,D,t.top)
         if(back)line(A,B,t.edge,.035)
         if(l)line(A,D,t.edge,.032)
         if(p.t.family!=='Tile')peg(point(x+.5,z+.5,h),t)
       }
       if(r)line(B,C,t.high,.028)
       if(front)line(D,C,t.high,.033)
     }
   }
 }
 // Numbered footprint plus the exact studs under each current component.
 function diagram(m,step,selected=0){
   const s=m.stages[step]
   const txt=(x,y,t,k=12,c='#4d5251')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-size="'+k+'" font-weight="700">'+t+'</text>'
   let grid='',labels='',support='',newParts=''
   for(let i=0;i<16;i++){
     labels+=txt(10+20*i,-6,String.fromCharCode(65+i))+txt(-13,i*20+14,i+1)
     grid+='<path d="M'+i*20+' 0v320M0 '+i*20+'h320"/>'
   }
   for(let j=0;j<256;j++){
     let prev=null
     for(const p of m.stack[j]){if(p.step>=step)break;prev=p}
     if(!prev||prev.top!==s.y||prev.t.family==='Tile')continue
     support+='<circle cx="'+(10+j%16*20)+'" cy="'+(10+(j>>4)*20)+'" r="4.2" fill="#becac9"/>'
   }
   for(const p of s.parts){
     const x=p.x*20,y=p.z*20,w=p.w*20,h=p.d*20
     const fade=selected&&selected!==p.n?' opacity=".4"':''
     newParts+='<g data-pin="'+p.n+'"'+fade+'><rect x="'+(x+1)+'" y="'+(y+1)+'" width="'+(w-2)+'" height="'+(h-2)+'" rx="2.7" fill="'+p.t.hex+'" stroke="#243736" stroke-width="1.6"/>'
     for(let j=p.z;j<p.z+p.d;j++)for(let i=p.x;i<p.x+p.w;i++){
       const skip=step&&!p.pins.includes(j*16+i)
       if(skip)newParts+='<path d="M'+(i*20+4)+' '+(j*20+16)+'l12 -12" stroke="#fff" stroke-width="3"/><path d="M'+(i*20+4)+' '+(j*20+16)+'l12 -12" stroke="#555" stroke-width="1.3"/>'
       else if(p.t.family!=='Tile')newParts+='<circle cx="'+(10+i*20)+'" cy="'+(10+j*20)+'" r="4.8" fill="#fff" opacity=".3" stroke="#213b39"/>'
     }
     newParts+='<circle cx="'+(x+10)+'" cy="'+(y+10)+'" r="8.25" fill="#fff" stroke="#253c3a" stroke-width="1.2"/>'+txt(x+10,y+14,p.n,p.n>9?10:12,'#152f31')+'</g>'
   }
   return '<svg viewBox="-26 -23 356 354" role="img" aria-label="第 '+(step+1)+' 步俯视图">'+labels+
     '<rect width="320" height="320" fill="#fafbf9" stroke="#9eb0ab"/><g stroke="#d7dedb">'+grid+'</g>'+support+newParts+'</svg>'
 }
 const css=`
:root{--red:#9a342a;--deep:#6e1e1a;--soft:#f2c9b3;--bg:#f4dfc7;--mild:#faecd9;--gold:#edba63;--ink:#442d27;--muted:#7a5b4b;--line:#e3d0b7;--paper:#fffbf2;color:var(--ink);font:15px/1.55 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;color-scheme:light}
:root[data-t=ink]{--red:#254972;--deep:#142c54;--soft:#b4cee6;--bg:#d7e2eb;--mild:#eff2f5;--ink:#21314f;--muted:#546780;--line:#c7d0db;--paper:#fbfaf6}
:root[data-t=mint]{--red:#166452;--deep:#0d463f;--soft:#abd5bd;--bg:#dce7d6;--mild:#e9f3e7;--ink:#1b4034;--muted:#566e5c;--line:#c4d7bd;--paper:#fcfbf2}
*{box-sizing:border-box}
[hidden],#paper{display:none!important}
body,p,h1,h2,h3,figure{margin:0}
body{min-height:100vh;background:radial-gradient(ellipse at 50% 0%,var(--paper),transparent 72%),radial-gradient(#4d1d130b .9px,transparent .9px) 0 0 / 6px 6px,var(--bg)}
button,input{font:inherit;color:inherit;accent-color:var(--red)}
button,select{cursor:pointer;background:transparent;border:0;font-weight:650;line-height:1.2;transition:background .2s,transform .2s;padding:9px 11px;min-height:37px;border-radius:12px}
button{touch-action:manipulation}
button:focus-visible,canvas:focus-visible,summary:focus-visible{outline:3px solid #137389;outline-offset:2px}
button:hover{background:#7239120d}
button:active{transform:translateY(1px)}
button:disabled{opacity:.46;cursor:default}
button.hot{background:var(--red);box-shadow:0 3px 0 var(--deep);color:white;padding:13px 22px;letter-spacing:.03em}
button.hot:hover{background:var(--deep)}
button.soft,button[aria-pressed=true]{background:var(--mild);color:var(--red)}
button.line{border:1px solid var(--line);background:var(--paper)}
button.line:hover{border-color:var(--red)}
h1,h2,.letter,.serif{font-family:"Songti SC",STSong,"Noto Serif CJK SC",serif;font-weight:700}
.code{font:600 12px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.025em}
.cap{font-weight:720;letter-spacing:.17em;font-size:11px;color:var(--red)}
.small,small{font-size:13px;color:var(--muted)}
.row,.between,.brand,.nav,.tabs,.counter,.action{display:flex;align-items:center;gap:10px}
.between{justify-content:space-between}
.brand{font-size:15px;letter-spacing:.11em;font-weight:750;color:var(--red);gap:7px}
.brand svg{display:block;width:33px;height:33px}
.mark{display:inline-flex;align-items:center;justify-content:center;gap:14px}
.mark:before,.mark:after{content:'';width:40px;height:1px;background:currentColor;opacity:.4}
#intro{padding:38px 26px;min-height:100vh;min-height:100svh;display:grid;place-items:center;position:relative;overflow:hidden}
#intro:before,#intro:after{content:'';position:absolute;inset:19px;border:1px solid color-mix(in srgb,var(--red) 33%,transparent);border-radius:27px;pointer-events:none}
#intro:after{inset:25px;border-radius:22px}
#intro>div{text-align:center;position:relative;max-width:680px;width:100%}
#intro .brand{justify-content:center;margin-bottom:20px}
#intro h1{font-size:clamp(24px,3.9vw,54px);letter-spacing:.065em;line-height:1.28;overflow-wrap:anywhere}
#intro .who{font-size:16px;letter-spacing:.06em;margin:8px auto 0;overflow-wrap:anywhere}
#box{display:block;padding:0;width:min(97%,59vh,485px);margin:3px auto -6px;position:relative;background:none;perspective:600px}
#box svg{display:block;width:100%;filter:drop-shadow(0 13px 10px #542b171c)}
#lid{transform-origin:230px 172px}
#wrap{transform-origin:210px 290px}
#box:hover #lid{transform:translateY(-4px)}
#tear{min-width:203px;font-size:17px;letter-spacing:.14em;padding:15px 30px;border-radius:35px}
#tear span{opacity:.88;margin-left:15px}
#intro .small{margin-top:21px;letter-spacing:.06em}
.twinkle{animation:twinkle 2.6s ease-in-out alternate infinite}
@keyframes twinkle{to{opacity:.32}}
@keyframes lid{15%{transform:translate(0,2px) rotate(1deg)}65%{opacity:1}to{opacity:0;transform:translate(20px,-215px) rotate(13deg)}}
@keyframes wrap{30%{transform:translateY(2px)}to{opacity:0;transform:translateY(140px) scale(.82)}}
@keyframes enter{from{opacity:.05;transform:translateY(20px) scale(.985)}to{opacity:1;transform:none}}
.opening #lid{animation:lid .64s ease-in forwards}
.opening #wrap{animation:wrap .69s ease-in forwards}
.opening #tear{opacity:0}
#confetti{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:6}
#confetti i{position:absolute;left:50%;top:48%;height:9px;width:9px;transform:rotate(45deg);animation:spray 1.55s cubic-bezier(.12,.52,.35,1) forwards}
@keyframes spray{0%{opacity:0}10%{opacity:1}45%{transform:translate(calc(var(--dx)*.73),var(--dy)) rotate(320deg)}to{transform:translate(var(--dx),50vh) rotate(810deg);opacity:0}}
#main{margin:0 auto;padding:22px clamp(14px,4.2vw,58px) 24px;max-width:1290px;animation:enter .53s ease-out}
#main>header{padding-bottom:16px}
.nav{gap:8px;flex-wrap:wrap;justify-content:flex-end;font-size:14px}
#book{color:var(--red);background:var(--paper);border:1px solid var(--line)}
.top{border:1px solid #fff9;border-radius:26px;box-shadow:0 20px 45px #60362012;overflow:hidden;background:var(--paper)}
.title{padding:22px 28px 19px;display:flex;align-items:center;justify-content:space-between;gap:15px;border-bottom:1px solid var(--line)}
.title h1{font-size:clamp(22px,2.5vw,34px);line-height:1.32;margin-bottom:4px;overflow-wrap:anywhere}
.tabs{padding:4px;gap:3px;background:var(--mild);border-radius:14px;flex:none}
.tabs button{padding:9px 22px;color:var(--muted)}
.tabs button[aria-pressed=true]{background:var(--red);color:white;box-shadow:0 2px 6px #5a1b1217}
.stage{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(327px,1fr)}
.left{display:flex;flex-direction:column;background:var(--mild);min-width:0}
.frame{position:relative;flex:1;min-height:clamp(350px,49vh,550px);background:radial-gradient(ellipse at 50% 32%,var(--paper),transparent 63%),radial-gradient(#4f321609 1px,transparent 1px) 0 0/7px 7px}
#art,#planLarge{display:block;position:absolute;inset:0;height:100%;width:100%;touch-action:none;cursor:grab}
#art:active{cursor:grabbing}
#planLarge{cursor:default;padding:12px;touch-action:auto}
#planLarge svg{height:100%;width:100%}
#zoom{position:absolute;bottom:12px;right:14px;background:var(--paper);border:1px solid var(--line);border-radius:14px;display:grid;box-shadow:0 2px 6px #7a4a1c0a}
#zoom button{font-size:18px;font-weight:550;width:38px}
#hint{position:absolute;top:11px;left:16px;font-weight:620;pointer-events:none;font-size:12px;color:var(--muted)}
#tip{pointer-events:none;position:absolute;left:11px;bottom:12px;border-radius:8px;background:var(--paper);color:var(--muted);padding:5px 9px;font-size:12px}
.tools{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:12px 18px;border-top:1px solid var(--line);font-size:14px}
.tools>div{display:flex;align-items:center;gap:4px}
.tools button{padding:9px}
.tools button[aria-pressed=true]{background:var(--paper);box-shadow:0 2px 4px #3723130c}
.tools label{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:650;white-space:nowrap}
.tools input{width:clamp(65px,9vw,140px)}
aside{border-left:1px solid var(--line);padding:26px clamp(18px,2.4vw,33px)}
#letter{display:flex;flex-direction:column;justify-content:space-between;gap:22px}
.mail{margin:0 0 16px;border-bottom:1px dashed var(--line);padding-bottom:19px}
.postage{width:73px;color:var(--red);transform:rotate(7deg)}
.mail b{font-size:19px;overflow-wrap:anywhere;margin-right:8px}
.letter{font-size:clamp(19px,1.55vw,24px);line-height:1.84;overflow-wrap:anywhere;letter-spacing:.028em;white-space:pre-line}
.sign{text-align:right;color:var(--red);margin-top:20px;overflow-wrap:anywhere;font-size:17px}
.choices{display:grid;gap:10px}
.choices .row button{flex:1}
.help{font-size:12px;color:var(--muted);margin-top:8px}
.foot{padding:18px 8px;color:var(--muted);font-size:13px}
.foot details{max-width:720px}
summary{cursor:pointer;font-weight:660}
details p{margin:.6em 0}
#steps{padding:16px 20px;display:flex;flex-direction:column;gap:8px}
#steps .counter{font-size:14px;font-weight:720}
#steps h2{font-size:23px;line-height:1.2}
#position{margin:0;width:100%;min-height:21px}
.stepTools{display:flex;align-items:center;gap:5px}
.stepTools button{flex:1;font-size:14px;padding:10px 8px}
.stepTools .soft{flex:.82}
#plan{width:100%;height:clamp(160px,25vh,238px);padding:2px;display:block}
#plan:hover{background:var(--mild)}
#plan svg{height:100%;width:100%}
#stepRows{max-height:194px;overflow:auto;scrollbar-width:thin}
#stepRows button{display:grid;grid-template-columns:24px 1fr auto;align-items:center;text-align:left;width:100%;padding:6px;gap:8px;font-size:13px}
.ord{font-family:ui-monospace,monospace;font-size:12px;display:inline-grid;place-items:center;width:24px;height:24px;border:1px solid #5738233b;border-radius:8px}
#stepRows small{font-size:11px;display:block;margin-top:3px}
#stepRows b{font-size:13px}
.stepInfo{font-size:12px;line-height:1.55;color:var(--muted)}
#materials{padding:24px 30px}
#materials h2{font-size:24px}
#materials>.between{margin-bottom:14px;gap:12px;flex-wrap:wrap}
#materials input{max-width:100%;border:1px solid var(--line);background:white;padding:9px 12px;border-radius:11px}
#materials .row{flex-wrap:wrap}
#materials article{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 21px}
#materials article label{display:grid;grid-template-columns:20px 26px minmax(0,1fr) auto;align-items:center;gap:12px;min-height:58px;cursor:pointer;border-bottom:1px solid var(--line);padding:6px}
#materials article label:has(:checked){opacity:.58;background:var(--mild)}
#materials article input{width:18px;height:18px;margin:0}
.chip{display:inline-block;vertical-align:middle;width:25px;height:25px;border:1px solid #46331d35;border-radius:7px;box-shadow:inset 0 -4px #0001;margin-right:3px}
#materials article small{display:block;overflow-wrap:anywhere;font-size:12px}
#materials .check{font-weight:680;color:var(--red)}
#materials .help{margin-bottom:14px}
#noResult{padding:55px 0;text-align:center}
#up{color:var(--red);font-size:13px;white-space:nowrap}
#fallback{padding:34px;text-align:center}
@media(max-width:900px){
 #main{padding:15px 16px}
 .title{padding:18px 20px}
 .tabs button{padding:9px 15px}
 .stage{grid-template-columns:minmax(0,1.2fr) 321px}
 .tools{gap:4px;flex-wrap:wrap;justify-content:center;padding:8px;font-size:13px}
 .tools input{width:74px}
 .tools button{padding:7px}
 .nav{font-size:13px}
 #materials{padding:18px 20px}
 #materials article label{gap:8px}
}
@media(max-width:735px){
 #main{padding:12px}
 #main>header{padding-bottom:12px;gap:4px}
 .nav{gap:2px;font-size:12px}
 .nav button{padding:8px 7px}
 .brand{font-size:14px;letter-spacing:.04em;gap:6px}
 .brand svg{width:26px;height:26px}
 .title{display:block;padding:15px 17px}
 .title small{font-size:12px}
 .tabs{margin-top:10px}
 .tabs button{padding:8px 11px;flex:1;font-size:14px}
 .stage{display:block}
 .frame{height:clamp(272px,41svh,430px);min-height:257px;flex:none}
 #zoom button{min-height:33px;width:34px}
 #zoom{right:9px;bottom:10px}
 .tools{gap:8px;padding:7px 6px;border-bottom:1px solid var(--line)}
 .tools button{font-size:13px}
 .tools label{font-size:12px}
 .tools input{width:65px}
 aside{padding:16px 18px;border-left:0}
 #letter{gap:15px}
 .letter{font-size:18px;line-height:1.72}
 .postage{width:57px}
 .mail{margin:0 0 8px;padding-bottom:9px}
 .mail b,.sign{font-size:16px}
 .sign{margin-top:10px}
 #materials{padding:15px}
 #materials h2{font-size:20px}
 #materials .row input{width:100%}
 #materials .row{width:100%;gap:6px}
 #materials .row button{font-size:13px;flex:1}
 #materials article{grid-template-columns:1fr;gap:2px}
 #materials article label{font-size:14px;gap:7px}
 #materials article small{font-size:11px}
 .foot{font-size:12px;align-items:flex-start}
 #steps{padding:12px 14px}
 #stepRows{max-height:none}
 .walk .frame{height:32svh;min-height:211px}
 #tip{font-size:11px}
}
@media(max-width:385px){
 .brand span{display:none}
 #intro .brand span{display:inline}
 #main{padding:9px}
 #intro{padding:30px 22px}
 #intro:before{inset:9px}
 #intro:after{inset:14px}
 .title{padding:13px}
 .tools{font-size:12px;gap:3px}
 .tools>div{gap:1px}
 .tools button{padding:5px 6px}
 .tools input{width:54px}
}
@media(prefers-reduced-motion:reduce){
 *,*:before,*:after{animation:none!important;transition:none!important}
}
`
 const printCSS=`
@page{size:A4 portrait;margin:12mm}
@media print{
 :root{font-size:10pt}
 *,*:before,*:after{print-color-adjust:exact;-webkit-print-color-adjust:exact;transition:none!important;animation:none!important}
 body{background:white;margin:0;padding:0;min-height:0;color:#202926}
 body>*:not(#paper){display:none!important}
 #paper{display:block!important}
 .sheet{box-sizing:border-box;width:184mm;height:270mm;display:flex;flex-direction:column;position:relative;break-inside:avoid;break-after:page;margin:0 auto;overflow:hidden}
 .sheet:last-child{break-after:auto}
 .sheet>header,.sheet>footer{height:11mm;display:flex;align-items:center;justify-content:space-between;font-size:9pt;color:var(--muted);flex:none}
 .sheet>header{border-bottom:.35mm solid var(--red)}
 .sheet>header b{font-size:11pt;color:var(--red)}
 .sheet>footer{border-top:.3mm solid var(--line);margin-top:auto}
 .cut{height:230mm;width:161mm;border:.2mm dashed #a2a6a2;padding:4mm;margin:auto;text-align:center}
 .card{background:radial-gradient(ellipse at 50% 18%,var(--paper),var(--mild));height:100%;border:.35mm solid var(--red);border-radius:5mm;padding:10mm 9mm;display:flex;flex-direction:column;gap:4mm;align-items:center;justify-content:center;color:var(--ink)}
 .card h1{font-size:20pt;line-height:1.44;overflow-wrap:anywhere;max-width:100%}
 .card canvas{width:122mm;height:91.5mm}
 .card section{border-top:.25mm dashed var(--red);padding-top:5mm;width:100%;text-align:left;overflow-wrap:anywhere}
 .card .letter{font-size:13pt;line-height:1.63;margin:2mm auto}
 .card .sign,.card h3{font-size:11pt;margin:0;line-height:1.44}
 .card .cap{font-size:9pt}
 .card .caption{font-size:8.5pt;color:var(--muted)}
 .sheet h2{font-size:17pt;margin:4mm 0 2mm}
 .sheet p{font-size:9pt;line-height:1.6}
 .sheet table{border-collapse:collapse;width:100%;text-align:left}
 .sheet table th{background:var(--mild)}
 .sheet table th,.sheet table td{white-space:nowrap;border-bottom:.2mm solid #d4dfdc;padding:0 1.1mm;font-size:9.5pt;height:8.45mm}
 .sheet .chip{width:4mm;height:4mm;border-radius:1mm;box-shadow:none;border:1px solid #7778}
 .sheet .materials{margin:4mm 0 2mm}
 .sheet .materials td:first-child{font-size:11pt}
 .instruction{height:119mm;display:flex;flex-direction:column;margin-top:3mm;break-inside:avoid}
 .instruction h3{font-size:12pt;display:flex;align-items:center;gap:4mm;height:10mm}
 .instruction h3 span{font-size:9pt;color:var(--muted);font-weight:500}
 .instruction h3 b{background:var(--red);padding:1mm 2.5mm;border-radius:1.5mm;color:white}
 .instruction .pair{display:grid;grid-template-columns:86mm 1fr;gap:3mm;height:91mm;align-items:center}
 .instruction svg{width:86mm;height:86mm}
 .instruction table td,.instruction table th{height:6.7mm;padding:0 .55mm;font-size:8.4pt}
 .instruction table .chip{width:3mm;height:3mm;vertical-align:baseline;margin-right:.8mm}
 .instruction p{font-size:8.3pt;line-height:1.54;color:var(--muted);margin:1.6mm 0}
 .instruction+.instruction{border-top:.3mm dashed var(--line)}
}
`
 const brand='<div class="brand"><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="currentColor"/><path d="M6 15 20 8l14 7-14 7Z" fill="#fff1cb"/><path d="M6 15v12l14 7V22Z" fill="#f5c56b"/><path d="M34 15v12l-14 7V22Z" fill="#db9346"/><path d="m13 12 14 7v11m0-18-14 7v11" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="20" cy="11" r="4.5" fill="#e19643"/><ellipse cx="20" cy="9" rx="4.5" ry="3" fill="#fff9cb"/></svg><span>积木工厂</span></div>'
 const stamp='<svg class="postage" viewBox="0 0 84 94" aria-hidden="true"><path d="M4 4H80V90H4Z" stroke="currentColor" stroke-width="4" stroke-dasharray="3.5 3" fill="none"/><rect x="9" y="9" width="66" height="76" fill="none" stroke="currentColor"/><path d="M23 32h6v-6h9v6h8v-6h9v6h6v15h-6v6h-6v6h-5v4h-4v-4h-5v-6h-6v-6h-6Z" fill="currentColor"/><text x="42" y="77" fill="currentColor" text-anchor="middle" font-size="10" font-weight="700" letter-spacing="2">心意邮局</text></svg>'
 const box=`<svg viewBox="0 0 460 388" aria-hidden="true">
 <defs>
  <linearGradient id="side" x1="1" x2=".17" y1=".9" y2=".09"><stop stop-color="var(--red)"/><stop offset="1" stop-color="var(--deep)"/></linearGradient>
  <linearGradient id="glow" x2=".84" y2="1"><stop stop-color="#fff" stop-opacity=".35"/><stop offset=".66" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="gold" x2="1" y2=".3"><stop stop-color="#c67931"/><stop offset=".18" stop-color="#ffda86"/><stop offset=".6" stop-color="#ffe9a5"/><stop offset=".89" stop-color="#edb85c"/><stop offset="1" stop-color="#f3c978"/></linearGradient>
  <linearGradient id="silk" x2=".45" y2="1"><stop stop-color="#fff3b9"/><stop offset=".4" stop-color="#f5c267"/><stop offset=".72" stop-color="#e8a047"/><stop offset="1" stop-color="#ac4b14"/></linearGradient>
  <radialGradient id="drop"><stop stop-color="#6c4027" stop-opacity=".31"/><stop offset="1" stop-color="#70351d" stop-opacity="0"/></radialGradient>
  <pattern id="dot" width="22" height="23" patternUnits="userSpaceOnUse"><path d="m5 8 .9 2.2L8 11l-2.1.9L5 14l-.8-2.1L2 11l2.2-.8Z" fill="#ffe1a5" opacity=".31"/></pattern>
  <path id="star" d="m0-14 3 11L14 0 3 3 0 14-3 3-14 0-3-3Z"/>
 </defs>
 <ellipse cx="235" cy="324" rx="221" ry="53" fill="url(#drop)"/>
 <g fill="#da9137"><use href="#star" transform="translate(63 100)"/><use href="#star" transform="translate(408 145) scale(.56)"/>
 <g class="twinkle"><use href="#star" transform="translate(393 74) scale(1.08)"/><use href="#star" transform="translate(38 213) scale(.68)"/><use href="#star" transform="translate(402 271) scale(.86)"/></g></g>
 <g fill="var(--red)" opacity=".75"><circle cx="95" cy="68" r="3"/><circle cx="60" cy="255" r="2"/><circle cx="384" cy="113" r="2"/><circle cx="425" cy="193" r="3.4"/><circle cx="47" cy="147" r="3"/></g>
 <g id="wrap">
  <path d="m91 155 182 40-3 151c-.2 8-5 12-13 10L98 315c-6-2-9-6-9-12Z" fill="var(--red)"/>
  <path d="m91 155 182 40-3 151c-.2 8-5 12-13 10L98 315c-6-2-9-6-9-12Z" fill="url(#dot)"/>
  <path d="m267 192 102-46-1 153q0 7-7 11l-94 45Z" fill="url(#side)"/>
  <path d="m160 188 42 13-2 140-42-11Z" fill="url(#gold)"/>
  <path d="m308 175 23-11-1 161-23 11Z" fill="url(#silk)"/>
  <path d="m90 175 177 42 102-44v15l-102 50-177-44Z" fill="#390d03" opacity=".2"/>
  <g transform="translate(178 264) rotate(9)">
    <circle r="31" fill="#712718" opacity=".25" transform="translate(0 2)"/>
    <circle r="31" fill="#f2be66" stroke="#af6027"/><circle r="26.5" fill="var(--red)" stroke="#ffdfa2" stroke-width="2"/>
    <path d="m-15-8h5v-5h7v5h6v-5h7v5h5V2h-5v5H5v5H2v3h-4v-3h-3V7h-5V2h-5Z" fill="url(#gold)"/>
  </g>
 </g>
 <g id="lid">
  <path d="m80 142 102-49q5-2 12 0l181 39-107 55Z" fill="var(--red)"/>
  <path d="m80 142 102-49q5-2 12 0l181 39-107 55Z" fill="url(#glow)"/>
  <path d="m80 142 188 45-1 45-181-44q-6-1-6-7Z" fill="var(--red)"/>
  <path d="m80 142 188 45-1 45-181-44q-6-1-6-7Z" fill="url(#glow)"/>
  <path d="m268 187 107-55-1 40q0 5-5 7l-102 53Z" fill="url(#side)"/>
  <path d="m82 178 185 46 106-54M81 146l187 45 106-55" fill="none" stroke="#ffe19b" stroke-width="1.3" opacity=".82"/>
  <path d="m157 160 106-52 42 9-104 53-1 46-43-11Z" fill="url(#gold)"/>
  <path d="m122 122 24-12 187 43-24 13Z" fill="url(#gold)"/>
  <path d="m309 166 24-13-.5 44-24 13Z" fill="url(#silk)"/>
  <g transform="translate(226 125)">
   <path d="M-5 9Q-59 53-83 37l7-13-19-12q55 16 90-13M-7 5q59 5 79 33L57 44l2 18Q41 24-9 15" fill="url(#silk)"/>
   <path d="M4 1Q-92-136-100-50q-3 54 104 61Z" fill="url(#silk)"/>
   <path d="M-4 4Q-81-73-91-48q-1 36 87 52" fill="#aa531f"/>
   <path d="M-4 5Q-30-25-76-39q19 28 72 44" fill="#e79e46"/>
   <path d="M-6 2Q59-122 102-67q21 41-108 81Z" fill="url(#gold)"/>
   <path d="M4 6Q80-82 97-63q5 33-93 69Z" fill="#a04a1a"/>
   <path d="M4 5q29-36 79-55Q56-11 4 5Z" fill="#e69943"/>
   <rect x="-17" y="-13" width="35" height="37" rx="10" transform="rotate(12)" fill="url(#gold)" stroke="#e2a447"/>
  </g>
 </g>
 </svg>`
 const intro=`<section id="intro"><div>${brand}
  <h1 id="hello">有一件礼物等你拆开</h1><p class="who" id="who">一块一块，给你拼了一个小世界。</p>
  <button id="box" aria-label="打开礼物">${box}</button>
  <button id="tear" class="hot">解开缎带<span aria-hidden="true">→</span></button>
  <p class="small">离线积木礼盒　·　无需联网</p>
 </div></section><div id="confetti" aria-hidden="true"></div>`
 const main=`<main id="main" hidden>
 <header class="between">${brand}<nav class="nav" aria-label="礼盒选项"><button id="repack">重新装盒</button><button id="postcard">打印礼物卡</button><button id="book">打印图册</button></nav></header>
 <section class="top"><div class="title">
   <div><h1 id="name" tabindex="-1"></h1><small id="meta"></small></div>
   <div class="tabs" aria-label="观看方式"><button id="admire">欣赏</button><button id="build">跟拼</button><button id="list">材料</button></div>
 </div>
 <section class="stage" id="stage">
  <div class="left">
   <div class="frame">
    <canvas id="art" tabindex="0" aria-label="立体模型。拖动或按方向键旋转，按加减键缩放。"></canvas>
    <div id="planLarge" hidden></div>
    <div id="hint"></div><div id="tip">拖动旋转 · 上下调视角</div>
    <div id="zoom"><button id="plus" aria-label="放大">＋</button><button id="minus" aria-label="缩小">−</button></div>
   </div>
   <div class="tools"><div><button id="spin">环看</button><button id="home">复位</button><button id="flip">看俯图</button><button id="play">自动拼</button></div>
   <label id="gapLabel">拆层<input id="gap" type="range" value="0" min="0" max="100" aria-label="上下拆开层次"></label></div>
  </div>
  <aside id="letter">
   <div><div class="between mail"><b class="serif" id="to"></b>${stamp}</div>
    <p class="letter" id="wish"></p><div class="sign serif" id="from"></div>
   </div>
   <div><div class="choices"><button id="start" class="hot">看看怎么拼　→</button>
    <div class="row"><button id="inventory" class="line">核对材料</button><button id="json" class="line">导出图纸</button></div></div>
    <p class="help">下载的图纸可导入积木工厂作品架。称呼、署名和留言只保留在礼盒里。</p>
   </div>
  </aside>
  <aside id="steps" hidden>
   <div class="between"><h2 id="stepNo" aria-live="polite"></h2><span id="tally" class="counter"></span></div>
   <input id="position" type="range" min="1" value="1" aria-label="跳至步骤">
   <div class="stepTools"><button id="prev" class="line">上一步</button><button id="reverse" class="soft">倒放</button><button id="next" class="hot">下一步</button></div>
   <button id="plan" title="放大俯视图" aria-label="放大俯视图"></button>
   <div id="stepHelp" class="stepInfo"></div>
   <div id="stepRows"></div>
   <p class="stepInfo">左上格 A1，面前是第 16 行。编号标出起点。灰点是可扣位置，斜线表示下方无扣点。点零件可单独高亮。</p>
  </aside>
 </section>
 <section id="materials" hidden>
   <div class="between"><div><h2>开拼前，点点数</h2><span class="check" id="count" aria-live="polite"></span></div>
   <div class="row"><input id="search" type="search" placeholder="查颜色、尺寸或编号" aria-label="搜索材料"><button id="todo" class="soft">只看未备齐</button><button id="csv" class="line">导出用量</button></div></div>
   <p class="help" id="notice"></p>
   <article id="rows"></article><p id="noResult" hidden></p>
 </section></section>
 <footer class="between foot"><details><summary>图纸用法与试拼提示</summary>
  <p>在「欣赏」页点「导出图纸」，得到积木工厂模组 JSON。进入自己的积木工厂，在作品架点「导入」，选这个文件。也可以在街区空地开搭建台导入。只带走模型和标题。</p>
  <p>横向一格按 8 毫米、高度一板按 3.2 毫米计。候选元素号和近似色仅供备料复核，请按实物检查款式、颜色与扣合。光面板上不能再扣积木。先托住底板，留空处勿悬空施压。</p>
  <p id="physical"></p>
 </details><button id="up">回顶部 ↑</button></footer>
 </main><div id="paper" aria-hidden="true"></div>`
 // Detect accidental edits to the material snapshot, including a changed
 // element number. This cannot authenticate a file from an unknown sender.
 function checkText(text){
   let k=2166136261
   for(let i=0;i<text.length;i++)k=Math.imul(k^text.charCodeAt(i),16777619)
   return k>>>0
 }
 function viewer(unpack,paint,diagram,checkText,expected){
   'use strict'
   const $=k=>document.getElementById(k)
   const raw=$('dataset').textContent
   if(checkText(raw)!==expected)return
   const bundle=JSON.parse(raw),m=unpack(bundle),doc=bundle.doc
   const {rows,stages,pieces}=m,N=stages.length
   const esc=k=>String(k).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
   const label=t=>t.shade+' '+t.label+' '+t.w+'×'+t.l
   const chip=t=>'<span class="chip" style="background:'+t.hex+'"></span>'
   const pad=n=>String(n).padStart(2,'0')
   const caption=pieces.length+' 件　·　'+rows.length+' 种配色件　·　'+N+' 步'
   const hello=bundle.to?'给 '+bundle.to:'给收到礼物的你'
   const wish=bundle.wish||'愿这份小小的快乐，在你手里慢慢成形。'
   const sign=bundle.from?'—— '+bundle.from:''
   const warning='数字图纸需实物试拼。'+(m.weak?'有 '+m.weak+' 件的支撑格少于底面一半，请重点核对。':'')
   const summary='配色只作视觉参考，候选元素号须按实物核对。勾选表示该行已备齐，关闭即清空。用量表含全部零件。'
   const position=p=>p.label+' · 横'+p.w+' 纵'+p.d
   const contact=p=>p.y?p.pins.length+'/'+(p.w*p.d)+' 格':'底板'
   const set=(k,v)=>{$(k).textContent=v}
   const on=(k,fn)=>{$(k).onclick=fn}
   const hidden=(k,val)=>{$(k).hidden=val}
   const active=(k,v)=>$(k).setAttribute('aria-pressed',String(v))
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
   function download(text,type,name){
     const a=document.createElement('a')
     const url=URL.createObjectURL(new Blob([text],{type}))
     a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),20000)
   }
   document.documentElement.dataset.t=bundle.theme
   set('hello',bundle.to?'给 '+bundle.to:'有一件礼物等你拆开')
   set('who',bundle.to?'一份可以亲手拼出来的礼物。':'一块一块，给你拼了一个小世界。')
   set('name',doc.name);set('meta',caption)
   set('to',hello);set('wish',wish);set('from',sign)
   set('physical',warning+' 图纸版本 '+doc.revision+'。礼盒内没有付款、下单和自动发送功能。拼搭进度只在页面打开期间保留。')
   set('notice',summary+warning)
   $('position').max=N
   let mode='admire',index=0,showPlan=false,item=0,opening=false,turn=false,dir=0,timer=null,frame=0,last=0
   const canvas=$('art'),limit=(v,a,b)=>Math.max(a,Math.min(v,b))
   let cam={}
   function home(){
     cam={yaw:.38,tilt:.415,gap:0,zoom:1}
     $('gap').value=0
   }
   function redraw(){
     frame=0
     if($('main').hidden||mode==='list'||showPlan)return
     const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2)
     const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr))
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     paint(canvas,m,{...cam,step:mode==='build'?index:N-1,mark:mode==='build',item})
   }
   function draw(){if(!frame)frame=requestAnimationFrame(redraw)}
   let spinRequest
   function motion(t){
     if(!turn)return
     if(last&&t-last<37){spinRequest=requestAnimationFrame(motion);return}
     if(last)cam.yaw+=Math.min(80,t-last)*.00037
     last=t;draw();spinRequest=requestAnimationFrame(motion)
   }
   function rotate(yes){
     if(turn===yes)return
     turn=yes;last=0
     set('spin',turn?'暂停':'环看');active('spin',turn)
     if(turn)spinRequest=requestAnimationFrame(motion)
     else cancelAnimationFrame(spinRequest)
   }
   function pan(dx,dy){
     rotate(false);cam.yaw-=dx*.012;cam.tilt=limit(cam.tilt+dy*.011,.04,Math.PI/2);draw()
   }
   function zoom(f){cam.zoom=limit(cam.zoom*f,.65,2.25);draw()}
   let drag
   canvas.onpointerdown=e=>{
     if(!e.isPrimary)return
     drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
   }
   canvas.onpointermove=e=>{
     if(!drag||!e.isPrimary)return
     pan(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]
   }
   canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
   canvas.onkeydown=e=>{
     const keys={ArrowLeft:()=>pan(-11,0),ArrowRight:()=>pan(11,0),ArrowDown:()=>pan(0,10),ArrowUp:()=>pan(0,-10),'+':()=>zoom(1.14),'-':()=>zoom(.88),'0':()=>{home();draw()}}
     if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]()}
   }
   on('spin',()=>rotate(!turn));on('home',()=>{rotate(false);home();draw()})
   on('plus',()=>zoom(1.17));on('minus',()=>zoom(1/1.17))
   $('gap').oninput=e=>{cam.gap=Number(e.target.value)/100;draw()}
   addEventListener('resize',draw)
   if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(canvas)
   function stop(){
     clearInterval(timer);timer=null;dir=0
     set('play','自动拼');set('reverse','倒放')
   }
   function steps(reset=true){
     const s=stages[index]
     if(reset)item=0
     set('stepNo','第 '+(index+1)+' / '+N+' 步');set('tally',s.total+' / '+pieces.length+' 件')
     set('stepHelp','本步 '+s.parts.length+' 件 · 底面高 '+s.y+' 板 · 起点与朝向')
     $('position').value=index+1;$('prev').disabled=index===0
     set('next',index===N-1?'看成品':'下一步')
     set('hint','本步原色 · 之前的积木已淡化')
     $('plan').innerHTML=diagram(m,index,item)
     if(showPlan)$('planLarge').innerHTML=$('plan').innerHTML
     const list=$('stepRows')
     if(reset)list.scrollTop=0
     list.innerHTML=s.parts.map(p=>'<button data-i="'+p.n+'" aria-pressed="'+(p.n===item)+'"><span class="ord">'+p.n+'</span><span>'+
       chip(p.t)+label(p.t)+'<small>候选 '+p.t.element_id+' · '+contact(p)+'</small></span><b>'+position(p)+'</b></button>').join('')
     draw()
   }
   $('stepRows').onclick=e=>{
     const node=e.target.closest('button')
     if(!node)return
     stop();const v=Number(node.dataset.i);item=item===v?0:v;steps(false)
     const b=$('stepRows').querySelector('[data-i="'+v+'"]')
     b.focus({preventScroll:true})
   }
   function toggle(){
     showPlan=!showPlan
     rotate(false);sync();steps(false)
   }
   on('flip',toggle);on('plan',toggle)
   on('prev',()=>{stop();if(index>0)index--;steps()})
   on('next',()=>{stop();if(index===N-1)return choose('admire');index++;steps()})
   $('position').oninput=e=>{stop();index=Number(e.target.value)-1;steps()}
   function play(d){
     const was=dir
     stop()
     if(was===d)return
     if(d>0&&index===N-1)index=0
     if(d<0&&index===0)index=N-1
     dir=d;set(d>0?'play':'reverse','暂停');steps()
     timer=setInterval(()=>{
       const i=index+d
       if(i<0||i>=N)return stop()
       index=i;steps()
       if(index===(d>0?N-1:0))stop()
     },1300)
   }
   on('play',()=>play(1));on('reverse',()=>play(-1))
   const checked=new Set()
   let todo=false
   $('rows').innerHTML=rows.map(t=>'<label><input type="checkbox" value="'+t.index+'">'+chip(t)+'<span><b>'+label(t)+'</b>'+
     '<small>候选 '+t.element_id+'　款式 '+t.id+' · 色 '+t.color+'</small></span><b>× '+t.qty+'</b></label>').join('')
   function count(){
     const q=$('search').value.trim().toLowerCase().replace(/[xX*]/g,'×')
     let ready=0,n=0
     for(const t of rows){
       const ok=checked.has(t.index)
       if(ok)ready+=t.qty
       const shown=(!todo||!ok)&&[label(t),t.element_id,t.id,t.color,t.design_id].join(' ').toLowerCase().includes(q)
       $('rows').children[t.index].hidden=!shown
       if(shown)n++
     }
     set('count','备齐 '+ready+' / '+pieces.length+' 件 · '+checked.size+' / '+rows.length+' 种')
     set('noResult',ready===pieces.length?'材料已经齐了，去试着搭一搭吧。':'没有匹配的材料。')
     hidden('noResult',!!n)
     set('todo',todo?'查看全部':'只看未备齐')
   }
   $('rows').onchange=e=>{
     const i=Number(e.target.value)
     if(e.target.checked)checked.add(i);else checked.delete(i)
     count()
   }
   on('todo',()=>{todo=!todo;count()})
   $('search').oninput=count
   on('json',()=>download(JSON.stringify(doc,null,2)+'\n','application/json','积木图纸-'+doc.revision+'.json'))
   on('csv',()=>download('element_id,qty\r\n'+rows.map(r=>r.element_id+','+r.qty+'\r\n').join(''),'text/csv;charset=utf-8','积木用量-'+doc.revision+'.csv'))
   function sync(){
     const b=mode==='build'
     for(const key of ['admire','build','list'])active(key,key===mode)
     hidden('stage',mode==='list');hidden('materials',mode!=='list')
     hidden('letter',b);hidden('steps',!b)
     $('stage').classList.toggle('walk',b)
     for(const key of ['art','zoom','tip','hint','spin','home','gapLabel'])hidden(key,showPlan)
     hidden('planLarge',!showPlan)
     hidden('flip',!b);hidden('play',!b)
     set('flip',showPlan?'看立体':'看俯图')
     $('plan').setAttribute('aria-label',showPlan?'返回立体图':'放大俯视图')
     $('plan').title=showPlan?'返回立体图':'放大俯视图'
   }
   function choose(target){
     mode=target;showPlan=false;rotate(false);stop();home();sync()
     if(mode==='build'){cam.tilt=.72;steps()}
     else if(mode==='list')count()
     else set('hint','作品 '+doc.revision)
     draw();window.scrollTo(0,0)
   }
   for(const t of ['admire','list','build'])on(t,()=>choose(t))
   on('start',()=>choose('build'));on('inventory',()=>choose('list'))
   on('up',()=>window.scrollTo(0,0))
   function spray(){
     if(reduced)return
     const t=$('confetti')
     for(let i=0;i<42;i++){
       const c=document.createElement('i')
       c.style.setProperty('--dx',((i*47)%129-64)+'vw')
       c.style.setProperty('--dy',-10-(i*23%47)+'vh')
       c.style.background=['var(--red)','#f4b24f','#c48c59','#ffefb9','#93c4b9'][i%5]
       if(i%3===0)c.style.borderRadius='50%'
       c.style.animationDelay=(i%8)*.025+'s';c.style.opacity=0
       t.append(c)
     }
     setTimeout(()=>t.replaceChildren(),1850)
   }
   function unwrap(){
     if(opening)return
     opening=true;$('intro').classList.add('opening')
     setTimeout(spray,reduced?0:380)
     setTimeout(()=>{
       hidden('intro',true);hidden('main',false)
       choose('admire');$('name').focus({preventScroll:true})
       opening=false
     },reduced?0:620)
   }
   on('tear',unwrap);on('box',unwrap)
   on('repack',()=>{
     stop();rotate(false);$('confetti').replaceChildren()
     hidden('main',true);hidden('intro',false)
     $('intro').classList.remove('opening');window.scrollTo(0,0);$('tear').focus({preventScroll:true})
   })
   document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();rotate(false)}})
   // Print from the same validated data, independent of screen selection,
   // camera, filters, kit checklist and assembly direction.
   function pages(all){
     const group=22,total=all?1+Math.ceil(rows.length/group)+Math.ceil(N/2):1
     let n=0,html=''
     function page(title,body){
       n++
       html+='<section class="sheet"><header><b>'+title+'</b><span>积木工厂　·　'+doc.revision+'</span></header>'+body+
         '<footer><span>'+(n===1?'沿虚线裁下，留一张纸上的心意。':'数字图纸，需实物试拼。候选号和色样请复核。')+'</span><b>'+pad(n)+' / '+pad(total)+'</b></footer></section>'
     }
     page('手作礼物卡','<div class="cut"><article class="card"><span class="cap mark">一块一块拼给你</span><h1>'+esc(doc.name)+
       '</h1><canvas id="picture" width="1464" height="1098"></canvas><div class="caption">'+caption+'　·　'+doc.revision+'</div>'+
       '<section><h3>'+esc(hello)+'</h3><div class="letter">'+esc(wish)+'</div><p class="sign serif">'+esc(sign)+'</p></section></article></div>')
     if(all){
       for(let i=0;i<rows.length;i+=group){
         const batch=rows.slice(i,i+group)
         page('材料清单 · '+(i+1)+'–'+(i+batch.length),' <h2>准备 '+pieces.length+' 件积木</h2><p>'+caption+'。横纵按凸点格数计，每格约 8 毫米。'+warning+'</p>'+
           '<table class="materials"><thead><tr><th>备齐</th><th>颜色和规格</th><th>款式</th><th>色号</th><th>候选元素号</th><th>数量</th></tr></thead><tbody>'+
           batch.map(t=>'<tr><td>□</td><td>'+chip(t)+label(t)+'</td><td>'+t.id+'</td><td>'+t.color+'</td><td>'+t.element_id+'</td><td>'+t.qty+'</td></tr>').join('')+
           '</tbody></table><p>本页 '+batch.reduce((n,r)=>n+r.qty,0)+' 件。款式为图纸零件编号，色号按 Rebrickable。购买前需核实实物版本、颜色和可用量。</p>')
       }
       function instruction(s,i){
         return '<article class="instruction"><h3><b>'+pad(i+1)+'</b> 底面高 '+s.y+' 板<span>新增 '+s.parts.length+' 件　·　累计 '+s.total+' / '+pieces.length+' 件</span></h3>'+
           '<div class="pair">'+diagram(m,i)+'<table><thead><tr><th>序</th><th>零件</th><th>起点</th><th>横×纵</th><th>支撑</th></tr></thead><tbody>'+
           s.parts.map(p=>'<tr><td>'+p.n+'</td><td>'+chip(p.t)+p.t.shade+' '+p.t.label+'</td><td>'+p.label+'</td><td>'+p.w+'×'+p.d+'</td><td>'+contact(p)+'</td></tr>').join('')+
           '</tbody></table></div><p>左上格 A1，第 16 行朝你。按编号从起点向右、向图下方摆放。浅灰点是本层可扣位置，斜线下方留空。<br>支撑为扣合格数 / 占地格数。高度从地面算起，一板约 3.2 毫米。请沿有扣点的位置轻按。</p></article>'
       }
       for(let i=0;i<N;i+=2)page('拼搭步骤 · 共 '+N+' 步',instruction(stages[i],i)+(i+1<N?instruction(stages[i+1],i+1):''))
     }
     $('paper').innerHTML=html
     paint($('picture'),m)
   }
   let printing=false
   function printKit(all){
     if(printing)return
     stop();rotate(false);printing=true
     try{pages(all);window.print()}finally{printing=false}
   }
   on('postcard',()=>printKit(false));on('book',()=>printKit(true))
   addEventListener('beforeprint',()=>{if(!$('picture'))pages(false)})
   addEventListener('afterprint',()=>{$('paper').replaceChildren()})
   hidden('fallback',true);hidden('intro',false)
 }
 function build(bundle){
   const unpack=root.StreetGiftCore.unpack
   unpack(bundle)
   const json=JSON.stringify(bundle).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
   const random=root.crypto||(typeof require==='function'&&require('node:crypto').webcrypto)
   const nonce=Array.from(random.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
   const policy="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; connect-src 'none'; frame-src 'none'"
   const run='('+viewer.toString()+')('+[unpack,paint,diagram,checkText].map(fn=>fn.toString()).join(',')+','+checkText(json)+')'
   if(/<\/script/i.test(run))throw Error('未能安全装盒。')
   return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+
     '<meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1">'+
     '<link rel="icon" href="data:,"><title>积木工厂 · 送你一份礼物</title><style>'+css+printCSS+'</style></head><body>'+
     '<p id="fallback">这份积木礼盒需要完整图纸和支持脚本的现代浏览器。如文件不完整，请让送礼人重新导出。</p>'+
     intro.replace('id="intro"','id="intro" hidden')+main+
     '<script id="dataset" type="application/json">'+json+'</script><script nonce="'+nonce+'">'+run+'</script></body></html>'
 }
 const api={build,paint,diagram}
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 root.StreetGiftView=api
})(typeof window!=='undefined'?window:globalThis)
