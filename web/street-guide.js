// A small brick-built helper, and a luminous collectible. No geometry here
// enters the printable set. Meshes are retained across trips.
function streetGuide(scene){
 const T=THREE,bot=new T.Group(),prize=new T.Group(),cube=StreetArt.beveled(1,1,1)
 const group=new T.Group()
 scene.add(group);group.add(bot,prize)
 const mats=new Map()
 function bit(root,x,y,z,w,h,d,code,light=false){
  const k=code+light
  if(!mats.has(k))mats.set(k,light?new T.MeshBasicMaterial({color:code}):new T.MeshPhongMaterial({color:code,shininess:42}))
  const m=new T.Mesh(cube,mats.get(k))
  m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m)
  return m
 }
 const body='#fff5cd',ink='#113443',gold='#ffa629',aqua='#70fff3'
 bit(bot,0,0,0,2.1,1.48,1.5,body)
 bit(bot,0,.77,0,2.18,.32,1.54,gold)
 bit(bot,0,.94,.49,2.47,.15,1.1,gold)
 bit(bot,0,1.1,-.14,1.82,.36,1.02,gold)
 bit(bot,0,.01,.75,1.84,1.04,.16,ink)
 bit(bot,0,-.84,0,1.35,.26,1.08,ink)
 bit(bot,0,-1.03,0,.91,.2,.71,aqua,true)
 const eyes=[]
 for(const s of [-1,1]){
  bit(bot,s*1.12,.1,0,.24,.68,.67,gold)
  bit(bot,s*1.52,.2,-.12,.72,.17,.6,'#fffbd2',true).rotation.z=s*.28
  eyes.push(bit(bot,s*.43,.095,.85,.22,.43,.06,aqua,true))
  bit(bot,s*.72,-.18,.85,.24,.12,.06,'#ff8862',true)
 }
 bit(bot,0,-.17,.85,.26,.082,.055,aqua,true)
 const halo=new T.Mesh(new T.TorusGeometry(1.55,.075,8,32),new T.MeshBasicMaterial({color:0xffeda3}))
 halo.rotation.x=Math.PI/2;prize.add(halo)
 const gift=new T.Group();prize.add(gift)
 bit(gift,0,0,0,2.04,1.12,1.06,'#ffaf17',true)
 for(const u of [-.5,.5])bit(gift,u,.67,0,.56,.26,.56,'#ffeda0',true)
 bit(gift,0,0,.546,.82,.82,.04,'#fffacc',true).rotation.z=.78
 for(let i=0;i<12;i++){
  const h=i*.524
  bit(gift,1.7*Math.sin(h),1.5*Math.cos(h),0,.12,i%2?.12:.28,.12,'#fffac2',true).rotation.z=-h
 }
 const chips=[]
 for(let i=0;i<54;i++){
  const m=bit(group,0,0,0,.3,.49,.32,['#f55c49','#fff598','#52ffd1','#ffd93f','#ff94c2'][i%5],true)
  m.visible=false;chips.push(m)
 }
 let birth=-10,center=0,reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function celebrate(x){birth=performance.now()/1000;center=x}
 function tick(t,p,angle,editing,bird){
  group.visible=!editing
  if(editing)return
  const s=reduced.matches?0:t
  bot.visible=!bird
  bot.position.set(p.x+3.86*Math.cos(angle)-.7*Math.sin(angle),4.5+Math.sin(s*2)*.3+p.y,p.z-3.86*Math.sin(angle)-.7*Math.cos(angle))
  bot.rotation.set(-.08,angle-.26+.12*Math.sin(s*1.2),.08*Math.sin(s*1.7))
  eyes.forEach(e=>e.scale.y=s%4>3.88?.085:.43)
  gift.position.y=2.57+.41*Math.sin(s*2)
  gift.rotation.y=s*1.56
  halo.scale.setScalar(1+.13*Math.sin(s*2.5))
  const age=(t-birth)/2.8
  chips.forEach((m,i)=>{
   m.visible=age>=0&&age<1&&!reduced.matches
   if(!m.visible)return
   m.position.set(center+Math.sin(i*12.7)*(2+age*12),.6+age*(35+i%9*4)-age*age*49,6+Math.cos(i*31.8)*9*age)
   m.rotation.set(i+t*3,age*17,i-age*12)
  })
 }
 return {bot,prize,tick,celebrate,place(x){prize.visible=Number.isFinite(x);prize.position.set(x||0,.53,15)}}
}
