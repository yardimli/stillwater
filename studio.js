const $=id=>document.getElementById(id)
const icons={
 up:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 back:'M4 10a8 8 0 1 1 1 7M4 4v6h6',prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',Play:'M7 4L20 12 7 20Z',Pause:'M7 5h3v14H7zM15 5h3v14h-3z'
}
function icon(el,key){
 el.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9" fill="'+(['Play','Pause'].includes(key)?'currentColor':'none')+'"><path d="'+icons[key]+'"/></svg>'+el.textContent
 el.setAttribute('aria-label',el.title||el.textContent)
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon))
const pal=$('palette').getContext('2d'),handle=$('brush').getContext('2d')
function swatch(ctx,x,y,len,r,angle,c,light=0,bend=0){
 paintMedia.stamp(ctx,{x,y,len,r,u:Math.cos(angle),v:Math.sin(angle),bend,
  c:c.map(v=>Math.round(v+light))})
}
function blob(ctx,x,y,c,seed){
 const rand=randomSource(seed)
 for(let n=0;n<36;n++){
  const a=n*.6,r=25-n*.61
  swatch(ctx,x+Math.cos(a)*r,y+Math.sin(a)*r,6,7,a+1.57,c,Math.round(-Math.sin(a)*28+rand()*12-6),-3)
 }
 for(let n=0;n<8;n++){
  const a=rand()*6
  swatch(ctx,x+Math.cos(a)*20,y+Math.sin(a)*20,6,1,a+1.57,c,rand()*42,-1)
 }
}
const board=sheet(600,510),residue=sheet(600,510)
let mixed=0,activePlan,tipKey
function paletteState(s,progress){
 const load=s.load
 if(activePlan!==plan||mixed>load.id){
  activePlan=plan;mixed=0
  residue.clearRect(0,0,600,510)
  residue.drawImage(board.canvas,0,0)
 }
 while(mixed<load.id)deposit(residue,plan.loads[mixed++],1)
 pal.clearRect(0,0,600,510)
 pal.drawImage(residue.canvas,0,0)
 deposit(pal,load,progress)
}
const art=$('art'),ctx=art.getContext('2d',{willReadFrequently:true})
let animation,initialPreview=false,plan,index=-1,time=0,cursor=0,playing=false,last=0,loading=false,partial=null,shown
const instructions=[
 [
  ['Blue sky','Sweep pale blue across the top. Let the strokes overlap and leave the horizon warm.'],
  ['Light in the clearing','Pull pale ochre in from each side. Leave a pool of yellow light in the middle.'],
  ['Meadow','Sweep green right across the lower third. Slope the two banks toward the clearing.'],
  ['Left treetops','Sweep an olive arch up from the shaded side. Break its crest with lighter flicks toward the clearing.'],
  ['Right treetops','Raise a taller crown on the right. Keep a ribbon of blue sky between the trees.'],
  ['Misty tree line','Scumble soft brown shadows beneath the crowns. Keep the middle lighter than the sides.'],
  ['Pond','Start with the wide blue pool. Use shorter horizontal strokes as the water winds into the distance.'],
  ['Reflected sky','Lay short strokes of pale blue through the middle. Vary the length to break up the reflection.'],
  ['Shoreline','Trace the inlet down the left bank, around the near edge and up the opposite bank.'],
  ['Tree trunks','Start at the lower right. Draw the trunk up and toward the left, lifting as it narrows. Add the distant slender stems.'],
  ['Forked branches','Pull smaller limbs away from the trunk. Ease off the pressure toward each tip.'],
  ['Left crown','Tap dark olive into the upper left. Leave small openings between the leaf clusters.'],
  ['Tall tree','Set the dark leaves against the sky. Let the branches show through.'],
  ['Golden clearing','Feather warm yellow into the mist. Preserve the lightest spot above the inlet.'],
  ['Left slope','Draw the grass down toward the inlet. Let the bright edge follow the slope.'],
  ['Right tree line','Vary the outline of the distant foliage. Slip blue into the gaps.'],
  ['Olive leaves','Place green clumps beside the ochre crown. Leave the outer edges irregular.'],
  ['Far bank','Pull a narrow green slope behind the water. Ground the small tree in its shadow.'],
  ['Low woodland','Break the left shadow into small brown and violet shapes. Soften them toward the light.'],
  ['Branch shadows','Follow the angled limbs through the leaves. Keep a mix of hard and soft edges.'],
  ['Open sky','Work pale blue into the opening above the clearing. Shape the tree edges with the sky color.'],
  ['Near grass','Drag short olive strokes along the near slope. Leave lighter gaps between the darker marks.'],
  ['Roots and bark','Anchor the big trunk with a dark base. Catch a narrow strip of light along the bark.'],
  ['Sunlit shrubs','Dab warm gold into the shrubs. Let a few patches of shadow show underneath.'],
  ['Gaps in the leaves','Pick out the broken edges of the canopy between the sky and the clearing.'],
  ['Near bank','Follow the curve of the grass below the reflection. Use longer strokes where the land flattens.'],
  ['Inlet light','Draw the warm strip where the banks meet. Keep these distant marks short and light.']
 ],
 null,null,
 ['Establish the largest areas of light and color.','Follow the contours of the shapes in the upper half.','Connect the middle tones across the lower shapes.','Fill gaps in the main shapes and follow their contours.','Define the darkest edges and the light beside them.']
]
let activeObject,activeAction
function buildGuide(p,scene){
 activeAction=-1
 p.steps=(p.instructions??instructions[scene]).map((entry,id)=>{
  const [title,detail]=Array.isArray(entry)?entry:[p.stages[id],entry]
  const first=p.marks.find(m=>m.action===id)
  return {id,title,detail,first}
 }).filter(step=>step.first)
 $('steps').replaceChildren(...p.steps.flatMap((step,i)=>{
  const button=document.createElement('button')
  button.innerHTML='<span>'+(i+1)+'</span>'+step.title
  step.end=p.steps[i+1]?.first.start??p.duration
  button.onclick=()=>{pause();initialPreview=false;render(step.first.start)}
  const items=[button]
  for(const obj of p.objects??[]){
   if(obj.stage!==step.id)continue
   const first=p.marks.find(m=>m.stage===step.id&&m.object===obj.id)
   if(!first)continue
   const link=document.createElement('button')
   link.className='objectLink'
   link.dataset.object=obj.id
   link.textContent=obj.title
   link.onclick=()=>{pause();render(first.start)}
   items.push(link)
  }
  return items
 }))
}
function updateGuide(s){
 const id=s?.action??Infinity
 const obj=s&&s.stage<=2?plan.objects?.[s.object]:null
 if(activeAction===id&&activeObject===obj)return
 activeObject=obj
 activeAction=id
 const i=plan.steps.findIndex(step=>step.id===id)
 const list=$('steps')
 const stages=list.querySelectorAll('button:not(.objectLink)')
 stages.forEach((button,j)=>{
  const done=!s||j<i
  button.classList.toggle('done',done)
  button.firstChild.textContent=done?'✓':j+1
  if(i===j)button.setAttribute('aria-current','step')
  else button.removeAttribute('aria-current')
 })
 for(const link of list.querySelectorAll('.objectLink')){
  link.classList.toggle('current',Number(link.dataset.object)===obj?.id)
 }
 const item=list.querySelector('.objectLink.current')??stages[i]
 if(item&&list.scrollHeight>list.clientHeight){
  list.scrollTop=item.offsetTop-list.clientHeight*.4
 }
 $('stepNumber').textContent=s?'Step '+(i+1)+' of '+plan.steps.length:'Finished'
 if(obj&&s.stage<=2){
  $('stepNumber').textContent+=' · '+obj.title
 }
 $('instruction').textContent=obj&&s.stage<=2?obj.cue:s?plan.steps[i].detail:'Painting complete. Select a step to revisit it.'
}
function schedule(p){
 let end=0
 p.marks.forEach((s,i)=>{
  s.start=end
  const detail=s.zone!==undefined
  const prev=p.marks[i-1]
  const [ax,ay]=prev?point(prev,1):[0,0],[bx,by]=point(s,0)
  const distance=Math.hypot(bx-ax,by-ay)
  s.travel=s.dip?(s.load.refill?940:1220+170*s.load.parts.length):Math.min(620,25+distance*3.3)+(distance>47?130:0)
  if(detail&&!s.dip)s.travel*=.76
  if(prev&&!s.dip){
   const change=Math.abs(shortest(2*(s.grip.angle-prev.grip.angle)))/2
   s.travel=Math.max(s.travel,change*92,Math.abs(s.grip.yaw-prev.grip.yaw)*66)
  }
  s.begin=end+s.travel
  end=s.end=s.begin+(47+2.85*s.len+s.r*6)*(1+.19*Math.sin(i*.78))*(detail?.82:1)
 })
 p.duration=end
}
function fit(){
 if(!plan)return
 const d=$('desk').getBoundingClientRect()
 $('frame').style.width=Math.max(30,Math.min((d.height-55)*plan.w/plan.h,d.width-56))+12+'px'
 const px=art.getBoundingClientRect().width/plan.w
 $('brush').style.width=(180*px/flatBrush.units)+'px'
}
function onScreen(el,x,y){
 const b=el.getBoundingClientRect()
 return [b.left+x*b.width/ el.width,b.top+y*b.height/el.height]
}
function pressure(t){return t*t*(3-2*t)*.66+t*.34}
function pose(s){
 const prev=plan.marks[cursor-1]
 const screen=(mark,t)=>onScreen(art,...point(mark,t).map(v=>v*4))
 const {load}=s
 const onBoard=xy=>onScreen(pal.canvas,...xy)
 const a=prev?screen(prev,1):onBoard(wells[load.parts[0].k]),b=screen(s,0)
 const t=(time-s.start)/s.travel
 const down=pressure(Math.min(1,Math.max(0,(time-s.begin)/(s.end-s.begin))))
 const startMix=load.refill?.34:.5
 const blend=s.dip?Math.max(0,Math.min(1,(t-startMix)/.24)):1
 let pos
 if(t>=1)pos=screen(s,down)
 else{
  const stops=[[0,a]]
  if(s.dip&&pal.canvas.offsetWidth){
   let at=.19
   if(!load.refill)for(const p of load.parts){
    const well=onBoard(wells[p.k])
    stops.push([at,well])
    at+=.14*p.w+.12/load.parts.length
    stops.push([at,well])
   }
   for(let j=0;j<=16;j++)stops.push([startMix+j*.015,onBoard(mixPath(load,j/16))])
  }
  stops.push([1,b])
  const j=stops.findIndex(([u])=>u>t)
  const [u,p]=stops[j-1],[v,q]=stops[j],k=(t-u)/(v-u)
  pos=p.map((x,i)=>x+(q[i]-x)*k*k*(3-2*k))
  const arc=Math.min(65,Math.hypot(p[0]-q[0],p[1]-q[1])*.145)
  pos[1]-=Math.sin(k*Math.PI)*arc
 }
 if(shown!==load||blend!==shownBlend){
  paletteState(s,blend);shown=load;shownBlend=blend
 }
 const holding=blend<.8?prev?.load:load
 const fill=blend<.8?(prev?.after||0):s.before+(s.after-s.before)*down
 const c=holding?.c||[175,134,85]
 // Both the visible ferrule and the paint use the same instantaneous grip.
 const rest={angle:0,yaw:32*radians}
 const from=prev?projectGrip(prev,prev.grip,1):rest
 const phase=s.dip?(t<.2?t/.2:(t-.74)/.26):t
 const progress=Math.min(1,Math.max(0,phase))
 const turn=progress*progress*(3-2*progress)
 const aGrip=s.dip&&t>=.2?rest:from,bGrip=s.dip&&t<.2?rest:projectGrip(s,s.grip,down)
 const roll=aGrip.angle+shortest(2*(bGrip.angle-aGrip.angle))*.5*turn
 const yaw=aGrip.yaw+(bGrip.yaw-aGrip.yaw)*turn
 const key=(holding?.seed||0)+'/'+Math.round(fill*6)+'/'+Math.round(roll*90)
 if(tipKey!==key){tool(c,holding?.seed||17,fill,roll);tipKey=key}
 const hex='#'+c.map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase()
 $('hex').textContent=hex+' · '+Math.round(fill*100)+'%'
 $('level').style.width=fill*100+'%';$('level').style.background=hex
 const el=$('brush')
 // Pivot at the center of the bristle edge.
 const width=parseFloat(el.style.width)
 el.style.transform='translate('+(pos[0]-width/2)+'px,'+(pos[1]-width*.2)+'px) rotate('+yaw+'rad)'
}
let shownBlend=1
function render(value){
 if(!plan)return
 time=Math.max(0,Math.min(plan.duration,value))
 if(partial){ctx.putImageData(partial.img,partial.x,partial.y);partial=null}
 if(time===0||(cursor&&time<plan.marks[cursor-1].end)){cursor=0;blank(ctx)}
 const marks=plan.marks
 while(cursor<marks.length&&marks[cursor].end<=time)paint(ctx,marks[cursor++])
 const s=marks[cursor]
 $('brush').hidden=!s
 $('brush').style.display=s?'block':'none'
 if(s){
  if(time>s.begin){
   const r=Math.ceil((s.len+Math.abs(s.bend)+maxRadius)*4)+4,x=4*s.x-r,y=4*s.y-r
   partial={x,y,img:ctx.getImageData(x,y,2*r,2*r)}
   paint(ctx,s,pressure((time-s.begin)/(s.end-s.begin)))
  }
  pose(s)
 }else pause()
 updateGuide(s)
 $('phase').textContent=s?plan.stages[s.stage]:'Painting complete'
 $('stage').textContent=s?'Stage '+(s.stage+1)+' of '+plan.stages.length:'Finished'
 $('percent').value=Math.round(time/plan.duration*100)+'%'
 $('seek').value=time/plan.duration*10000
}
function pause(){
 cancelAnimationFrame(animation);playing=false;$('play').title='Play';icon($('play'),'Play')
}
function tick(now){
 if(!playing)return
 const next=time+Math.min(80,now-last)*parseFloat($('speed').value)
 const step=plan.steps.find(step=>step.id===activeAction)
 if($('follow').checked&&step&&next>=step.end){
  render(step.end)
  pause()
  return
 }
 render(next)
 last=now
 if(playing)animation=requestAnimationFrame(tick)
}
function toggle(){
 if(!plan||loading)return
 if(playing)return pause()
 if(time>=plan.duration)freshRun()
 else if(initialPreview)render(0)
 initialPreview=false
 playing=true;$('play').title='Pause';icon($('play'),'Pause')
 last=performance.now();animation=requestAnimationFrame(tick)
}
let plannerWorker,atlasPages
async function planImage(img,scene,report){
 if(!paintMedia){
  report('Preparing brush textures')
  atlasPages=await Promise.all(brushAtlas.pages.map(async src=>{
   const page=new Image()
   page.src=src
   await page.decode()
   const ctx=sheet(page.width,page.height,true)
   ctx.drawImage(page,0,0)
   return ctx
  }))
  const tips=structuredClone(brushAtlas.tips)
  for(const {tile} of tips)tile.page=atlasPages[tile.page].canvas
  paintMedia=createPaintMedia(tips)
  drawBoard(board)
 }
 // Chrome blocks sibling worker URLs on file://. Use a local bundle there.
 if(location.protocol==='file:'&&!globalThis.offlinePlanner){
  await new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='offline-planner.js'
   script.onload=resolve
   script.onerror=()=>reject(new Error('Could not load offline planner'))
   document.head.append(script)
  })
 }
 let assets
 if(scene===3&&location.protocol==='file:'&&(!plannerWorker||!plannerWorker.hasModel)){
  if(!globalThis.sceneAssets){
   await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='vendor/scene.js'
    script.onload=resolve
    script.onerror=()=>reject(new Error('Missing scene model'))
    document.head.append(script)
   })
  }
  assets=globalThis.sceneAssets
 }
 const image=await createImageBitmap(img)
 return new Promise((resolve,reject)=>{
  const atlas=plannerWorker?null:{
   tips:brushAtlas.tips,
   pages:atlasPages.map(ctx=>ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height))
  }
  if(!plannerWorker&&location.protocol==='file:'){
   const url=URL.createObjectURL(new Blob([globalThis.offlinePlanner],{type:'text/javascript'}))
   try{plannerWorker=new Worker(url)}finally{URL.revokeObjectURL(url)}
  }
  plannerWorker??=new Worker('analysis-worker.js')
  const fail=message=>{
   plannerWorker.terminate()
   plannerWorker=null
   reject(new Error(message))
  }
  plannerWorker.onerror=e=>fail(e.message)
  plannerWorker.onmessageerror=()=>fail('Could not read the painting plan')
  plannerWorker.onmessage=({data})=>{
   if(data.status)report(data.status)
   else if(data.error)fail(data.error)
   else resolve(data.result)
  }
  plannerWorker.postMessage({image,scene,atlas,assets},[image])
  if(assets)plannerWorker.hasModel=true
 })
}
async function load(i,preview=false){
 if(loading)return
 loading=true;pause()
 const img=new Image();img.src=urls[i]
 const status=plan?$('phase'):$('choiceStatus')
 status.classList.add('analyzing')
 status.textContent='Analyzing '+samples[i][0]+'…'
 document.querySelector('main').inert=true
 $('studies').inert=true
 $('pickPhoto').disabled=true
 $('upload').disabled=true
 try{
  await img.decode()
  const p=await planImage(img,i,message=>{status.textContent=message})
  schedule(p)
  index=i;plan=p;cursor=0;partial=null
  art.width=p.w*4;art.height=p.h*4;ctx.scale(4,4);blank(ctx)
  $('ref').src=urls[i];$('name').textContent=samples[i][0]
  $('source').hidden=!samples[i][1]
  $('source').href='https://gallerix.org/storeroom/1972648217/N/'+samples[i][1]+'/'
  $('dots').replaceChildren(...samples.map(([name],j)=>{
   const b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name)
   b.className=i===j?'active':'';b.onclick=()=>load(j);return b
  }))
  document.body.classList.remove('choosing')
  buildGuide(p,i)
  fit()
  const start=p.marks.find(m=>m.stage===3&&m.x>p.w*.27&&m.x<p.w*.76&&m.y>p.h*.36&&m.y<p.h*.88)
  render(preview&&start?(start.begin+start.end)/2:0)
  loading=false;initialPreview=preview
  if(!preview)toggle()
  else {$('play').title='Play from start';$('play').setAttribute('aria-label','Play from start')}
 }catch(e){console.error(e);loading=false
  status.textContent=e.message?.includes('WebGL 2')?e.message:'Could not open image. Try a JPEG or PNG.'
 }finally{
  status.classList.remove('analyzing')
  document.querySelector('main').inert=false
  $('studies').inert=false
  $('pickPhoto').disabled=false
  $('upload').disabled=false
 }
}
$('prev').onclick=()=>load((index+samples.length-1)%samples.length)
$('next').onclick=()=>load((index+1)%samples.length)
$('play').onclick=toggle
function freshRun(){
 pause()
 // Keep each prepared mask on its original path. Paint loads, pressure,
 // bleed and wrist angles still change on every restart.
 const tiles=plan.marks.map(m=>m.tile)
 loadPaint(plan)
 plan.marks.forEach((m,i)=>{if(tiles[i])m.tile=tiles[i]})
 schedule(plan)
 mixed=0;activePlan=null;shown=null;initialPreview=false
 buildGuide(plan,index)
 render(0)
}
$('restart').onclick=()=>{if(plan&&!loading){freshRun();toggle()}}
$('seek').oninput=e=>{if(plan){pause();initialPreview=false;render(e.target.value/10000*plan.duration)}}
$('expand').onclick=()=>{document.body.classList.toggle('focus');fit();render(time)}
$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>{
 const file=e.target.files[0]
 if(!file||loading)return
 if(urls[3])URL.revokeObjectURL(urls[3])
 urls[3]=URL.createObjectURL(file);samples[3]=[file.name,null]
 load(3);e.target.value=''
}
$('save').onclick=()=>{
 if(!plan)return
 const a=document.createElement('a')
 a.href=art.toDataURL();a.download=samples[index][0]+' - Stillwater.png';a.click()
}
window.onresize=()=>{fit();if(!loading)render(time)}
window.onscroll=()=>{if(plan?.marks[cursor])pose(plan.marks[cursor])}
window.onkeydown=e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}}
$('pickPhoto').onclick=$('upload').onclick
samples.forEach(([name],i)=>{
 const button=document.createElement('button'),image=new Image()
 image.src=urls[i];image.alt=''
 button.append(image,name)
 button.onclick=()=>load(i,true)
 $('studies').append(button)
})
