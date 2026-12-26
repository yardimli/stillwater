// Coordinates are in analysis pixels. Playback scales the same paths to the export surface.
const chapters=[
 ['Landscape shapes','Pond and banks','Trunks and branches','Light and texture'],
 ['Sky, sea and sand','Mountain and snow','Breaking waves','Light and texture'],
 ['Sky and river','Woodland and ledges','Waterfall and spray','Light and texture'],
 ['Light and color','Distant forms','Midtones','Shadows and light']
]
const rgb=c=>'rgb('+c.join(',')+')'
function randomSource(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function sheet(w,h,read=false){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el.getContext('2d',{willReadFrequently:read})
}
function point(s,t){
 const a=(2*t-1)*s.len,b=4*t*(1-t)*s.bend
 return [s.x+s.u*a-s.v*b,s.y+s.v*a+s.u*b]
}
function paint(ctx,s,t=1){
 paintMedia.stamp(ctx,s,t)
}
function blank(ctx){
 ctx.fillStyle='#f6f1e4';ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height)
}
function analyze(img,scene=3){
 const scale=320/Math.max(img.naturalWidth,img.naturalHeight)
 const w=Math.max(1,Math.round(img.naturalWidth*scale)),h=Math.max(1,Math.round(img.naturalHeight*scale))
 const target=sheet(w,h,true),sim=sheet(w,h,true)
 blank(target);target.imageSmoothingQuality='high';target.drawImage(img,0,0,w,h);blank(sim)
 const rnd=randomSource(374),marks=[],errors=[]
 const idx=(x,y)=>4*(Math.max(0,Math.min(h-1,Math.round(y)))*w+Math.max(0,Math.min(w-1,Math.round(x))))
 const read=c=>c.getImageData(0,0,w,h).data
 const raw=read(target)
 function diff(a,i,b,j){
  return Math.abs(a[i]-b[j])+Math.abs(a[i+1]-b[j+1])+Math.abs(a[i+2]-b[j+2])
 }
 function error(){
  const pixels=read(sim)
  let n=0
  for(let i=0;i<raw.length;i+=4)n+=diff(pixels,i,raw,i)
  return n/(w*h*3)
 }
 errors.push(error())
 const stages=chapters[scene]
 // Establish reflected colors together, with long overlapping, reversing sweeps.
 function gesture(x1,y1,x2,y2,r,c,bend,stage=0){
  const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1
  const s={x:(x1+x2)/2,y:(y1+y2)/2,u:dx/d,v:dy/d,r,len:d/2,bend,c,stage,action,
    size:r>12?0:r>6?1:r>3?2:r>1.6?3:4,seed:Math.floor(rnd()*1e7)}
  marks.push(s);paint(sim,s)
 }
 const wash=sheet(w,h,true)
 wash.filter='blur(10px)';wash.drawImage(target.canvas,0,0)
 const base=read(wash)
 const color=(x,y,data=base)=>Array.from(data.slice(idx(x,y),idx(x,y)+3))
 function sweep(x,y,width,height,n,c,angle){
  for(let j=0;j<n;j++){
   const side=j%2?1:-1,a=angle+(rnd()-.5)*.29
   const dy=height*((j+.5)/n-.5),d=side*width*(.38+rnd()*.17)
   const cx=x+width*(rnd()-.5)*.14,cy=y+dy
   const col=color(cx,cy).map((v,k)=>Math.round(c[k]*.77+v*.23))
   gesture(cx-d*Math.cos(a),cy-d*Math.sin(a),cx+d*Math.cos(a),cy+d*Math.sin(a),
    height/n*(.86+.38*rnd()),col,side*(rnd()-.5)*height*.27)
  }
 }
 // In Quiet Pond the meadow continues underneath the water and tree silhouettes.
 // Detect the cool water inside the lower basin and retain its uneven banks.
 const pond=[]
 let action=0
 function nearWater(x,y,pad=5){
  for(let j=y-pad;j<=y+pad;j++){
   const row=pond[j]
   if(row&&x>=row.left-pad&&x<=row.right+pad)return true
  }
  return false
 }
 function inWater(x,y){
  const row=pond[Math.round(y)]
  return row&&x>=row.left&&x<=row.right
 }
 function pondLayer(stage){
  if(stage===0){
   gesture(2,66,318,29,37,[148,195,226],-12)
   for(const y of [90,140,185])gesture(6,y,315,y-15,40,[230,210,160],-8)
   sweep(81,43,228,112,6,color(149,21),-.19)
   sweep(256,48,206,126,6,color(296,26),.16)
   action=1
   sweep(74,143,244,146,7,color(140,170),-.24)
   sweep(252,142,231,155,7,color(190,156),.18)
   action=2
   // Long overlapping grass strokes cover the future shoreline completely.
   for(let j=0;j<10;j++){
    const k=[2,1,0,3,5,4,6,9,8,7][j],y=209+k*12,side=j%2?1:-1
    const c=[165-k*6,176-k*7,76-k*2]
    gesture(160-side*159,y-6*side,160+side*159,y+6*side,16,c,side*(k<4?12:-6))
   }
   for(const [x,y,a,b] of [[0,196,127,222],[319,198,127,222],[2,221,120,234],[318,216,167,232],[0,260,197,285],[320,270,135,304]]){
    const green=x>250?[141,153,63]:[186,187,88]
    gesture(x,y,a,b,8,green,5)
    for(let n=0;n<6;n++){
     const t=rnd()*.68,u=x+(a-x)*t,v=y+(b-y)*t+rnd()*16-5
     const c=green.map(k=>Math.round(k+22*rnd()))
     gesture(u,v,u+(a-x)*.29,v+(b-y)*.31,2+rnd()*4,c,rnd()*4)
    }
   }
   // Place the silhouettes while the viewer can still see the warm ground.
   // A few overlapping angled dabs describe each crown before any fine work.
   const leaves=randomSource(871)
   function crown(cx,cy,rx,ry,n){
    for(let i=0;i<n;i++){
     const t=2.4*i,d=Math.sqrt(i/n)
     const x=cx+Math.cos(t)*rx*d,y=cy+Math.sin(t)*ry*d
     const dx=(leaves()-.5)*18,dy=5+leaves()*9
     const c=color(x,y).map((v,k)=>Math.round(.56*v+.44*color(x,y,raw)[k]))
     gesture(x-dx,y+dy,x+dx,y-dy,9+leaves()*7,c,dx*.45)
    }
   }
   action=3
   crown(22,42,35,44,13)
   crown(87,68,38,33,12)
   crown(129,90,26,19,6)
   action=4
   crown(227,46,35,62,15)
   crown(303,94,25,48,11)
   action=5
   crown(35,135,50,46,12)
   crown(240,150,53,40,11)
   crown(121,162,50,36,10)

  }
 }
 // Read both banks before planning the first stroke.
 if(scene===0){
   for(let y=213;y<298;y++){
    const xs=[]
    for(let x=17;x<275;x++){
     const [red,g,b]=color(x,y,raw)
     if(b>red+11&&b>g-12&&g>106)xs.push(x)
    }
    if(xs.length>=9)pond[y]={left:xs[0],right:xs.at(-1)}
   }
 }
 function pondFeatures(stage){
  if(stage===1){
   action=6
   const rows=Object.keys(pond).map(Number)
   const ripple=randomSource(182)
   const lanes=rows.filter((y,j)=>j%3===0)
   // Work out from the broad pool toward the inlet and near shore.
   lanes.sort((a,b)=>(a<261?261-a:a-191)-(b<261?261-b:b-191))
   for(const [j,y] of lanes.entries()){
    const {left,right}=pond[y],span=right-left
    const count=Math.max(1,Math.round(span/28))
    let x=left+2
    const strokes=[]
    for(let k=1;k<=count;k++){
     const a=k===count?right-2:left+span*(k+ripple()*.44-.22)/count
     const c=color((x+a)/2,y,raw)
     strokes.push([x,a,c])
     x=a
    }
    if(j%2)strokes.reverse()
    for(const [a,b,c] of strokes){
     gesture(j%2?b:a,y,j%2?a:b,y+ripple()-.5,3.1,c,ripple()-.5,stage)
    }
   }
   action=7
   for(let i=0;i<36;i++){
    const y=236+ripple()*47,x=122+(y-237)*.4+(ripple()-.5)*48
    if(inWater(x-5,y)&&inWater(x+5,y)){
     const c=color(x,y,raw)
     gesture(x-5,y,x+5,y+.2,1.3,c,.38,stage)
    }
   }
  }
  if(stage===1){
   // One continuous circuit from the inlet down the left side and back up the right.
   action=8
   const rows=Object.keys(pond).map(Number)
   const bank=side=>rows.filter((y,i)=>i%3===0||i===rows.length-1).map(y=>{
    const x=(pond[y-1]?.[side]??pond[y][side])+2*pond[y][side]+(pond[y+1]?.[side]??pond[y][side])
    return [Math.round(x/4),y]
   })
   const path=bank('left').concat(bank('right').reverse())
   path.push(path[0])
   for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[a,b]=path[i]
    const outside=x<134?-3:3
    const tone=color(x+outside,y,raw).map((v,k)=>Math.round(.45*v+.55*[102,103,49][k]))
    gesture(x,y,a,b,1.35+rnd()*.75,tone,(rnd()-.5)*1.4,stage)
   }
  }
  const trunks=[[[319,285],[307,237],[293,186],[273,130],[252,94],[232,56],[211,19],[198,0]],
    [[251,203],[248,187],[234,171],[232,148],[219,134]],
    [[99,217],[123,202],[135,181]]]
  const branches=[[[307,235],[318,196]],[[272,128],[235,96],[200,78]],
   [[233,58],[232,30],[230,0]],[[252,95],[223,70],[202,49]],
   [[235,170],[243,146],[241,124]],[[120,205],[110,189]]]
  if(stage===2){
   for(const path of [...trunks,...branches]){
    action=branches.includes(path)?10:9
    for(let j=1;j<path.length;j++){
     const [x,y]=path[j-1],[a,b]=path[j]
     const pigment=color((x+a)/2,(y+b)/2,raw).map(v=>Math.round(v*.45+28))
     const radius=(path.length-j)*(branches.includes(path)?.53:x<255?.4:.62)
     gesture(x,y,a,b,radius,pigment,j%2?.7:-.9,stage)
    }
   }
  }
 }
 const scripted=scene===1||scene===2
 const runLesson=stage=>landscapeLesson(scene,stage,(id,...args)=>{
  action=id
  gesture(...args)
 },color)
 const lesson=scripted?runLesson(0):null
 if(scene===0){
  pondLayer(0)
 }else if(!scripted){
  for(const [x,y] of [[.48,.16],[.45,.81],[.23,.36],[.76,.39],[.75,.78],[.17,.74]]){
   sweep(x*w,y*h,.6*w,.41*h,5,color(x*w,y*h),y>.65?0:(rnd()-.5)*.85)
  }
 }
 errors.push(error())
 // Each region gets one uninterrupted visit for its final paint. All brush
 // widths sample the original colors. There is no progressively sharper target.
 function region(x,y){
  const X=x/w,Y=y/h
  if(scene<3)return 3
  const [r,g,b]=color(x,y,raw)
  return (r+g+b)/3<73?3:Y<.48?1:2
 }

 // Irregular, non-overlapping neighborhoods. Assign every target pixel once.
 // A lesson is anchored to a feature, with nearby areas grouped together.
 // Alternate sides so successive lessons reveal the whole scene.
 const anchors=[[20,28],[221,35],[143,167],[38,218],
  [292,111],[86,68],[244,213],[27,127],
  [243,116],[151,45],[66,298],[297,259],
  [92,150],[187,90],[171,294],[177,211]]
 const pitch=scene<3?18:22
 const zones=[]
 for(let y=0;y<h;y+=pitch)for(let x=0;x<w;x+=pitch){
  zones.push({id:zones.length,x:Math.min(w-1,x+pitch*(.23+rnd()*.54)),
   y:Math.min(h-1,y+pitch*(.23+rnd()*.54)),pixels:[],votes:[0,0,0,0]})
 }
 const cols=Math.ceil(w/pitch)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let nearest,distance=Infinity
  const row=Math.floor(y/pitch),col=Math.floor(x/pitch)
  for(let j=Math.max(0,row-1);j<=row+1;j++){
   for(let k=Math.max(0,col-1);k<=Math.min(cols-1,col+1);k++){
    const z=zones[j*cols+k]
    if(!z)continue
    const d=(z.x-x)**2+(z.y-y)**2
    if(d<distance){distance=d;nearest=z}
   }
  }
  if(scene===0&&nearWater(x,y,2))continue
  nearest.pixels.push(idx(x,y))
  nearest.votes[region(x,y)]++
 }
 for(const z of zones){
  z.stage=z.votes.indexOf(Math.max(...z.votes))
  if(scene===0){
   const distances=anchors.map(([x,y])=>(x-z.x)**2+(y-z.y)**2)
   z.lesson=11+distances.indexOf(Math.min(...distances))
  }else if(scripted){
   const distance=a=>(a.x-z.x)**2+(a.y-z.y)**2
   z.lesson=lesson.anchors.reduce((a,b)=>distance(a)<distance(b)?a:b).id
  }
 }

 // Reject marks that erase more existing structure than they add.
 function accept(s){
  const reach=Math.ceil(s.len+s.r*1.8+2),side=2*reach+1
  const left=s.x-reach,top=s.y-reach
  const old=sim.getImageData(left,top,side,side)
  paint(sim,s)
  const after=sim.getImageData(left,top,side,side).data
  let gain=0
  for(let y=Math.max(0,top);y<Math.min(h,top+side);y++){
   for(let x=Math.max(0,left);x<Math.min(w,left+side);x++){
    const k=4*((y-top)*side+x-left),i=idx(x,y)
    gain+=diff(old.data,k,raw,i)-diff(after,k,raw,i)
   }
  }
  if(gain<=0){sim.putImageData(old,left,top);return false}
  marks.push(s)
  return true
 }

 function finish(z,stage){
  const left=Math.floor(z.x)-34,top=Math.floor(z.y)-34
  const skipped=new Set()
  const limit=Math.min(22,Math.ceil(z.pixels.length/19)+3)
  for(let n=0;n<limit;n++){
   const patch=sim.getImageData(left,top,69,69).data
   const [px,py]=point(marks.at(-1),1)
   let p=-1,score=0
   for(const i of z.pixels){
    if(skipped.has(i))continue
    const x=(i/4)%w,y=Math.floor(i/(4*w))
    const error=diff(raw,i,patch,4*((y-top)*69+x-left))
    if(error<50)continue
    const priority=error/(1+.018*Math.hypot(x-px,y-py))
    if(priority>score){score=priority;p=i}
   }
   if(p<0)break
   skipped.add(p)
   const x=(p/4)%w,y=Math.floor(p/(4*w)),c=color(x,y,raw)
   const water=scene===0&&inWater(x,y)
   // Fit a single stroke to the actual shape. A dark branch can receive
   // a fine line immediately, even when the adjacent sky is still empty.
   let angle=0,best=Infinity
   for(let j=0;j<(water?1:12);j++){
    const a=j*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a)
    let cost=rnd()*9
    for(const d of [-6,-2,2,6])cost+=diff(raw,p,raw,idx(x+dx*d,y+dy*d))
    if(cost<best){best=cost;angle=a}
   }
   angle+=(rnd()-.5)*.14
   if((x-px)*Math.cos(angle)+(y-py)*Math.sin(angle)<0)angle+=Math.PI
   const u=Math.cos(angle),v=Math.sin(angle)
   function extent(dx,dy,max){
    for(let d=1;d<=max;d++){
     if(diff(raw,p,raw,idx(x+d*dx,y+d*dy))>68)return d
    }
    return max
   }
   const width=Math.min(extent(-v,u,12),extent(v,-u,12))
   const length=Math.min(extent(u,v,15),extent(-u,-v,15))
   let r=Math.max(.88,width*.82)
   let len=Math.max(1.2,length*.81)
   if(scene===0&&y>182){
    while(nearWater(x,y,Math.ceil(len+r*1.6))){
     len*=.72;r*=.72
     if(r<.72)break
    }
    if(r<.72)continue
   }
   const s={x,y,c,stage,action,zone:z.id,r,u,v,len,
    size:r>8?1:r>4?2:r>2?3:4,bend:(rnd()-.5)*r*.5,seed:Math.floor(rnd()*1e7)}
   if(!accept(s)){
    // Try a narrower stroke on the hidden simulation before moving on.
    s.r*=.58;s.len*=.56
    accept(s)
   }
  }
 }
 for(let stage=1;stage<stages.length;stage++){
  if(scene===0)pondFeatures(stage)
  else if(scripted)runLesson(stage)
  else action=stage
  const pending=zones.filter(z=>z.stage===stage&&z.pixels.length)
  while(pending.length){
   const last=marks.at(-1)
   const cost=z=>{
    const d=Math.hypot(z.x-last.x,z.y-last.y)
    const section=scene<3?z.lesson*1000:0
    return section+d+diff(base,idx(z.x,z.y),last.c,0)*.38+(d<15?12:0)
   }
   pending.sort((a,b)=>cost(a)-cost(b))
   const next=pending.shift()
   if(scene<3)action=next.lesson
   finish(next,stage)
  }
  errors.push(error())
 }
 return {w,h,marks,errors,stages,instructions:lesson?.steps}
}
