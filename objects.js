let model
async function classify(image){
 if(!model){
  ort.env.wasm.numThreads=1
  ort.env.wasm.wasmPaths={'ort-wasm-simd.wasm':'data:application/octet-stream;base64,'+sceneAssets.binary}
  const decoded=atob(sceneAssets.weights),bytes=new Uint8Array(decoded.length)
  for(let i=0;i<bytes.length;i++)bytes[i]=decoded.charCodeAt(i)
  model=await ort.InferenceSession.create(bytes,{executionProviders:['wasm']})
 }
 const w=512,h=512,n=w*h
 const ctx=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
 ctx.drawImage(image,0,0,w,h)
 const raw=ctx.getImageData(0,0,w,h).data,input=new Float32Array(3*n)
 for(let i=0;i<n;i++){
  input[i]=(raw[4*i]/255-.485)/.229
  input[i+n]=(raw[4*i+1]/255-.456)/.224
  input[i+n*2]=(raw[4*i+2]/255-.406)/.225
 }
 const result=await model.run({[model.inputNames[0]]:new ort.Tensor('float32',input,[1,3,h,w])})
 const scores=result[model.outputNames[0]].data
 const ids=new Uint8Array(n),best=scores.slice(0,n)
 for(let offset=n;offset<scores.length;offset+=n){
  for(let i=0;i<n;i++)if(scores[offset+i]>best[i]){
   best[i]=scores[offset+i];ids[i]=offset/n
  }
 }
 return {labels:sceneAssets.labels,ids,w,h}
}
// Split disconnected objects of the same class. Merge small fragments into
// neighbouring masks so tiny predictions don't become separate lessons.
function objectMap(prediction,w,h){
 const {labels,ids,w:W,h:H}=prediction
 const n=w*h,classes=new Uint8Array(n),owner=new Int16Array(n).fill(-1)
 const queue=new Int32Array(n),seen=new Uint8Array(n),regions=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=ids[Math.floor((y+.5)*H/h)*W+Math.floor((x+.5)*W/w)]
  classes[y*w+x]=['fence','bannister'].includes(labels[i])?labels.indexOf('railing'):i
 }
 const neighbors=[1,-1,w,-w]
 function outside(i,j){return j<0||j>=n||Math.abs(i%w-j%w)>1}
 for(let start=0;start<n;start++){
  if(seen[start])continue
  let size=1,sx=0,sy=0
  seen[start]=1;queue[0]=start
  for(let k=0;k<size;k++){
   const i=queue[k]
   sx+=i%w;sy+=Math.floor(i/w)
   for(const d of neighbors){
    const j=i+d
    if(outside(i,j)||seen[j]||classes[j]!==classes[i])continue
    seen[j]=1;queue[size++]=j
   }
  }
  const label=labels[classes[start]]
  if(size>=n*(label==='person'?.008:.018)||!regions.length){
   regions.push({label,size,x:sx/size/w,y:sy/size/h,pixels:queue.slice(0,size)})
  }
 }
 const far=['sky','mountain','hill','building','house','skyscraper','wall','tree','forest']
 const near=['person','animal','car','boat','bicycle','railing','chair','flower']
 const depth=r=>r.label==='sky'?-2:far.includes(r.label)?r.y-1:near.includes(r.label)?r.y+1:r.y
 const objects=regions.sort((a,b)=>b.size-a.size).slice(0,12)
 if(objects.length>1&&objects.at(-1).size<n*.008)objects.pop()
 objects.sort((a,b)=>depth(a)-depth(b))
 let count=0
 for(const [id,r] of objects.entries()){
  r.id=id
  r.stage=depth(r)<.55?1:2
  for(const i of r.pixels){owner[i]=id;queue[count++]=i}
  delete r.pixels
 }
 if(objects.length>1){objects[0].stage=1;objects.at(-1).stage=2}
 for(let k=0;k<count;k++){
  const i=queue[k]
  for(const d of neighbors){
   const j=i+d
   if(outside(i,j)||owner[j]>=0)continue
   owner[j]=owner[i];queue[count++]=j
  }
 }
 // A single class (e.g. a close-up) still needs a supporting layer.
 if(objects.length===1){
  const cut=Math.floor(h*.48)
  objects[0].stage=1
  objects.push({...objects[0],id:1,stage:2})
  owner.fill(1,cut*w)
 }
 return {objects,owner}
}
function objectCue(obj){
 const {label,x,y}=obj
 const location=x<.34?'on the left':x>.66?'on the right':y<.3?'near the top':y>.72?'near the bottom':'in the center'
 if(label==='person')return 'Follow the figure '+location+' from the head down through the shoulders and clothing.'
 if(label==='building'||label==='house'||label==='skyscraper')return 'Connect the roofline and pull the walls down with upright strokes.'
 if(label==='sky')return 'Sweep across the sky and follow the skyline.'
 if(label==='railing')return 'Follow the rail '+location+' and pull down the narrow supports.'
 if(['sea','water','river','lake'].includes(label))return 'Lay in the water with level strokes, leaving breaks for reflections.'
 if(['tree','plant','mountain','rock','boat','car','animal','flower'].includes(label))return 'Build the '+label+' '+location+' from its silhouette inward.'
 return 'Connect the shapes '+location+' along their strongest edges.'
}
function objectTitle(obj,all){
 const {label,x,y}=obj
 const region=x<.38?'left':x>.62?'right':'center'
 const name={person:'Figure',building:'Buildings',railing:'Railing',sky:'Sky',wall:'Wall',
  sea:'Sea',tree:'Trees',mountain:'Mountain',water:'Water',river:'River',house:'House',
  boat:'Boat',car:'Car',animal:'Animal',rock:'Rocks',grass:'Grass',road:'Ground',plant:'Foliage',
  waterfall:'Waterfall',flower:'Flowers',sand:'Sand',lake:'Lake',bridge:'Bridge'}[label]
 if(!name)return (y<.35?'Upper':y>.65?'Lower':'Middle')+' '+region
 return all.filter(o=>o.label===label).length>1?name+' · '+region:name
}
