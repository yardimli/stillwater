// Rehearse the loaded brush so thin, dry or partly covered marks count
// toward the remaining error. Never copy the reference onto the artwork.
function recoverPhoto(p,report=()=>{}){
 const {w,h,raw,owner}=p,sim=sheet(w,h,true)
 blank(sim)
 const rehearse=marks=>{for(const m of marks)paint(sim,{...m})}
 report('Checking the first three layers against the photo')
 rehearse(p.marks)
 const rnd=randomSource(592)
 const at=(x,y)=>4*(Math.max(0,Math.min(h-1,Math.round(y)))*w+Math.max(0,Math.min(w-1,Math.round(x))))
 const distance=(a,i,b,j)=>Math.abs(a[i]-b[j])+Math.abs(a[i+1]-b[j+1])+Math.abs(a[i+2]-b[j+2])
 const read=()=>sim.getImageData(0,0,w,h).data
 const error=data=>{
  let sum=0
  for(let i=0;i<data.length;i+=4)sum+=distance(raw,i,data,i)
  return sum/(3*w*h)
 }
 // Scale finishing work to the size of the initial painting. Reserve
 // more strokes for rebuilding forms than for pinpoint accents.
 const foundation=p.marks.length
 // Local color that stands apart from the overall cast is a useful
 // cue for a subject, including small dark features inside a bright area.
 let cast=0
 for(let i=0;i<raw.length;i+=4)cast+=raw[i]-raw[i+2]
 cast/=w*h
 function salience(x,y){
  let sum=0
  for(let j=-6;j<=6;j+=3)for(let k=-6;k<=6;k+=3){
   const i=at(x+k,y+j)
   sum+=Math.abs(raw[i]-raw[i+2]-cast)
  }
  return 1+Math.min(2,sum/750)
 }
 p.detailErrors=[error(read())]
 for(const stage of [3,4]){
  report(stage===3?"Finding missing shapes":"Choosing shadows and highlights")
  const fine=stage===4, pixels=read(), candidates=[], marks=[]
  const contrast=(i,x,y)=>distance(raw,i,raw,at(x,y))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=at(x,y),loss=distance(raw,i,pixels,i)
   if(loss<(fine?32:50))continue
   const edge=Math.max(contrast(i,x-2,y),contrast(i,x+2,y),contrast(i,x,y-2),contrast(i,x,y+2))
   if(fine&&edge<24&&loss<110)continue
   const focus=1-.5*((x/w-.5)**2+(y/h-.5)**2)
   candidates.push({x,y,i,edge,focus,score:loss*focus*(fine?1+Math.min(edge,210)/145:1/(1+edge/360))*(.85+rnd()*.3)})
  }
  candidates.sort((a,b)=>b.score-a.score)
  const budget=Math.ceil(foundation*(fine?.21:.4))
  const trials=Math.min(fine?2300:2200,Math.ceil(w*h/24))
  for(const {x,y,i,edge,focus} of candidates){
   if(marks.length>=trials)break
   const object=owner?.[i/4]
   const loss=distance(raw,i,pixels,i)
   if(loss<(fine?31:48))continue
   // Extend along a band of similar pigment, stopping independently
   // on either side of the seed so a mark can start at a silhouette.
   let best=-1, u,v,left,right
   const limit=fine?8:17,tolerance=fine?46:73
   function reach(dx,dy,max){
    for(let d=1;d<=max;d++){
     const X=x+d*dx,Y=y+d*dy
     if(X<0||Y<0||X>=w||Y>=h||(owner&&owner[at(X,Y)/4]!==object)||contrast(i,X,Y)>tolerance)return d-1
    }
    return max
   }
   for(let j=0;j<12;j++){
    const a=j*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a)
    const l=reach(-dx,-dy,limit),r=reach(dx,dy,limit)
    const score=l+r+Math.min(l,r)*.7+rnd()*.6
    if(score>best){best=score;u=dx;v=dy;left=l;right=r}
   }
   const width=fine?2:8
   const a=reach(v,-u,width),b=reach(-v,u,width)
   const len=Math.max(.85,(left+right)*.43)
   const r=Math.min(maxRadius,len+.45,.9+(a+b)*.54)
   const along=(right-left)*.43, across=(b-a)*.4
   const cx=x+u*along-v*across,cy=y+v*along+u*across
   // Estimate the tapered contact patch before spending paint. Reject
   // pulls that would cover more correct neighboring paint than they fix.
   const dx=Math.ceil(Math.abs(u)*len+Math.abs(v)*r+1)
   const dy=Math.ceil(Math.abs(v)*len+Math.abs(u)*r+1)
   let gain=0
   const patch=[]
   for(let Y=Math.max(0,Math.floor(cy)-dy);Y<=Math.min(h-1,cy+dy);Y++)
    for(let X=Math.max(0,Math.floor(cx)-dx);X<=Math.min(w-1,cx+dx);X++){
     const t=((X-cx)*u+(Y-cy)*v)/len,n=((Y-cy)*u-(X-cx)*v)/r
     const q=t*t+n*n
     if(q>=1)continue
     const k=at(X,Y),alpha=.87-.46*q
     gain+=alpha*(distance(raw,k,pixels,k)-distance(raw,k,raw,i))
     patch.push(k,alpha)
    }
   if(gain<12)continue
   for(let j=0;j<patch.length;j+=2){
    const k=patch[j],alpha=patch[j+1]
    for(let c=0;c<3;c++)pixels[k+c]+=(raw[i+c]-pixels[k+c])*alpha
   }
   // Reward coverage and strong local contrast without letting one
   // bright pixel displace a stroke that restores an entire shape.
   const priority=fine
    ? Math.pow(gain,.25)*Math.sqrt(loss)*focus**3*salience(x,y)*(1+Math.min(2,edge/110))
    : Math.sqrt(gain)*Math.pow(loss,.42)*focus*Math.sqrt(salience(x,y))
   marks.push({object,priority,x:cx+.5,y:cy+.5,u,v,len,r,bend:(rnd()-.5)*r*.32,
    c:Array.from(raw.subarray(i,i+3)),action:stage,stage,photo:true,
    zone:Math.floor(y/44)*Math.ceil(w/44)+Math.floor(x/44),seed:Math.floor(rnd()*1e7)})
  }
  marks.sort((a,b)=>b.priority-a.priority)
  if(marks.length>budget)marks.length=budget
  if(owner)marks.sort((a,b)=>a.object-b.object)
  // Keep related strokes together, visiting the biggest gaps first.
  const zones=new Map()
  for(const m of marks){
   const key=m.zone+1000*(m.object??0)
   if(!zones.has(key))zones.set(key,[])
   zones.get(key).push(m)
  }
  const extra={marks:Array.from(zones.values()).flat()}
  loadPaint(extra)
  for(const load of extra.loads)load.id+=p.loads.length
  p.loads.push(...extra.loads)
  p.batches.push(...extra.batches)
  p.marks.push(...extra.marks)
  report(stage===3?'Checking the new contours':'Checking the finishing strokes')
  rehearse(extra.marks)
  p.detailErrors.push(error(read()))
 }
 delete p.raw
}
