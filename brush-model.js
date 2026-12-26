// Fixed flat brush, in analysis pixels. The view projects the depth axis
// toward the handle, so rolling the ferrule shows its narrow side.
const flatBrush={halfWidth:9,halfDepth:1.05,elevation:.62,units:50/9}
const radians=Math.PI/180
const shortest=a=>Math.atan2(Math.sin(a),Math.cos(a))
function grip(s){
 const {halfWidth,halfDepth,elevation}=flatBrush
 const normal=Math.atan2(-s.u,s.v)
 const rest=(-34+s.roll)*radians
 const delta=shortest(2*(normal-rest))/2
 // The wrist turns into broad sweeps. Narrow marks can be pulled on edge.
 const yaw=rest+delta*(s.r>6?.94:s.r>3?.55:.24)
 const a=normal-yaw
 const face=Math.atan2(elevation*Math.sin(a),Math.cos(a))
 const twist=shortest(2*face)/2
 const roll=s.r>=8?0:s.r>=6?32:s.r>=4?54:s.r>=2.5?68:s.r>=1.5?79:90
 const angle=twist+roll*radians
 const pressure=Math.min(1,.43+.57*s.r/halfWidth)
 const wide=halfWidth*(.55+.45*pressure)
 const thin=halfDepth*(.62+.38*pressure)
 const hand={yaw,angle,pressure,wide,thin}
 // Keep level pulls steady. Follow a bend with the wrist and roll off the
 // outside edge on release, rather than twisting every mark identically.
 const rnd=randomSource(s.seed)
 const curve=Math.atan2(2*s.bend,s.len)
 const soft=s.touch==='bough'||s.touch==='mist'
 const articulated=s.touch!=='wash'&&(soft||Math.abs(curve)>.17||s.len>12&&rnd()<.48)
 hand.follow=articulated?(.46+.37*rnd())*curve:0
 hand.turn=articulated?(soft?1:.52)*(.5+rnd()*.58)*Math.sign(s.bend||1):0
 hand.entry=soft?.24+rnd()*.25:s.len>60?.92:.43+rnd()*.38
 hand.exit=soft?.13+rnd()*.29:s.len>60?.8:.17+rnd()*.45
 hand.attack=soft?.28:.08+rnd()*.13
 hand.release=soft?.43:.14+rnd()*.2
 hand.radius=projectGrip(s,hand,.5).radius
 return hand
}
function projectGrip(s,g,t){
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
 const enter=1-smooth(t/g.attack),lift=1-smooth((1-t)/g.release)
 const contact=1-enter*(1-g.entry)-lift*(1-g.exit)
 const yaw=g.yaw+g.follow*(1-2*t)
 const angle=g.angle+g.turn*(lift-.43*enter+.13*Math.sin(t*2*Math.PI))
 const wide=g.wide*contact,thin=g.thin*Math.sqrt(contact)
 const {elevation}=flatBrush
 const cs=Math.cos(angle),sn=Math.sin(angle),cy=Math.cos(yaw),sy=Math.sin(yaw)
 const x=wide*(cs*cy-sn*elevation*sy),y=wide*(cs*sy+sn*elevation*cy)
 const z=thin*(-sn*cy-cs*elevation*sy),w=thin*(-sn*sy+cs*elevation*cy)
 const radius=Math.hypot(x*s.v-y*s.u,z*s.v-w*s.u)
 return {yaw,angle,x,y,z,w,radius,pressure:g.pressure*contact}
}

// Connect the two projected contact ellipses at each interval. Taking the
// outer support of both ends accounts for changing orientation and pressure.
const normals=Array.from({length:20},(_,k)=>[Math.cos(k*Math.PI/10),Math.sin(k*Math.PI/10)])
function footprint(s,t){
 if(t===1&&s.contactPath)return s.contactPath
 const path=new Path2D()
 const count=Math.min(40,Math.ceil(7+Math.sqrt(Math.abs(s.bend)*10)+s.len/10))
 function outline(time){
  const [cx,cy]=point(s,time),g=projectGrip(s,s.grip,time)
  return normals.map(([u,v])=>{
   const a=u*g.x+v*g.y,b=u*g.z+v*g.w
   const d=Math.hypot(a,b)
   return [cx+(g.x*a+g.z*b)/d,cy+(g.y*a+g.w*b)/d,u*cx+v*cy+d]
  })
 }
 let prev=outline(0)
 for(let j=1;j<=Math.ceil(count*t);j++){
  const next=outline(Math.min(t,j/count))
  for(let k=0;k<normals.length;k++){
   const p=prev[k][2]>next[k][2]?prev[k]:next[k]
   if(k===0)path.moveTo(p[0],p[1])
   else path.lineTo(p[0],p[1])
  }
  path.closePath()
  prev=next
 }
 if(t===1)s.contactPath=path
 return path
}

// Orthographic view of rings on the same rigid handle. Each section is
// [distance along shaft, face radius, side radius]. Only its angle changes.
function tool(c,seed,fill,roll){
 const ctx=handle
 ctx.clearRect(0,0,180,670)
 const cos=Math.cos(roll),sin=Math.sin(roll),e=flatBrush.elevation
 function project(section,t){
  const x=section[1]*Math.cos(t),z=section[2]*Math.sin(t)
  return [90+x*cos-z*sin,36+section[0]+e*(x*sin+z*cos)]
 }
 function shell(sections,base,metal=false){
  const count=72,faces=[]
  for(let j=0;j<count;j++){
   const t=j*Math.PI*2/count,h=Math.PI*2/count
   const a=project(sections[0],t),b=project(sections[0],t+h)
   if(b[0]<a[0])continue
   const f=(t+h*.5),nx=Math.cos(f)/sections[0][1],nz=Math.sin(f)/sections[0][2]
   const normal=(nx*cos-nz*sin)/Math.hypot(nx,nz)
   const shine=Math.exp(-((normal+.31)**2)*36)
   const light=metal?.56+.38*Math.cos(normal*7)+.43*shine:.86-.39*normal*normal-.11*normal+.18*shine
   const tone=base.map(v=>clamp(v*light+(metal?38:14)*shine))
   faces.push({j,t,h,tone})
  }
  for(const {t,h,tone} of faces){
   ctx.beginPath()
   for(const q of sections)ctx.lineTo(...project(q,t))
   for(let k=sections.length-1;k>=0;k--)ctx.lineTo(...project(sections[k],t+h))
   ctx.closePath();ctx.fillStyle=ctx.strokeStyle=rgb(tone)
   ctx.lineWidth=1;ctx.fill();ctx.stroke()
  }
 }
 // The round wooden shaft has constant length and diameter at every roll.
 const wood=ctx.createLinearGradient(56,0,124,0)
 ;['#29180d','#6b381a','#c17943','#a75c30','#663018','#321b10'].forEach((c,i)=>wood.addColorStop(i/5,c))
 ctx.fillStyle=wood
 ctx.fill(new Path2D('M57 244 Q56 281 65 333 L78 638 Q90 673 102 638 L115 333 Q124 281 123 244Z'))
 const tip=[0,50,flatBrush.halfDepth*flatBrush.units],root=[118,43,10]
 shell([tip,root],[198,154,102])
 const rnd=randomSource(seed)
 // Strands stay attached to the same ferrule as its side rotates into view.
 for(let i=0;i<210;i++){
  const angle=i*2*Math.PI/210
  const x=project(tip,angle),other=project(tip,angle+.01)
  if(other[0]<x[0])continue
  const end=project(root,angle),f=.1+fill*(.16+.29*rnd())
  ctx.strokeStyle=rnd()>.5?'#ffdba259':'#371c0b48'
  ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(...x);ctx.lineTo(...end);ctx.stroke()
  const dx=(end[0]-x[0])*f,dy=(end[1]-x[1])*f
  swatch(ctx,x[0]+dx/2,x[1]+dy/2,Math.hypot(dx,dy)/2,1.8,Math.atan2(dy,dx),c,rnd()*38-19)
 }
 shell([[106,45,12],[148,42,17],[212,36,30],[240,34,34]],[174,170,161],true)
 for(const [y,w,d] of [[110,45,13],[206,37,29],[217,36,31],[234,35,34]]){
  shell([[y,w,d],[y+4,w,d]],[76,70,62],true)
  shell([[y+4,w,d],[y+7,w,d]],[230,227,216],true)
 }
}
