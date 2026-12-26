// Standalone p5.brush draws the pigment masks on a private WebGL2 surface.
// Pack strokes by size so rendering and rewind never require one GPU read per mark.
let paintMedia
function createPaintMedia(cached){
 const side=1024;let b
 let surface
 function initialize(){
 if(surface)return
 b=globalThis.brush
 try{
  if(typeof document==='undefined'){
   surface=new OffscreenCanvas(side,side)
   b.load(surface)
  }else surface=b.createCanvas(side,side,{parent:null})
 }catch(error){
  throw new Error('Painting requires WebGL 2. Enable hardware acceleration and reload.',{cause:error})
 }
 b.seed(4711);b.noiseSeed(4711)
 b.add('oil',{type:'marker',weight:1,opacity:137,scatter:.07,spacing:.23,markerTip:false,
  pressure:{curve:[.18,.24],min_max:[1,.82]}})
 b.add('dry',{type:'default',weight:.44,scatter:.82,sharpness:.72,grain:.9,opacity:148,
  spacing:.18,pressure:{curve:[.19,.21],min_max:[1.05,.86]}})
 }
 const buffers=new Map()
 function buffer(w,h){
  const key=2**Math.ceil(Math.log2(Math.max(w,h)))
  if(!buffers.has(key))buffers.set(key,sheet(key,Math.min(key,512),true))
  return buffers.get(key)
 }
 function batch(marks,scale){
  const tiles=marks.map(s=>{
   const ratio=Math.min(scale,910/(2*s.len+4*s.r),460/(2*Math.abs(s.bend)+4*s.r))
   const pad=Math.ceil(s.r*ratio*1.55)+2
   const width=Math.ceil(2*s.len*ratio)+2*pad,height=2*(pad+Math.ceil(Math.abs(s.bend)*ratio))
   return {s,ratio,pad,width,height}
  }).sort((a,b)=>b.height-a.height)
  let x=0,y=0,row=0,items=[]
  function commit(){
   if(!items.length)return
   for(const layer of ['oil','dry','pen']){
    for(const tile of items)tile.trace(layer)
   }
   b.render()
   const page=sheet(side,y+row,true)
   page.drawImage(surface,0,0)
   const mask=page.getImageData(0,0,side,y+row)
   for(let i=0;i<mask.data.length;i+=4){
    mask.data[i+3]=255-mask.data[i]
    mask.data[i]=mask.data[i+1]=mask.data[i+2]=255
   }
   page.putImageData(mask,0,0)
   for(const {s,trace,...tile} of items)s.tile={...tile,page:page.canvas}
   x=0;y=0;row=0;items=[]
  }
  for(const tile of tiles){
   const {s,ratio,pad,width,height}=tile
   if(x+width>side){x=0;y+=row;row=0}
   if(y+height>side)commit()
   if(!items.length)b.clear('#ffffff')
   tile.x=x;tile.y=y
   const start=x+pad-side/2,mid=y+height/2-side/2
   const r=s.r*ratio,len=s.len*ratio,bend=s.bend*ratio
   const trace=(name,weight,offset)=>{
    b.set(name,'#000000',weight)
    const cy=mid+offset
    if(Math.abs(bend)<.6)b.line(start,cy,start+2*len,cy)
    else b.spline([[start,cy],[start+.5*len,cy+.75*bend],[start+len,cy+bend],
     [start+1.5*len,cy+.75*bend],[start+2*len,cy]],.65)
   }
   tile.trace=layer=>{
    if(layer==='oil')trace('oil',r*1.8,0)
    if(layer==='dry')trace('dry',r*.72,0)
    if(layer==='pen'&&r>9){
     const rnd=randomSource(s.seed)
     for(let j=0;j<4;j++)trace('pen',Math.max(1.2,r*.14),(rnd()*2-1)*r)
    }
   }
   items.push(tile);x+=width;row=Math.max(row,height)
  }
  commit()
 }
 // Pre-render representative tips for fast speculative strokes in the planner.
 const tips=cached||[]
 if(!cached){
 initialize()
 for(const r of [2,6,12])for(const len of [2,6,14,32,90,160]){
  for(const curve of [-.45,0,.45])tips.push({r,len,bend:r*curve,seed:tips.length+1})
 }
 batch(tips,2)
 }
 function stamp(ctx,s,t=1){
  let tile=s.tile,sx=1,sy=1
  if(!tile){
   const index=(s.r<4?0:s.r<9?18:36)+(s.len<4?0:s.len<10?3:s.len<22?6:s.len<60?9:s.len<120?12:15)
   const tip=tips[index+(s.bend<-.2*s.r?0:s.bend>.2*s.r?2:1)]
   tile=tip.tile
   sx=(s.len+s.r)/(tip.len+tip.r);sy=s.r/tip.r
  }
  const {page,x,y,width,height,ratio}=tile
  const cut=s.grip||t>=1?width:Math.min(width,Math.ceil((width/2)+(2*t-1)*s.len*ratio/sx+s.r*ratio*.85))
  function composite(canvas){
   ctx.save()
   if(s.grip)ctx.clip(footprint(s,t))
   ctx.transform(s.u,s.v,-s.v,s.u,s.x,s.y)
   ctx.scale(sx/ratio,sy/ratio)
   ctx.drawImage(canvas,0,0,cut,height,-width/2,-height/2,cut,height)
   ctx.restore()
  }
  if(s.wet)return composite(s.wet)
  const scratch=buffer(width,height)
  scratch.clearRect(0,0,scratch.canvas.width,scratch.canvas.height)
  scratch.drawImage(page,x,y,width,height,0,0,width,height)
  scratch.globalCompositeOperation='source-atop'
  scratch.fillStyle=rgb(s.c);scratch.fillRect(0,0,width,height)
  scratch.globalCompositeOperation='source-over'
  if(s.load){
   // Pull a trace of the existing surface along each bristle. Work in the
   // stamp's local coordinates so interrupted strokes match complete ones.
   const data=scratch.getImageData(0,0,width,height),rgba=data.data
   const scale=ctx.getTransform().a
   const [ax,ay]=point(s,0),[bx,by]=point(s,1)
   const samples=6
   const stains=[]
   for(let k=0;k<samples;k++){
    const t=k/samples
    const px=Math.min(ctx.canvas.width-1,Math.max(0,(ax+(bx-ax)*t)*scale))
    const py=Math.min(ctx.canvas.height-1,Math.max(0,(ay+(by-ay)*t)*scale))
    stains.push(ctx.getImageData(Math.floor(px),Math.floor(py),1,1).data)
   }
   for(let j=0;j<height;j++){
    const row=randomSource(s.seed+j*9431)
    const ridge=row(),tooth=row(),light=(row()-.5)*19
    for(let i=0;i<width;i++){
     const k=(j*width+i)*4
     if(!rgba[k+3])continue
     const u=i/width,charge=s.before+(s.after-s.before)*u
     const f=Math.min(1,Math.max(0,.5+(i-width/2)*sx/(2*ratio*s.len)))
     const end=Math.min(f,1-f)
     const softness=s.touch==='mist'?.56:s.touch==='bough'?.38:.19
     const feather=1-softness*Math.max(0,1-end*4)*(1.3-.65*ridge)
     // Let the outer bristles graze the surface on soft strokes.
     const lateral=(j+.5-height/2)*sy/ratio-4*f*(1-f)*s.bend
     const falloff=Math.min(1,Math.abs(lateral)/s.r)
     const edge=s.touch==='mist'?.83:s.touch==='bough'?.6:s.touch==='wash'?.15:.32
     const fringe=1-edge*falloff*falloff*(1.22-.44*ridge)
     const stain=stains[Math.max(0,Math.floor(u*samples)-1)]
     const bleed=(.045+.19*(1-charge))*(.35+ridge)
     for(let l=0;l<3;l++)rgba[k+l]=s.c[l]*(1-bleed)+stain[l]*bleed+light
     const drag=tooth<.32*(1-charge)?.43+.36*row()+.17*Math.sin(i*.09+j):1
     rgba[k+3]*=fringe*feather*Math.min(.99,.44+.86*charge)*drag*(.86+.14*row())
    }
   }
   const wet=sheet(width,height,true)
   wet.putImageData(data,0,0)
   s.wet=wet.canvas
   return composite(s.wet)
  }
  composite(scratch.canvas)
 }
 function prepare(marks){
  // Fine dabs use the same library tips as planning. Render large curves individually.
  initialize()
  b.seed(marks[0].seed)
  batch(marks.filter(m=>m.zone===undefined),2)
 }
 return {prepare,stamp,tips}
}
