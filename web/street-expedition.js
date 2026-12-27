// Only a full match to the live design can earn its miniature. Existing
// architecture and other players' revisions always take priority.
function streetExpedition({game,lots,where,show,hide,notice,read,store,esc,icon,btn,shelf,miniature,travel,cleanup,blocked,inspect,stamp}){
 const C=StreetExpedition,W=StreetWorld,T=StreetTrunk,$=s=>document.querySelector(s)
 const key='expedition:1',pin=$('#landPin'),kinds=['灯塔','鸟居','菇屋','风车','冰堡','弦月']
 const palettes=['#b7dfe7','#f9dcd9','#dcead7','#ffe2b2','#d7eaf3','#e1daf4']
 let atSite=null,source,here,view,idx=0,sample=false,goal,skip=[],unavailable='',earn='',trunk,nowShown=false
 const good=(n,cap)=>Number.isInteger(n)&&n>=0&&n<cap
 function journal(){
  const raw=read(key,{}),found=Array.from({length:36},(_,i)=>W.parse(raw?.found?.[i])?raw.found[i]:null)
  const picks=Array.from({length:6},(_,s)=>{
   const k=raw?.picks?.[s]
   return good(k,6)&&found[s*6+k]?k:found.slice(s*6,s*6+6).findIndex(Boolean)
  })
  return {found,picks}
 }
 function refresh(){
  if(here===where()&&source===lots[2].parts)return
  source=lots[2].parts;here=where()
  atSite=C.locate(here,lots)
  pin.hidden=true
  if(atSite){
   const lit=journal().found[atSite.num]
   pin.innerHTML=icon(lit?'circle-check':'spark')+'<span>'+esc(atSite.short||kinds[atSite.style])+' · '+(lit?'已点亮':'寻星')+'</span>'
   pin.style.setProperty('--pin',W.hues[atSite.style])
  }
 }
 function tick(project,bird){
  refresh()
  if(!atSite||blocked()||$('#pop').open||document.body.classList.contains('lens-open')||!$('#welcome').hidden){pin.hidden=true;return}
  const p=project(lots[2].cx,bird?3:4.8,6.2)
  if(!p.visible||p.y<164||p.x<59||p.x>innerWidth-59||p.y>innerHeight-150){pin.hidden=true;return}
  pin.hidden=false;pin.style.left=Math.round(p.x)+'px';pin.style.top=Math.round(p.y)+'px'
 }
 function award(lot,p){
  refresh()
  if(!atSite||lot!==lots[2]||!C.equal(p.parts,atSite))return
  const i=atSite.num,s=atSite.style,d=journal(),first=!d.found[i]
  d.found[i]=here.id
  if(d.picks[s]===-1)d.picks[s]=i%6
  if(!store(key,d))return
  stamp('terrain')
  if(!d.picks.includes(-1))stamp('worldcase')
  if(d.found.every(Boolean))stamp('alltrails')
  source=null
  return {message:(first?'获得「'+atSite.name+'」的缩景！':'又登上了「'+atSite.name+'」！')+'点「旅行匣」选展品。',
   open:()=>{earn=first?'找到了新缩景 · '+C.site(i).name:'';skip=[];unavailable='';render(i,false)}}
 }
 function launch(n){
  refresh()
  if(blocked()||!atSite||atSite.num!==n)return open()
  miniature.enter(lots[2],()=>render(n,false))
 }
 function jump(c){
  if(!trunk||!c)return
  const seat=trunk.seats.find(({x,z,s})=>c.y>=s&&c.x>=x&&c.x<x+4&&c.z>=z&&c.z<z+4)
  if(seat)select(seat.i)
 }
 function open(){
  if(blocked())return
  refresh();skip=[];unavailable='';earn=''
  const d=journal()
  const next=d.found.findIndex(v=>!v)
  render(atSite?.num??(next<0?0:next),!d.found.some(Boolean))
 }
 function select(k){
  if(!good(+k,6))return
  const i=+k,d=journal()
  showOne(i*6+Math.max(0,d.picks[i]))
 }
 function showOne(n){
  if(!good(+n,36))return
  skip=[];unavailable='';earn=''
  render(+n,sample)
 }
 function display(){
  const d=journal()
  if(!d.found[idx])return
  d.picks[Math.floor(idx/6)]=idx%6
  if(!store(key,d))return
  earn='已换上「'+C.site(idx).name+'」';render(idx,false)
 }
 function prize(){
  const d=journal()
  if(!d.found.some(Boolean))return notice('先到一处地标，收齐三颗星，获得第一枚缩景。')
  shelf.showcase(T.build(d.picks),()=>render(idx,false))
 }
 function showWork(){
  const m=C.site(idx),d=journal()
  if(!d.found[idx])return
  shelf.showcase({...m,source:'地标寻星'},()=>render(idx,false))
 }
 async function begin(){
  if(blocked())return
  refresh()
  const n=idx,a=goal
  if(atSite?.num===n)return launch(n)
  if(!a)return notice('没有合适的坐标，试试另一种风景。')
  if(!await travel(a))return
  refresh()
  if(atSite?.num!==n){
   skip.push(a.id)
   unavailable='这座岛上的地标已改建。保留街坊的作品，换个坐标出发吧。'
   return render(n,sample)
  }
  game.teleport(lots[2])
  launch(n)
 }
 function render(n,preview){
  if(blocked())return
  refresh()
  const m=C.site(n),s=m.style,d=journal(),local=atSite?.num===n
  const found=d.found[n],lit=d.found.filter(Boolean).length,count=d.picks.filter(k=>k>=0).length
  idx=n;sample=preview
  const placed=found&&d.picks[s]===n%6
  const physical=sample?d.picks.map((k,i)=>i===s?n%6:Math.max(k,0)):d.picks
  const work=T.build(physical)
  goal=local?here:C.route(here,s,skip,n)
  const choices=kinds.map((v,i)=>btn('exStyle:'+i,'<span>'+W.styles[i]+'</span><small>'+v+' · '+d.found.slice(i*6,i*6+6).filter(Boolean).length+'</small>','','','style="--accent:'+W.hues[i]+'" aria-pressed="'+(s===i)+'"')).join('')
  const variations=Array.from({length:6},(_,k)=>{
   const j=s*6+k
   return btn('exIndex:'+j,String(k+1).padStart(2,'0'),d.found[j]?'check':'',d.found[j]?'won':'','aria-label="'+W.styles[s]+'地标 '+(k+1)+'" aria-pressed="'+(n===j)+'"')
  }).join('')
  const note=unavailable||earn||(local?'就在这条街！缩小后找齐三颗星，朋友也能来帮忙。':found?'上次寻星坐标　'+found:'在地标上找齐三颗星，带走一枚 4 × 4 缩景。')
  const header='<div class="exHead">'+btn('beyond','群岛航图','orbit')+'<b>点亮 '+lit+' / 36　·　展出 '+count+' / 6</b></div>'
  const left='<div class="exLeft" style="--ex-paper:'+palettes[s]+'"><div id="exStage"></div><div class="exTabs">'+btn('exMine','我的展架','','','aria-pressed="'+!sample+'"')+btn('exPreview','满架预览','','','aria-pressed="'+sample+'"')+'</div>'+
   '<div class="exBottom"><b>'+work.parts.length+' 件　·　'+(sample?'预览搭配':'我的旅行匣')+'</b>'+btn('exPrize','展架图纸','boxes','','title="使用已收集的缩景" '+(!lit?'disabled':''))+'</div></div>'
  const detail='<div class="exRight"><div class="exPlaces">'+choices+'</div><div class="exVariants">'+variations+'</div>'+
   '<article class="exArticle"><img src="'+game.preview(m.parts)+'" alt="'+esc(m.name)+'"><div><small>NO. '+String(n+1).padStart(2,'0')+'　·　'+m.parts.length+' 件</small><h2>'+esc(m.name)+'</h2><p>'+esc(m.story)+'</p></div></article>'+
   '<div class="exNote">'+icon(found?'circle-check':'spark')+'<span>'+esc(note)+'</span></div>'+
   (found?'<div class="exOpts">'+btn('exAdd',placed?'已在展架':'换到展架',placed?'check':'boxes','',placed?'disabled':'')+btn('exSite','地标图纸','shelf')+'</div>':'')+'</div>'
  show('六境旅行匣',header+'<div class="exRoot">'+left+detail+'</div>',
   btn('folio','手册','book-open')+btn('exNext','找未点亮的','map-pin','',lit===36?'disabled':'')+btn('exBegin',local?'在这里寻星':'去寻星'+(goal?' · '+goal.id:''),'spark','sun'),true)
  $('#pop').classList.add('exDialog')
  trunk=work
  try{view=streetSeriesScene($('#exStage'),{back:palettes[s],works:[{ranges:[work.parts]}]},(_,p)=>jump(p))}
  catch{$('#exStage').innerHTML='<img src="'+game.preview(work.parts)+'" alt="旅行匣">'}
  cleanup(()=>{view?.dispose();view=null;trunk=null})
 }
 function next(){
  const d=journal()
  for(const step of [6,1])for(let i=1;i<=36;i++){
   const k=(idx+i*step)%36
   if(!d.found[k])return showOne(k)
  }
 }
 return {open,award,tick,calls:{expedition:open,landPin:()=>{refresh();if(atSite)launch(atSite.num)},exStyle:select,exIndex:showOne,exAdd:display,exPrize:prize,exSite:showWork,exBegin:begin,exNext:next,exMine:()=>render(idx,false),exPreview:()=>render(idx,true)}}
}
