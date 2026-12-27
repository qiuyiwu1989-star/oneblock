// A tour is a suggestion. No level gates, no network search, no order actions.
;(function(root){
'use strict'
const trails=[
 ['住进自己的故事','story','做一条有家、有伙伴的街。',[
  ['dress','person','用自己的样子出发','选一张全身照，或亲手搭配发型和衣服。'],
  ['wish','wishStudio','告诉小砌你想住在哪儿','试试“海边蓝屋，橘猫等我回家”。挑好后收下整套或造街。'],
  ['home','homeStudio','在家里过一天','进入自己的小屋，楼下做件小事，再到楼上做个梦。'],
  ['outing','outOpen','约一位街坊散步','跟着同伴玩两站，领一副能拼的双人相框。']]],
 ['当一回设计师','window','从一块砖到桌上的小作品。',[
  ['postride','postRide','先玩一盘，再设计一盘','沿途按顺序投递，选一条喜欢的邮路带回家。'],
  ['curate','curate','用有限的砖造街景','给小砌件数上限，选择并收下三间相邻的店。'],
  ['builder','new','给街道留下自己的印记','选一块空地，放一块砖，或直接铺一张新图纸。'],
  ['guide','guideNear','动手拼一件作品','选身边的作品逐步跟拼，完成后写下你的心得。']]],
 ['和朋友开工','relay','在同一块底板上合作。',[
  ['cobuild','cobuild','两双手搭一座房','在同搭台邀请朋友，把第一块砖放在共同的底板上。'],
  ['tower','tower','把房子盖到云上','认领一层，完成后让朋友接着搭。'],
  ['store','stores','开一家街坊小店','把自己的作品摆上货架，让好友在街边逛到它。'],
  ['post','postOffice','寄一张图纸','把图纸寄给街坊，也可以接着改别人的创作。']]],
 ['去远方冒险','island','从屋顶到云端，再到海上。',[
  ['micro','micro','缩到积木那么小','在街边的作品上跳跃，找到三颗星星。'],
  ['island','island','给云朵搭一座桥','在云端乐园搭出一条路，走到终点。'],
  ['explore','beyond','去一片没见过的海','从航图选择一座新岛，或直接走到街道尽头。'],
  ['sail','sail','做海上的邮差','画一面帆，带着一封瓶中信出海。']]]
]
const terms={
 streetShadow:'缩小三间店 街心剪影 掌心街景 缩景 迷你街道',portal:'拼砖传送门 门牌 彩色积木板 拍照读门牌 传送到岛 九扇窗 灯谜 纸卡 实物门牌',
 buildCity:'造城 小砌造城 城市 沙盘 共创 规划 城镇 AI造城 整街预算 一街八块地 设计城市',train:'火车 列车 铁路 旅行 出游 线路 乘车 车票 蒸汽机车 车厢 票选 一起坐火车 环岛小火车',park:'乐园 游乐场 摩天轮 游园会 旋转木马 海盗船 放烟花 双人同游 生日',fly:'航线 飞机 自由飞行 降落 飞行局 开飞机 天空 滑翔 光环',factory:'工厂 机器人 模拟 机械手 拣砖 打包 配货 分袋 分拣车间',facade:'照片变房子 拍照建房 建筑照片 店面 门窗 房屋照片 老街 老家 照片建楼 复刻街角',expedition:'地标跑酷 旅行箱 地标 收集 旅行匣 寻星 灯塔 鸟居 蘑菇屋 冰堡 风车 月亮',wishStudio:'许愿造街 愿望 小砌 说句话 人工智能 ai 一键生成世界 创建街道 许愿 生成小屋',homeStudio:'住房 自己盖房子 自己的家 住进 做梦 家具 室内装修 上楼 空间 小屋',
 new:'创建房子 造房 画房子 手动 盖楼 自由搭建 放砖 修改 地块 画板',series:'江南 雨巷 星海 天文港 灯塔 展览 街景 积木套装 系列',curate:'预算 便宜 一条街 省钱 ai',
 person:'照片人仔 造型 全身照 头像 照片生成 形象 角色 换衣服 换装 拍照 变成小人 人物 avatar',myFigure:'人仔图纸 人仔套装 照片人物 公仔 图纸 实体',volume:'图片 双视图 两张照片 剪影 照片转3D 图片转3D 立体积木 模型 素描 立体',photoShop:'图片小店 拼图画 照片墙 招牌 照片 画像 马赛克 像素',buddy:'养宠物 猫 狗 动物',
 garden:'积木花房 花房 养花 种花 浇水',kits:'模块加购 积木库 模组 模板 换屋顶 零件',partner:'生成店铺 建房子 盖房子 设计 ai',storyStudio:'故事 房间 读信 ai',shelf:'导入与备份 收藏 导入 导出 存档 备份 下载 已保存',
 roomTour:'进入房子 进房子 进房间 进家 进屋 进门 房间 家具 室内装修 留言 做客 换灯',micro:'爬楼 找星星 变小 跑酷 跳跃',beyond:'地图 远行 探索 无限 回家 坐标 传送 群岛',island:'跳 跑酷 闯关 搭桥',drive:'赛车 汽车 开车 飙车',sail:'开船 航海 邮差',postRide:'能玩的棋盘 玩桌游 邮路 邮局 投递 益智 滑冰 游戏 解谜 桌游 棋盘 关卡 排行榜 自制 打印',fair:'烟花 灯笼 看星星',
 invite:'扫一扫 扫码 扫码加入 邀请链接 联机 邀请朋友 好友 一起玩 链接 二维码 加入 多人',cobuild:'朋友 一起搭 共同搭建 合作 好友 联机 双人共建 同时建房 多人',relay:'一起拼 挑战 拼图',outOpen:'社交 交朋友 同行 一起逛街',outFriends:'在线玩家 玩家 好友 合照 合影',stores:'进店 进店逛逛 逛店 商铺 摆摊 开店 出售 卖东西 商店 上架',postOffice:'给朋友写信 朋友写信 寄信 明信片 写信 信箱 礼物 送人',postReact:'挥手 表情 鞠躬 打招呼',amMeet:'会合 找人 找朋友',
 giftBox:'送礼物 送朋友 分享 离线包',tryOn:'实景 摆在桌上 桌面 房间 尺寸 实物试摆 ar',guideNear:'3D说明书 说明书 打印 步骤 怎么拼 PDF 图纸 教程',clinicDemo:'合砖 拼搭 检查 散架 碎片',map:'价格 估价 多少钱 买 购买 下单 改建 购物 街道',market:'购物车 付款 买 合单 结算 下单 购物袋 配件',marketOrders:'订单 回执 核价 配货',stockroom:'零件库 库存 自备件 砖箱 缺件',scanDesk:'拍照 识别积木 拍积木',streetAlbum:'备份整条街 恢复存档 导入 导出',climate:'昼夜 黑夜 晚上 白天 夜景 夕阳 天气',streetShot:'街景相机 拍照 照相机 截图 拍照 合照 纪念照',stamps:'集章 印章 护照 成就 勋章 奖品 奖励',controls:'操作说明 玩法指南 键盘 操作 走动 帮助 新手 教程 说明 快捷键'
}
function norm(s){return s.normalize('NFKC').toLowerCase().replace(/[\s，,。？！·？、]/g,'')}
function score(term,item){
 const [act,label,desc]=item,n=norm(label),q=norm(term)
 if(!q)return 0
 // Alternate labels from other handbook tabs and quick actions belong
 // to the same result. Keep token boundaries and exact titles intact.
 if(n===q)return 10000
 const words=(terms[act]||'').split(' ').filter(Boolean).map(norm)
 const corpus=[n,words.join(' '),norm(desc)]
 let score=words.includes(q)?130:n.includes(q)?90:corpus[1].includes(q)?70:corpus[2].includes(q)?40:0
 if(q.length>1){
  for(const w of [n,...words])if(w.length>1&&q.includes(w))score+=Math.min(30,w.length*6)
  if(q.length>2)for(let i=0;i<q.length-1;i++){
   const hit=corpus.findIndex(c=>c.includes(q.slice(i,i+2)))
   if(hit!==-1)score+=[9,7,4][hit]
  }
 }
 return score
}
function find(catalog,query){return catalog.map(item=>({item,score:score(query,item)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,10).map(x=>x.item)}
function progress(idx,state){
 const [title,img,desc,steps]=trails[idx],count=steps.filter(([id])=>!!state[id]).length
 return {title,img,desc,steps,count,next:steps.findIndex(([id])=>!state[id])}
}
root.StreetPaths={trails,progress,find}
if(typeof module!=='undefined')module.exports=root.StreetPaths
})(globalThis)
