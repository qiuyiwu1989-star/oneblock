// Everything below is static apart from the four local stamp counters.
// Invitations stay in the game and never become part of the public tour.
;(function(){
'use strict'
const $=s=>document.querySelector(s)
const link=k=>'street.html?'+(k.startsWith('?')?k.slice(1):'play='+k)
const pic=k=>'web/scenes/'+k+'.jpg'
const icon=n=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+ICONS[n]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const stories=[
 ['造城计划','我的第一条街','和小砌一起设计海边小镇，给朋友留块空地。走进你搭的房子，还能把整条街拼到书桌上。','和小砌造城','city','风铃湾的花店和木马俯瞰海边码头'],
 ['铁道旅行','环岛小火车','每个人带来一节车厢，一起投票选下一站。看见信号灯就鸣笛，集齐三枚印记，收下一张旅行车票。','去编组发车','train','载着粉色餐车的蒸汽机车跨越海湾'],
 ['夜游邀请','海边游乐园','坐上摩天轮看天色变暗，和朋友一起放烟花。找齐三颗星星，带走一张用积木搭成的双人照。','点亮夜空','park','海边乐园的三个游乐设施和星形烟花'],
 ['远空来信','开飞机去远方','先给自己的飞机配色，试着穿过海上的金色光环。看见喜欢的小岛，就降落在那儿。','驾驶风笛号','fly','红白飞机飞过海里的彩色浮岛'],
 ['屋里的宇宙','推开一扇小门','在街角的小屋里换一片星空，留下一页手记。再请朋友进来，看看这块小小的底板里能藏下什么。','进屋看看','room','望向星球与云海的书桌','?visit=0']
]
let active=0
$('.strip').innerHTML=stories.map(([name,,,,img],i)=>'<button aria-label="'+name+'" title="'+name+'" data-scene="'+i+'" aria-pressed="'+(i===0)+'"><img src="'+pic(img)+'" alt=""></button>').join('')
function select(i){
 active=(i+stories.length)%stories.length
 const [label,title,desc,cta,img,alt,at]=stories[active]
 $('#chapter').textContent=label+'　0'+(active+1)+' / 05'
 $('#headline').textContent=title
 $('#lead').textContent=desc
 $('#cta').textContent=cta
 $('#scene').alt=alt
 $('#scene').src=pic(img)
 $('#sceneLink').href=$('#feature').href=link(at||img)
 $('.coast').dataset.weather=img
 document.querySelectorAll('[data-scene]').forEach((b,j)=>b.setAttribute('aria-pressed',j===active))
}
$('.strip').onclick=e=>{const b=e.target.closest('button');if(b)select(+b.dataset.scene)}
$('.strip').onkeydown=e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 select(active+(e.key==='ArrowRight'?1:-1))
 $('.strip [aria-pressed=true]').focus()
}
let start
$('#scene').addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
$('#scene').addEventListener('touchend',e=>{
 const end=e.changedTouches[0]
 if(start&&Math.abs(end.clientY-start.clientY)<64&&Math.abs(end.clientX-start.clientX)>48)select(active+(end.clientX<start.clientX?1:-1))
 start=null
},{passive:true})
if(/^https?:$/.test(location.protocol))$('#how').textContent='在游戏内生成邀请，发给能访问这台主机的可信好友。链接持有人可以参与共建。'
function routes(){
 let stamps={}
 try{stamps=JSON.parse(localStorage.getItem('street1:game-stamps-v1'))||{}}catch{}
 $('.paths').innerHTML=StreetPaths.trails.map((_,i)=>{
  const {title,steps,count,next}=StreetPaths.progress(i,stamps)
  return '<a href="'+link('start&path='+i)+'"><span class="c'+i+'">'+icon(['map','pencil-ruler','hammer','earth'][i])+'</span><div><b>'+title+'</b><small>'+(count===4?'已集齐四枚印章':count?count+' / 4 · '+steps[next][2]:['拍照做个人仔','玩一盘桌游','两人共用一块底板','缩小后跳上屋顶'][i])+'</small></div></a>'
 }).join('')
}
routes()
window.addEventListener('pageshow',routes)
window.addEventListener('storage',e=>{if(e.key==='street1:game-stamps-v1'||!e.key)routes()})
const types=['全部','造物','冒险','一起玩','拼成实物']
const works=[
 ['facade','shop','相片街角','框出一张街景里的店面，换窗改屋顶。','14','照片 AI 建筑 店铺'],
 ['train','train','环岛小火车','和朋友各带一节车厢，投票选下一站。','234','开车 铁路'],
 ['park','park','海边游乐园','坐摩天轮、看烟花，把合影拼成积木。','1234','夜晚 生日 音乐'],
 ['city','city','小砌造城','分配八块地，留三封信，试着控制预算。','13','AI 城市 规划'],
 ['portal','portal','拼砖传送门','把坐标拼成门牌，拍照就能找到这座岛。','1234','实物 照片 谜题 九扇窗'],
 ['person','people','我的照片人仔','用全身照选取发色、肤色和衣服颜色。','1','人物 角色 头像'],
 ['home','home','我在街角有个家','盖一栋有家具的房子，约人来做客。','13','装修 室内'],
 ['fly','fly','飞行局','改装风笛号，穿过光环，和朋友一起降落。','23','飞机 飞行'],
 ['little','little','街心剪影','把街心三座建筑缩成一份桌上纪念品。','14','迷你 微缩'],
 ['volume','art','双影造物台','用正面和侧面两道轮廓，搭出立体伙伴。','14','照片 图片转 3D'],
 ['drive','drive','造车试驾','装好车身，开车去夜赛，刷新自己的纪录。','124','赛车 汽车'],
 ['?visit=0&view=eyes','room','推门进屋','用人仔的视角看窗外，写下今天的故事。','23','房子 进入 室内 星空'],
 ['?kit=1','kit','模块工坊','试配店铺、二层和屋顶，拆开看细节。','14','DIY 时光照相馆 模组'],
 ['cobuild','cobuild','双人同搭台','把邀请给好友，共用一块底板，一起搭。','13','多人 社交 联机'],
 ['postride','mail','滑行邮局','规划一条不绕远的邮路，解谜后再出题。','234','桌游 棋盘'],
 ['mini','mini','屋顶寻星','变成一个小小的人，在自己的模型上跑酷。','2','跳跃 缩小'],
 ['tryon','tryon','桌面试摆','在书桌照片上放一栋店，看看占多大地方。','4','尺寸 家具'],
 ['series&collection=rain','rain','江南雨巷','看看茶庭、伞阁与画舫怎样连成一条街。','14','中式 系列'],
 ['buddy','buddy','积木伙伴','给今天的旅程搭一只专属的动物伙伴。','14','猫 宠物'],
 ['sail','sail','造船出海','画帆，穿过浮标，捎上一封漂流信。','124','海上 游船'],
 ['island','island','云端乐园','和朋友轮流铺桥，越过云海收集星星。','23','跑酷 跳跃'],
 ['fair','fair','沿海灯会','在海边点亮三盏灯，等一场星雨。','23','灯笼 星夜'],
 ['expo','expo','街坊展览馆','把自己的作品送展，逛一逛邻居的展位。','3','社交'],
 ['story','story','AI 故事街','写一段回忆，去朋友的店里找三封信。','13','故事 创作'],
 ['series&collection=starport','space','星海天文港','拆层看内装，再去背面寻找观星的地方。','14','系列 太空'],
 ['relay','relay','合力拼搭','对照同一套说明书，分工完成每一步。','34','联机 说明书'],
 ['factory','machine','分拣车间','试着让机械手按图取件，处理缺料。','4','工厂 机器人 配货'],
 ['tower','tower','接力高塔','一人盖一层，下一位接着往上搭。','13','多人 好友'],
 ['atlas','map','群岛航图','挑一座没有去过的岛，去那里开一条新街。','23','地图 探索'],
 ['wish','house','伙伴造街','说说梦想中的家，搭一栋房、一只宠物和花。','1','AI 许愿'],
 ['scan','scan','拍照盘点台','拍下分开放的砖，核对后加到零件箱。','4','照片 补件 盘点'],
 ['series&collection=tide','tide','潮汐嘉年华','看看空艇、剧院和鲸鱼如何排成街景。','14','系列 模块 旅行'],
 ['trunk','trunk','地标寻星','攀登不同岛上的地标，收集旅行纪念品。','24','冒险'],
 ['stores','street','街坊小店','摆出自己的图纸，请朋友来选一件作品。','34','开店 核价 电商'],
 ['gift','gift','礼物盒','给作品留一句话，把拼搭图纸赠给朋友。','34','礼物 朋友'],
 ['clinic','clinic','试拼诊所','看看哪些砖悬空，哪些接缝值得再检查。','4','安全 结构']
]
let type=0
$('#filters').innerHTML=types.map((n,i)=>'<button type="button" data-type="'+i+'">'+n+'</button>').join('')+'<button class="dice">'+icon('dice-5')+'随便玩一个</button>'
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
let visible=[]
function render(){
 const text=norm($('#query').value)
 visible=works.filter(([id,img,n,d,t,k])=>(!type||t.includes(String(type)))&&norm(n+d+k).includes(text))
 $('#empty').hidden=!!visible.length
 $('#feedback').textContent=visible.length+' 个玩法'
 $('.dice').disabled=!visible.length
 document.querySelectorAll('[data-type]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.type)===type))
 $('.games').innerHTML=visible.map(([id,img,title,desc],i)=>'<a href="'+link(id)+'" class="game"><div class="frame '+img+'"><img loading="'+(i<4?'eager':'lazy')+'" src="'+pic(img)+'" alt=""></div><div class="label"><h3>'+title+icon('arrow-right')+'</h3><p>'+desc+'</p></div></a>').join('')
}
$('#filters').onclick=e=>{
 const hit=e.target.closest('button')
 if(!hit)return
 if(hit.dataset.type){type=+hit.dataset.type;render()}
 else if(visible.length)location.href=link(visible[Math.floor(Math.random()*visible.length)][0])
}
$('#all').onclick=()=>{type=0;$('#query').value='';render();$('#query').focus()}
$('#query').oninput=render
$('#query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&visible.length)location.href=link(visible[0][0])}
render()
})()
