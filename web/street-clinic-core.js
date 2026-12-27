// Connectivity and geometry only. No assumed forces, material properties or safety grades.
;(function(){
'use strict'
const fail=message=>{throw Error(message)}
const cell=(x,z)=>String.fromCharCode(65+x)+(z+1)
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
const round=n=>Math.round(n*100)/100
const rules={
  supported:'仅计正下方等高且带凸点的格子。侧面贴合、光面和留空位置不计。',
  cantilever:'以支撑格四角的凸包比较本件底面几何中心，外偏至少半格或落在边界且单侧伸出至少两格时提示。',
  seam:'同一位置连续对缝至少 9 板高、两侧各至少 3 道构件。排除附近一格内已有跨接或顶端跨接的情况。',
  narrow:'与底板只有一条连接边，单扣至少带 3 件及 6 格板体积，双扣至少带 6 件及 18 格板体积。连续细颈只提示靠近底板的一段。',
  limit:'仅供数字筛查。未模拟夹紧力、重量、材料、弯曲、摩擦、斜向取出或真实拆卸顺序，需要实物试拼。'
}
function hull(points){
  const sorted=[...new Map(points.map(p=>[p.join('/'),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  function chain(points){
    const stack=[]
    for(const p of points){
      while(stack.length>1&&side(stack.at(-2),stack.at(-1),p)<=0)stack.pop()
      stack.push(p)
    }
    return stack.slice(0,-1)
  }
  return chain(sorted).concat(chain(sorted.reverse()))
}
// Distance is positive outside the support envelope; the centre is the
// rectangle centre, deliberately not an estimate of the model's centre of mass.
function support(p,pins,w,d){
  if(!pins.length)return {margin:null,tip:0}
  const c=[p.x+w/2,p.z+d/2],pts=[]
  let x0=16,x1=0,z0=16,z1=0
  for(const k of pins){
    const x=k%16,z=k>>4
    pts.push([x,z],[x+1,z],[x,z+1],[x+1,z+1])
    x0=Math.min(x0,x);x1=Math.max(x1,x+1);z0=Math.min(z0,z);z1=Math.max(z1,z+1)
  }
  const rim=hull(pts)
  let delta=Infinity,out=false
  for(let i=0;i<rim.length;i++){
    const a=rim[i],b=rim[(i+1)%rim.length],dx=b[0]-a[0],dz=b[1]-a[1]
    const t=Math.max(0,Math.min(1,((c[0]-a[0])*dx+(c[1]-a[1])*dz)/(dx*dx+dz*dz)))
    if(side(a,b,c)<0)out=true
    delta=Math.min(delta,dist(c,[a[0]+dx*t,a[1]+dz*t]))
  }
  return {margin:round(out?delta:-delta)||0,tip:Math.max(x0-p.x,p.x+w-x1,z0-p.z,p.z+d-z1)}
}
// One iterative low-link traversal of the UNDIRECTED contact graph. The graph
// after removing u may still reach its upper neighbours by crossing a lintel.
function cuts(graph,base,rows){
  const n=graph.length,idx=Array(n).fill(-1),low=[],end=[],up=[],order=[],vol=[]
  const ranges=Array.from({length:n},()=>[]),bridges=[]
  const stack=[]
  function push(u,parent){
    idx[u]=low[u]=order.length
    up[u]=parent;vol[u]=rows[u].area*rows[u].h
    order.push(u);stack.push({u,next:0})
  }
  push(base,-1)
  while(stack.length){
    const frame=stack.at(-1),u=frame.u
    if(frame.next<graph[u].length){
      const v=graph[u][frame.next++]
      if(idx[v]<0)push(v,u)
      else if(v!==up[u])low[u]=Math.min(low[u],idx[v])
      continue
    }
    end[u]=order.length
    stack.pop()
    const v=up[u]
    if(v<0)continue
    low[v]=Math.min(low[v],low[u]);vol[v]+=vol[u]
    if(v!==base&&low[u]>=idx[v])ranges[v].push([idx[u],end[u]])
    if(low[u]>idx[v])bridges.push({from:v,to:u,start:idx[u],end:end[u],count:end[u]-idx[u],volume:vol[u]})
  }
  if(order.length!==n)fail('存在未连接到底板的零件。')
  for(const r of rows){
    const groups=ranges[r.index]
    r.detached=r.index===base?null:groups.reduce((n,[a,b])=>n+b-a,0)
    r.groups=r.index===base?null:groups.length
  }
  return {order,ranges,bridges:bridges.sort((a,b)=>a.start-b.start)}
}
function network(B,parts,history,max){
  const ids=new Map(parts.map((p,i)=>[p,i])),base=ids.get(history[0])
  const rows=parts.map((p,index)=>{
    const [w,d]=B.footprint(p),t=B.types[p.id]
    const label=cell(p.x,p.z)+(w*d===1?'':'–'+cell(p.x+w-1,p.z+d-1))
    return {index,id:p.id,color:p.color,x:p.x,y:p.y,z:p.z,r:p.r,w,d,h:t.plates,area:w*d,
      kind:t.family,element:B.ids(p.id,p.color)[0],address:label,step:0,
      parents:[],children:[],pins:[],covered:0}
  })
  const steps=B.steps(parts)
  steps.forEach((s,i)=>s.items.forEach(p=>{rows[ids.get(p)].step=i+1}))
  const graph=parts.map(()=>[]),edges=[],tops=Array(256)
  const grid=new Int16Array(max*256).fill(-1)
  for(const p of history){
    const u=ids.get(p),r=rows[u],under=new Map()
    B.cells(p,(x,z)=>{
      const k=x+z*16,t=tops[k]
      if(t){
        const v=rows[t.i]
        v.covered++
        if(t.y===p.y&&v.kind!=='Tile'){
          if(!under.has(t.i))under.set(t.i,[])
          under.get(t.i).push(k)
          r.pins.push(k)
        }
      }
      tops[k]={i:u,y:p.y+r.h}
      for(let y=p.y;y<p.y+r.h;y++)grid[y*256+k]=u
    })
    for(const [v,cells] of under){
      edges.push({below:v,above:u,cells})
      rows[v].children.push(u);r.parents.push(v)
      graph[u].push(v);graph[v].push(u)
    }
    Object.assign(r,support(p,r.pins,r.w,r.d))
  }
  return {base,rows,graph,edges,grid,max,stepCount:steps.length,...cuts(graph,base,rows)}
}
// Trace vertical joints at every interior grid boundary in both directions.
// A gap, a tile or a part running across the plane always ends the trace.
// Suppress a joint when an actual tie nearby crosses the same plane.
function seams(net){
  const {rows,grid,max}=net,out=[]
  for(const axis of ['x','z'])for(let plane=1;plane<16;plane++){
    const stride=axis==='x'?1:16
    const offset=(s,y)=>y*256+(axis==='x'?16*s+plane:s+16*plane)
    function tied(s,y){
      if(s<0||s>=16||y<1||y>=max)return false
      const k=offset(s,y),i=grid[k]
      return i>=0&&i===grid[k-stride]&&rows[i].kind!=='Tile'
    }
    const join=new Map()
    for(let s=0;s<16;s++){
      let start=1,left=new Set(),right=new Set()
      for(let y=1;y<=max;y++){
        const at=offset(s,y),l=grid[at-stride],r=grid[at]
        const solid=y<max&&l>=0&&r>=0&&l!==r&&rows[l].kind!=='Tile'&&rows[r].kind!=='Tile'
        if(solid){left.add(l);right.add(r);continue}
        if(y-start>=9&&left.size>=3&&right.size>=3){
          let tie=tied(s,y)
          for(let v=start;v<=y&&!tie;v++)tie=tied(s-1,v)||tied(s+1,v)
          if(!tie){
            const key=start+'/'+y,last=join.get(key)
            if(last&&last.to===s){
              last.to++;for(const i of [...left,...right])last.members.add(i)
            }else{
              const hit={axis,plane,from:s,to:s+1,bottom:start,top:y,members:new Set([...left,...right])}
              out.push(hit);join.set(key,hit)
            }
          }
        }
        start=y+1
        if(left.size){left=new Set();right=new Set()}
      }
    }
  }
  return out.map(({members,...seam})=>({seam,targets:[...members].sort((a,b)=>rows[a].y-rows[b].y||a-b)}))
}
// Add pieces high to low and keep connected-component counts above EACH
// candidate horizontal separation, without a common floor joining its piers.
function planes(net){
  const {rows,max}=net,n=rows.length
  const sets=Array.from({length:n},(_,i)=>i),groups=Array.from({length:max},()=>[])
  const crossing=new Int16Array(max)
  for(const r of rows){
    groups[r.y].push(r)
    for(let y=r.y+1;y<r.y+r.h;y++)crossing[y]++
  }
  const root=i=>{while(sets[i]!==i){sets[i]=sets[sets[i]];i=sets[i]}return i}
  let count=0,connected=0
  const result=[]
  for(let y=max-1;y>0;y--){
    const batch=groups[y]
    if(!batch.length)continue
    let contacts=0,x0=16,x1=-1,z0=16,z1=-1
    for(const r of batch){
      count++;connected++
      for(const i of r.children){
        const a=root(r.index),b=root(i)
        if(a!==b){sets[a]=b;connected--}
      }
      for(const k of r.pins){
        const x=k%16,z=k>>4
        contacts++;x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)
      }
    }
    result.push({y,count,groups:connected,crossing:crossing[y],contacts,spanX:x1-x0+1,spanZ:z1-z0+1})
  }
  return result.reverse()
}
function diagnose(net){
  const {base,rows,bridges}=net
  const findings=[]
  const add=(type,priority,title,why,fix,targets,extra={})=>findings.push({type,priority,title,why,fix,targets,...extra})
  let end=0
  for(const edge of bridges){
    const r=rows[edge.to],n=r.pins.length
    if(edge.start<end||!(n===1&&edge.count>=3&&edge.volume>=6||n===2&&edge.count>=6&&edge.volume>=18))continue
    end=edge.end
    add('neck',n===1&&(edge.count>=5||edge.volume>=18)?1:2,n+' 个凸点牵着 '+edge.count+' 件',
      '这一组与底板的所有扣合路径都经过这里。若此处脱扣，整组将与底板断开。',
      '让另一侧再落到一个支点上，或用横板把上部接到邻墙。试拼时托住整组底部。',
      [edge.to,edge.from],{count:edge.count,contact:n})
  }
  for(const r of rows){
    if(r.index===base)continue
    const n=r.pins.length,weak=n*2<r.area||n===1&&r.area>1
    const offset=r.margin>=.5||r.margin===0&&r.tip>=2
    if(!weak&&!offset)continue
    const info='底面 '+r.area+' 格中有 '+n+' 格能扣合。'
    if(offset){
      add('reach',r.margin>=1||n===1?1:2,r.tip?'单侧伸出 '+r.tip+' 格':'中心超出支撑范围',
        info+(r.margin>0?'本件几何中心在支撑范围外 '+r.margin+' 格。':'本件几何中心正好落在支撑边界。'),
        '在伸出端下方加一根支柱，或让承托板向外延伸。试拼时避免按压末端。',[r.index])
    }else if(n===1){
      add('pin',r.detached||r.children.length?2:3,'多格件只有一个扣点',
        info+(r.children.length?'上方还有零件相连，留意是否偏转。':'小装饰可能有意这样安装。'),
        '确认是否需要固定朝向。若要固定，留出第二个带凸点的接合位置。',[r.index])
    }else{
      add('span',3,'支撑少于一半',info+'中心靠近支撑区。两端有支点时可能是设计好的桥跨。',
        '先托住两端再拼上层。如果中部容易挠动，再补中间支点。',[r.index])
    }
  }
  for(const {seam:s,targets} of seams(net)){
    const at=s.axis==='x'?String.fromCharCode(64+s.plane)+' 与 '+String.fromCharCode(65+s.plane)+' 列':s.plane+' 与 '+(s.plane+1)+' 行'
    add('seam',2,'连续 '+(s.top-s.bottom)+' 板高的通缝',
      at+'之间，两侧至少各有三道构件对缝。缝旁一格内和缝顶没有找到跨接件。',
      '隔一层让长砖跨过竖缝，或加一块跨缝顶板。若原本就要分开拆取，可保留此缝。',targets,{seam:s})
  }
  // A striped awning can contain many adjacent, mechanically identical
  // overhangs. Keep the per-piece evidence but give it a single inspection card.
  const merged=[],runs=new Map()
  for(const f of findings){
    if(!['reach','span','pin'].includes(f.type)){merged.push(f);continue}
    const i=f.targets[0],r=rows[i]
    const sig=[f.type,f.priority,r.y,r.id,r.r,r.pins.map(k=>k-r.x-16*r.z).join('.')].join('/')
    const options=runs.get(sig)||[]
    const touches=j=>{
      const q=rows[j]
      return q.z===r.z&&Math.abs(q.x-r.x)===r.w||q.x===r.x&&Math.abs(q.z-r.z)===r.d
    }
    const match=options.find(v=>v.targets.some(touches))
    if(match)match.targets.push(i)
    else{merged.push(f);options.push(f);runs.set(sig,options)}
  }
  for(const f of merged)if(f.targets.length>1&&!['neck','seam'].includes(f.type)){
    f.title+=' · '+f.targets.length+' 件'
    f.why='这排相邻件的底面接合相同。每件'+f.why
  }
  merged.sort((a,b)=>a.priority-b.priority||rows[a.targets[0]].step-rows[b.targets[0]].step||a.targets[0]-b.targets[0])
  return merged
}
function create(B){
  function analyze(work){
    if(!Array.isArray(work?.parts)||work.parts.length<2||work.parts.length>2500)fail('请选择底板上已有积木的作品。')
    const parts=work.parts.map(({id,color,x,y,z,r})=>({id,color,x,y,z,r}))
    const {history,max}=B.check(parts),revision=B.revision(parts)
    if(work.revision&&revision!==work.revision)fail('作品版本已变化，请重新选择。')
    const net=network(B,parts,history,max)
    const {base,rows,edges,graph,order,ranges,stepCount}=net
    const findings=diagnose(net),interfaces=planes(net)
    const index=i=>{if(!Number.isInteger(i)||!rows[i])fail('件序超出本作品范围。')}
    function removal(i){
      index(i)
      if(i===base)fail('起始板是本次分析的固定参照。')
      return ranges[i].map(([a,b])=>order.slice(a,b))
    }
    function lift(y){
      const cut=interfaces.find(c=>c.y===y)
      if(!cut)fail('请选择已有构件起始的板层。')
      const through=rows.filter(r=>r.y<y&&r.y+r.h>y).map(r=>r.index)
      if(through.length)return {cut,through,groups:[],pins:[]}
      const seen=new Set(),groups=[],pins=[]
      for(const r of rows){
        if(r.y<y)continue
        if(r.y===y)pins.push(...r.pins)
        if(seen.has(r.index))continue
        const members=[r.index]
        seen.add(r.index)
        for(const u of members)for(const v of graph[u])if(rows[v].y>=y&&!seen.has(v)){
          members.push(v);seen.add(v)
        }
        groups.push(members)
      }
      groups.sort((a,b)=>b.length-a.length||a[0]-b[0])
      if(groups.length!==cut.groups||pins.length!==cut.contacts)fail('分层连通计数不一致。')
      return {cut,through,groups,pins}
    }
    const doc={name:Array.from(String(work.name||'我的作品')).slice(0,24).join(''),revision,parts}
    const summary={pieces:parts.length,steps:stepCount,height:max,contacts:edges.reduce((n,e)=>n+e.cells.length,0),
      crossed:rows.filter(r=>r.parents.length>=2).length,weak:rows.filter(r=>r.y&&r.pins.length*2<r.area).length,
      priority:findings.filter(f=>f.priority===1).length,review:findings.filter(f=>f.priority===2).length,notes:findings.filter(f=>f.priority===3).length,
      removableCandidates:rows.filter(r=>r.detached>0).length,interfaces:interfaces.filter(c=>!c.crossing).length}
    const report={format:'brick-clinic/v1',name:doc.name,revision,rules,summary,base,rows,edges,findings,interfaces,
      conventions:'件序 index、连接端点、targets 和坐标均从 0 起，界面编号为 index + 1。凸点 k 对应 X=k%16，Z=floor(k/16)。Y 以板高计。step 从 1 起。margin 在中心超出支撑时为正。detached 不含抽走件本身。crossing 非零的分层不可抬取。'}
    return {doc,report,removal,lift}
  }
  // Same two structures with and without bridging. Deliberately separate from any street.
  function example(tied=false){
    const parts=[]
    const add=(id,color,x,z,y)=>parts.push({id,color,x,z,y,r:0})
    add('91405',378,0,0,0)
    for(let layer=0;layer<4;layer++){
      const y=1+layer*3
      if(tied&&layer%2){
        add('3003',19,4,4,y);add('3001',19,6,4,y);add('3003',19,10,4,y)
      }else{add('3001',19,4,4,y);add('3001',19,8,4,y)}
    }
    add('3005',1,5,10,1)
    if(tied)add('3005',1,8,10,1)
    add('3710',14,5,10,4)
    add('3005',4,8,10,5);add('3005',4,8,10,8)
    return {name:tied?'试验墙 · 错缝与双支点':'试验墙 · 通缝与悬臂',parts}
  }
  return {analyze,example,rules}
}
if(typeof module==='object'&&module.exports)module.exports={create}
else window.StreetClinicCore=create(window.B)
})()
