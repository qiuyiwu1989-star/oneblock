'use strict'
const $=s=>document.getElementById(s)
if(location.hash){sessionStorage.setItem('desk',location.hash.slice(1));history.replaceState(null,'','/')}
const key=sessionStorage.getItem('desk')||''
const labels={ready:'待认领',doing:'进行中',done:'已完成',open:'发起',claim:'认领',reply:'回复',handoff:'交还',reopen:'重开'}
let tickets=[],historyRows=[],current=null,filter='active',busy=false,loaded=false
const name=()=>$('by').value.trim()
const mine=t=>t.owner&&t.owner.split('/').pop()===name()
function el(type,text,cls=''){
 const n=document.createElement(type);n.textContent=text;n.className=cls;return n
}
function warning(s){$('notice').textContent=s}
async function request(action, ticket=current, text=''){
 const r=await fetch('/queue',{method:'POST',headers:{'Content-Type':'application/json','X-Desk':key},body:JSON.stringify({action,ticket,text,by:name()})})
 const d=await r.json()
 if(!r.ok)throw Error(d.error||(r.status===403?'请通过交接台启动器重新打开页面。':'队列不可用，请检查连接后刷新。'))
 $('mode').textContent=d.remote?'服务器队列':'本机队列'
 return d.rows
}
function visible(){return tickets.filter(t=>filter==='done'?t.state==='done':filter==='mine'?mine(t):t.state!=='done')}
function list(){
 for(const b of $('filters').children)b.classList.toggle('chosen',b.dataset.filter===filter)
 const box=$('tickets')
 box.replaceChildren()
 for(const t of visible()){
   const b=el('button','',t.id===current?'ticket chosen':'ticket')
   b.append(el('small','#'+t.id+'　'+labels[t.state]),el('div',t.title),el('em',t.owner|| (t.state==='done'?'已归档':'等待下一位搭档')))
   b.onclick=()=>select(t.id)
   box.append(b)
 }
 if(!box.children.length)box.append(el('p',loaded?'当前没有符合条件的任务。':'正在连接…','empty'))
}
function draw(){
 list()
 const task=tickets.find(t=>t.id===current)
 $('title').textContent=task?task.title:'留给下一位搭档'
 $('meta').textContent=task?'#'+task.id+'　'+labels[task.state]:'发起任务'
 $('desc').textContent=task?(task.owner?'认领者　'+task.owner:'可以补充回复，保留验证过程。'):'写清要验证的事、证据和完成标准。让没读过前面聊天的人也能接手。'
 $('text').placeholder=task?'写下进展、证据路径或下一步…':'第一行写标题，接着写目标与完成标准…'
 const box=$('messages')
 box.replaceChildren()
 for(const m of historyRows){
   const item=el('div','','msg'),h=el('div','')
   h.append(el('b',m.actor),el('small',labels[m.action]),el('time',new Date(m.at).toLocaleString('zh-CN')))
   item.append(h)
   if(m.body)item.append(el('p',m.body))
   box.append(item)
 }
 box.scrollTop=box.scrollHeight
 actions()
}
function actions(){
 const task=tickets.find(t=>t.id===current),box=$('actions')
 box.replaceChildren()
 function add(id,text,primary=false){
   const b=el('button',text,primary?'primary':'')
   b.dataset.action=id;b.onclick=()=>submit(id);box.append(b)
 }
 if(!loaded)return
 if(!task){add('open','发起任务',true);return}
 if(task.state==='ready')add('claim','认领')
 if(task.state==='doing'&&mine(task)){add('handoff','交还任务');add('done','完成')}
 if(task.state==='done')add('reopen','重新打开')
 add('reply','回复',true)
}
async function load(id){
 const rows=await request('list')
 const selected=id===undefined?rows.find(t=>t.state!=='done')?.id||null:id
 const thread=selected?await request('show',selected):[]
 current=selected;tickets=rows;historyRows=thread;loaded=true;draw()
}
async function guard(job){
 if(busy)return
 busy=true;warning('')
 const lock=value=>document.querySelectorAll('button,input,textarea').forEach(n=>n.disabled=value)
 lock(true)
 try{await job()}catch(err){warning(err.message)}finally{busy=false;lock(false)}
}
function select(id,category=filter){
 if(id!==current&&$('text').value.trim()&&!confirm('切换任务会清除未发送的文字。继续吗？'))return
 guard(async()=>{
  const changed=id!==current,previous=filter
  filter=category
  try{await load(id)}catch(err){filter=previous;throw err}
  if(changed)$('text').value=''
 })
}
function submit(action){
 if(!name()){warning('请填写协作名。');$('by').focus();return}
 const msg=$('text').value.trim()
 if(!msg&&action!=='claim'){warning('请先填写交接内容。');return}
 guard(async()=>{
   const [row]=await request(action,current,action==='claim'?'':msg)
   if(action!=='claim')$('text').value=''
   if(action==='done')filter='done'
   else if(['reopen','open','handoff'].includes(action))filter='active'
   try{await load(row.ticket)}catch(e){warning('消息已写入，请刷新读取。');return}
   warning('已记录 · #'+row.ticket+'　'+labels[action])
 })
}
$('new').onclick=()=>select(null,'active')
$('refresh').onclick=()=>guard(()=>load(loaded?current:undefined))
$('by').value=sessionStorage.getItem('agent')||''
$('by').oninput=()=>{sessionStorage.setItem('agent',name());list();actions()}
for(const b of $('filters').children)b.onclick=()=>select(null,b.dataset.filter)
guard(()=>load())
