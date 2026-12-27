'use strict'
const assert=require('node:assert/strict')
const os=require('node:os')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {spawnSync}=require('node:child_process')
const {C,P,root,sampleFolder,layout,launch,inspect,pdf,checkSamples}=require('./postride-paper.cjs')
const orders=['ABC','ACB','BAC','BCA','CAB','CBA','ABCS','ACBS','BACS','BCAS','CABS','CBAS']
const directions=[[0,-1],[1,0],[0,1],[-1,0]]
const spot=i=>'ABCDEF'[i%6]+(Math.floor(i/6)+1)
// Independent oracle. Search (column, row, number of deliveries), one
// complete slide per edge. Do not call C.stops / C.verify / C.routes here.
function slide(map,i,d){
 const [dx,dy]=directions[d]
 let x=i%6,y=Math.floor(i/6)
 const cells=[]
 while(0<=x+dx&&x+dx<6&&0<=y+dy&&y+dy<6&&map[x+dx+6*(y+dy)]!=='X'){
   x+=dx;y+=dy;cells.push(x+6*y)
 }
 return {pos:x+y*6,cells}
}
function shortest(map,order){
 const home=map.indexOf('S')
 const queue=[[home,0,0]],seen=new Set([home])
 for(let j=0;j<queue.length;j++){
   const [cell,n,cost]=queue[j]
   for(let d=0;d<4;d++){
     const {pos}=slide(map,cell,d)
     if(pos===cell)continue
     const moved=n+(map[pos]===order[n]?1:0)
     if(moved===order.length)return cost+1
     const state=pos+36*moved
     if(!seen.has(state)){queue.push([pos,moved,cost+1]);seen.add(state)}
   }
 }
 return Infinity
}
function replay(map,card){
 const {n,moves,order,trace,steps}=card
 assert.equal(order,orders[n])
 assert.equal(steps,shortest(map,order))
 assert.equal(trace.length,steps)
 assert.equal(moves.length,steps)
 assert.equal(card.arrows,Array.from(trace,d=>'↑→↓←'[+d]).join(''))
 let p=map.indexOf('S'),done=0,crossed=0
 const expected=[spot(p)]
 for(const [i,m] of moves.entries()){
   const {pos,cells}=slide(map,p,+trace[i])
   assert.notEqual(pos,p)
   const wanted=order[done]
   const delivered=map[pos]===wanted?wanted:''
   if(cells.slice(0,-1).some(a=>map[a]===wanted))crossed++
   assert.deepEqual(m,{cell:spot(pos),d:+trace[i],end:pos,landing:map[pos],expected:wanted,deliver:delivered})
   expected.push(m.cell)
   if(delivered)done++
   p=pos
 }
 assert.equal(done,order.length)
 assert.equal(map[p],order.at(-1))
 assert.deepEqual(card.way,expected)
 return crossed
}
function pieces(plan,w){
 const tones={14:'S',4:'A',1:'B',27:'C',15:'.',19:'.'}
 const cells=Array(36).fill('?')
 for(let i=0;i<36;i++){
   const v=w.parts.filter(p=>p.x===2+i%6*2&&p.z===3+2*Math.floor(i/6)&&p.y===1)
   assert.equal(v.length,1)
   const q=v[0]
   assert(['3003','3068b'].includes(q.id))
   cells[i]=q.id==='3003'?'X':tones[q.color]
   if(cells[i]==='X')assert.ok(w.parts.some(p=>p.x===q.x&&p.z===q.z&&p.y===4&&p.id==='3022'))
 }
 assert.equal(plan.map,cells.join(''))
 assert.equal(w.pawn.length,5)
 assert.equal(w.parts.length,w.pawn.length+w.field.length)
 assert.deepEqual(w.pawn.map(p=>p.id),['3022','3022','3023b','3023b','3068b'])
 assert.equal(B.check(w.field).weak.length,0)
}
function mechanics(){
 const sample=layout(),{k}=sample
 assert.equal(k.revision,'e2456763')
 assert.equal(k.pieces,114);assert.equal(k.field,109);assert.equal(k.steps,24)
 assert.equal(k.cards[0].code,'P00-18ETIKO-X9BZ')
 assert.equal(k.cards[0].arrows,'↑→←↓→')
 assert.deepEqual(k.cards[0].way,['D6','D2','F2','D2','D6','F6'])
 assert.equal(k.cards[0].trace,k.cards[2].trace)
 assert.equal(k.cards[0].moves[0].deliver,'A')
 assert.equal(k.cards[2].moves[0].deliver,'')
 assert.equal(k.cards[2].moves[2].deliver,'A')
 assert.equal(k.cards.reduce((s,c)=>s+c.steps,0),134)
 assert.deepEqual(k.where,{S:'D6',A:'D2',B:'F2',C:'F6'})
 const plans=[k.plan,C.decode('P00-02D6QDK-K2AU').plan]
 for(let seed=0;seed<6;seed++)for(let theme=0;theme<6;theme++)for(let skill=0;skill<3;skill++){
   plans.push(C.generate(3341+seed*570+theme*31+skill,theme,skill))
 }
 let crossed=0,wallCount=0,biggest=0
 for(const p of plans){
   const w=C.build(p),before=JSON.stringify([p,w])
   pieces(p,w)
   const s=P.kit(p,w)
   assert.equal(JSON.stringify([p,w]),before)
   assert.equal(s.cards.length,12)
   assert.deepEqual(s.answers.flatMap(page=>page.page.map(t=>t.n)),orders.map((_,i)=>i))
   for(const row of s.answers){
     assert(row.spare>=0&&row.page.length)
     for(const a of row.page){
       assert.equal(a.order.endsWith('S'),!!row.heading)
       assert.deepEqual(C.decode(a.code),{plan:p,card:a.n})
       assert.equal(a.arrows,C.text(a.trace))
       crossed+=replay(p.map,a)
       biggest=Math.max(biggest,a.steps)
     }
   }
   wallCount+=p.map.split('X').length-1
 }
 assert(crossed>0);assert(biggest>=27)
 console.log(plans.length+' 块棋盘 · '+plans.length*12+' 张卡 · 独立逐停与最优步数复算通过。经过目标但未投递 '+crossed+' 次，实物墙格 '+wallCount+' 个，最长 '+biggest+' 步。')
}
function refusalAndPrivacy(dir){
 const sample=layout(),p=sample.k.plan,w=C.build(p)
 for(const mutate of [
   v=>v.parts.reverse(),v=>v.parts[2].color=999,v=>v.parts[3]=null,v=>delete v.parts[1],
   v=>v.plan.theme=5,v=>v.revision='00000000',v=>v.parts.shift(),v=>v.pawn.pop(),v=>v.field.reverse()
 ]){
   const t=JSON.parse(JSON.stringify(w))
   mutate(t)
   assert.throws(()=>P.html(p,t),/图纸和棋盘不一致/)
 }
 assert.throws(()=>P.kit({theme:0,map:'SABC'+'X'.repeat(32)}),/修通/)
 assert.throws(()=>P.html(null),/配色/)
 assert.throws(()=>P.kit({theme:0,map:'<script>'}),/地图/)
 const extra={name:'</title><script>neverExpose()</script>',room:'private-room-id',alias:'neverAppear'}
 assert.ok(P.html({...p,...extra},{...w,...extra})===sample.html)
 assert(!/neverExpose|neverAppear|private-room-id|https?:\/\/|localStorage|fetch\(|XMLHttpRequest/.test(sample.html))
 assert.equal((sample.html.match(/<script>/g)||[]).length,1)
 const run=(args,status=0)=>{
   const v=spawnSync(process.execPath,[path.join(__dirname,'postride-paper.cjs'),...args],{encoding:'utf8'})
   assert.equal(v.status,status,v.stderr)
 }
 const out=path.join(dir,'demo')
 run(['--out',out,'--code','bad','--html-only'],1)
 assert(!fs.existsSync(out))
 run(['--out',out,'--code',sample.k.cards[10].code,'--html-only'])
 assert.deepEqual(fs.readdirSync(out).sort(),Object.keys(sample.files).sort())
 for(const [name,s] of Object.entries(sample.files))assert.ok(fs.readFileSync(path.join(out,name),'utf8')===s)
 run(['--out',out,'--html-only'],1)
 console.log('修改图纸、缺件、不可解邮路与无效口令均拒绝。网页不携带额外字段。默认禁止覆盖现有目录。')
}
async function mobile(page){
 await page.emulateMedia({media:'screen'})
 for(const width of [320,360,390,768,1280]){
   await page.setViewportSize({width,height:760})
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   const result=await page.evaluate(()=>{
     return [document.documentElement.scrollWidth,document.querySelector('.bar').getBoundingClientRect().height,document.querySelector('main').getBoundingClientRect().width]
   })
   assert(result[0]<=width&&result[1]<86&&result[2]<=width,JSON.stringify({width,result}))
 }
}
async function printChecks(browser){
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route(/^https?:/,r=>{errors.push('意外请求');return r.abort()})
 const sample=layout()
 await page.goto(pathToFileURL(path.join(sampleFolder,'潮汐邮局·棋盘任务卡与答案.html')).href)
 await mobile(page)
 await inspect(page,sample.k)
 let count=0
 for(const [mode,n] of Object.entries({all:6,play:4,board:1,cards:2,score:1,key:2})){
   await pdf(page,mode,n);count+=n
 }
 for(let i=0;i<6;i++){
   const q=layout({...C.decode('P00-02D6QDK-K2AU').plan,theme:i})
   await page.setContent(q.html)
   const n=await inspect(page,q.k)
   assert.equal(n,8)
   await pdf(page,'all',n);count+=n
 }
 assert.deepEqual(errors,[])
 await page.close()
 const noScript=await browser.newPage({javaScriptEnabled:false})
 await noScript.setContent(sample.html)
 await inspect(noScript,sample.k)
 await noScript.close()
 console.log('六种打印范围、六种配色长路线、关闭脚本、320 至 1280px 布局验证通过。核对 '+count+' 页 A4。')
}
async function integration(browser,dir){
 const context=await browser.newContext({viewport:{width:390,height:840},acceptDownloads:true})
 context.setDefaultTimeout(18000)
 const errors=[]
 await context.route(/^https?:/,r=>{errors.push('意外联网');return r.abort()})
 context.on('page',p=>p.on('pageerror',err=>errors.push(err.message)))
 const page=await context.newPage()
 const sample=layout()
 const btn=name=>page.locator((name.startsWith('prTab:')?'.prRoot nav ':'')+'[data-do="'+name+'"]').click()
 const go=async play=>page.goto(pathToFileURL(path.join(root,'street.html')).href+'?play='+play+'&omit=neverExpose')
 await go('shelf')
 await page.setInputFiles('#shelfFile',path.join(sampleFolder,'潮汐邮局·拼搭图纸.json'))
 await btn('shelfView:'+sample.k.revision)
 await btn('shelfRide')
 await page.locator('.prPad').waitFor()
 for(const d of sample.k.cards[0].trace)await btn('prMove:'+d)
 assert.equal(await page.locator('.prTrace').textContent(),sample.k.cards[0].arrows)
 assert.match(await page.locator('.prPanel').textContent(),/最短邮路/)
 await btn('prTab:3')
 async function preview(){
   const [v]=await Promise.all([context.waitForEvent('page'),btn('prPaper')])
   await v.waitForSelector('[data-task]')
   assert.match(v.url(),/^blob:/)
   assert.deepEqual(await v.evaluate(()=>[document.referrer,!!window.opener]),['',false])
   assert(!/neverExpose/.test(await v.content()))
   return v
 }
 const v=await preview()
 await inspect(v,sample.k)
 await v.emulateMedia({media:'screen'})
 await v.selectOption('#scope','play')
 const [file]=await Promise.all([v.waitForEvent('download'),v.click('#save')])
 const filePath=path.join(dir,'送给朋友.html')
 await file.saveAs(filePath)
 const contents=fs.readFileSync(filePath,'utf8')
 assert(!/data-directions=|data-answer=|验信员手册|neverExpose/.test(contents))
 const reader=await context.newPage()
 await reader.goto(pathToFileURL(filePath).href)
 assert.equal(await reader.locator('main').count(),4)
 assert.equal(await reader.locator('[data-task]').count(),12)
 assert.equal(await reader.locator('[data-answer]').count(),0)
 assert.equal(await reader.locator('#scope,#save').count(),0)
 await reader.evaluate(()=>{window.print=()=>window.pressed=true})
 await reader.click('#print')
 assert(await reader.evaluate(()=>window.pressed))
 await reader.close()
 await v.close()
 await page.setViewportSize({width:1280,height:920})
 await go('postride')
 await btn('prTab:1')
 await btn('prColor:5')
 await btn('prApply')
 await btn('prTab:3')
 const changed=layout({...sample.k.plan,theme:5})
 const edited=await preview()
 await inspect(edited,changed.k)
 await edited.close()
 await page.evaluate(()=>{window.open=()=>null})
 const [download]=await Promise.all([page.waitForEvent('download'),btn('prPaper')])
 const fallback=path.join(dir,'备用网页.html')
 await download.saveAs(fallback)
 assert.ok(fs.readFileSync(fallback,'utf8')===changed.html)
 assert.match(await page.locator('#prInfo').textContent(),/拦截/)
 assert.deepEqual(errors,[])
 await context.close()
 console.log('手机作品架导入 → 玩通首张卡 → 保存无答案页 → 离线重新打开。桌面换色、独立预览与拦截回退均通过。')
}
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'postride-paper-'))
 try{
   checkSamples();mechanics();refusalAndPrivacy(dir)
   if(process.argv.includes('--browser')){
     const browser=await launch()
     try{await printChecks(browser);await integration(browser,dir)}
     finally{await browser.close()}
   }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
