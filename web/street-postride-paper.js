// Sliding Post Office · offline tabletop kit. Only the 36 cells, palette and
// verified physical model determine this print job. No account or room data.
;(function(root){
 'use strict'
 const esc=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[k])
 const pad=n=>String(n).padStart(2,'0')
 const same=(p,q)=>p?.map===q.map&&p.theme===q.theme
 const ensure=(condition,message)=>{if(!condition)throw Error(message)}
 const ink='#163e45',green='#12685a',blue='#28599d',muted='#50686b',yellow='#ffd364',paper='#fffdf6'
 const stations={S:{letter:'黄',name:'出发',fill:'#ffd34f',text:'#273b37'},A:{letter:'红',name:'红站',fill:'#ce4231',text:'#fff'},
   B:{letter:'蓝',name:'蓝站',fill:'#225eaa',text:'#fff'},C:{letter:'绿',name:'绿站',fill:'#78b438',text:'#112f24'}}
 const palettes=[
   ['#cfebed','#207e98','#155779','#ff9e42','#fff6d9'],
   ['#f9e1db','#cc7883','#922f46','#e74d43','#fff7e6'],
   ['#d9e6d8','#508771','#174e46','#a65c39','#fce8bf'],
   ['#fde6c5','#ca7030','#813d24','#d8552d','#fff0cc'],
   ['#e2edf5','#6498be','#235384','#83b8cf','#fff'],
   ['#e5def6','#8265b1','#423779','#f086a6','#fff1cd']
 ]
 const titles=['清晨快信','风铃专递','飞鸟捎信','花园信笺','小巷明信片','日落来信','灯下回邮','月光快递','萤火信使','星河驿站','夜航包裹','末班邮车']
 // Check the full physics snapshot before printing. A caller may also invoke
 // this module from Node, without a browser or renderer.
 function kit(plan,work){
   const C=root.PostRide
   ensure(C,'需要滑行邮局的棋盘规则。')
   const p=C.validate(plan),r=C.routes(p)
   ensure(r.valid&&r.cards.length===12,'请先修通全部十二条邮路。')
   ensure(palettes[p.theme],'这款配色暂时没有对应的印刷色。')
   const w=C.build(p)
   const equivalent=(items,canonical)=>Array.isArray(items)&&items.length===canonical.length&&
     canonical.every((m,i)=>['id','color','x','y','z','r'].every(key=>items[i]?.[key]===m[key]))
   if(work!=null){
     ensure(equivalent(work.parts,w.parts)&&(!work.pawn||equivalent(work.pawn,w.pawn))&&
       (!work.field||equivalent(work.field,w.field))&&
       (work.revision==null||work.revision===w.revision)&&(!work.plan||same(work.plan,p)),
       '当前图纸和棋盘不一致。请先应用棋盘，再重新打印。')
   }
   ensure(w.pawn.length===5&&w.field.length+5===w.parts.length&&same(C.recognize(w.parts),p),'无法核对棋盘或右上角的五件小砌。')
   const at=i=>C.cell(i),where=Object.fromEntries(Array.from('SABC',k=>[k,at(p.map.indexOf(k))]))
   const cards=r.cards.map(({i,order,trace,steps},n)=>{
     const solved=C.verify(p,i,trace),code=C.encode(p,i),decoded=C.decode(code)
     ensure(solved.done&&solved.order===order&&steps===trace.length&&steps+1===solved.way.length&&i===n&&decoded.card===n&&same(decoded.plan,p),
       '第 '+(n+1)+' 张卡的投递路线与口令不匹配。')
     let next=0
     const moves=Array.from(trace,(k,j)=>{
       const end=solved.way[j+1],landing=p.map[end],expected=order[next]
       const deliver=landing===expected?expected:''
       if(deliver)next++
       return {d:Number(k),end,cell:at(end),landing,expected,deliver}
     })
     ensure(next===order.length,'答案没有覆盖全部投递站。')
     return {n,order,steps,trace,arrows:C.text(trace),way:solved.way.map(at),moves,code,title:titles[n]}
   })
   // A verified solution never has to repeat a cell within a leg. Replaying
   // on a custom layout can still take more than a single printed line.
   const answers=[]
   for(const heading of [0,1]){
     const rows=cards.slice(heading*6,heading*6+6).map(card=>({...card,h:31+Math.max(0,Math.ceil(card.steps/14)-1)*17}))
     // Enumerate the 32 ways of breaking six cards. Prefer fewer pages,
     // then spread the spare space across the pages to avoid orphan rows.
     let best=Infinity,groups=[]
     for(let breaks=0;breaks<32;breaks++){
       const pages=[[]],cost=[]
       rows.forEach((row,i)=>{
         if(i&&breaks&(1<<(i-1)))pages.push([])
         pages.at(-1).push(row)
       })
       for(const page of pages)cost.push(198-page.reduce((sum,t)=>sum+t.h,0))
       if(cost.some(h=>h<0))continue
       const score=pages.length*1e6+cost.reduce((n,h)=>n+h*h,0)
       if(score<best){best=score;groups=pages.map((page,n)=>({heading,page,spare:cost[n]}))}
     }
     ensure(groups.length,'当前路线太长，请缩短邮路后打印。')
     answers.push(...groups)
   }
   return {plan:p,name:w.name,revision:w.revision,pieces:w.parts.length,field:w.field.length,steps:w.steps,where,cards,answers}
 }
 const text=(x,y,v,size=14,color=ink,anchor='middle',weight=700,family='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+
   '" font-weight="'+weight+'" fill="'+color+'" text-anchor="'+anchor+'"'+(family?' class="'+family+'"':'')+'>'+esc(v)+'</text>'
 const rect=(x,y,w,h,fill,rx=0,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" '+extra+'/>'
 const circ=(x,y,r,c,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+extra+'/>'
 const path=(d,c,more='')=>'<path d="'+d+'" fill="'+c+'" '+more+'/>'
 const stroke=(d,c,w=2,extra='')=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+extra)
 const group=(x,y,body,k=1,more='')=>'<g transform="translate('+x+' '+y+') scale('+k+')" '+more+'>'+body+'</g>'
 const svg=(w,h,title,body)=>'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(title)+'">'+body+'</svg>'
 const star=(x,y,k,c)=>group(x,y,path('M0 -11L2 -2 10 0 2 2 0 11 -2 2 -10 0 -2 -2Z',c),k)
 const letter=(x,y,s,c=paper)=>group(x,y,
   rect(-18,-12,36,24,c,3,'stroke="'+ink+'" stroke-width="2"')+stroke('M-16 -9 0 3 16 -9M-16 9-5 0M16 9 5 0',ink,1.8)+circ(0,3,3,'#dd6541'),s)
 // Original courier illustration. The five-piece player uses two plates,
 // one white and one black strip, and the yellow cap in the street model.
 function courier(x,y,k){
   return group(x,y,
     rect(-24,-15,48,37,'#d39428',5,'stroke="'+ink+'" stroke-width="2"')+
     rect(-24,-15,48,28,'#fff9e2',4,'stroke="'+ink+'" stroke-width="2"')+
     rect(-23,-11,46,18,ink,2)+rect(-13,-7,6,10,'#d9ffff',2)+rect(7,-7,6,10,'#d9ffff',2)+
     rect(-27,-23,54,13,'#ffc838',4,'stroke="'+ink+'" stroke-width="2.2"')+
     stroke('M-22 -19H21','#fff2a9',2)+rect(-17,15,34,3,'#ffdf6c',1),k)
 }
 function mark(c,x,y,k=1){
   const t=stations[c]
   const line='stroke="'+ink+'" stroke-width="1.65"'
   const shape=c==='S'?path('M0 -24 7 -17 17 -17 17 -7 24 0 17 7 17 17 7 17 0 24 -7 17 -17 17 -17 7 -24 0 -17 -7 -17 -17 -7 -17Z',t.fill,line):
     c==='A'?circ(0,0,21,t.fill,line):c==='B'?rect(-20,-20,40,40,t.fill,5,line):path('M-12 -20H12L23 0 12 20H-12L-23 0Z',t.fill,line)
   return group(x,y,shape+text(0,8,c,23,t.text,'middle',850),k,'data-station="'+c+'"')
 }
 function plaque(c){return svg(52,52,stations[c].name+' '+c,mark(c,26,26))}
 function markArrow(x,y,color=ink){
   return group(x,y,stroke('M-9 0H8M3-5 9 0 3 5',color,2.4))
 }
 function postmark(x,y,c=green){
   return group(x,y,'<g transform="rotate(-12)">'+stroke('M-59 -8Q-52 -13-43-8T-26-8T-9-8M-59 0Q-52-5-43 0T-26 0T-9 0M-59 8Q-52 3-43 8T-26 8T-9 8',c,1.4)+
     circ(4,0,22,'none','stroke="'+c+'" stroke-width="1.6"')+circ(4,0,18,'none','stroke="'+c+'" stroke-dasharray="2 2"')+
     letter(4,0,.68)+'</g>')
 }
 function stationArt(palette){
   const [wash,base,dark,roof,warm]=palette
   let a=rect(7,8,626,64,wash,17)
   for(const [x,y,k] of [[47,26,.7],[56,47,.38],[105,16,.4],[403,28,.7],[476,37,.5]])a+=star(x,y,k,dark)
   for(const x of [10,124,345,428])a+=rect(x,55,57,9,base,4)
   for(const x of [82,302])a+=rect(x,24,72,10,'#fff',5)+circ(x+27,22,12,'#fff')+circ(x+47,24,9,'#fff')
   for(const [x,y,w] of [[64,39,123],[327,39,118],[187,21,140]]){
     a+=rect(x,y+9,w,70-y,warm,4,'stroke="'+dark+'" stroke-width="2"')
     for(const u of [x+13,x+w-39]){
       a+=rect(u,y+17,25,55-y+5,dark,3)+rect(u+4,y+21,17,35-y+14,'#a4e7ed',1)
       if(y===21)a+=rect(u+4,y+21,17,6,'#ffd566')
     }
     a+=rect(x-4,y+4,w+8,10,dark,2)+rect(x-5,y,w+10,10,roof,3,'stroke="'+dark+'" stroke-width="2"')
     a+=rect(x+8,y-7,w-16,7,roof,2,'stroke="'+dark+'" stroke-width="2"')+stroke('M'+(x+5)+' '+(y+3)+'h'+(w-10),'#fff7df',1.4)
   }
   a+=rect(234,23,45,52,dark,6)+circ(256,41,17,warm)+circ(256,41,14,'#fff')+stroke('M256 31V41L264 45',dark,2.5)+circ(256,41,2,roof)
   a+=rect(468,18,67,42,paper,8,'stroke="'+dark+'" stroke-width="2"')+letter(501,39,.98)
   a+=rect(556,3,79,66,paper,14,'stroke="'+dark+'" stroke-width="2" stroke-dasharray="4 4"')+courier(595,36,1.03)
   return a
 }
 function board(k){
   const {plan}=k,palette=palettes[plan.theme],[wash,base,dark]=palette
   let art=rect(1,0,638,638,wash,22)+rect(1,67,638,571,dark,19)+stationArt(palette)
   art+=rect(70,108,500,500,ink,9)+rect(73,111,494,494,paper,7)
   for(let i=0;i<6;i++){
     const u=115+i*82,v=153+i*82
     art+=text(u,97,'ABCDEF'[i],20,'white')+text(38,v+7,i+1,20,'white')+text(602,v+7,i+1,20,'white')
     art+=text(u,629,'ABCDEF'[i],16,paper)
   }
   for(const x of [15,59,581,625])art+=stroke('M'+x+' 111V606',wash,2.1,'stroke-dasharray="3 9" opacity=".55"')
   for(const x of [23,617])art+=rect(x-7,78,14,14,wash,3)+rect(x-7,615,14,14,wash,3)
   for(let j=0;j<36;j++){
     const point=plan.map[j],x=j%6,z=Math.floor(j/6),u=74+x*82,v=112+z*82
     let spot=rect(0,0,82,82,(x+z)%2?'#fffdf8':'#f5e9cd',1,'stroke="#9daeb1" stroke-width="1.4"')
     if(point==='X'){
       spot+=rect(3,4,76,76,dark,6)+rect(4,3,74,70,base,6,'stroke="'+ink+'" stroke-width="2"')
       for(const a of [20,62])for(const b of [17,57])spot+=circ(a,b+2.2,9,dark)+circ(a,b,8.6,wash)+circ(a,b,6,base)
       spot+=stroke('M29 26L53 50M29 50 53 26','#fff',6)
     }else if(stations[point]){
       spot+=mark(point,41,40,1.43)
     }else{
       spot+=circ(41,41,2.65,'#b9b7a7')
     }
     art+=group(u,v,spot,1,'data-board-cell="'+j+'" data-value="'+point+'"')
   }
   return svg(640,640,'六行六列棋盘，顶部为邮局。X 表示积木墙。',art)
 }
 function chip(label){
   return '<span class="tag">'+esc(label)+'</span>'
 }
 function rule(n,title,copy){return '<div><b><span>'+n+'</span>'+title+'</b><p>'+copy+'</p></div>'}
 function first(k){
   const s=k.where.S
   return '<div class="hero"><div><h1>第一封信，从黄 S 出发</h1><p>把邮局放在上方，起点在 '+s+'。移到格子中心，整张纸就是棋盘。</p></div>'+
     '<div class="proof"><b>'+k.pieces+' 件 · 拼搭 '+k.steps+' 步</b><small>实物棋盘 '+k.field+' 件 ＋ 小砌 5 件</small></div></div>'+
     '<div class="board">'+board(k)+'</div>'+
     '<div class="directions">'+
       rule('1','抽卡，把小砌放到黄 S','实物版取下右上角五件组成的小砌。纸上玩可剪下第 4 页的圆片，也可用硬币。')+
       rule('2','上下左右，选一个方向走到底','一直走到边界或 X 墙前一格，不能中途停。每次有效移动算一步，用手提起再放下。')+
       rule('3','按卡片顺序，停下才投递','经过下一站不算。停在其他站也能继续走。每投一封信，再找卡上的下一站。')+
       rule('4','送完三封信，检查是否回程','第 01–06 张送完即过关。第 07–12 张还要停回黄 S。换卡都从黄 S 重新开始。')+
     '</div>'
 }
 function task(k,card){
   const n=card.n,round=n>=6,tint=round?blue:green,shade=round?'#eaf0fc':'#e4f3ed'
   const marks=Array.from(card.order),left=round?55:69,gap=round?83:111
   let art=rect(1,1,358,290,paper,0,'stroke="#6c8481" stroke-width="1.4" stroke-dasharray="7 5"')
   art+=rect(8,8,344,276,paper,12,'stroke="'+tint+'" stroke-width="1.6"')
   art+=rect(15,15,52,50,tint,9)+text(41,50,pad(n+1),27,paper,'middle',800,'code')
   art+=text(79,35,card.title,18,ink,'start')+text(79,56,k.name+'　·　'+(round?'往返邮路':'单程邮路'),12,muted,'start',600)
   art+=postmark(307,40,tint)
   art+=rect(16,75,328,113,shade,8)+rect(105,68,150,26,paper,13,'stroke="'+tint+'" stroke-width="1.6"')
   art+=text(180,86,'黄 S '+k.where.S+'　出发',13,tint)
   for(let i=0;i<marks.length;i++){
     const ch=marks[i],x=left+i*gap
     if(i)art+=markArrow(x-gap*.5,127,tint)
     art+=mark(ch,x,127,1.14)+text(x,174,(ch==='S'?'回黄站':stations[ch].name)+' '+k.where[ch],12.8,ink,'middle',650)
   }
   art+=text(23,214,'我的记录',13,muted,'start')+stroke('M83 216H129',muted,1.2)+text(143,214,'步',13,muted)
   art+=text(239,215,'最短 '+card.steps+' 步',13.5,tint,'start')+rect(313,203,13,13,'none',2,'stroke="'+tint+'" stroke-width="1.4"')
   art+=stroke('M18 230H343',tint,1.25,'stroke-dasharray="3 5"')
   art+=text(22,261,'约战口令',12,tint,'start')+text(86,262,card.code,16.8,ink,'start',680,'code')+text(335,261,k.revision,11.8,muted,'end',600,'code')
   for(let i=0;i<29;i++)art+=path('M'+(18+i*11.2)+' 274h6l4 -5h-6Z',i%2?tint:'#e48e48')
   return '<article class="mail" data-task="'+n+'" data-order="'+card.order+'" data-code="'+card.code+'">'+svg(360,292,'第 '+(n+1)+' 张卡，'+card.title+'。按 '+card.order+' 投递。',art)+'</article>'
 }
 function tasks(k,phase){
   const list=k.cards.slice(phase*6,phase*6+6)
   return '<div class="section"><h1>'+(phase?'往返件　07–12':'单程件　01–06')+'</h1><span>'+(phase?'投完再回黄 S。':'最后一站送达即过关。')+' 沿外框虚线剪开，抽一张来玩。</span></div>'+
     '<div class="mailbag">'+list.map(v=>task(k,v)).join('')+'</div>'
 }
 function token(kind){
   const arch=kind==='pawn'?courier(48,48,1.11):kind==='stamp'?letter(48,48,1.47):mark(kind,48,48,1.45)
   return svg(96,96,'可剪圆片',circ(48,48,45,paper,'stroke="'+ink+'" stroke-width="1.8" stroke-dasharray="5 4"')+
     circ(48,48,39,kind==='pawn'?'#fff0c6':kind==='stamp'?'#fce1cd':'#ecf4ef')+arch)
 }
 function score(k){
   const lineup=order=>Array.from(order,v=>plaque(v)).join('')
   return '<div class="hero"><div><h1>邮差的投递簿</h1><p>每滑一次，写一个方向箭头。停在下一站，就在对应字母上打勾。</p></div>'+chip('可单独复印本页')+'</div>'+
     '<div class="players">邮差 <i></i>　验信员 <i></i>　日期 <i></i></div>'+
     '<table><thead><tr><th>卡</th><th>按序投递</th><th>我的路线　↑　→　↓　←</th><th>步数</th><th>送达</th></tr></thead><tbody>'+
     k.cards.map(c=>'<tr data-score="'+c.n+'"><td><b class="code">'+pad(c.n+1)+'</b></td><td><div>'+lineup(c.order)+'</div></td><td></td><td></td><td><b class="check"></b></td></tr>').join('')+
     '</tbody></table><p class="buddy">交换角色再试一次。先数一数送达了几封信，再看看能不能用更少的步数完成。写不下可在背面续记。</p>'+
     '<div class="coins"><div><h3>沿圆形虚线剪下</h3><p>小砌当棋子，信封标下一站。<br>送达时，收下相应的字母章。</p></div>'+
     ['pawn','stamp','A','B','C','S'].map(token).join('')+'</div>'
 }
 function move(v,j){
   const glyph=['↑','→','↓','←'][v.d],target=v.deliver
   return '<div class="move '+(target?'got t'+target:'')+'" data-hop="'+(j+1)+'" data-end="'+v.cell+'" data-stamp="'+target+'">'+
     '<div class="direction"><b>'+glyph+'</b>'+(target?'<span>'+target+'</span>':'')+'</div><strong>'+v.cell+'</strong></div>'
 }
 function answer(k,t){
   const order=Array.from(t.order).join(' → ')
   return '<article class="answer" style="--height:'+t.h+'mm" data-answer="'+t.n+'" data-directions="'+t.trace+'">'+
     '<div class="route"><b class="number code">'+pad(t.n+1)+'</b><b>'+t.title+'</b><b class="order">'+order+'</b><span>从 '+k.where.S+' 出发</span><b>最短 '+t.steps+' 步</b></div>'+
     '<div class="track" aria-label="'+t.arrows+'">'+t.moves.map(move).join('')+'</div></article>'
 }
 function guidance(k,list){
   // Use this particular solution for the note. An incidental stop on a
   // later destination is a useful example of a move without a delivery.
   for(const card of list){
     const i=card.moves.findIndex((m,j)=>!m.deliver&&/[ABC]/.test(m.landing)&&card.moves.some((v,a)=>a>j&&v.deliver===m.landing))
     if(i<0)continue
     const m=card.moves[i],later=card.moves.findIndex((q,n)=>n>i&&q.deliver===m.landing)
     return '第 '+pad(card.n+1)+' 张的第 '+(i+1)+' 步停在 '+m.cell+'，这里是 '+m.landing+' 站，但此时要去 '+m.expected+' 站。这一步只算移动。'+
       '第 '+(later+1)+' 步再次停靠时才投递。'
   }
   return '每张卡从黄 S（'+k.where.S+'）重新出发。一个箭头代表一次完整滑行。走法可能不止一种，只要合法停靠并依次送达就算成功。'
 }
 function answers(k,{heading,page,spare}){
   return '<div class="section"><h1>逐停答案　'+pad(page[0].n+1)+'–'+pad(page.at(-1).n+1)+'</h1>'+chip(heading?'往返件':'单程件')+'</div>'+
    '<div class="explain">箭头是方向，下方是停靠坐标。箭头旁的字母表示投递或回到 S。这里列出一种最短走法。</div>'+
    '<div class="paths">'+page.map(t=>answer(k,t)).join('')+'</div>'+
    (spare>=40?'<div class="try"><b>还有别的走法吗？</b>　选第 _____ 张卡，画出另一条邮路。'+
       '<i></i>'.repeat(Math.min(4,Math.floor((spare-11)/10)))+'</div>':'')+
    '<div class="guide"><b>验信员提醒</b><p>'+guidance(k,page)+'</p></div>'
 }
 function logo(){
   return svg(65,44,'滑行邮局印章',stroke('M2 14H16M4 22H13M8 30H16',green,3)+rect(18,2,44,40,green,9)+letter(40,22,.93,yellow))
 }
 function wrap(k,p,i,total){
   return '<main data-section="'+p.kind+'"><div class="page"><header><div class="brand">'+logo()+'<b>滑行邮局</b><em></em><span>'+k.name+'</span></div>'+
     '<div class="index">'+p.label+' <span class="code">'+pad(i+1)+' / '+pad(total)+'</span></div></header>'+
     '<section class="content">'+p.body+'</section>'+
     '<footer><span>积木工厂　·　棋盘版本 <strong class="code">'+k.revision+'</strong></span><span>'+p.footer+'</span></footer></div></main>'
 }
 const css=[
   '@page{size:A4 portrait;margin:11mm}',
   ':root{--ink:#163e45;--green:#12685a;--muted:#50686b;--line:#b7ceca;--mint:#e4f3ed;--cream:#fff9e9;color:var(--ink);font:10.5pt/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;font-variant-numeric:tabular-nums}',
   '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
   'body,h1,h2,h3,p{margin:0}body{background:#e3eeeb;padding:0 0 12mm}',
   'button,select{font:inherit;color:inherit;cursor:pointer;border:1px solid #b7ceca;border-radius:9px;background:white;padding:8px 14px}',
   'button{color:white;font-weight:680;background:#12685a;border-color:#12685a}',
   '.bar{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--line);padding:12px 4mm;box-shadow:0 4px 20px #18433612}',
   '.bar>div{width:min(100%,188mm);display:flex;align-items:center;gap:10px;margin:auto}.bar span{flex:1;font-size:10pt;color:var(--muted)}',
   '#save{background:var(--mint);border-color:#c7deda;color:var(--green)}',
   '@media screen{main{zoom:var(--fit,1)}}',
   '@media screen and (max-width:730px){.bar{padding:8px 4px}.bar>div{justify-content:center;flex-wrap:wrap;gap:6px}.bar span{display:none}button,select{padding:9px 5px;font-size:12px}}',
   '.code{font-family:ui-monospace,Menlo,"DejaVu Sans Mono",monospace;font-variant-numeric:slashed-zero;letter-spacing:.035em}',
   'main{width:208mm;background:white;padding:11mm;margin:8mm auto 0;border-radius:4mm;box-shadow:0 7px 30px #113d3714}',
   '.page{height:272mm;width:186mm;display:grid;grid-template-rows:14mm 248mm 10mm}',
   'header,footer,.brand,.index,.hero,.section,.coins,.route,.players,.guide{display:flex;align-items:center;justify-content:space-between}',
   'header{border-bottom:.45mm solid var(--ink)}.brand{gap:2mm}.brand svg{height:9.5mm;width:14mm}.brand b{font-size:15pt;letter-spacing:.075em}',
   '.brand em{width:.3mm;height:4.5mm;background:#a3bcb4;margin:0 1.5mm}.brand span,.index{font-size:10pt;font-weight:680;color:var(--green)}',
   '.index{gap:3mm}.index span{color:var(--ink);font-size:10pt}',
   'footer{border-top:.25mm solid var(--line);color:var(--muted);font-size:8.6pt}footer strong{color:var(--ink)}',
   '.content{position:relative}h1{font-size:18pt;letter-spacing:.025em;line-height:1.34}h3{font-size:11pt}',
   '.hero{height:24mm}.hero p,.section span{font-size:9.4pt;color:var(--muted);margin-top:1mm}.proof{text-align:right;color:var(--green)}.proof b{font-size:12pt}.proof small{display:block;font-size:8pt}',
   '.board{margin:0 auto 2mm;width:160mm;height:160mm}.board svg,.mail svg{width:100%;height:100%;display:block}',
   '.directions{display:grid;grid-template:repeat(2,27mm) / 1fr 1fr;gap:2.5mm}',
   '.directions div{background:var(--mint);padding:2.4mm 3mm;border-radius:2.4mm;border:.25mm solid #c4dfd7}',
   '.directions div:nth-child(2),.directions div:nth-child(3){background:var(--cream);border-color:#e8dbb8}',
   '.directions span{font-size:8.6pt;display:inline-grid;place-items:center;width:5mm;height:5mm;border-radius:50%;color:white;background:var(--ink);margin-right:2mm}',
   '.directions b{font-size:10.3pt}.directions p{font-size:9.2pt;line-height:1.45;margin-top:1.1mm;color:#394f50}',
   '.section{height:18mm}.section span{margin:0}.tag{font-weight:720;color:#186653;background:var(--mint);padding:1.4mm 3mm;border-radius:5mm}',
   '.mailbag{display:grid;justify-content:center;grid-template:repeat(3,73mm) / repeat(2,90mm);column-gap:5mm;row-gap:3.4mm}',
   'article.mail{width:90mm;height:73mm;border:0;overflow:hidden}',
   '.players{height:10.5mm;justify-content:flex-start;font-weight:650;gap:3mm;margin-bottom:2mm}',
   '.players i{flex:1;height:5mm;border-bottom:.25mm solid var(--muted)}',
   'table{border-collapse:collapse;width:100%;font-size:9.3pt;text-align:center}th,td{border:.25mm solid var(--line)}',
   'th{background:var(--mint);height:8.5mm}td{height:12.3mm;padding:0}td:nth-child(1){width:11mm}td:nth-child(2){width:35mm}td:nth-child(4),td:nth-child(5){width:13.5mm}',
   'td div{display:flex;align-items:center;justify-content:center;gap:.7mm}td svg{width:6.5mm;height:6.5mm}td b{font-size:11pt}.check{display:inline-block;width:4mm;height:4mm;border:.32mm solid var(--muted);border-radius:.6mm;vertical-align:middle}',
   '.buddy{font-size:9.2pt;line-height:1.48;color:var(--muted);margin:3mm 0 4mm}',
   '.coins{height:34mm;border-top:.25mm dashed #8ca6a1;padding-top:3mm;gap:2.6mm}.coins p{font-size:8.4pt;color:var(--muted);line-height:1.6;margin-top:1mm}',
   '.coins svg{width:20mm;height:20mm}.coins div{flex:1}',
   '.explain{font-size:9.3pt;color:var(--muted);height:8mm}.paths{border-top:.25mm solid var(--line)}',
   '.answer{height:var(--height);border-bottom:.25mm dashed #95ada9;break-inside:avoid}',
   '.answer .route{height:10.2mm;justify-content:flex-start;gap:3mm}.route b{font-size:10.4pt}.route span{margin-left:auto;font-size:9.3pt;color:var(--muted)}',
   '.route .order{color:var(--green);font-size:10.1pt}.route .number{display:inline-block;border-radius:1.4mm;background:var(--ink);color:white;padding:.6mm 2mm;font-size:9.6pt}',
   '.track{display:grid;grid-template-columns:repeat(14,1fr);grid-auto-rows:15mm;gap:2mm 1.1mm}',
   '.move{display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f4f7f5;border:.25mm solid #d0e0dc;color:#284040;border-radius:1.8mm}',
   '.move .direction{display:flex;align-items:center;justify-content:center;gap:.5mm;height:6.8mm}.direction b{line-height:1.15;font-size:13pt}.direction span{font-weight:800;font-size:8pt}',
   '.move strong{font:750 10pt/1.45 ui-monospace,Menlo,"DejaVu Sans Mono",monospace;letter-spacing:.04em}',
   '.got{border:.4mm solid currentColor}.tA{background:#ffe5dd;color:#9a261b}.tB{background:#e1edff;color:#144888}.tC{background:#e0f1c9;color:#2d5926}.tS{background:#ffefae;color:#684619}',
   '.guide{position:absolute;bottom:3mm;width:100%;gap:3.5mm;background:var(--mint);border-radius:2mm;min-height:17mm;padding:2.4mm 3mm}',
   '.guide b{font-size:9.5pt;color:var(--green);white-space:nowrap}.guide p{font-size:9.2pt;line-height:1.5;flex:1}',
   '.try{margin-top:5mm;color:var(--muted);font-size:9.4pt}.try i{height:10mm;display:block;border-bottom:.2mm dashed var(--line)}',
   'body[data-mode=play] [data-section=answers],body[data-mode=key] main:not([data-section=answers]),body[data-mode=cards] main:not([data-section=cards]),body[data-mode=score] main:not([data-section=score]),body[data-mode=board] main:not([data-section=board]){display:none}',
   '@media print{.bar{display:none}body{min-width:0;padding:0;background:#fff}main{width:186mm;padding:0;margin:0;border-radius:0;box-shadow:none;break-after:page}main:last-of-type{break-after:auto}}'
 ].join('')
 function layout(k){
   const pages=[
     {kind:'board',label:'出发指南',body:first(k),footer:'纸面格宽约 20.5 毫米　·　约战口令 <strong class="code">'+k.cards[0].code+'</strong>'},
     ...[0,1].map(i=>({kind:'cards',label:'可剪任务卡',body:tasks(k,i),footer:'口令只包含棋盘、配色和卡号。每张卡从黄 S 重新开始。'})),
     {kind:'score',label:'投递记录',body:score(k),footer:'完整版从第 5 页起附参考答案。先试着自己走，遇到难点再核对。'},
     ...k.answers.map(v=>({kind:'answers',label:'验信员手册',body:answers(k,v),footer:'从左往右依次读完每一行，换行后从左边继续。'}))
   ]
   return pages.map((v,i)=>wrap(k,v,i,pages.length)).join('')
 }
 // This small script is also included in the standalone document. Exporting
 // the selected subset removes hidden pages, including their solution data.
 function controls(){
   const fit=()=>document.documentElement.style.setProperty('--fit',Math.min(1,Math.max(.25,(document.documentElement.clientWidth-8)/790)))
   window.addEventListener('resize',fit)
   fit()
   document.getElementById('print').onclick=()=>window.print()
   const scope=document.getElementById('scope'),save=document.getElementById('save')
   if(!scope||!save)return
   scope.onchange=()=>{document.body.dataset.mode=scope.value;window.scrollTo(0,0)}
   save.onclick=()=>{
     const clone=document.documentElement.cloneNode(true)
     const shown=Array.from(document.querySelectorAll('main'),p=>getComputedStyle(p).display!=='none')
     clone.style.removeProperty('--fit')
     clone.querySelectorAll('main').forEach((p,i)=>{if(!shown[i])p.remove()})
     clone.querySelector('body').removeAttribute('data-mode')
     if(scope.value!=='all'){
       clone.querySelector('#scope').remove()
       clone.querySelector('#save').remove()
     }
     const a=document.createElement('a')
     a.download=document.title+' · '+scope.options[scope.selectedIndex].textContent+'.html'
     a.href=URL.createObjectURL(new Blob(['<!doctype html>'+clone.outerHTML],{type:'text/html;charset=utf-8'}))
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),45000)
   }
 }
 function html(plan,work){
   const k=kit(plan,work)
   const bar='<nav class="bar"><div><select id="scope" aria-label="选择打印范围">'+
     [['all','打印全套'],['play','只玩，不看答案'],['board','只印棋盘'],['cards','只印任务卡'],['score','只印记录簿'],['key','只印答案']].map(([v,label])=>'<option value="'+v+'">'+label+'</option>').join('')+
     '</select><span>A4 纵向 · 单面 · 关闭页眉页脚</span><button id="save" title="保存选中范围，未选页面会移除">存为网页</button><button id="print">打印或存为 PDF</button></div></nav>'
   return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
     '<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; style-src &#39;unsafe-inline&#39;; script-src &#39;unsafe-inline&#39;; img-src data:; form-action &#39;none&#39;; base-uri &#39;none&#39;; connect-src &#39;none&#39;">'+
     '<meta name="referrer" content="no-referrer"><link rel="icon" href="data:,"><title>滑行邮局 · '+esc(k.name)+' · '+k.revision+'</title><style>'+css+'</style></head>'+
     '<body>'+bar+layout(k)+'<script>('+controls.toString()+')()</script></body></html>'
 }
 function print(plan,work){
   const page=html(plan,work)
   const url=URL.createObjectURL(new Blob([page],{type:'text/html;charset=utf-8'}))
   setTimeout(()=>URL.revokeObjectURL(url),90000)
   let w
   try{w=root.open('','_blank')}catch{}
   if(w){
     w.opener=null
     // document.write on about:blank inherits the source page's address.
     // A separate blob and no-referrer keep room links out of print headers.
     const a=w.document.createElement('a')
     a.href=url;a.rel='noreferrer';a.textContent='打开纸卡'
     w.document.body.appendChild(a);a.click()
     return true
   }
   const a=document.createElement('a')
   a.href=url
   a.download='滑行邮局-任务卡-'+root.PostRide.encode(plan)+'.html'
   a.click()
   throw Error('浏览器拦截了新页，已请求保存本地打印页。双击下载的 HTML 即可打印。')
 }
 const api={kit,html,print}
 root.PostRidePaper=api
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)
