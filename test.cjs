const {chromium}=require('playwright-core')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:1350,height:850}})
 const external=[]
 const url=process.env.STUDIO_URL||require('url').pathToFileURL(__dirname+'/index.html').href
 await p.route('**/*',route=>{
  const u=new URL(route.request().url())
  if(!['file:','data:','blob:'].includes(u.protocol)&&u.origin!==new URL(url).origin){
   external.push(u.href);return route.abort()
  }
  return route.continue()
 })
 p.on('pageerror',console.error);p.on('console',m=>console.log(m.text()))
 const start=Date.now()
 await p.goto(url,{timeout:90000})
 await p.waitForSelector('#studies button')
 require('node:assert/strict').equal(await p.locator('#studies button').count(),3)
 await p.keyboard.press('Space')
 require('node:assert/strict').ok(await p.evaluate(()=>!plan&&!loading&&!paintMedia&&index===-1))
 await p.locator('#studies button').first().click()
 await p.waitForFunction(()=>plan&&!loading,null,{timeout:90000})
 console.log('startup ms',Date.now()-start)
 await p.screenshot({path:'studio.png'})
 const download=p.waitForEvent('download')
 await p.click('#save')
 const png=await download
 require('node:assert/strict').ok(png.suggestedFilename().endsWith('.png')&&!await png.failure())
 await p.selectOption('#speed',{label:'2×'})
 await p.click('#play')
 await p.waitForFunction(()=>playing&&cursor>=1)
 const trace=await p.evaluate(async()=>{
  const trace=[]
  for(let i=0;i<42;i++){
   await new Promise(resolve=>setTimeout(resolve,60))
   const box=$('brush').getBoundingClientRect()
   trace.push([cursor,Math.round(box.left),Math.round(box.top)])
  }
  return trace
 })
 await p.click('#play')
 console.log('Live brush samples',trace.filter((_,i)=>i%5===0))
 require('node:assert/strict').ok(trace.at(-1)[0]>trace[0][0]&&new Set(trace.map(t=>t[1])).size>8)
 await p.check('#follow')
 await p.selectOption('#speed',{label:'100×'})
 await p.click('#play')
 await p.waitForFunction(()=>!playing&&activeAction===1)
 require('node:assert/strict').ok(await p.evaluate(()=>time===plan.steps[0].end))
 await p.uncheck('#follow')
 await p.selectOption('#speed',{label:'1×'})
 for(let i=0;i<3;i++){
 const info=await p.evaluate(async i=>{
 if(i)await load(i)
 pause()
 const stages=plan.stages
 if(stages.length>4)throw Error('Too many passes')
 const opening=plan.marks.slice(0,8)
 if(opening.some(m=>m.len<60))throw Error('Short marks in opening wash')
 const moving=plan.marks.filter(m=>m.grip.turn!==0)
 if(!moving.length||moving.length===plan.marks.length)throw Error('Missing grip variation')
 for(const m of moving.slice(0,50)){
  const middle=projectGrip(m,m.grip,.5),end=projectGrip(m,m.grip,1)
  if(Math.abs(middle.angle-end.angle)<.05||end.pressure>=middle.pressure)throw Error('No rolling release')
 }
 const visited=new Set()
 console.log('Paint loads',plan.loads.length, 'duration',Math.round(plan.duration/1000))
 let prior
 for(const m of plan.marks){
  if(m.r>9)throw Error('Stroke wider than maximum brush')
  if(!m.dip&&m.load!==prior?.load)throw Error('Color changed away from palette')
  if(!m.dip&&m.before!==prior.after)throw Error('Load changed without refill')
  if(m.before<=m.after||m.c!==m.load.c)throw Error('Invalid paint load')
  prior=m
 }
 if(!plan.loads.some(load=>load.refill))throw Error('No palette reuse')
 let active,action=-1
 for(const mark of plan.marks){
  if(mark.action<action)throw Error('Narration moved backwards')
  action=mark.action
  if(mark.zone===undefined||active===mark.zone)continue
  if(visited.has(mark.zone+'-'+mark.load.id))throw Error('Revisited a zone on one brush load')
  active=mark.zone;visited.add(active+'-'+mark.load.id)
 }
 if(!i){
  window.study=sheet(1100,3*250)
  window.progressSheet=sheet(1100,750)
 }
 {
  if(plan.steps.length!==27)throw Error("Missing lesson")
  progressSheet.setTransform(1,0,0,1,0,i*250)
  console.log(samples[i][0],plan.steps.length,'steps')
  for(const [j,percent] of [10,25,50,75,100].entries()){
   render(plan.duration*percent/100)
   progressSheet.fillStyle='#faf9f4';progressSheet.fillRect(j*220,0,220,250)
   progressSheet.fillStyle='#214e40';progressSheet.font='bold 15px Arial'
   progressSheet.fillText(samples[i][0]+'  ·  '+percent+'%',j*220+10,24)
   progressSheet.drawImage(art,j*220+10,35,200,200)
  }
 }
 for(const step of plan.steps){
  render(step.first.start)
  render((step.first.begin+step.first.end)/2)
  const transform=new DOMMatrix(getComputedStyle($('brush')).transform)
  if(Math.abs(Math.hypot(transform.a,transform.b)-1)>.0001||
     Math.abs(Math.hypot(transform.c,transform.d)-1)>.0001)throw Error('Brush scaled')
  const width=parseFloat($('brush').style.width)*100/180+.01
  if(width<step.first.r*2*art.getBoundingClientRect().width/plan.w)throw Error('Paint exceeds bristle width')
  if(activeAction!==step.id)throw Error('Wrong step selected')
 }
 render(0)
 for(let col=0;col<=stages.length;col++){
  const x=col*220,y=i*250
  if(col)render(plan.marks.findLast(m=>m.stage===col-1).end)
  if(!i&&col===1)window.firstLayer=art.toDataURL()
  if(!i&&(col===1||col===2)){
   const patch=ctx.getImageData(130*4,258*4,56,56).data
   let red=0,green=0,blue=0
   for(let k=0;k<patch.length;k+=4){red+=patch[k];green+=patch[k+1];blue+=patch[k+2]}
   if(col===1?green<=blue:blue<=red)throw Error('Pond must cover painted green ground')
  }
  study.fillStyle='#faf9f4';study.fillRect(x,y,220,250)
  study.fillStyle='#214e40';study.font='bold 15px Arial'
  study.fillText(col?stages[col-1]:samples[i][0],x+10,y+24)
  study.drawImage(col?art:$('ref'),x+10,y+35,200,200)
 }
 render(plan.duration)
 const data=art.toDataURL()
 render(0);render(plan.duration*.5);render(plan.duration)
 return [index,plan.errors,plan.duration,stages.map((_,i)=>plan.marks.filter(m=>m.stage===i).length),data===art.toDataURL()]
 },i)
 console.log(info)
 const assert=require('node:assert/strict')
 assert.equal(info[0],i)
 assert.ok(info[1].every((v,k,a)=>!k||v<a[k-1]))
 assert.ok(info[4],'Replay changed pixels')
 await p.check('#follow')
 await p.selectOption('#speed',{label:'100×'})
 await p.locator('#steps button').nth(8).click()
 await p.click('#play')
 await p.waitForFunction(()=>!playing&&activeAction===9,null,{timeout:5000})
 assert.ok(await p.evaluate(()=>time===plan.steps[8].end))
 await p.uncheck('#follow')
 await p.selectOption('#speed',{label:'1×'})
 await p.evaluate(()=>render(plan.duration))
 if(i===1)await p.screenshot({path:'mountain.png'})
 if(i===2)await p.screenshot({path:'waterfall.png'})
 await p.locator('#art').screenshot({path:'result'+i+'.png'})
 }
 require('fs').writeFileSync('result-first.png',Buffer.from(await p.evaluate(()=>firstLayer.split(',')[1]),'base64'))
 require('fs').writeFileSync('progress.png',Buffer.from(await p.evaluate(()=>progressSheet.canvas.toDataURL().split(',')[1]),'base64'))
 require('fs').writeFileSync('study.png',Buffer.from(await p.evaluate(()=>study.canvas.toDataURL().split(',')[1]),'base64'))
 const first=await p.evaluate(()=>plan.loads[0].seed)
 await p.click('#restart')
 require('node:assert/strict').notEqual(first,await p.evaluate(()=>plan.loads[0].seed))
 await p.setViewportSize({width:390,height:844})
 await p.reload()
 await p.evaluate(()=>{
  window.analysisUpdates=[]
  new MutationObserver(()=>analysisUpdates.push($('choiceStatus').textContent))
   .observe($('choiceStatus'),{childList:true})
 })
 const picker=p.waitForEvent('filechooser')
 await p.click('#pickPhoto')
 await (await picker).setFiles('result0.png')
 await p.waitForFunction(()=>index===3&&!loading,null,{timeout:90000})
 await p.waitForTimeout(850)
 await p.screenshot({path:'mobile.png',fullPage:true})
 await p.evaluate(()=>{
  pause()
  if(!(plannerWorker instanceof Worker)||!analysisUpdates.includes('Finding missing shapes')||
     !analysisUpdates.some(text=>text.includes('regions')))throw Error('Missing live analysis progress')
  if(!plan.objects?.length||!document.querySelector('.objectLink'))throw Error('Missing local object masks')
  for(const stage of [1,2,3,4]){
   let previous=-1
   for(const mark of plan.marks.filter(m=>m.stage===stage)){
    if(!plan.objects[mark.object]||mark.object<previous)throw Error('Scattered object work')
    previous=mark.object
   }
  }
  if(plan.steps.map(step=>step.id).join()!=='0,1,2,3,4')throw Error('Missing upload stage')
  const early=plan.marks.filter(m=>m.stage<3).length
  if(plan.marks.length-early>Math.ceil(early*.4)+Math.ceil(early*.21))throw Error('Too many finishing strokes')
  if(plan.steps[3].first.start<.4*plan.duration)throw Error('Finishing stages dominate playback')
  if(!plan.detailErrors.every((e,i,a)=>!i||e<a[i-1]))throw Error('Photo corrections failed')
  render(plan.duration)
  const final=art.toDataURL()
  render(plan.steps[3].first.start)
  render(plan.duration)
  if(art.toDataURL()!==final)throw Error('Photo replay changed pixels')
 })
 require('node:assert/strict').deepEqual(external,[])
 }finally{await b.close()}
})()
