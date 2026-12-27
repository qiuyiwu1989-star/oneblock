// Local family counts. Only exact selected element IDs offset a packing plan.
// Set appearances are a historical part/colour signal, never a live stock feed.
;(function(){
 'use strict'
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
 const own=(o,k)=>Object.hasOwn(o,k)
 const sum=(a,f)=>a.reduce((n,r)=>n+f(r),0)
 const maxRows=4096,maxQty=999999
 // Snapshot of non-spare set counts for the primary candidates, by element ID.
 // Derived from data/colors/evidence.csv. See docs/家庭零件箱.md for scope.
 const sets={
   243101:1011,243121:533,243123:305,243124:407,243126:1284,243128:162,245601:453,245621:326,245623:240,245624:318,
   245626:361,300101:1098,300121:1013,300123:675,300124:732,300126:1121,300201:747,300221:615,300223:501,300224:571,
   300226:718,300301:1210,300321:898,300323:685,300324:810,300326:1104,300328:475,300401:2063,300421:1505,300423:1050,
   300424:1175,300426:1825,300501:1632,300521:1052,300523:646,300524:735,300526:1251,300528:325,300701:313,300721:299,
   300723:241,300724:205,300726:270,300801:644,300821:421,300823:317,300824:306,300826:452,300901:1052,300921:693,
   300923:498,300924:515,300926:752,301001:1505,301021:998,301023:670,301024:797,301026:1206,302001:1747,302021:1423,
   302023:910,302024:958,302026:2394,302028:531,302101:1372,302121:1040,302123:668,302124:689,302126:1918,302128:396,
   302201:1761,302221:1479,302223:904,302224:1006,302226:2353,302228:548,302301:2621,302321:1925,302323:1133,302324:1386,
   302326:2932,302328:703,302401:1496,302421:898,302423:461,302424:605,302426:1455,302428:325,303101:493,303121:375,
   303123:271,303124:203,303201:489,303221:288,303223:227,303224:187,303226:721,303401:764,303421:480,303423:319,
   303424:250,303426:1098,303428:192,303501:345,303521:202,303523:172,303524:110,303526:532,303601:180,303621:102,
   303623:121,303624:16,303626:367,303628:121,306801:968,306821:567,306823:290,306824:387,306826:1010,306901:1577,
   306921:900,306923:459,306924:699,306926:1435,306928:269,307001:904,307021:614,307023:226,307024:393,307026:865,
   346001:820,346021:433,346023:263,346024:284,346026:1043,346028:130,362201:933,362221:561,362223:385,362224:442,
   362226:711,362301:1106,362321:703,362323:342,362324:504,362326:1383,366601:1192,366621:757,366623:449,366624:455,
   366626:1599,366628:226,371001:1881,371021:1226,371023:773,371024:885,371026:2184,371028:422,379501:1085,379521:694,
   379523:488,379524:488,379526:1647,379528:318,395801:176,395823:93,395824:22,395826:431,4106356:385,4107736:467,
   4107758:294,4107762:166,4109674:236,4109679:211,4109995:697,4111844:120,4112838:291,4112982:330,4113233:842,4113858:315,
   4113915:521,4113916:493,4113917:1207,4113919:345,4113920:371,4113988:344,4113993:520,4114001:310,4114002:398,4114026:622,
   4114056:109,4114084:837,4114306:481,4114309:882,4114319:375,4114324:320,4116671:168,4118782:304,4118785:143,4118787:92,
   4118790:642,4118826:6,4118827:200,4121739:340,4121741:186,4121921:565,4124002:185,4124067:533,4125217:163,4125253:362,
   4125266:9,4125267:33,4125268:116,4125278:238,4140333:12,4140525:65,4141384:7,4141533:105,4142867:70,4143256:219,
   4143953:39,4144302:86,4153278:61,4153377:106,4153379:49,4153757:8,4153765:80,4153825:237,4153826:120,4153827:197,
   4153936:80,4155050:118,4155051:7,4155053:36,4155057:38,4155059:48,4155060:3,4155201:139,4155202:59,4155204:183,
   4155205:112,4155207:83,4155243:15,4155255:63,4155256:85,4155258:5,4155360:34,4157128:142,4157277:247,4158307:1,
   4158355:345,4158362:45,4159007:369,4159553:609,4159739:245,4160080:118,4160593:120,4161677:48,416201:506,4162177:66,
   4162205:64,416221:216,4162217:259,416223:133,416224:161,416226:689,416228:52,4162582:423,4162911:46,4163160:196,
   4163453:8,4163454:187,4163456:46,4163586:58,4163631:2,4163776:76,4163803:50,4164021:177,4164022:292,4164023:321,
   4164025:268,4164029:161,4164031:52,4164037:490,4164108:193,4164177:107,4164219:266,4164220:180,4164223:159,4164436:58,
   4164438:23,4164439:65,4164440:61,4164441:126,4164443:49,4164447:47,4164448:163,4164449:178,4165522:169,4165523:90,
   4165783:253,4165967:203,4165998:13,4166093:69,4166618:129,4166619:107,4167302:97,4171472:3,4172876:31,4172974:3,
   4173332:167,4173805:227,4177046:160,4177047:80,4177932:537,4178316:29,4178317:89,4179814:110,4183901:240,4184857:108,
   4187196:153,4187743:279,4188771:234,4189007:74,4191103:202,4203892:334,4208192:21,4209383:151,4210210:108,4210212:33,
   4210215:128,4210651:459,4210719:721,4210794:318,4210802:140,4210848:503,4210875:278,4210997:689,4210998:605,4211001:1207,
   4211002:1096,4211008:402,4211043:1136,4211052:751,4211053:654,4211055:553,4211056:859,4211060:491,4211061:391,4211063:1430,
   4211065:1360,4211085:509,4211088:697,4211094:1249,4211098:570,4211099:249,4211100:397,4211103:524,4211104:432,4211105:347,
   4211115:534,4211133:764,4211134:278,4211149:567,4211150:1012,4211151:532,4211152:511,4211186:914,4211189:622,4211190:834,
   4211193:212,4211194:436,4211201:392,4211204:318,4211207:158,4211210:460,4211211:323,4211220:277,4211225:356,4211242:504,
   4211247:562,4211278:192,4211288:372,4211356:831,4211385:666,4211386:417,4211387:744,4211388:953,4211389:800,4211391:185,
   4211392:305,4211393:492,4211394:691,4211395:1463,4211396:1157,4211397:1377,4211398:1778,4211399:961,4211404:449,4211406:674,
   4211407:337,4211408:235,4211413:652,4211414:940,4211415:626,4211425:629,4211428:523,4211429:878,4211438:954,4211445:1346,
   4211452:995,4211474:198,4211481:472,4211549:641,4211795:352,4216615:161,4216668:216,4216695:770,4216917:9,4216945:293,
   4217848:105,4219560:150,4219765:416,4219920:99,4220631:99,4220632:258,4220634:185,4221590:514,4221744:570,4223712:2,
   4223729:95,4223789:81,4224480:1,4224519:3,4224851:85,4224854:108,4224855:64,4224857:76,4224858:205,4224861:123,
   4224862:107,4225125:69,4225140:101,4225141:65,4225142:114,4225185:43,4225237:32,4225242:2,4225243:66,4225693:278,
   4227130:14,4227659:99,4229356:77,4234716:154,4235123:8,4235127:3,4243776:197,4243797:495,4243819:840,4243821:217,
   4243831:570,4243837:33,4243838:281,4243840:45,4243921:29,4243929:2,4244385:88,4245554:37,4245566:100,4245567:87,
   4245568:127,4245570:131,4245571:84,4246954:117,4246957:168,4247145:116,4247151:97,4248267:98,4248274:75,4248803:224,
   4249167:1,4249850:85,4251796:112,4252317:4,4252318:3,4255416:184,4256094:13,4260493:86,4261150:57,4261701:82,
   4262018:5,4263776:133,4264404:214,4264408:1,4266895:43,4267874:430,4271447:13,4271874:252,4277361:113,4286050:106,
   4291524:43,4297717:103,4496699:325,4497084:332,4505051:18,4507045:220,4507047:186,4517993:147,4518890:85,4518892:46,
   4520813:6,4521914:234,4521915:101,4524929:225,4524966:67,4525858:43,4525871:101,4528604:596,4530712:86,4533742:260,
   4535916:2,4537251:124,4537919:53,4539745:32,4542905:25,4550329:295,4550359:292,4558168:531,4558169:509,4558170:553,
   4558172:153,4558595:146,4560178:632,4560179:280,4560180:175,4560181:236,4560182:820,4560183:623,4560184:433,4565993:41,
   4566179:108,4568734:362,4570111:41,4579690:271,4580007:81,4580010:120,4583299:97,4586057:175,4587840:106,4593364:17,
   4595790:1,4600613:8,4610209:251,4610305:6,4611414:62,4613192:139,4613196:47,4614158:165,4615728:87,4618526:36,
   4619511:318,4619513:166,4619515:80,4619652:134,4619653:73,4619657:41,4620130:44,4620693:71,4621541:12,4621543:82,
   4621548:171,4621552:60,4621557:137,4622062:211,4622744:8,4623169:26,4623175:45,4624705:141,4625032:232,4625036:148,
   4625550:18,4625629:105,4625633:57,4626904:390,4633693:46,4633695:16,4648853:115,4649741:246,4649765:98,4650622:57,
   4653970:153,4654128:221,4654129:62,4655077:47,4655243:100,4655256:300,6001822:144,6001824:209,6002148:107,6003003:149,
   6003004:77,6004927:59,6004945:181,6013827:109,6015424:256,6015452:149,6020073:155,6020074:114,6020122:42,6022000:40,
   6022011:22,6023083:67,6024124:11,6028115:22,6028736:292,6031883:105,6035470:59,6035540:309,6036238:126,6036788:12,
   6047415:270,6052345:14,6052391:19,6055169:145,6055171:127,6055172:190,6056216:1,6056280:5,6057386:29,6058089:65,
   6058222:39,6060857:151,6061685:97,6061688:32,6065504:118,6070757:211,6072668:88,6073040:175,6073042:102,6074793:66,
   6078339:43,6089263:1,6089268:37,6096589:146,6096701:53,6097036:29,6097042:103,6097492:66,6097503:113,6097509:108,
   6097511:161,6097861:66,6099189:92,6099725:47,6100322:65,6100769:214,6100914:42,6102999:69,6104130:46,6106713:42,
   6109931:30,6114376:2,6119107:103,6119125:73,6131896:200,6132418:52,6132422:35,6132423:26,6132768:217,6133723:4,
   6133817:40,6141594:67,6143431:87,6143789:15,6146926:115,6146983:6,6151690:17,6156492:121,6156667:313,6162892:378,
   6162894:46,6164288:110,6167457:48,6167470:13,6167471:15,6167472:54,6167894:119,6171894:267,6172819:2,6173945:8,
   6173947:6,6174940:26,6175367:162,6175927:148,6177324:3,6179184:80,6181831:4,6184484:56,6185309:54,6185991:7,
   6186003:85,6186007:87,6186012:129,6186423:87,6186542:49,6186830:12,6186831:4,6187008:177,6187438:55,6189130:123,
   6192205:54,6196596:65,6204116:3,6204535:55,6205088:20,6210657:19,6211409:6,6212989:82,6215657:17,6216880:41,
   6219673:73,6222990:2,6223734:35,6226369:13,6226476:2,6228963:13,6233166:40,6234841:17,6251817:6,6251832:10,
   6252554:2,6264025:23,6264992:12,6285271:34,6286881:38,6287903:41,6288100:46,6290982:19,6293710:40,6295078:50,
   6301421:1,6310668:15,6311441:97,6316569:32,6328307:62,6338201:4,6340118:43,6343067:9,6351290:1,6351291:19,
   6358030:3,6359681:39,6359696:32,6361985:27,6366706:8,6369680:2,6372121:6,6372125:16,6372138:28,6372225:25,
   6372255:25,6372257:16,6376003:2,6376314:4,6382506:16,6382507:2,6388488:244,6395744:40,6396802:1,6403189:7,
   6403190:4,6429027:1,6462485:2,6477896:2,6488207:1,6490803:6,6504997:3,6511224:6,6524442:2,6567046:1,
   6584848:1,6605068:2,6609907:1,6614509:1,6628583:2,663601:645,663626:788,
 }
 function fields(text,separator){
   const values=[]
   let s='',quoted=false,ended=false
   for(let i=0;i<text.length;i++){
     const c=text[i]
     if(quoted){
       if(c==='"'&&text[i+1]==='"'){s+='"';i++}
       else if(c==='"'){quoted=false;ended=true}
       else s+=c
     }else if(c===separator){values.push(s.trim());s='';ended=false}
     else if(c==='"'&&!s&&!ended)quoted=true
     else if(c==='"'||(ended&&c.trim()))throw Error('表格有无法识别的双引号。')
     else s+=c
   }
   assert(!quoted,'暂不支持跨行的单元格。')
   values.push(s.trim())
   return values
 }
 function counts(o){
   assert(o&&typeof o==='object'&&!Array.isArray(o),'需要按元素号记录件数。')
   const result={}
   for(const [k,v] of Object.entries(o)){
     assert(/^\d{1,14}$/.test(k)&&Number.isInteger(v)&&v>=0&&v<=maxQty,'每种元素须为 0 到 '+maxQty+' 之间的整数件。')
     if(v)result[k]=v
   }
   assert(Object.keys(result).length<=maxRows,'本机最多保存 '+maxRows+' 种元素。')
   return result
 }
 function table(raw,price=false){
   assert(typeof raw==='string'&&raw.length<=1500000,'请使用小于 1.5 MB 的表格。')
   const [first,...lines]=raw.replace(/^\uFEFF/,'').trim().split(/\r\n?|\n/)
   const divider=first.includes('\t')?'\t':','
   const head=fields(first,divider).map(k=>k.toLowerCase())
   const index=(names,optional=false)=>{
     const hits=head.flatMap((s,i)=>names.includes(s)?[i]:[])
     assert(hits.length===1||optional&&!hits.length,'表头需要唯一的 '+names[0]+' 列。')
     return hits[0]??-1
   }
   const col=index(['element_id','elementid','元素号','带色件号'])
   const n=index(price?['available','可用数','库存']:['qty','数量','自备件数','available','可用数'])
   const p=price?index(['unit_price','单价']):-1,bin=index(['bin','仓位','库位'],true)
   assert(lines.length>0&&lines.length<=maxRows,'每张表仅支持 1 至 '+maxRows+' 行。')
   const result={},seen=new Map(),bins=new Set()
   let rows=0
   lines.forEach((text,i)=>{
     if(!text.trim())return
     const cells=fields(text,divider),where='表格第 '+(i+2)+' 行',k=cells[col]
     assert(cells.length===head.length&&/^\d{1,14}$/.test(k)&&/^\d{1,6}$/.test(cells[n]),where+' 的列数、元素号或数量有误。')
     const b=bin<0?'':cells[bin]
     if(b){
       assert(!bins.has(b+'_'+k),where+' 同一库位与元素号重复。')
       bins.add(b+'_'+k)
     }
     assert(!seen.has(k)||!price&&b&&seen.get(k),where+' 元素号重复。请汇总此元素，或为家庭清单区分库位。')
     seen.set(k,b)
     if(price){
       assert(/^\d{1,7}(\.\d{1,2})?$/.test(cells[p]),where+' 单价需为非负人民币金额，最多两位小数。')
       result[k]={cents:Math.round(Number(cells[p])*100),available:Number(cells[n])}
     }else result[k]=(result[k]||0)+Number(cells[n])
     rows++
   })
   assert(rows,'表格没有有效数据行。')
   return price?result:counts(result)
 }
 function merge(a,b){
   const out={...counts(a)}
   for(const [id,n] of Object.entries(counts(b)))out[id]=(out[id]||0)+n
   return counts(out)
 }
 function csv(owned){
   return 'element_id,qty\r\n'+Object.entries(counts(owned)).map(([id,n])=>id+','+n+'\r\n').join('')
 }
 function create(B,LIB){
   const catalogue=new Map(),items=[],fits=new Map()
   const key=(family,w,d)=>[family,w,d].join('/')
   const element=p=>B.ids(p.id,p.color)[0]
   function desc(p){
     const t=B.types[p.id]
     return B.colors[p.color]+' '+B.names[t.family]+' '+t.w+'×'+t.l
   }
   for(const id of Object.keys(LIB.cross)){
     const t=B.types[id]
     for(const r of [0,1]){
       if(r&&t.w===t.l)continue
       const [w,d]=B.footprint({id,r}),k=key(t.family,w,d)
       if(!fits.has(k))fits.set(k,[])
       fits.get(k).push({id,r})
     }
     for(const color of B.swatches){
       const ids=B.ids(id,color)
       ids.forEach((element_id,i)=>{
         const row={id,color,element_id,name:desc({id,color}),primary:i===0,sets:sets[ids[0]]||0}
         catalogue.set(element_id,row)
         if(!i)items.push(row)
       })
     }
   }
   const describe=id=>catalogue.get(id)??{element_id:id,name:'未收录的元素',primary:false}
   function validate(doc){
     assert(doc&&Array.isArray(doc.parts)&&doc.parts.length>=2&&doc.parts.length<=2500,'请先选一个完整的作品。')
     for(const p of doc.parts)assert(typeof p?.id==='string'&&own(LIB.cross,p.id),'此作品含未映射的形状。')
     B.check(doc.parts)
     const revision=B.revision(doc.parts)
     if(doc.revision)assert(doc.revision===revision,'作品版本不一致，请重新选择。')
     return revision
   }
   function scan(doc,owned={},price=null){
     const rev=validate(doc),rows=B.bom(doc.parts).map(r=>{
       const k=r.element_id,supply=price?.[k]
       const self=Math.min(r.qty,owned[k]||0),missing=r.qty-self
       const unit=price?supply?.cents??null:50
       const short=price?Math.max(0,missing-(supply?.available||0)):null
       return {...r,self,missing,unit,short,cost:unit===null&&missing?null:missing*unit,sets:sets[k]||0}
     }).sort((a,b)=>(b.short||0)-(a.short||0)||b.missing-a.missing||b.qty-a.qty)
     const missing=sum(rows,r=>r.missing),total=doc.parts.length
     return {rev,rows,total,missing,self:total-missing,missingKinds:rows.filter(r=>r.missing).length,
       percent:Math.floor((total-missing)*100/total),short:price?sum(rows,r=>r.short):null,
       material:rows.some(r=>r.cost===null)?null:sum(rows,r=>r.cost)}
   }
   function inventoryFrom(doc){
     validate(doc)
     return Object.fromEntries(B.bom(doc.parts).map(r=>[r.element_id,r.qty]))
   }
   function demo(a,b){
     const first=inventoryFrom(a),other=inventoryFrom(b)
     const owned={...first}
     for(const [id,n] of Object.entries(other))owned[id]=Math.max(owned[id]||0,n)
     const tile=element({id:'87079',color:71})
     const n=first[tile]||0
     delete owned[tile]
     for(const [id,amount] of [[B.ids('87079',15)[0],n],[B.ids('3068b',71)[0],2*n]])owned[id]=(owned[id]||0)+amount
     return counts(owned)
   }
   // Per-stud intervals must agree exactly, including family and the split
   // between layers. A same-colour split must also preserve visible colour.
   function profile(parts,colour){
     const grid=Array.from({length:256},()=>[])
     for(const p of B.check(parts).history){
       const t=B.types[p.id],mark=[p.y,p.y+t.plates,t.family,colour?p.color:null]
       B.cells(p,(x,z)=>grid[z*16+x].push(mark))
     }
     return JSON.stringify(grid)
   }
   function verify(before,after,colour){
     assert(profile(before,colour)===profile(after,colour),'替代方案的形状或连接面有变化。')
     assert(B.check(after).weak.length<=B.check(before).weak.length,'替代方案增加了支撑偏少的零件。')
   }
   // Show the exact seams in a shared top-view coordinate system. Sorting or
   // reordering a manual by itself must never appear as a geometry change.
   function layers(before,after){
     verify(before,after,false)
     const signature=p=>[p.x,p.z,p.y,p.r,p.id,p.color].join('/')
     const a=new Set(before.map(signature)),b=new Set(after.map(signature)),changes=new Map()
     const collect=(parts,reference,side)=>{
       for(const p of parts){
         if(reference.has(signature(p)))continue
         if(!changes.has(p.y))changes.set(p.y,{y:p.y,before:[],after:[],x:16,z:16,right:0,back:0})
         const d=changes.get(p.y),[w,h]=B.footprint(p)
         d[side].push(copy(p))
         d.x=Math.min(d.x,p.x);d.z=Math.min(d.z,p.z)
         d.right=Math.max(d.right,p.x+w);d.back=Math.max(d.back,p.z+h)
       }
     }
     collect(before,b,'before');collect(after,a,'after')
     return [...changes.values()].sort((u,v)=>u.y-v.y)
   }
   // Require every stud directly under the original footprint to belong to one
   // continuous support. A split can never replace a member bridging a seam.
   function supported(parts){
     const underneath=Array(256),ok=new Map()
     for(const p of B.check(parts).history){
       let same=true,base
       B.cells(p,(x,z)=>{
         const b=underneath[z*16+x]
         if(!b||b.top!==p.y||!b.studs||base&&base!==b)same=false
         base=b
       })
       if(same)ok.set(p,base.part)
       const t=B.types[p.id],top={part:p,top:p.y+t.plates,studs:t.family!=='Tile'}
       B.cells(p,(x,z)=>underneath[z*16+x]=top)
     }
     return ok
   }
   function divides(p){
     const type=B.types[p.id],[w,d]=B.footprint(p)
     const fit=(w,d,x,z)=>(fits.get(key(type.family,w,d))||[]).filter(r=>B.types[r.id].plates===type.plates&&B.ids(r.id,p.color).length)
       .map(({id,r})=>({id,color:p.color,x,y:p.y,z,r}))
     const out=[]
     const pairs=(a,b)=>{for(const u of a)for(const v of b)out.push([u,v])}
     for(let i=1;i<=Math.floor(w/2);i++)pairs(fit(i,d,p.x,p.z),fit(w-i,d,p.x+i,p.z))
     for(let i=1;i<=Math.floor(d/2);i++)pairs(fit(w,i,p.x,p.z),fit(w,d-i,p.x,p.z+i))
     return out
   }
   const copy=({id,color,x,y,z,r})=>({id,color,x,y,z,r})
   function splits(doc,before,target,owned,price){
     const t=B.types[target.id],limit=Math.min(target.missing,2500-doc.parts.length)
     if(!limit||t.w*t.l<2||target.id==='91405')return []
     const ok=supported(doc.parts),spare={...owned}
     for(const row of before.rows)spare[row.element_id]=Math.max(0,(spare[row.element_id]||0)-row.qty)
     const changes=new Map(),used=new Map()
     for(const [p,base] of ok){
       if(changes.has(base)||p.id!==target.id||p.color!==target.color)continue
       const choice=divides(p).find(([a,b])=>{
         const k=element(a),l=element(b)
         return k===l?spare[k]>=2:spare[k]>0&&spare[l]>0
       })
       if(!choice)continue
       for(const part of choice){
         const id=element(part)
         spare[id]--
         used.set(id,(used.get(id)||0)+1)
       }
       changes.set(p,choice)
       if(changes.size>=limit)break
     }
     if(!changes.size)return []
     const parts=doc.parts.flatMap(p=>changes.get(p)||[copy(p)])
     verify(doc.parts,parts,true)
     const candidate={name:doc.name+'·同色替件',parts}
     return [{kind:'split',doc:candidate,count:changes.size,used:[...used],scan:scan(candidate,owned,price)}]
   }
   function replacements(doc,targetCode,owned={},price=null){
     const before=scan(doc,owned,price),target=before.rows.find(r=>r.element_id===targetCode&&r.missing)
     assert(target,'请选择有缺口的元素号。')
     const list=splits(doc,before,target,owned,price)
     const options=[]
     for(const color of B.swatches){
       if(color===target.color)continue
       const k=B.ids(target.id,color)[0]
       if(!k)continue
       const old=before.rows.find(r=>r.element_id===k)
       const needed=(old?.qty||0)+target.qty
       const missing=Math.max(0,needed-(owned[k]||0))
       const remaining=before.missing-target.missing-(old?.missing||0)+missing
       const short=price?before.short-target.short-(old?.short||0)+Math.max(0,missing-(price[k]?.available||0)):0
       const cnt=sets[k]||0
       // Availability/price are meaningful only if the user supplied a table.
       const less=remaining<before.missing||price&&short<before.short
       const cheaper=price&&short<=before.short&&price[k]&&target.unit!=null&&missing*price[k].cents<target.cost+(old?.cost||0)
       if(!less&&!cheaper&&!(cnt>target.sets&&remaining<=before.missing&&(!price||short<=before.short)))continue
       const cost=price?(missing?(price[k]?.cents??Infinity)*missing:0)-(old?.cost||0):0
       options.push({color,k,remaining,short,cnt,cost})
     }
     options.sort((a,b)=>a.short-b.short||a.remaining-b.remaining||a.cost-b.cost||b.cnt-a.cnt||a.color-b.color)
     for(const o of options.slice(0,3)){
       const parts=doc.parts.map(p=>p.id===target.id&&p.color===target.color?{...copy(p),color:o.color}:copy(p))
       verify(doc.parts,parts,false)
       const candidate={name:doc.name+'·'+B.colors[o.color]+'版',parts}
       list.push({kind:'colour',doc:candidate,color:o.color,count:target.qty,used:[[o.k,target.qty]],scan:scan(candidate,owned,price)})
     }
     return list
   }
   return {items,describe,scan,validate,replacements,verify,layers,inventoryFrom,demo,counts,merge,table,csv}
 }
 if(typeof module==='object'&&module.exports)module.exports={create}
 else window.StockroomCore=create(window.B,window.LIB)
})()
