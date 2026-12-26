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
 // Project the two axes of the actual bristle patch into canvas space.
 const cs=Math.cos(angle),sn=Math.sin(angle),cy=Math.cos(yaw),sy=Math.sin(yaw)
 const x=wide*(cs*cy-sn*elevation*sy),y=wide*(cs*sy+sn*elevation*cy)
 const z=thin*(-sn*cy-cs*elevation*sy),w=thin*(-sn*sy+cs*elevation*cy)
 const radius=Math.hypot(x*s.v-y*s.u,z*s.v-w*s.u)
 return {yaw,angle,x,y,z,w,radius,pressure}
}

// Sweep the projected nib along the traveled portion of the curve. Clipping
// occurs in canvas space, independently of the texture and the display zoom.
function footprint(s,t){
 if(t===1&&s.contactPath)return s.contactPath
 const g=s.grip,path=new Path2D()
 const ring=[]
 for(let k=0;k<16;k++){
  const a=k*Math.PI/8
  ring.push([g.x*Math.cos(a)+g.z*Math.sin(a),g.y*Math.cos(a)+g.w*Math.sin(a)])
 }
 const steps=Math.max(1,Math.ceil(Math.sqrt(Math.abs(s.bend)*6)*t))
 let [x,y]=point(s,0)
 for(let j=1;j<=steps;j++){
  const [u,v]=point(s,t*j/steps)
  // Supporting vertices on the two sides of the sweep.
  let start=0,max=-Infinity
  for(let i=0;i<16;i++){
   const d=(u-x)*ring[i][1]-(v-y)*ring[i][0]
   if(d>max){max=d;start=i}
  }
  for(let i=0;i<=8;i++){
   const [a,b]=ring[(start+i)%16]
   if(!i)path.moveTo(x+a,y+b)
   else path.lineTo(x+a,y+b)
  }
  for(let i=8;i<=16;i++){
   const [a,b]=ring[(start+i)%16]
   path.lineTo(u+a,v+b)
  }
  path.closePath()
  x=u;y=v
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
