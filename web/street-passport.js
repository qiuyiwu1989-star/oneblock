// Street activities have no checkout requirements. A stamp records a first
// completion on this device, never access tokens, recipient identities or text.
;(function(root){
'use strict'
function littleBuilder(cap=191){
 const {brick:b,plate:p,tile:t,strip,finish}=root.brickwork(root.B,322)
 const aqua=322,ink=0,white=15,metal=72,glow=212
 t(71,0,14,1,16,2);t(15,0,13,1,16,1)
 for(const x of [0,12])t(15,x,2,1,4)
 t(15,3,11,1,2);t(15,11,11,1,2)
 p(19,1,4,1,14,6)
 p(378,2,4,2,12,6)
 for(const x of [2,12]){
  p(2,x,7,3,2,2);p(27,x,7,4,2,2);p(4,x,7,5);p(white,x+1,8,5)
 }
 p(metal,4,4,3,8,6)
 p(ink,4,4,4,8,6)
 b(metal,5,5,5,6,4);p(aqua,5,5,8,6,4)
 b(glow,5,5,9,6,4);p(aqua,5,5,12,6,4)
 p(ink,4,5,13,8,4);p(white,4,4,14,8,6)
 p(white,3,4,15,10,6);p(white,3,4,16,10,6,true)
 for(let k=0;k<3;k++){
  const y=17+3*k
  b(white,3,4,y,10,4,k%2===1);b(white,3,8,y,10,1)
  const eye=k===1?glow:ink
  strip([white,ink,eye,ink,ink,ink,ink,eye,ink,white],3,9,y)
 }
 strip([white,ink,ink,ink,aqua,aqua,ink,ink,ink,white],3,9,26,1,'Plate')
 p(white,3,4,26,10,5)
 p(white,3,4,27,10,6)
 p(cap,3,4,28,10,6)
 p(cap,3,8,29,10,3,true)
 p(cap,3,4,29,10,4)
 b(cap,4,4,30,8,6);p(cap,4,4,33,8,6,true)
 p(ink,6,6,34,4,2);t(14,7,6,35,2,2)
 return {name:'小砌的海岛工作站',source:'造物护照',parts:finish()}
}
const awards=[
 ['pet','最佳拍档','设计一位伙伴，带它出门散步。','buddy','paw'],
 ['dress','初来乍到','用照片或自己配色，换一身造型。','person','camera'],
 ['builder','街角建筑师','在空地放作品，或亲手保存一笔改建。','new','hammer'],
 ['fair','掌灯人','画一盏花灯，挂到街上。','fair','lantern'],
 ['route','寻信人','读完一条故事街的三张便笺。','stories','mail'],
 ['island','云端旅人','搭桥到达云端乐园的终点。','island','flag'],
 ['shelf','收藏家','收下一张喜欢的作品图纸。','shelf','shelf'],
 ['tryon','摆上桌啦','把积木放进自己的桌面照，保存一张试摆图。','tryOn','camera'],
 ['guide','拼搭能手','在 3D 跟拼中记录一份完工手记。','guideNear','package-check'],
 ['postride','邮路通了','完成一次滑行投递，设计或带走一块游戏棋盘。','postRide','mail'],
 ['cityPlan','第一份蓝图','告诉小砌你想要怎样的一条街。','buildCity','spark'],
 ['cityFit','精打细算','完成一版预算内的街景。','cityCosts','list-checks'],
 ['city','开街日','把沙盘变成一条可以走进去的新街。','buildCity','flag'],
 ['wish','愿望成街','用一句话设计有家、有伙伴、有花的一条街。','wishStudio','spark'],
 ['home','安家日','在自己设计的家里体验两层房间。','homeStudio','door'],
 ['host','家有来客','在同一座积木家里，和朋友分头完成两层的小事。','homeStudio','users'],
 ['micro','袖珍探险家','在一件作品上找到三颗星。','micro','spark'],
 ['atlas','岛屿收藏家','展开自己街区的掌心岛图纸。','beyond','orbit'],
 ['terrain','旅行藏家','在一座地标上找到三颗星。','expedition','spark'],
 ['worldcase','六境旅行匣','每种风景都带回来一件展品。','expedition','boxes'],
 ['alltrails','星途万里','寻访三十六座地标，点亮每件缩景。','expedition','flag'],
 ['explore','远行客','第一次出发去其他街区。','beyond','orbit'],
 ['drive','追风车手','改装爱车，在任一赛道走完全程。','drive','car'],
 ['curate','策展人','和小砌在预算内搭一组建筑。','curate','spark'],
 ['cobuild','一起搭','在同搭台上完成一笔设计。','cobuild','users'],
 ['tower','高塔邻居','在接力高塔里造好一层。','tower','boxes'],
 ['outing','旅途好友','与街坊完成两站并收藏合影。','outOpen','users'],
 ['series','街景导演','将一个街景系列变成能逛的新街。','series','boxes'],
 ['plant','播种人','在街坊门前种一盆积木花。','garden','flower'],
 ['bloom','育种人','收下一颗盛开的花种。','garden','flower'],
 ['facade','把街角搭回来','把照片里的店铺变成图纸，收藏或建成新街。','facade','camera'],
 ['volume','雕塑师','从两面轮廓合成立体作品并收藏。','volume','scan'],
 ['cruise','云海领航员','连续巡航经过三座岛，不中途降落。','fly','plane'],
 ['portalWin','九窗点亮','复原一张九扇窗门牌。','ptGame','grid-2x2'],
 ['portalSix','六境点灯人','解开六张旅行门牌。','ptGame','flag'],
 ['portalScan','看图识路','读出一张校验通过的门牌。','ptScan','scan'],
 ['portalTrip','跨过那扇门','从门牌抵达另一条街。','portal','door'],
 ['railway','汽笛初响','登上环岛小火车。','train','map'],
 ['railTicket','今天的车票','在信号灯亮起时鸣笛。','trainPass','flag'],
 ['railParty','整列和鸣','和同乘的朋友在同一站都成功鸣笛。','train','users'],
 ['railPerfect','三次回响','在一站内赶上三次信号。','train','spark'],
 ['railAll','六境旅人','收下六种不同风景的车票。','trainPass','book-open'],
 ['railStop','在远方下车','从列车前往沿途的一条街。','train','map-pin'],
 ['riding','游园初体验','在海边游乐园点亮第一颗星。','park','spark'],
 ['fireworks','烟花之约','乘坐三项设施，集齐三颗星。','park','flag'],
 ['skyduet','同一颗星','和朋友在同一次游园里合放烟花。','park','users'],
 ['parkphoto','海上相框','领取双人积木纪念照。','park','heart'],
 ['parkBuilder','开园啦','在新街建造一座海边游乐园。','park','boxes'],
 ['pilot','穿云而过','驾驶积木飞机，穿越一条完整航线。','fly','plane'],
 ['sail','海上邮差','在海上投递一封瓶中信。','sail','sail'],
 ['relay','同桌伙伴','在合力拼搭桌上拼对一块。','relay','users'],
 ['store','街角店主','为你的小店上架一件作品。','stores','shop'],
 ['post','传递心意','在邮局寄出或接力一封作品信。','postOffice','mail'],
 ['exhibit','街头策展人','在穹顶展馆为喜欢的作品投票。','expo','spark']
]
root.littleBuilder=littleBuilder
root.streetPassport=function({btn,show,icon,read,store,player,lots,game,where,shelf,guide,esc,notice,market,rooms}){
 const $=s=>document.querySelector(s)
 const log=()=>read('game-stamps-v1',{})
 let cap=191
 const complete=()=>awards.filter(([k])=>log()[k]).length
 $('#folio').classList.toggle('ready',complete()>=4&&!log().claimed)
 function stamp(k){
  const book=log()
  if(book[k]||!awards.some(([id])=>id===k))return
  book[k]=Date.now()
  if(!store('game-stamps-v1',book))return
  $('#folio').classList.toggle('ready',complete()>=4&&!book.claimed)
 }
 function badges(){
  const state=log(),n=complete()
  show('我的造物护照','<div class="fpReward"><div><h2>'+esc(player.name)+'　'+n+' / '+awards.length+'</h2><p>'+(n>=4?'已解锁小砌的海岛工作站。选个喜欢的帽子颜色，拿走这套图纸吧。':'任选四枚印章，就能把跟着你逛街的机器人小砌拼回家。')+'</p>'+
   (n>=4?'<div class="row">'+[191,4,1,29,288,85].map(c=>btn('capColor:'+c,'','','fpInk','style="background:'+LIB.e.colors[c].hex+'" title="'+B.colors[c]+'" aria-label="'+B.colors[c]+'" aria-pressed="'+(cap===c)+'"')).join('')+'</div>':'')+
   '</div><img src="'+game.preview(littleBuilder(cap).parts)+'" alt="专属奖品"></div>'+
   '<div class="fpStamps">'+awards.map(([id,title,sub,action,glyph])=>btn(action,'<span><b>'+title+'</b><small>'+sub+'</small></span>'+(state[id]?icon('circle-check'):icon('chevron-right')),glyph,'fpActivity'+(state[id]?' won':''))).join('')+'</div><p>印章和跟拼记录只保存在这台设备上。点任一项即可前往。</p>',
   btn('folio','回手册','chevron-left')+btn('stampPrize',n>=4?'取小砌图纸':'已收集 '+n+' / 4 枚','package-open','sun',n>=4?'':'disabled'),true)
 }
 function unlock(){
  if(complete()<4)return
  const item=littleBuilder(cap)
  if(shelf.saveWork(item)){
   store('game-stamps-v1',{...log(),claimed:true});$('#folio').classList.remove('ready')
   shelf.showcase(item,badges)
  }
 }
 function manual(){
  const near=game.near(),p=near.parts.length>1?near:lots.find(l=>l.parts.length>1)
  if(!p)return notice('先在街上搭一件作品，再来跟拼。')
  guide(p,()=>open(3))
 }
 const tile=(action,label,description,ico,tone='')=>btn(action,'<span><b>'+label+'</b><small>'+description+'</small></span>',ico,'foItem '+tone,action==='orders'?'id="orders"':'')
 const card=(action,label,description,img,ico)=>btn(action,'<img src="web/scenes/'+img+'.jpg" alt=""><span>'+icon(ico)+'<b>'+label+'</b><small>'+description+'</small></span>','','fpScene')
 const tabNames=['去玩','造物','街坊','实物']
 function sheets(tile,card){return [
   ()=>'<div class="fpScenes fpSix">'+card('storyStudio','AI 故事街','写一段回忆，进屋寻信','story','spark')+
   card('island','云端乐园','跨过浮岛，拼出自己的桥','island','flag')+card('sail','造船出海','画船帆，开船去送信','sail','sail')+
   card('drive','造车试驾','为赛车配色，挑战三条赛道','drive','car')+card('expo','穹顶展馆','展出你的图纸，为街坊投票','expo','globe')+
   card('fair','沿海灯会','点亮三盏灯，等一场星雨','fair','lantern')+'</div>'+
   '<div class="foGrid">'+tile('portal','拼砖传送门','画门牌，拍实物，去看新岛','door','amber')+tile('train','环岛小火车','挂自己的车厢，票选下一站','map','amber')+tile('park','海边游乐园','和朋友同乘，写游园故事','heart','rose')+tile('fly','群岛飞行局','改装飞机，结伴飞往新街','plane','teal')+tile('expedition','六境旅行匣','登上 36 座地标，收集缩景','spark','teal')+tile('postRide','滑行邮局','自己排路，邀朋友挑战','mail','amber')+tile('garden','街角花圃','和街坊浇水、开花、留种','flower','teal')+tile('buddy','伙伴工坊','设计能一起逛街的店主','paw','rose')+'</div>',
   ()=>'<div class="foGrid">'+tile('buildCity','小砌造城','AI 规划八块地，整街预算','flag','amber')+tile('wishStudio','一句愿望造街','一间家、一只伙伴和一盆花','spark','teal')+tile('facade','相片街角','从建筑照片设计一栋楼','camera','rose')+tile('series','系列展厅','挑三件作品，拼成新街','boxes','teal')+tile('curate','小砌策展','控制总件数与预算','spark','amber')+tile('new','搭建房子','用速建画板画出房子','hammer','amber')+tile('kits','模块工坊','搭配楼层和招牌','boxes','teal')+
    tile('partner','AI 共创','用一句话生成一栋房子','spark','amber')+tile('storyStudio','AI 故事街','设计三间能走进去的店','book-open','rose')+
    tile('homeStudio','我的积木家','和小砌造一间能住的家','door','teal')+tile('volume','双影造物台','用照片轮廓造立体积木','scan','teal')+tile('garden','积木花房','从心愿中种一盆花','flower','amber')+tile('photoShop','照片小店','图像、文字和立体招牌','camera','rose')+tile('person','我的人仔','从全身照片提取造型','smile','teal')+
    tile('buddy','伙伴工坊','设计能一起逛街的店主','paw','rose')+tile('beyond','群岛航图','把去过的地方做成积木岛','orbit')+
    tile('myFigure','定制人仔套装','当前造型的实物图纸','box')+tile('shelf','我的作品架','收藏或复刻到街上','shelf')+'</div>',
   ()=>'<div class="fpScenes">'+card('roomTour','去邻居家','进屋、换窗景、拍明信片','window','door')+card('relay','合力拼搭','一人拼一块，同桌造一座城','relay','users')+'</div>'+
    '<div class="foGrid">'+tile('micro','微缩探险','和朋友变小，爬上积木','spark','amber')+tile('outOpen','街坊同行','选两站，领双人相框','users','teal')+tile('outFriends','和朋友同框','在线人仔合影能拼回家','camera','rose')+tile('cobuild','双人同搭台','在同一块底板上自由创作','users','amber')+tile('tower','接力高塔','你一层，我一层，搭到云上','boxes','amber')+tile('stores','街坊小店','推门看看架上的新作品','shop','rose')+tile('invite','邀请好友','和同一网络的伙伴共建','users','amber')+tile('postOffice','街坊邮局','寄出图纸，接力改色','mail','rose')+
    tile('streetAlbum','街区明信片盒','备份整条街，也能从文件续建','save','rose')+tile('amMeet','相约灯塔','跨街点灯，去找朋友','map')+
    tile('stories','故事地图','重访你的创作','book-open','teal')+tile('expo','穹顶展馆','展出你的图纸，为街坊投票','globe','teal')+tile('streetShot','街拍相机','拍合影，做成立体招牌','camera')+tile('postReact','打个招呼','发出街坊表情','smile')+'</div>',
   ()=>'<div class="fpIntro"><img alt="" src="'+game.preview(littleBuilder().parts)+'"><div><h2>从街头到手中</h2><p>在街上选作品，单独核价或加入材料篮。合并用料后可抵扣自备件，查看逐袋配货清单。当前不收款或发货。</p></div></div>'+
    '<div class="foGrid">'+tile('streetShadow','街心剪影','三间小店缩到掌心大小','gift','rose')+tile('portal','拼砖传送门','带走返回这里的实物门牌','door','teal')+tile('postRide','能玩的棋盘','设计邮路，打印任务卡','mail','teal')+tile('factory','分拣车间','模拟机械手拣砖，复核分袋','package-check','amber')+tile('tryOn','桌面试摆','把作品放到真实桌面上','camera','teal')+tile('giftBox','把作品装进礼盒','送朋友一个离线立体模型','gift','rose')+tile('series','系列展厅','合成实物套装，整条上街','boxes','amber')+tile('volume','双影造物台','从照片轮廓造立体积木','scan','rose')+tile('guideNear','3D 跟拼','从身边的作品开始','boxes','teal')+tile('map','选作品看价','检查结构、清单和说明书','map')+
    tile('market','材料篮','合并清单，抵扣自备件','shopping-bag','amber')+tile('shelf','导入与备份','导出保存的设计图纸','shelf')+
    tile('stores','街坊小店','上架自己的设计，逛逛邻居的店','shop','teal')+tile('clinicDemo','试拼诊所','找出薄弱连接和通缝','scan')+
    tile('scanDesk','拍照盘点台','把桌上的砖放进零件箱','camera','teal')+tile('stockroom','家庭零件箱','盘点现有积木，看看缺哪些','boxes','rose')+tile('kits','模块加购','对照改搭后要补的砖','box')+
    tile('orders','单品订单','草稿与待核价记录','package-check')+tile('marketOrders','合单记录','回执和分袋清单','list-checks','teal')+'</div>'
  ]
 }
 function index(){
  const entries=new Map()
  const entry=(a,b,c,d)=>{if(!entries.has(a))entries.set(a,[a,b,c,d]);return ''}
  for(const render of sheets(entry,(a,b,c,d,e)=>entry(a,b,c,e)))render()
  return [...entries.values()]
 }
 function open(index=0){
  index=Number(index)||0
  if(!(index>=0&&index<=3&&Number.isInteger(index)))index=0
  const top='<header class="fpMini">'+btn('stamps','<b>造物护照</b> '+complete()+' / '+awards.length,'flag','','title="集四枚印章，解锁小砌图纸"')+
   '<div>'+btn('shelf','作品架 '+shelf.count(),'shelf')+btn('market','材料篮 '+market.count(),'shopping-bag')+'</div></header>'
  const sections='<nav class="fpTabs">'+tabNames.map((s,i)=>btn('folio:'+i,s,['orbit','hammer','users','box'][i],'','aria-pressed="'+(index===i)+'"')).join('')+'</nav>'
  const pages=sheets(tile,card)
  show('造物手册',top+sections+pages[index](),
   btn('help','搜玩法','search')+btn('climate','街区时刻','sun')+btn('close','回街上','arrow-right','primary'),true)
  $('#pop').classList.add('fpMenu')
 }
 const calls={folio:open,stamps:badges,stampPrize:unlock,capColor:k=>{cap=+k;badges()},guideNear:manual,
  roomTour:()=>{const l=game.near().parts.length>1?game.near():lots.find(l=>l.parts.length>1);if(l){game.teleport(l);return rooms.enter(l.key)}notice('先在街边搭一间小店吧。')},
  myFigure:()=>figure(),figureColor:k=>figure(k)}
 function figure(setting='garden'){
  const scenes={garden:'花园',sea:'海滨',plain:'展台'}
  const parts=PhotoEngine.character({...player.avatar,scene:setting}),name=player.name+'的'+scenes[setting]+'人仔'
  show(name,'<div class="peek"><img src="'+game.preview(parts)+'" alt="'+esc(name)+'"><span class="tag">'+parts.length+' 件 · '+B.steps(parts).length+' 步</span></div><div class="fpTabs">'+Object.entries(scenes).map(([key,v])=>btn('figureColor:'+key,v,'','','aria-pressed="'+(setting===key)+'"')).join('')+'</div><p>使用当前人仔的发型、服装和配色制作。套装包括底座与固定姿态的人仔，不包含照片和街角环境。</p>',
   btn('person','改造型','camera')+btn('figureKit','查看图纸','boxes','sun'))
  $('[data-do=figureKit]').onclick=()=>shelf.showcase({name,parts,source:'我的人仔'},()=>figure(setting))
 }

 return {calls,open,stamp,badges,index}
}
})(typeof window!=='undefined'?window:globalThis)
