// Coordinates are in analysis pixels. Playback scales the same paths to the export surface.
const chapters=[
 ['Landscape shapes','Pond and banks','Trunks and branches','Light and texture'],
 ['Sky, sea and sand','Mountain and snow','Breaking waves','Light and texture'],
 ['Sky and river','Woodland and ledges','Waterfall and spray','Light and texture'],
 ['Light and color','Distant forms','Midtones','Missing details','Shadows and light']
]
const rgb=c=>'rgb('+c.join(',')+')'
function randomSource(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function sheet(w,h,read=false){
 const el=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas')
 if(el.width!==w)el.width=w
 if(el.height!==h)el.height=h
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
function analyze(img,scene=3,report=()=>{},prediction){
 const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height
 const scale=(scene===3?400:320)/Math.max(width,height)
 const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale))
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
 const map=prediction?objectMap(prediction,w,h):null
 const stages=map?['Light and color','Background shapes','Foreground objects','Missing details','Shadows and light']:chapters[scene]
 // Establish reflected colors together, with long overlapping, reversing sweeps.
 function gesture(x1,y1,x2,y2,r,c,bend,stage=0,touch){
  const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1
  const s={x:(x1+x2)/2,y:(y1+y2)/2,u:dx/d,v:dy/d,r,len:d/2,bend,c,stage,action,touch,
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
   // Carry the sky right through the future crowns, with strokes entering
   // from beyond the frame. The warm clearing blends into it from below.
   for(const [x,y,a,b,r,bow] of [
    [-28,6,340,3,19,4],[338,26,-21,41,18,-6],
    [-20,69,352,46,19,5],[332,81,-16,88,18,4],
    [-36,34,365,7,8,-6],[327,59,-24,34,8,7],[-36,60,346,72,7,-2]
   ])gesture(x,y,a,b,r,color(151,Math.max(12,y*.4)),bow,0,r<10?'mist':'wash')
   action=1
   for(const [x,y,a,b,r,bow,px,py] of [
    [-45,84,373,97,22,6,144,104],[373,129,-54,106,24,-7,155,130],
    [-45,146,381,150,26,3,132,152],[375,182,-54,183,25,6,126,181],
    [-52,201,375,202,20,8,114,192],[-30,194,342,155,9,-9,133,171],[30,181,163,148,8,-13,133,165],
    [247,109,111,200,7,14,134,175]
   ])gesture(x,y,a,b,r,color(px,py),bow,0,r>10?'wash':'mist')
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
    for(let n=0;n<3;n++){
     const t=rnd()*.68,u=x+(a-x)*t,v=y+(b-y)*t+rnd()*16-5
     const c=green.map(k=>Math.round(k+22*rnd()))
     gesture(u,v,u+(a-x)*.29,v+(b-y)*.31,2+rnd()*4,c,rnd()*4)
    }
   }
   // Each crown grows from a shared shadow. Pull an arch through the
   // body of the tree and flick a few broken tips out from its edge.
   const leaves=randomSource(871)
   function crown(cx,cy,rx,ry,n){
    const mist=action===5
    const lean=(leaves()-.5)*rx*.62
    const pulls=mist?Math.ceil(ry/5):Math.ceil(rx/8)+2
    const shade=(x,y)=>color(x,y).map((v,k)=>Math.round(.62*v+.38*color(x,y,raw)[k]))
    if(!mist){
     const pocket=shade(cx,cy+ry*.18)
     for(let j=0;j<4;j++){
      const y=cy+ry*(.51-j*.26)
      const span=rx*(.54+leaves()*.29)
      gesture(cx-span,y+ry*.13,cx+span,y-ry*.09,7.8,pocket,
       ry*(leaves()*.35-.32),0,'mist')
     }
    }
    for(let j=0;j<pulls;j++){
     const side=(j%2?1:-1)*j/(pulls-1)
     const rootX=cx+side*rx*.32-lean*.45+rx*(leaves()-.5)*.42
     const topX=cx+side*rx+lean+rx*(leaves()-.5)*.21
     const topY=cy-ry*(1.05-.82*side*side)+ry*(leaves()-.5)*.28
     const baseY=cy+ry*(.43+.58*leaves())
     const tone=shade(cx+side*rx*.71,cy+ry*(.23-.53*Math.abs(side)))
     if(mist){
      const y=cy+side*ry
      const edge=cx<90?-15:cx>210?332:cx-rx
      const inner=cx>210?cx-rx:cx+rx
      const arc=(leaves()-.5)*ry*.45
      gesture(edge,y+(leaves()-.5)*ry*.7,inner,y-ry*.22,7+leaves()*2,shade(cx,y),arc,0,'mist')
     }else{
      const radius=6.5+leaves()*2.5
      if(leaves()<.4)gesture(rootX,baseY,topX,topY+5,radius,tone,side*rx*.4+lean*.22,0,'bough')
      else gesture(topX,topY+leaves()*8,rootX,baseY,radius,tone,-side*rx*.42,0,'bough')
     }
    }
    if(mist)return
    // A broken arch ties the rising limbs together, turning back into shadow.
    for(const side of [-1,1]){
     const y=cy-ry*(.55+leaves()*.25)
     const x=cx+lean*.6
     gesture(x-side*rx*.35,y+8,x+side*rx,cy+ry*.15,6+leaves()*2,
      shade(x+side*rx*.5,y+7),-side*ry*.27,0,'bough')
    }
    for(let i=0;i<n;i++){
     const a=leaves()*Math.PI,dx=Math.cos(a)*rx,dy=-Math.sin(a)*ry
     const x=cx+lean+dx,y=cy+dy
     const c=shade(x,y)
     if(c[2]>c[0]+38)continue
     const f=dx>0?1:-1
     gesture(x-dx*.44,y+ry*(.16+leaves()*.29),x+f*6,y+2+leaves()*7,
      1.8+leaves()*3.3,c,-f*ry*(.05+.18*leaves()),0,'bough')
    }
   }
   action=3
   crown(22,42,35,44,8)
   crown(87,68,38,33,6)
   crown(129,90,26,19,3)
   action=4
   crown(227,46,35,62,8)
   crown(303,94,25,48,6)
   action=5
   crown(35,135,50,46)
   crown(240,150,53,40)
   crown(121,162,50,36)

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
  // Overlap long strokes past the edges, alternating around the center.
  const rows=[]
  for(let y=2;y<h+6;y+=9)rows.push(y)
  rows.sort((a,b)=>Math.abs(a-h*.45)-Math.abs(b-h*.45))
  for(const y of rows){
   const mid=w*(.35+.3*rnd()),tilt=(rnd()-.5)*6
   for(const [a,b] of [[-12,mid+15],[w+12,mid-15]]){
    gesture(a,y+tilt,b,y-tilt,9,color((a+b)/2,y),(rnd()-.5)*5,0,'wash')
   }
  }
 }
 errors.push(error())
 // Each region gets one uninterrupted visit for its final paint. All brush
 // widths sample the original colors. There is no progressively sharper target.
 function region(x,y){
  return scene<3?3:y/h<.48?1:2
 }

 // Irregular, non-overlapping neighborhoods. Assign every target pixel once.
 // A lesson is anchored to a feature, with nearby areas grouped together.
 // Alternate sides so successive lessons reveal the whole scene.
 const anchors=[[20,28],[221,35],[143,167],[38,218],
  [292,111],[86,68],[244,213],[27,127],
  [243,116],[151,45],[66,298],[297,259],
  [92,150],[187,90],[171,294],[177,211]]
 const pitch=scene<3?18:22
 let zones=[]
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
 if(map){
  zones=zones.flatMap(z=>{
   const parts=new Map()
   for(const i of z.pixels){
    const object=map.owner[i/4]
    if(!parts.has(object))parts.set(object,{...z,object,pixels:[],stage:map.objects[object].stage})
    parts.get(object).pixels.push(i)
   }
   return Array.from(parts.values())
  })
 }
 for(const z of zones){
  if(!map)z.stage=z.votes.indexOf(Math.max(...z.votes))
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

 // Begin each silhouette with connected pulls before its local accents.
 function blockObject(obj,stage){
  const upright=['person','tree','building','house','tower','waterfall'].includes(obj.label)
  const long=upright?h:w,across=upright?w:h
  const pos=(a,b)=>upright?idx(b,a):idx(a,b)
  const inside=(a,b)=>b>=0&&b<across&&map.owner[pos(a,b)/4]===obj.id
  const pulls=[]
  for(let b=4;b<across;b+=10){
   let a=0
   while(a<long){
    if(!inside(a,b)){a++;continue}
    const start=a,c=color(upright?b:a,upright?a:b,base)
    while(a<long&&inside(a,b)&&diff(base,pos(a,b),c,0)<116)a++
    if(a-start<13)continue
    const center=(start+a-1)/2
    let r=1
    while(r<8&&inside(center,b+r)&&inside(center,b-r))r++
    const x=upright?b:center,y=upright?center:b
    const dir=upright||pulls.length%2===0?1:-1
    pulls.push({x,y,r,len:(a-start-1)/2,u:upright?0:dir,v:upright?dir:0,
     c:color(x,y,base),stage,action,object:obj.id,zone:-1,touch:'wash',
     bend:(rnd()-.5)*r*.6,seed:Math.floor(rnd()*1e7)})
   }
  }
  for(const s of pulls.sort((a,b)=>b.len-a.len).slice(0,24)){
   // Compare the proposed base with the current surface at several points.
   let gain=0
   for(let k=1;k<=7;k++){
    const [x,y]=point(s,k/8),i=idx(x,y)
    gain+=diff(raw,i,sim.getImageData(x,y,1,1).data,0)-diff(raw,i,s.c,0)
   }
   if(gain>65){marks.push(s);paint(sim,s)}
  }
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
    // Preserve quiet washes once their color reads correctly. Spend
    // the smaller marks on edges, shadows and isolated light.
    if(error<50)continue
    if(error<72&&diff(raw,i,raw,idx(x+4,y))<28&&diff(raw,i,raw,idx(x,y-4))<28)continue
    const priority=error/(1+.018*Math.hypot(x-px,y-py))
    if(priority>score){score=priority;p=i}
   }
   if(p<0)break
   skipped.add(p)
   const x=(p/4)%w,y=Math.floor(p/(4*w)),c=color(x,y,raw)
   const label=map?.objects[z.object].label
   const water=scene===0&&inWater(x,y)||['sea','water','river','lake','sky'].includes(label)
   // Fit a single stroke to the actual shape. A dark branch can receive
   // a fine line immediately, even when the adjacent sky is still empty.
   let angle=0,best=Infinity
   for(let j=0;j<(water?1:12);j++){
    const a=j*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a)
    let cost=rnd()*9
    if(label==='building'||label==='railing')cost+=Math.abs(Math.sin(2*a))*34
    if(label==='person'||label==='tree')cost+=Math.abs(dx)*17
    for(const d of [-6,-2,2,6])cost+=diff(raw,p,raw,idx(x+dx*d,y+dy*d))
    if(cost<best){best=cost;angle=a}
   }
   angle+=(rnd()-.5)*.14
   if((x-px)*Math.cos(angle)+(y-py)*Math.sin(angle)<0)angle+=Math.PI
   const u=Math.cos(angle),v=Math.sin(angle)
   function extent(dx,dy,max){
    for(let d=1;d<=max;d++){
     const pixel=idx(x+d*dx,y+d*dy)
     if(map&&map.owner[pixel/4]!==z.object)return d
     if(diff(raw,p,raw,pixel)>68)return d
    }
    return max
   }
   const width=Math.min(extent(-v,u,12),extent(v,-u,12))
   const length=Math.min(extent(u,v,24),extent(-u,-v,24))
   let r=Math.max(.88,Math.min(width*.82,length*.62+1.15))
   let len=Math.max(1.2,length*.81)
   if(scene===0&&y>182){
    while(nearWater(x,y,Math.ceil(len+r*1.6))){
     len*=.72;r*=.72
     if(r<.72)break
    }
    if(r<.72)continue
   }
   const s={x,y,c,stage,action,object:z.object,zone:z.id,r,u,v,len,
    size:r>8?1:r>4?2:r>2?3:4,bend:(rnd()-.5)*r*.5,seed:Math.floor(rnd()*1e7)}
   if(!accept(s)){
    // Try a narrower stroke on the hidden simulation before moving on.
    s.r*=.58;s.len*=.56
    accept(s)
   }
  }
 }
 for(let stage=1;stage<(scene===3?3:stages.length);stage++){
  if(scene===0)pondFeatures(stage)
  else if(scripted)runLesson(stage)
  else action=stage
  const pending=zones.filter(z=>z.stage===stage&&z.pixels.length)
  let currentObject
  const total=pending.length
  while(pending.length){
   if((total-pending.length)%12===0)report('Planning '+stages[stage].toLowerCase()+' · '+(total-pending.length+1)+' of '+total+' regions')
   const last=marks.at(-1)
   const cost=z=>{
    const d=Math.hypot(z.x-last.x,z.y-last.y)
    const section=scene<3?z.lesson*1000:(z.object??0)*1000
    return section+d+diff(base,idx(z.x,z.y),last.c,0)*.38+(d<15?12:0)
   }
   pending.sort((a,b)=>cost(a)-cost(b))
   const next=pending.shift()
   if(map&&next.object!==currentObject){
    currentObject=next.object
    blockObject(map.objects[currentObject],stage)
   }
   if(scene<3)action=next.lesson
   finish(next,stage)
  }
  errors.push(error())
 }
 return {w,h,marks,errors,stages,objects:map?.objects,owner:map?.owner,raw:scene===3?raw:undefined,instructions:lesson?.steps}
}
