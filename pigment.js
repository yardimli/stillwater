// Pigments live on the rim. Working mixes accumulate in the open center.
const pigments=['fff9e9','ffdb46','db8e25','c04426','8d2333','593023','070a0d','223580','3392d6','116054','548031','b5bb43']
 .map(hex=>hex.match(/../g).map(v=>parseInt(v,16)))
const wells=[[150,442],[77,371],[59,282],[73,193],[116,119],[183,69],[266,47],[353,49],[440,78],[511,137],[548,222],[535,306]]
const pools=[[190,172],[296,132],[409,154],[136,259],[255,224],[366,238],[471,237],[192,335],[311,312],[423,329],[265,410],[363,403]]
const difference=(a,b)=>a.reduce((sum,v,i)=>sum+(v-b[i])**2,0)
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)))
function combine(a,b,t){return a.map((v,k)=>v+(b[k]-v)*t)}
function mixPaint(target,rng){
 // Approximate the requested shade with measured portions of up to four pigments.
 const amounts=Array(pigments.length).fill(0)
 let c=[0,0,0]
 for(let i=1;i<=48;i++){
  let best=Infinity,pick
  for(let k=0;k<pigments.length;k++){
   if(!amounts[k]&&amounts.filter(Boolean).length>=4)continue
   const score=difference(combine(c,pigments[k],1/i),target)
   if(score<best){best=score;pick=k}
  }
  amounts[pick]++
  c=combine(c,pigments[pick],1/i)
 }
 const parts=amounts.map((n,k)=>({k,w:n*(.95+rng()*.1)})).filter(a=>a.w)
 const total=parts.reduce((v,a)=>v+a.w,0)
 for(const a of parts)a.w/=total
 parts.sort((a,b)=>b.w-a.w)
 return {parts,c:c.map((_,i)=>clamp(parts.reduce((v,a)=>v+pigments[a.k][i]*a.w,0)))}
}
// Split broad gestures into overlapping passes a single flat brush can make.
const maxRadius=flatBrush.halfWidth
function splitWide(m){
 if(m.r<=maxRadius)return [m]
 const count=Math.ceil(1+(m.r-maxRadius)/(maxRadius*.75))
 const lanes=[]
 for(let j=0;j<count;j++){
  const offset=(m.r-maxRadius)*(2*j/(count-1)-1)
  const dir=j%2?-1:1
  const reach=Math.sqrt(Math.max(0,m.r*m.r-offset*offset))-maxRadius
  lanes.push({...m,x:m.x-m.v*offset,y:m.y+m.u*offset,r:maxRadius,
   len:m.len+Math.max(0,reach),u:m.u*dir,v:m.v*dir,bend:m.bend*dir})
 }
 return lanes
}
function groupPaint(marks){
 const batches=[]
 for(let i=0;i<marks.length;){
  const first=marks[i],detail=first.zone!==undefined
  let end=i+1
  while(end<marks.length&&marks[end].action===first.action&&marks[end].object===first.object&&
   (detail?end-i<(first.photo?260:115):difference(first.c,marks[end].c)<900))end++
  const chunk=marks.slice(i,end)
  if(!detail)batches.push({chunk,c:chunk[0].c.map((_,k)=>chunk.reduce((v,m)=>v+m.c[k],0)/chunk.length)})
  else{
   // Within one subject, put the larger shapes down before the smaller accents.
   const groups=[]
   for(const m of chunk){
    let nearest,score=first.photo?840:1800
    for(const g of groups){
     const d=difference(m.c,g.c)
     if(d<score){nearest=g;score=d}
    }
    if(!nearest){nearest={c:m.c,chunk:[],area:0};groups.push(nearest)}
    nearest.chunk.push(m)
    nearest.area+=m.r*m.len
    nearest.c=combine(nearest.c,m.c,1/nearest.chunk.length)
   }
   groups.sort((a,b)=>b.area-a.area)
   batches.push(...groups)
  }
  i=end
 }
 return batches
}
function loadPaint(p){
 const rng=randomSource(crypto.getRandomValues(new Uint32Array(1))[0])
 if(!p.batches)p.batches=groupPaint(p.marks.flatMap(splitWide))
 p.loads=[];p.marks=[]
 const stored=Array(pools.length).fill(null)
 for(const group of p.batches){
  let remaining=0,load
  const charge=m=>Math.min(.78,.006+m.len*(.00065+.000075*m.r)+.002*m.r)
  for(let i=0;i<group.chunk.length;i++){
   const m=group.chunk[i],cost=charge(m)
   const dip=remaining<.16||remaining<cost*.85
   if(dip){
    const available=stored.find(item=>item&&difference(item.c,group.c)<(m.photo?195:380)&&item.supply>Math.max(.25,cost))
    let mix=available
    if(!mix){
     const slot=p.loads.length%pools.length
     const [x,y]=pools[slot]
     mix={...mixPaint(group.c,rng),slot,x:x+rng()*34-17,y:y+rng()*30-15,supply:0}
     stored[slot]=mix
    }
    let need=0
    for(let j=i;j<group.chunk.length&&need<2.5;j++)need+=charge(group.chunk[j])
    if(!available)mix.supply=Math.min(3,need+.72+rng()*.45)
    remaining=Math.min(.91+rng()*.09,mix.supply)
    mix.supply-=remaining
    load={...mix,id:p.loads.length,refill:!!available,amount:Math.min(1,.18+Math.sqrt(need)*.58),
     seed:Math.floor(rng()*1e7),initial:remaining}
    p.loads.push(load)
   }
   const travelAngle=Math.atan2(m.v,m.u)
   const jitter=(rng()-.5)*Math.min(.12,1.1*m.r/m.len)
   const angle=travelAngle+jitter
   const s={...m,load,dip,c:load.c,seed:Math.floor(rng()*1e7),
    r:Math.min(maxRadius,m.r*(.94+.12*rng())),bend:m.bend+(rng()-.5)*m.r*.19,
    u:Math.cos(angle),v:Math.sin(angle),roll:rng()*12-6,
    before:remaining,after:Math.max(.035,remaining-cost)}
   s.grip=grip(s)
   s.r=s.grip.radius
   remaining=s.after
   p.marks.push(s)
  }
 }
}
function drawBoard(ctx){
 const wood=new Path2D('M58 368C-35 198 105 4 305 5C519 4 641 158 554 333C505 430 350 515 229 482Q182 472 206 421C232 373 149 369 166 429Q190 483 143 478Q91 458 58 368Z')
 wood.ellipse(477,375,40,25,-.72,0,Math.PI*2)
 const grain=ctx.createLinearGradient(0,0,570,430)
 ;['#784322','#c38a54','#b37742','#d8a56e','#945927'].forEach((c,i)=>grain.addColorStop(i/4,c))
 ctx.save();ctx.translate(0,7);ctx.fillStyle='#71411e';ctx.fill(wood,'evenodd');ctx.restore()
 ctx.save();ctx.clip(wood,'evenodd');ctx.fillStyle=grain;ctx.fillRect(0,0,600,510)
 const rng=randomSource(56)
 for(let i=0;i<680;i++){
  const y=rng()*630-80
  ctx.strokeStyle=i%2?'#431b081a':'#ffe9a822';ctx.lineWidth=rng()*2
  ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(240,y-78,390,y+54,600,y-32);ctx.stroke()
 }
 // Worn paint stains, kept separate from the fresh piles.
 ctx.globalAlpha=.34
 for(let i=0;i<190;i++){
  const a=rng()*Math.PI*2,d=.5+rng()*.49
  swatch(ctx,296+222*d*Math.cos(a),235+164*d*Math.sin(a),rng()*32+7,4+rng()*15,a,pigments[i%12],rng()*45-10)
 }
 ctx.restore()
 pigments.forEach((c,i)=>blob(ctx,...wells[i],c,470*i+37))
}
function mixPath(load,t){
 const a=t*12.56+load.seed,r=load.amount*(48-31*t)
 return [load.x+Math.cos(a)*r+Math.sin(a*1.5)*12,load.y+Math.sin(a)*r*.72+Math.cos(a*.5)*10]
}
function deposit(ctx,load,progress){
 if(progress===1&&load.print){
  ctx.drawImage(load.print,Math.floor(load.x)-120,Math.floor(load.y)-120)
  return
 }
 const dest=ctx
 if(progress===1){
  ctx=sheet(240,240,true)
  ctx.translate(120-Math.floor(load.x),120-Math.floor(load.y))
 }
 const rng=randomSource(load.seed)
 const n=load.refill?9:30
 for(let j=0;j<n*progress;j++){
  const t=j/n,a=t*12.56+load.seed
  const [x,y]=mixPath(load,t)
  const z=rng()
  let total=0
  const part=load.parts.find(p=>(total+=p.w)>=z)||load.parts[0]
  const c=combine(pigments[part.k],load.c,load.refill?.98:Math.min(1,t*1.4))
  swatch(ctx,x,y,9+load.amount*28,5+load.amount*12,a+1.57,c,rng()*35-18,3)
 }
 if(progress===1){
  load.print=ctx.canvas
  dest.drawImage(load.print,Math.floor(load.x)-120,Math.floor(load.y)-120)
 }
}
